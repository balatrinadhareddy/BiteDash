package com.foodorder.dao;

import com.foodorder.config.DBConnection;
import com.foodorder.model.Cart;
import com.foodorder.model.CartItem;
import com.foodorder.model.Order;
import com.foodorder.model.OrderItem;
import java.security.SecureRandom;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Types;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Data Access Object (DAO) for Orders (`orders` and `order_items`).
 *
 * Uses explicit MySQL transactions (autoCommit = false, commit/rollback) when
 * placing orders so order headers, snapshotted line items, and cart clearing
 * succeed or fail atomically. Every query uses PreparedStatement.
 */
public class OrderDAO {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.BASIC_ISO_DATE;

    private static final String SQL_LOCK_CART_ITEMS =
        "SELECT ci.id, c.user_id, ci.food_id, ci.quantity, "
        + "f.restaurant_id, r.name AS restaurant_name, r.image_url AS restaurant_image, r.is_open AS restaurant_open, "
        + "f.name AS food_name, f.category, f.image_url AS food_image, f.is_veg, f.is_available, f.price "
        + "FROM cart c "
        + "INNER JOIN cart_items ci ON ci.cart_id = c.id "
        + "INNER JOIN food_items f ON ci.food_id = f.id "
        + "INNER JOIN restaurants r ON f.restaurant_id = r.id "
        + "WHERE c.user_id = ? "
        + "FOR UPDATE";

    private static final String SQL_INSERT_ORDER =
        "INSERT INTO orders ("
        + "order_code, user_id, restaurant_id, restaurant_name, restaurant_image, "
        + "delivery_name, delivery_phone, delivery_address, delivery_notes, "
        + "payment_method, payment_status, status, "
        + "subtotal, packaging_fee, delivery_fee, tax_amount, total_amount"
        + ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

    private static final String SQL_INSERT_ORDER_ITEM =
        "INSERT INTO order_items ("
        + "order_id, food_id, restaurant_name, food_name, food_image, is_veg, unit_price, quantity, line_total"
        + ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";

    private static final String SQL_CLEAR_CART =
        "DELETE ci FROM cart_items ci "
        + "INNER JOIN cart c ON ci.cart_id = c.id "
        + "WHERE c.user_id = ?";

    private static final String BASE_SELECT_ORDER =
        "SELECT o.id, o.order_code, o.user_id, u.full_name AS user_name, u.email AS user_email, "
        + "o.restaurant_id, o.restaurant_name, o.restaurant_image, "
        + "o.delivery_name, o.delivery_phone, o.delivery_address, o.delivery_notes, "
        + "o.payment_method, o.payment_status, o.status, "
        + "o.subtotal, o.packaging_fee, o.delivery_fee, o.tax_amount, o.total_amount, "
        + "o.created_at, o.updated_at "
        + "FROM orders o "
        + "INNER JOIN users u ON o.user_id = u.id";

    private static final String SQL_SELECT_ORDER_ITEMS =
        "SELECT id, order_id, food_id, restaurant_name, food_name, food_image, is_veg, unit_price, quantity, line_total "
        + "FROM order_items WHERE order_id = ? ORDER BY id ASC";

    private static final String SQL_UPDATE_STATUS =
        "UPDATE orders SET status = ? WHERE id = ?";

    /**
     * Generates a unique human-readable order code, e.g. BD-20261224-849217.
     */
    public static String generateOrderCode() {
        String datePart = LocalDate.now().format(DATE_FMT);
        int randPart = 100000 + RANDOM.nextInt(900000);
        return "BD-" + datePart + "-" + randPart;
    }

    /**
     * Atomically places an order using a MySQL transaction:
     *   1. Reads & locks the user's cart items joined with live `foods` prices & availability.
     *   2. Validates non-empty cart, positive quantities, food availability & restaurant open status.
     *   3. Computes subtotal, packaging fee, delivery charge, GST & final total server-side.
     *   4. Inserts `orders` row + batch-inserts `order_items` snapshots.
     *   5. Clears `cart_items` for the user.
     *   6. Commits transaction (rolls back completely on any error).
     */
    public Order placeOrderTransaction(long userId, String deliveryName, String deliveryPhone,
                                       String deliveryAddress, String deliveryNotes, String paymentMethod)
            throws SQLException, OrderValidationException {
        Connection conn = null;
        try {
            conn = DBConnection.getConnection();
            conn.setAutoCommit(false); // BEGIN TRANSACTION

            // 1. Read authoritative cart items & prices from DB
            List<CartItem> cartItems = new ArrayList<>();
            String firstRestImage = "assets/images/foods/biryani.jpg";
            Set<String> restaurantNames = new LinkedHashSet<>();

            try (PreparedStatement ps = conn.prepareStatement(SQL_LOCK_CART_ITEMS)) {
                ps.setLong(1, userId);
                try (ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) {
                        CartItem item = new CartItem();
                        item.setId(rs.getLong("id"));
                        item.setUserId(rs.getLong("user_id"));
                        item.setFoodId(rs.getLong("food_id"));
                        item.setQuantity(rs.getInt("quantity"));
                        item.setRestaurantId(rs.getLong("restaurant_id"));
                        item.setRestaurantName(rs.getString("restaurant_name"));
                        item.setRestaurantOpen(rs.getBoolean("restaurant_open"));
                        item.setName(rs.getString("food_name"));
                        item.setCategory(rs.getString("category"));
                        item.setImage(rs.getString("food_image"));
                        item.setVeg(rs.getBoolean("is_veg"));
                        item.setAvailable(rs.getBoolean("is_available"));
                        item.setUnitPrice(rs.getBigDecimal("price"));

                        if (cartItems.isEmpty()) {
                            firstRestImage = rs.getString("restaurant_image");
                        }
                        restaurantNames.add(item.getRestaurantName());
                        cartItems.add(item);
                    }
                }
            }

            if (cartItems.isEmpty()) {
                throw new OrderValidationException("Your cart is empty. Add items before placing an order.");
            }

            // 2. Validate availability, open status & quantity bounds on server
            for (CartItem item : cartItems) {
                if (!item.isRestaurantOpen()) {
                    throw new OrderValidationException(
                        item.getRestaurantName() + " is currently closed. Please remove its items to continue."
                    );
                }
                if (!item.isAvailable()) {
                    throw new OrderValidationException(
                        item.getName() + " is currently sold out. Please remove it from your cart."
                    );
                }
                if (item.getQuantity() < 1 || item.getQuantity() > CartDAO.MAX_QUANTITY_PER_ITEM) {
                    throw new OrderValidationException(
                        "Invalid quantity detected for " + item.getName() + "."
                    );
                }
            }

            // 3. Authoritative server-side bill calculation via Cart model
            Cart bill = new Cart(cartItems);
            String orderCode = generateOrderCode();
            Long firstRestId = cartItems.get(0).getRestaurantId();
            String firstName = restaurantNames.iterator().next();
            String displayRestName = restaurantNames.size() > 1
                ? firstName + " + " + (restaurantNames.size() - 1) + " more"
                : firstName;

            String paymentStatus = "SIMULATED_ONLINE".equalsIgnoreCase(paymentMethod)
                ? "SIMULATED_PAID"
                : "PENDING";
            String initialStatus = "PENDING";

            // 4. Insert order header
            long orderId;
            try (PreparedStatement ps = conn.prepareStatement(SQL_INSERT_ORDER, Statement.RETURN_GENERATED_KEYS)) {
                ps.setString(1, orderCode);
                ps.setLong(2, userId);
                if (firstRestId != null) ps.setLong(3, firstRestId);
                else ps.setNull(3, Types.BIGINT);
                ps.setString(4, displayRestName);
                ps.setString(5, firstRestImage != null ? firstRestImage : "assets/images/foods/biryani.jpg");
                ps.setString(6, deliveryName);
                ps.setString(7, deliveryPhone);
                ps.setString(8, deliveryAddress);
                ps.setString(9, deliveryNotes != null ? deliveryNotes : "");
                ps.setString(10, paymentMethod);
                ps.setString(11, paymentStatus);
                ps.setString(12, initialStatus);
                ps.setBigDecimal(13, bill.getSubtotal());
                ps.setBigDecimal(14, bill.getPackagingFee());
                ps.setBigDecimal(15, bill.getDeliveryFee());
                ps.setBigDecimal(16, bill.getTax());
                ps.setBigDecimal(17, bill.getTotal());

                if (ps.executeUpdate() == 0) {
                    throw new SQLException("Inserting order failed, no rows affected.");
                }
                try (ResultSet keys = ps.getGeneratedKeys()) {
                    if (!keys.next()) {
                        throw new SQLException("Failed to retrieve generated order ID.");
                    }
                    orderId = keys.getLong(1);
                }
            }

            // 5. Batch-insert order_items snapshots
            try (PreparedStatement ps = conn.prepareStatement(SQL_INSERT_ORDER_ITEM)) {
                for (CartItem item : cartItems) {
                    ps.setLong(1, orderId);
                    ps.setLong(2, item.getFoodId());
                    ps.setString(3, item.getRestaurantName());
                    ps.setString(4, item.getName());
                    ps.setString(5, item.getImage());
                    ps.setBoolean(6, item.isVeg());
                    ps.setBigDecimal(7, item.getUnitPrice());
                    ps.setInt(8, item.getQuantity());
                    ps.setBigDecimal(9, item.getLineTotal());
                    ps.addBatch();
                }
                ps.executeBatch();
            }

            // 6. Clear customer's persistent cart inside the SAME transaction
            try (PreparedStatement ps = conn.prepareStatement(SQL_CLEAR_CART)) {
                ps.setLong(1, userId);
                ps.executeUpdate();
            }

            conn.commit(); // COMMIT TRANSACTION

            return findById(orderId);
        } catch (SQLException | OrderValidationException ex) {
            if (conn != null) {
                try {
                    conn.rollback(); // ROLLBACK ON ANY FAILURE
                } catch (SQLException rbEx) {
                    ex.addSuppressed(rbEx);
                }
            }
            throw ex;
        } finally {
            if (conn != null) {
                try {
                    conn.setAutoCommit(true);
                    conn.close();
                } catch (SQLException ignored) {
                    // ignore close error
                }
            }
        }
    }

    public List<Order> findByUserId(long userId, String statusFilter) throws SQLException {
        StringBuilder sql = new StringBuilder(BASE_SELECT_ORDER).append(" WHERE o.user_id = ?");
        boolean hasStatus = statusFilter != null && !statusFilter.isBlank() && !"ALL".equalsIgnoreCase(statusFilter);
        if (hasStatus) {
            sql.append(" AND o.status = ?");
        }
        sql.append(" ORDER BY o.created_at DESC");

        List<Order> orders = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            ps.setLong(1, userId);
            if (hasStatus) ps.setString(2, statusFilter);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    orders.add(mapOrder(rs));
                }
            }
            for (Order order : orders) {
                order.setItems(loadOrderItems(conn, order.getId()));
            }
        }
        return orders;
    }

    public List<Order> findAll(String statusFilter) throws SQLException {
        StringBuilder sql = new StringBuilder(BASE_SELECT_ORDER);
        boolean hasStatus = statusFilter != null && !statusFilter.isBlank() && !"ALL".equalsIgnoreCase(statusFilter);
        if (hasStatus) {
            sql.append(" WHERE o.status = ?");
        }
        sql.append(" ORDER BY o.created_at DESC");

        List<Order> orders = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            if (hasStatus) ps.setString(1, statusFilter);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    orders.add(mapOrder(rs));
                }
            }
            for (Order order : orders) {
                order.setItems(loadOrderItems(conn, order.getId()));
            }
        }
        return orders;
    }

    public Order findById(long id) throws SQLException {
        String sql = BASE_SELECT_ORDER + " WHERE o.id = ? LIMIT 1";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) return null;
                Order order = mapOrder(rs);
                order.setItems(loadOrderItems(conn, order.getId()));
                return order;
            }
        }
    }

    public Order findByOrderCode(String orderCode) throws SQLException {
        String sql = BASE_SELECT_ORDER + " WHERE o.order_code = ? LIMIT 1";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, orderCode);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) return null;
                Order order = mapOrder(rs);
                order.setItems(loadOrderItems(conn, order.getId()));
                return order;
            }
        }
    }

    public boolean updateStatus(long orderId, String newStatus) throws SQLException {
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(SQL_UPDATE_STATUS)) {
            ps.setString(1, newStatus);
            ps.setLong(2, orderId);
            return ps.executeUpdate() > 0;
        }
    }

    private List<OrderItem> loadOrderItems(Connection conn, long orderId) throws SQLException {
        List<OrderItem> items = new ArrayList<>();
        try (PreparedStatement ps = conn.prepareStatement(SQL_SELECT_ORDER_ITEMS)) {
            ps.setLong(1, orderId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    OrderItem item = new OrderItem();
                    item.setId(rs.getLong("id"));
                    item.setOrderId(rs.getLong("order_id"));
                    long foodId = rs.getLong("food_id");
                    item.setFoodId(rs.wasNull() ? null : foodId);
                    item.setRestaurantName(rs.getString("restaurant_name"));
                    item.setFoodName(rs.getString("food_name"));
                    item.setFoodImage(rs.getString("food_image"));
                    item.setVeg(rs.getBoolean("is_veg"));
                    item.setUnitPrice(rs.getBigDecimal("unit_price"));
                    item.setQuantity(rs.getInt("quantity"));
                    item.setLineTotal(rs.getBigDecimal("line_total"));
                    items.add(item);
                }
            }
        }
        return items;
    }

    private Order mapOrder(ResultSet rs) throws SQLException {
        Order o = new Order();
        o.setId(rs.getLong("id"));
        o.setOrderCode(rs.getString("order_code"));
        o.setUserId(rs.getLong("user_id"));
        o.setUserName(rs.getString("user_name"));
        o.setUserEmail(rs.getString("user_email"));
        long restId = rs.getLong("restaurant_id");
        o.setRestaurantId(rs.wasNull() ? null : restId);
        o.setRestaurantName(rs.getString("restaurant_name"));
        o.setRestaurantImage(rs.getString("restaurant_image"));
        o.setDeliveryName(rs.getString("delivery_name"));
        o.setDeliveryPhone(rs.getString("delivery_phone"));
        o.setDeliveryAddress(rs.getString("delivery_address"));
        o.setDeliveryNotes(rs.getString("delivery_notes"));
        o.setPaymentMethod(rs.getString("payment_method"));
        o.setPaymentStatus(rs.getString("payment_status"));
        o.setStatus(rs.getString("status"));
        o.setSubtotal(rs.getBigDecimal("subtotal"));
        o.setPackagingFee(rs.getBigDecimal("packaging_fee"));
        o.setDeliveryFee(rs.getBigDecimal("delivery_fee"));
        o.setTaxAmount(rs.getBigDecimal("tax_amount"));
        o.setTotalAmount(rs.getBigDecimal("total_amount"));
        o.setCreatedAt(rs.getTimestamp("created_at"));
        o.setUpdatedAt(rs.getTimestamp("updated_at"));
        return o;
    }

    /**
     * Domain exception raised when transactional order validation fails (triggers rollback).
     */
    public static class OrderValidationException extends Exception {
        public OrderValidationException(String message) {
            super(message);
        }
    }
}
