package com.foodorder.controller.admin;

import com.foodorder.config.AppConfig;
import com.foodorder.config.DBConnection;
import com.foodorder.dao.OrderDAO;
import com.foodorder.model.Order;
import com.foodorder.util.JsonUtil;
import com.foodorder.util.ResponseUtil;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Admin Dashboard Analytics Servlet (strictly ADMIN role required):
 *   GET /api/admin/dashboard
 *
 * Computes real-time KPI aggregates directly from MySQL:
 *   - totalCustomers (role = 'CUSTOMER')
 *   - totalRestaurants (and openRestaurants)
 *   - totalFoods (and availableFoods)
 *   - totalOrders (and status breakdown across all 6 statuses)
 *   - totalRevenue (strictly SUM of total_amount for COMPLETED / DELIVERED orders)
 *   - dailyStats (last 7 days orders & revenue for chart visualization)
 *   - recentOrders (latest 6 orders)
 */
@WebServlet("/api/admin/dashboard")
public class AdminDashboardServlet extends HttpServlet {

    private static final DateTimeFormatter LABEL_FMT = DateTimeFormatter.ofPattern("dd MMM");
    private final OrderDAO orderDAO = new OrderDAO();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        if (!isAuthorizedAdmin(request, response)) return;

        try (Connection conn = DBConnection.getConnection()) {
            long totalCustomers = queryLong(conn, "SELECT COUNT(*) FROM users WHERE role = 'CUSTOMER'");
            long totalRestaurants = queryLong(conn, "SELECT COUNT(*) FROM restaurants");
            long openRestaurants = queryLong(conn, "SELECT COUNT(*) FROM restaurants WHERE is_open = 1");
            long totalFoods = queryLong(conn, "SELECT COUNT(*) FROM food_items");
            long availableFoods = queryLong(conn, "SELECT COUNT(*) FROM food_items WHERE is_available = 1");
            long totalOrders = queryLong(conn, "SELECT COUNT(*) FROM orders");
            BigDecimal totalRevenue = queryDecimal(
                conn,
                "SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE status = 'DELIVERED'"
            );

            // Breakdown across all 6 order statuses
            Map<String, Long> statusCounts = new LinkedHashMap<>();
            statusCounts.put("PENDING", 0L);
            statusCounts.put("CONFIRMED", 0L);
            statusCounts.put("PREPARING", 0L);
            statusCounts.put("OUT_FOR_DELIVERY", 0L);
            statusCounts.put("DELIVERED", 0L);
            statusCounts.put("CANCELLED", 0L);

            try (PreparedStatement ps = conn.prepareStatement("SELECT status, COUNT(*) AS cnt FROM orders GROUP BY status");
                 ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    String status = rs.getString("status");
                    statusCounts.put(status, rs.getLong("cnt"));
                }
            }

            // Last 7 days daily orders & completed revenue
            Map<LocalDate, long[]> dailyOrdersMap = new LinkedHashMap<>();
            Map<LocalDate, BigDecimal> dailyRevenueMap = new LinkedHashMap<>();
            LocalDate today = LocalDate.now();
            for (int i = 6; i >= 0; i--) {
                LocalDate day = today.minusDays(i);
                dailyOrdersMap.put(day, new long[]{0L});
                dailyRevenueMap.put(day, BigDecimal.ZERO);
            }

            String dailySql =
                "SELECT DATE(created_at) AS order_day, COUNT(*) AS cnt, "
                + "COALESCE(SUM(CASE WHEN status = 'DELIVERED' THEN total_amount ELSE 0 END), 0) AS rev "
                + "FROM orders "
                + "WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) "
                + "GROUP BY DATE(created_at)";

            try (PreparedStatement ps = conn.prepareStatement(dailySql);
                 ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    LocalDate d = rs.getDate("order_day").toLocalDate();
                    if (dailyOrdersMap.containsKey(d)) {
                        dailyOrdersMap.get(d)[0] = rs.getLong("cnt");
                        dailyRevenueMap.put(d, rs.getBigDecimal("rev"));
                    }
                }
            }

            // Build statusCounts JSON
            StringBuilder statusJson = new StringBuilder("{");
            boolean first = true;
            for (Map.Entry<String, Long> e : statusCounts.entrySet()) {
                if (!first) statusJson.append(',');
                first = false;
                statusJson.append(JsonUtil.quote(e.getKey())).append(':').append(e.getValue());
            }
            statusJson.append('}');

            // Build dailyStats JSON
            StringBuilder dailyJson = new StringBuilder("[");
            first = true;
            for (LocalDate day : dailyOrdersMap.keySet()) {
                if (!first) dailyJson.append(',');
                first = false;
                dailyJson.append('{')
                    .append("\"date\":").append(JsonUtil.quote(day.toString()))
                    .append(",\"label\":").append(JsonUtil.quote(day.format(LABEL_FMT)))
                    .append(",\"orders\":").append(dailyOrdersMap.get(day)[0])
                    .append(",\"revenue\":").append(dailyRevenueMap.get(day).toPlainString())
                    .append('}');
            }
            dailyJson.append(']');

            // Recent orders (latest 6)
            List<Order> allOrders = orderDAO.findAll(null);
            StringBuilder recentJson = new StringBuilder("[");
            int limit = Math.min(allOrders.size(), 6);
            for (int i = 0; i < limit; i++) {
                if (i > 0) recentJson.append(',');
                recentJson.append(allOrders.get(i).toJson());
            }
            recentJson.append(']');

            String payload = "{"
                + "\"totalCustomers\":" + totalCustomers
                + ",\"totalRestaurants\":" + totalRestaurants
                + ",\"openRestaurants\":" + openRestaurants
                + ",\"totalFoods\":" + totalFoods
                + ",\"availableFoods\":" + availableFoods
                + ",\"totalOrders\":" + totalOrders
                + ",\"totalRevenue\":" + totalRevenue.toPlainString()
                + ",\"statusCounts\":" + statusJson
                + ",\"dailyStats\":" + dailyJson
                + ",\"recentOrders\":" + recentJson
                + "}";

            ResponseUtil.sendSuccessWithData(response, HttpServletResponse.SC_OK, "Dashboard analytics loaded.", "dashboard", payload);
        } catch (SQLException e) {
            getServletContext().log("[AdminDashboardServlet] Database error", e);
            ResponseUtil.sendError(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Unable to load dashboard analytics.");
        }
    }

    private long queryLong(Connection conn, String sql) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getLong(1) : 0L;
        }
    }

    private BigDecimal queryDecimal(Connection conn, String sql) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            return rs.next() && rs.getBigDecimal(1) != null ? rs.getBigDecimal(1) : BigDecimal.ZERO;
        }
    }

    private boolean isAuthorizedAdmin(HttpServletRequest request, HttpServletResponse response) throws IOException {
        HttpSession session = request.getSession(false);
        if (session == null || session.getAttribute(AppConfig.SESSION_USER_ID) == null) {
            ResponseUtil.sendError(response, HttpServletResponse.SC_UNAUTHORIZED, "Administrator authentication required.");
            return false;
        }
        String role = String.valueOf(session.getAttribute(AppConfig.SESSION_USER_ROLE));
        if (!AppConfig.ROLE_ADMIN.equalsIgnoreCase(role)) {
            ResponseUtil.sendError(response, HttpServletResponse.SC_FORBIDDEN, "Access denied. Admin privileges required.");
            return false;
        }
        return true;
    }
}
