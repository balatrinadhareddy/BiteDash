package com.foodorder.controller.cart;

import com.foodorder.config.AppConfig;
import com.foodorder.dao.CartDAO;
import com.foodorder.dao.FoodDAO;
import com.foodorder.model.Cart;
import com.foodorder.model.Food;
import com.foodorder.util.ResponseUtil;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;

/**
 * Persistent Shopping Cart Servlet (requires authenticated HttpSession):
 *   GET    /api/cart             -> fetch full cart with server-calculated subtotal, delivery, tax, total
 *   GET    /api/cart/count       -> fetch total item count for navbar badge
 *   POST   /api/cart             -> add food item { foodId, quantity? } (validates availability)
 *   PUT    /api/cart/{foodId}    -> update quantity { quantity } OR { delta } (<= 0 removes item)
 *   DELETE /api/cart/{foodId}    -> remove single food item
 *   DELETE /api/cart             -> clear entire cart
 */
@WebServlet("/api/cart/*")
public class CartServlet extends HttpServlet {

    private final CartDAO cartDAO = new CartDAO();
    private final FoodDAO foodDAO = new FoodDAO();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        Long userId = getAuthenticatedUserId(request, response);
        if (userId == null) return;

        try {
            if ("/count".equalsIgnoreCase(request.getPathInfo())) {
                int count = cartDAO.getItemCount(userId);
                ResponseUtil.sendSuccessWithData(response, HttpServletResponse.SC_OK, "Cart count fetched.", "itemCount", String.valueOf(count));
                return;
            }
            Cart cart = cartDAO.getCartByUserId(userId);
            ResponseUtil.sendSuccessWithData(response, HttpServletResponse.SC_OK, "Cart loaded.", "cart", cart.toJson());
        } catch (SQLException e) {
            getServletContext().log("[CartServlet] GET failed", e);
            ResponseUtil.sendError(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Unable to load your cart.");
        }
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        Long userId = getAuthenticatedUserId(request, response);
        if (userId == null) return;

        Map<String, String> fields = ResponseUtil.readRequestFields(request);
        Long foodId = parseLong(fields.get("foodId"));
        if (foodId == null || foodId <= 0) {
            ResponseUtil.sendError(response, HttpServletResponse.SC_BAD_REQUEST, "Valid foodId is required.");
            return;
        }

        int quantity = parseInt(fields.get("quantity"), 1);
        if (quantity < 1 || quantity > CartDAO.MAX_QUANTITY_PER_ITEM) {
            ResponseUtil.sendError(
                response,
                HttpServletResponse.SC_BAD_REQUEST,
                "Quantity must be between 1 and " + CartDAO.MAX_QUANTITY_PER_ITEM + "."
            );
            return;
        }

        try {
            // Authoritative server-side availability check
            Food food = foodDAO.findById(foodId);
            if (food == null) {
                ResponseUtil.sendError(response, HttpServletResponse.SC_NOT_FOUND, "Selected food item does not exist.");
                return;
            }
            if (!food.isRestaurantOpen()) {
                ResponseUtil.sendError(
                    response,
                    HttpServletResponse.SC_CONFLICT,
                    food.getRestaurantName() + " is currently closed and not accepting orders."
                );
                return;
            }
            if (!food.isAvailable()) {
                ResponseUtil.sendError(
                    response,
                    HttpServletResponse.SC_CONFLICT,
                    "Sorry, " + food.getName() + " is currently sold out."
                );
                return;
            }

            cartDAO.addItem(userId, foodId, quantity);
            Cart updated = cartDAO.getCartByUserId(userId);
            ResponseUtil.sendSuccessWithData(
                response,
                HttpServletResponse.SC_OK,
                food.getName() + " added to your cart.",
                "cart",
                updated.toJson()
            );
        } catch (SQLException e) {
            getServletContext().log("[CartServlet] POST failed", e);
            ResponseUtil.sendError(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Unable to add item to cart.");
        }
    }

    @Override
    protected void doPut(HttpServletRequest request, HttpServletResponse response) throws IOException {
        Long userId = getAuthenticatedUserId(request, response);
        if (userId == null) return;

        Map<String, String> fields = ResponseUtil.readRequestFields(request);
        Long foodId = extractIdFromPath(request.getPathInfo());
        if (foodId == null) {
            foodId = parseLong(fields.get("foodId"));
        }
        if (foodId == null || foodId <= 0) {
            ResponseUtil.sendError(response, HttpServletResponse.SC_BAD_REQUEST, "Valid foodId is required.");
            return;
        }

        try {
            int currentQty = cartDAO.getCurrentQuantity(userId, foodId);
            int targetQty;

            if (fields.containsKey("delta")) {
                int delta = parseInt(fields.get("delta"), 0);
                targetQty = currentQty + delta;
            } else if (fields.containsKey("quantity")) {
                targetQty = parseInt(fields.get("quantity"), 0);
            } else {
                ResponseUtil.sendError(response, HttpServletResponse.SC_BAD_REQUEST, "Provide quantity or delta.");
                return;
            }

            if (targetQty > CartDAO.MAX_QUANTITY_PER_ITEM) {
                ResponseUtil.sendError(
                    response,
                    HttpServletResponse.SC_BAD_REQUEST,
                    "Maximum " + CartDAO.MAX_QUANTITY_PER_ITEM + " units allowed per item."
                );
                return;
            }

            // If increasing quantity, verify item is still available
            if (targetQty > currentQty) {
                Food food = foodDAO.findById(foodId);
                if (food == null || !food.isAvailable() || !food.isRestaurantOpen()) {
                    ResponseUtil.sendError(
                        response,
                        HttpServletResponse.SC_CONFLICT,
                        "This item is currently unavailable and cannot be increased."
                    );
                    return;
                }
            }

            cartDAO.setQuantity(userId, foodId, targetQty);
            Cart updated = cartDAO.getCartByUserId(userId);
            String msg = targetQty <= 0 ? "Item removed from cart." : "Cart quantity updated.";
            ResponseUtil.sendSuccessWithData(response, HttpServletResponse.SC_OK, msg, "cart", updated.toJson());
        } catch (SQLException e) {
            getServletContext().log("[CartServlet] PUT failed", e);
            ResponseUtil.sendError(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Unable to update cart.");
        }
    }

    @Override
    protected void doDelete(HttpServletRequest request, HttpServletResponse response) throws IOException {
        Long userId = getAuthenticatedUserId(request, response);
        if (userId == null) return;

        Long foodId = extractIdFromPath(request.getPathInfo());
        if (foodId == null) {
            foodId = parseLong(request.getParameter("foodId"));
        }

        try {
            if (foodId != null && foodId > 0) {
                cartDAO.removeItem(userId, foodId);
                Cart updated = cartDAO.getCartByUserId(userId);
                ResponseUtil.sendSuccessWithData(response, HttpServletResponse.SC_OK, "Item removed from cart.", "cart", updated.toJson());
                return;
            }

            cartDAO.clearCart(userId);
            Cart empty = cartDAO.getCartByUserId(userId);
            ResponseUtil.sendSuccessWithData(response, HttpServletResponse.SC_OK, "Cart cleared.", "cart", empty.toJson());
        } catch (SQLException e) {
            getServletContext().log("[CartServlet] DELETE failed", e);
            ResponseUtil.sendError(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Unable to remove item from cart.");
        }
    }

    private Long getAuthenticatedUserId(HttpServletRequest request, HttpServletResponse response) throws IOException {
        HttpSession session = request.getSession(false);
        Object userIdObj = session != null ? session.getAttribute(AppConfig.SESSION_USER_ID) : null;
        if (userIdObj instanceof Long id) {
            return id;
        }
        if (userIdObj instanceof Number num) {
            return num.longValue();
        }
        ResponseUtil.sendError(
            response,
            HttpServletResponse.SC_UNAUTHORIZED,
            "Please log in to manage your shopping cart."
        );
        return null;
    }

    private Long extractIdFromPath(String pathInfo) {
        if (pathInfo == null || pathInfo.equals("/") || pathInfo.isBlank()) return null;
        String clean = pathInfo.startsWith("/") ? pathInfo.substring(1) : pathInfo;
        return parseLong(clean.split("/")[0]);
    }

    private Long parseLong(String val) {
        if (val == null || val.isBlank()) return null;
        try {
            return Long.parseLong(val.trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private int parseInt(String val, int fallback) {
        if (val == null || val.isBlank()) return fallback;
        try {
            return Integer.parseInt(val.trim());
        } catch (NumberFormatException e) {
            return fallback;
        }
    }
}
