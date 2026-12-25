package com.foodorder.controller.order;

import com.foodorder.config.AppConfig;
import com.foodorder.dao.OrderDAO;
import com.foodorder.model.Order;
import com.foodorder.util.ResponseUtil;
import com.foodorder.util.ValidationUtil;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.sql.SQLException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Checkout & Order Management Servlet (requires authenticated HttpSession):
 *   GET  /api/orders              -> customer's orders (or ALL orders if ADMIN; supports ?status=)
 *   GET  /api/orders/{idOrCode}   -> single order details (owner or ADMIN only)
 *   POST /api/orders              -> place order inside a MySQL transaction (server computes totals)
 *   PUT  /api/orders/{idOrCode}   -> update status (ADMIN: any valid status; CUSTOMER: cancel Pending/Confirmed)
 */
@WebServlet("/api/orders/*")
public class OrderServlet extends HttpServlet {

    private final OrderDAO orderDAO = new OrderDAO();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        SessionInfo auth = getSessionInfo(request, response);
        if (auth == null) return;

        String pathToken = extractPathToken(request.getPathInfo());
        try {
            if (pathToken != null) {
                Order order = findOrderByToken(pathToken);
                if (order == null) {
                    ResponseUtil.sendError(response, HttpServletResponse.SC_NOT_FOUND, "Order not found.");
                    return;
                }
                if (!auth.isAdmin && order.getUserId() != auth.userId) {
                    ResponseUtil.sendError(response, HttpServletResponse.SC_FORBIDDEN, "You do not have access to this order.");
                    return;
                }
                ResponseUtil.sendSuccessWithData(response, HttpServletResponse.SC_OK, "Order fetched.", "order", order.toJson());
                return;
            }

            String statusParam = request.getParameter("status");
            String normalizedStatus = null;
            if (statusParam != null && !statusParam.isBlank() && !"ALL".equalsIgnoreCase(statusParam)) {
                normalizedStatus = Order.normalizeStatus(statusParam);
                if (normalizedStatus.isEmpty()) {
                    ResponseUtil.sendError(response, HttpServletResponse.SC_BAD_REQUEST, "Invalid status filter.");
                    return;
                }
            }

            boolean scopeAll = auth.isAdmin && !"mine".equalsIgnoreCase(request.getParameter("scope"));
            List<Order> orders = scopeAll
                ? orderDAO.findAll(normalizedStatus)
                : orderDAO.findByUserId(auth.userId, normalizedStatus);

            StringBuilder json = new StringBuilder("[");
            for (int i = 0; i < orders.size(); i++) {
                if (i > 0) json.append(',');
                json.append(orders.get(i).toJson());
            }
            json.append(']');

            ResponseUtil.sendSuccessWithData(response, HttpServletResponse.SC_OK, "Orders fetched.", "orders", json.toString());
        } catch (SQLException e) {
            getServletContext().log("[OrderServlet] GET failed", e);
            ResponseUtil.sendError(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Unable to load orders from database.");
        }
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        SessionInfo auth = getSessionInfo(request, response);
        if (auth == null) return;

        Map<String, String> fields = ResponseUtil.readRequestFields(request);
        String deliveryName = ValidationUtil.cleanText(fields.getOrDefault("deliveryName", auth.userName));
        String deliveryPhone = ValidationUtil.normalizePhone(fields.get("deliveryPhone"));
        String deliveryAddress = ValidationUtil.cleanText(fields.get("deliveryAddress"));
        String deliveryNotes = ValidationUtil.cleanText(fields.getOrDefault("notes", ""));
        String paymentMethod = String.valueOf(fields.getOrDefault("paymentMethod", "COD")).trim().toUpperCase();

        Map<String, String> errors = new LinkedHashMap<>();
        if (ValidationUtil.isBlank(deliveryName) || deliveryName.length() < 2) {
            errors.put("deliveryName", "Please enter recipient name.");
        }
        if (!ValidationUtil.isValidPhone(deliveryPhone)) {
            errors.put("deliveryPhone", "Please enter a valid 10-digit mobile number.");
        }
        if (ValidationUtil.isBlank(deliveryAddress) || deliveryAddress.length() < 10) {
            errors.put("deliveryAddress", "Please enter a complete delivery address (at least 10 characters).");
        }
        if (!Order.VALID_PAYMENT_METHODS.contains(paymentMethod)) {
            errors.put("paymentMethod", "Select Cash on Delivery or Simulated Online Payment.");
        }
        if (!errors.isEmpty()) {
            ResponseUtil.sendValidationErrors(response, errors);
            return;
        }

        try {
            Order order = orderDAO.placeOrderTransaction(
                auth.userId,
                deliveryName,
                deliveryPhone,
                deliveryAddress,
                deliveryNotes,
                paymentMethod
            );

            String message = "SIMULATED_ONLINE".equals(paymentMethod)
                ? "Order " + order.getOrderCode() + " placed! (Simulated online payment recorded for demonstration purposes — no real charge occurred.)"
                : "Order " + order.getOrderCode() + " placed successfully! Pay Cash on Delivery.";

            ResponseUtil.sendSuccessWithData(
                response,
                HttpServletResponse.SC_CREATED,
                message,
                "order",
                order.toJson()
            );
        } catch (OrderDAO.OrderValidationException e) {
            ResponseUtil.sendError(response, HttpServletResponse.SC_CONFLICT, e.getMessage());
        } catch (SQLException e) {
            getServletContext().log("[OrderServlet] POST transaction failed", e);
            ResponseUtil.sendError(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Order could not be placed. Transaction was rolled back safely.");
        }
    }

    @Override
    protected void doPut(HttpServletRequest request, HttpServletResponse response) throws IOException {
        SessionInfo auth = getSessionInfo(request, response);
        if (auth == null) return;

        Map<String, String> fields = ResponseUtil.readRequestFields(request);
        String token = extractPathToken(request.getPathInfo());
        if (token == null) {
            token = fields.get("orderId");
        }
        if (token == null || token.isBlank()) {
            ResponseUtil.sendError(response, HttpServletResponse.SC_BAD_REQUEST, "Order ID is required.");
            return;
        }

        String newStatus = Order.normalizeStatus(fields.get("status"));
        if (newStatus.isEmpty()) {
            ResponseUtil.sendError(
                response,
                HttpServletResponse.SC_BAD_REQUEST,
                "Invalid order status. Allowed: Pending, Confirmed, Preparing, Out for Delivery, Delivered, Cancelled."
            );
            return;
        }

        try {
            Order order = findOrderByToken(token);
            if (order == null) {
                ResponseUtil.sendError(response, HttpServletResponse.SC_NOT_FOUND, "Order not found.");
                return;
            }

            if (!auth.isAdmin) {
                // Customers may only cancel their own Pending or Confirmed orders
                if (order.getUserId() != auth.userId) {
                    ResponseUtil.sendError(response, HttpServletResponse.SC_FORBIDDEN, "You cannot modify another customer's order.");
                    return;
                }
                if (!"CANCELLED".equals(newStatus)) {
                    ResponseUtil.sendError(response, HttpServletResponse.SC_FORBIDDEN, "Only administrators can update order progress.");
                    return;
                }
                if (!"PENDING".equals(order.getStatus()) && !"CONFIRMED".equals(order.getStatus())) {
                    ResponseUtil.sendError(response, HttpServletResponse.SC_CONFLICT, "Only Pending or Confirmed orders can be cancelled.");
                    return;
                }
            }

            orderDAO.updateStatus(order.getId(), newStatus);
            Order updated = orderDAO.findById(order.getId());
            ResponseUtil.sendSuccessWithData(
                response,
                HttpServletResponse.SC_OK,
                "Order " + updated.getOrderCode() + " status updated to " + newStatus.replace('_', ' ') + ".",
                "order",
                updated.toJson()
            );
        } catch (SQLException e) {
            getServletContext().log("[OrderServlet] PUT failed", e);
            ResponseUtil.sendError(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Unable to update order status.");
        }
    }

    private Order findOrderByToken(String token) throws SQLException {
        if (token.startsWith("BD-")) {
            return orderDAO.findByOrderCode(token);
        }
        try {
            return orderDAO.findById(Long.parseLong(token));
        } catch (NumberFormatException e) {
            return orderDAO.findByOrderCode(token);
        }
    }

    private String extractPathToken(String pathInfo) {
        if (pathInfo == null || pathInfo.equals("/") || pathInfo.isBlank()) return null;
        String clean = pathInfo.startsWith("/") ? pathInfo.substring(1) : pathInfo;
        return clean.split("/")[0];
    }

    private SessionInfo getSessionInfo(HttpServletRequest request, HttpServletResponse response) throws IOException {
        HttpSession session = request.getSession(false);
        Object userIdObj = session != null ? session.getAttribute(AppConfig.SESSION_USER_ID) : null;
        if (userIdObj == null) {
            ResponseUtil.sendError(response, HttpServletResponse.SC_UNAUTHORIZED, "Please log in to manage orders.");
            return null;
        }
        long userId = userIdObj instanceof Long l ? l : ((Number) userIdObj).longValue();
        String role = String.valueOf(session.getAttribute(AppConfig.SESSION_USER_ROLE));
        String userName = String.valueOf(session.getAttribute(AppConfig.SESSION_USER_NAME));
        return new SessionInfo(userId, userName, AppConfig.ROLE_ADMIN.equalsIgnoreCase(role));
    }

    private record SessionInfo(long userId, String userName, boolean isAdmin) {}
}
