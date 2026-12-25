package com.foodorder.controller.admin;

import com.foodorder.config.AppConfig;
import com.foodorder.dao.UserDAO;
import com.foodorder.util.ResponseUtil;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;

/**
 * Admin Customer Management Servlet (strictly ADMIN role required):
 *   GET /api/admin/customers?q=&role=     -> list users with order count & delivered spend
 *   PUT /api/admin/customers/{id}         -> activate/deactivate account { "active": true|false }
 */
@WebServlet("/api/admin/customers/*")
public class AdminCustomerServlet extends HttpServlet {

    private final UserDAO userDAO = new UserDAO();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        if (!isAuthorizedAdmin(request, response)) return;

        String search = request.getParameter("q");
        String role = request.getParameter("role");

        try {
            List<UserDAO.CustomerSummary> users = userDAO.findUsersWithStats(search, role);
            StringBuilder json = new StringBuilder("[");
            for (int i = 0; i < users.size(); i++) {
                if (i > 0) json.append(',');
                json.append(users.get(i).toJson());
            }
            json.append(']');
            ResponseUtil.sendSuccessWithData(response, HttpServletResponse.SC_OK, "Customers loaded.", "customers", json.toString());
        } catch (SQLException e) {
            getServletContext().log("[AdminCustomerServlet] GET failed", e);
            ResponseUtil.sendError(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Unable to load customers.");
        }
    }

    @Override
    protected void doPut(HttpServletRequest request, HttpServletResponse response) throws IOException {
        Long adminId = getAuthorizedAdminId(request, response);
        if (adminId == null) return;

        Long targetId = extractId(request.getPathInfo());
        Map<String, String> fields = ResponseUtil.readRequestFields(request);
        if (targetId == null && fields.containsKey("id")) {
            try { targetId = Long.parseLong(fields.get("id").trim()); } catch (NumberFormatException ignored) {}
        }
        if (targetId == null || targetId <= 0) {
            ResponseUtil.sendError(response, HttpServletResponse.SC_BAD_REQUEST, "Valid customer ID is required.");
            return;
        }
        if (targetId.equals(adminId)) {
            ResponseUtil.sendError(response, HttpServletResponse.SC_CONFLICT, "You cannot deactivate your own admin account.");
            return;
        }
        if (!fields.containsKey("active")) {
            ResponseUtil.sendError(response, HttpServletResponse.SC_BAD_REQUEST, "Field 'active' (true/false) is required.");
            return;
        }

        boolean active = Boolean.parseBoolean(fields.get("active"));
        try {
            if (!userDAO.updateActiveStatus(targetId, active)) {
                ResponseUtil.sendError(response, HttpServletResponse.SC_NOT_FOUND, "User not found.");
                return;
            }
            ResponseUtil.sendSuccess(
                response,
                HttpServletResponse.SC_OK,
                "Account marked as " + (active ? "Active" : "Inactive") + "."
            );
        } catch (SQLException e) {
            getServletContext().log("[AdminCustomerServlet] PUT failed", e);
            ResponseUtil.sendError(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Unable to update account status.");
        }
    }

    private boolean isAuthorizedAdmin(HttpServletRequest request, HttpServletResponse response) throws IOException {
        return getAuthorizedAdminId(request, response) != null;
    }

    private Long getAuthorizedAdminId(HttpServletRequest request, HttpServletResponse response) throws IOException {
        HttpSession session = request.getSession(false);
        Object userIdObj = session != null ? session.getAttribute(AppConfig.SESSION_USER_ID) : null;
        if (userIdObj == null) {
            ResponseUtil.sendError(response, HttpServletResponse.SC_UNAUTHORIZED, "Administrator authentication required.");
            return null;
        }
        String role = String.valueOf(session.getAttribute(AppConfig.SESSION_USER_ROLE));
        if (!AppConfig.ROLE_ADMIN.equalsIgnoreCase(role)) {
            ResponseUtil.sendError(response, HttpServletResponse.SC_FORBIDDEN, "Access denied. Admin privileges required.");
            return null;
        }
        return userIdObj instanceof Long l ? l : ((Number) userIdObj).longValue();
    }

    private Long extractId(String pathInfo) {
        if (pathInfo == null || pathInfo.equals("/") || pathInfo.isBlank()) return null;
        String clean = pathInfo.startsWith("/") ? pathInfo.substring(1) : pathInfo;
        try {
            return Long.parseLong(clean.split("/")[0]);
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
