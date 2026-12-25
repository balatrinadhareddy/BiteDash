package com.foodorder.dao;

import com.foodorder.config.DatabaseConnection;
import com.foodorder.model.Cart;
import com.foodorder.model.CartItem;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

/**
 * Data Access Object (DAO) for the normalized `cart` & `cart_items` tables.
 * Always joins `food_items` and `restaurants` so prices & availability are
 * authoritative from MySQL. Uses PreparedStatement for every query.
 */
public class CartDAO {

    public static final int MAX_QUANTITY_PER_ITEM = 25;

    private static final String SQL_FIND_CART_ID =
        "SELECT id FROM cart WHERE user_id = ? LIMIT 1";

    private static final String SQL_CREATE_CART =
        "INSERT INTO cart (user_id) VALUES (?)";

    private static final String SQL_GET_CART =
        "SELECT ci.id, c.user_id, ci.food_id, ci.quantity, "
        + "f.restaurant_id, r.name AS restaurant_name, r.is_open AS restaurant_open, "
        + "f.name AS food_name, f.category, f.image_url, f.is_veg, f.is_available, f.price "
        + "FROM cart c "
        + "INNER JOIN cart_items ci ON ci.cart_id = c.id "
        + "INNER JOIN food_items f ON ci.food_id = f.id "
        + "INNER JOIN restaurants r ON f.restaurant_id = r.id "
        + "WHERE c.user_id = ? "
        + "ORDER BY r.name ASC, ci.created_at ASC";

    private static final String SQL_GET_ITEM_QTY =
        "SELECT ci.quantity FROM cart_items ci "
        + "INNER JOIN cart c ON ci.cart_id = c.id "
        + "WHERE c.user_id = ? AND ci.food_id = ? LIMIT 1";

    private static final String SQL_ADD_OR_INCREMENT =
        "INSERT INTO cart_items (cart_id, food_id, quantity) VALUES (?, ?, ?) "
        + "ON DUPLICATE KEY UPDATE quantity = LEAST(quantity + VALUES(quantity), ?)";

    private static final String SQL_UPDATE_QUANTITY =
        "UPDATE cart_items ci "
        + "INNER JOIN cart c ON ci.cart_id = c.id "
        + "SET ci.quantity = ? "
        + "WHERE c.user_id = ? AND ci.food_id = ?";

    private static final String SQL_REMOVE_ITEM =
        "DELETE ci FROM cart_items ci "
        + "INNER JOIN cart c ON ci.cart_id = c.id "
        + "WHERE c.user_id = ? AND ci.food_id = ?";

    private static final String SQL_CLEAR_CART =
        "DELETE ci FROM cart_items ci "
        + "INNER JOIN cart c ON ci.cart_id = c.id "
        + "WHERE c.user_id = ?";

    private static final String SQL_COUNT_ITEMS =
        "SELECT COALESCE(SUM(ci.quantity), 0) AS total_qty "
        + "FROM cart c "
        + "INNER JOIN cart_items ci ON ci.cart_id = c.id "
        + "WHERE c.user_id = ?";

    /**
     * Retrieves existing cart ID for user or creates one inside the active connection.
     */
    private long getOrCreateCartId(Connection conn, long userId) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(SQL_FIND_CART_ID)) {
            ps.setLong(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) return rs.getLong("id");
            }
        }

        try (PreparedStatement ps = conn.prepareStatement(SQL_CREATE_CART, Statement.RETURN_GENERATED_KEYS)) {
            ps.setLong(1, userId);
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) return keys.getLong(1);
            }
        }

        // Fallback lookup in case of concurrent cart creation
        try (PreparedStatement ps = conn.prepareStatement(SQL_FIND_CART_ID)) {
            ps.setLong(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) return rs.getLong("id");
            }
        }
        throw new SQLException("Unable to locate or create cart for user ID " + userId);
    }

    public Cart getCartByUserId(long userId) throws SQLException {
        List<CartItem> items = new ArrayList<>();
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(SQL_GET_CART)) {
            ps.setLong(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    items.add(mapRow(rs));
                }
            }
        }
        return new Cart(items);
    }

    public int getItemCount(long userId) throws SQLException {
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(SQL_COUNT_ITEMS)) {
            ps.setLong(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getInt("total_qty") : 0;
            }
        }
    }

    public int getCurrentQuantity(long userId, long foodId) throws SQLException {
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(SQL_GET_ITEM_QTY)) {
            ps.setLong(1, userId);
            ps.setLong(2, foodId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getInt("quantity") : 0;
            }
        }
    }

    public void addItem(long userId, long foodId, int quantityToAdd) throws SQLException {
        int safeQty = Math.max(1, Math.min(quantityToAdd, MAX_QUANTITY_PER_ITEM));
        Connection conn = null;
        try {
            conn = DatabaseConnection.getConnection();
            conn.setAutoCommit(false);

            long cartId = getOrCreateCartId(conn, userId);
            try (PreparedStatement ps = conn.prepareStatement(SQL_ADD_OR_INCREMENT)) {
                ps.setLong(1, cartId);
                ps.setLong(2, foodId);
                ps.setInt(3, safeQty);
                ps.setInt(4, MAX_QUANTITY_PER_ITEM);
                ps.executeUpdate();
            }

            conn.commit();
        } catch (SQLException e) {
            DatabaseConnection.rollbackQuietly(conn);
            throw e;
        } finally {
            if (conn != null) {
                try {
                    conn.setAutoCommit(true);
                    conn.close();
                } catch (SQLException ignored) {}
            }
        }
    }

    public boolean setQuantity(long userId, long foodId, int newQuantity) throws SQLException {
        if (newQuantity <= 0) {
            return removeItem(userId, foodId);
        }
        int clamped = Math.min(newQuantity, MAX_QUANTITY_PER_ITEM);
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(SQL_UPDATE_QUANTITY)) {
            ps.setInt(1, clamped);
            ps.setLong(2, userId);
            ps.setLong(3, foodId);
            return ps.executeUpdate() > 0;
        }
    }

    public boolean removeItem(long userId, long foodId) throws SQLException {
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(SQL_REMOVE_ITEM)) {
            ps.setLong(1, userId);
            ps.setLong(2, foodId);
            return ps.executeUpdate() > 0;
        }
    }

    public void clearCart(long userId) throws SQLException {
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(SQL_CLEAR_CART)) {
            ps.setLong(1, userId);
            ps.executeUpdate();
        }
    }

    private CartItem mapRow(ResultSet rs) throws SQLException {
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
        item.setImage(rs.getString("image_url"));
        item.setVeg(rs.getBoolean("is_veg"));
        item.setAvailable(rs.getBoolean("is_available"));
        item.setUnitPrice(rs.getBigDecimal("price"));
        return item;
    }
}
