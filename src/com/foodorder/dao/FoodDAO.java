package com.foodorder.dao;

import com.foodorder.config.DBConnection;
import com.foodorder.model.Food;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

/**
 * Data Access Object (DAO) for the `foods` table.
 * All queries strictly use PreparedStatement to prevent SQL injection.
 */
public class FoodDAO {

    private static final String BASE_SELECT =
        "SELECT f.id, f.restaurant_id, r.name AS restaurant_name, r.delivery_time, r.is_open AS restaurant_open, "
        + "f.name, f.category, f.description, f.price, f.is_veg, f.is_bestseller, f.is_available, "
        + "f.rating, f.image_url, f.created_at, f.updated_at "
        + "FROM food_items f "
        + "INNER JOIN restaurants r ON f.restaurant_id = r.id";

    public List<Food> findFoods(Long restaurantId, String search, String category,
                                boolean vegOnly, boolean availableOnly, boolean bestsellersOnly, String sortBy)
            throws SQLException {
        StringBuilder sql = new StringBuilder(BASE_SELECT).append(" WHERE 1=1");
        List<Object> params = new ArrayList<>();

        if (restaurantId != null && restaurantId > 0) {
            sql.append(" AND f.restaurant_id = ?");
            params.add(restaurantId);
        }
        if (vegOnly) {
            sql.append(" AND f.is_veg = 1");
        }
        if (availableOnly) {
            sql.append(" AND f.is_available = 1");
        }
        if (bestsellersOnly) {
            sql.append(" AND f.is_bestseller = 1");
        }
        if (category != null && !category.trim().isEmpty() && !"All".equalsIgnoreCase(category.trim())) {
            sql.append(" AND f.category LIKE ?");
            params.add("%" + category.trim() + "%");
        }
        if (search != null && !search.trim().isEmpty()) {
            String like = "%" + search.trim() + "%";
            sql.append(" AND (f.name LIKE ? OR f.category LIKE ? OR f.description LIKE ? OR r.name LIKE ?)");
            params.add(like);
            params.add(like);
            params.add(like);
            params.add(like);
        }

        // Strict whitelist for ORDER BY (prevents SQL injection)
        String orderClause = switch (sortBy != null ? sortBy : "default") {
            case "price_asc" -> " ORDER BY f.price ASC, f.name ASC";
            case "price_desc" -> " ORDER BY f.price DESC, f.name ASC";
            case "rating" -> " ORDER BY f.rating DESC, f.name ASC";
            case "name" -> " ORDER BY f.name ASC";
            default -> " ORDER BY f.is_bestseller DESC, f.rating DESC, f.category ASC, f.name ASC";
        };
        sql.append(orderClause);

        List<Food> list = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                ps.setObject(i + 1, params.get(i));
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapRow(rs));
                }
            }
        }
        return list;
    }

    public List<Food> findByRestaurantId(long restaurantId) throws SQLException {
        return findFoods(restaurantId, null, null, false, false, false, "default");
    }

    public Food findById(long id) throws SQLException {
        String sql = BASE_SELECT + " WHERE f.id = ? LIMIT 1";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? mapRow(rs) : null;
            }
        }
    }

    public List<String> findDistinctCategories(Long restaurantId) throws SQLException {
        StringBuilder sql = new StringBuilder("SELECT DISTINCT category FROM food_items");
        if (restaurantId != null && restaurantId > 0) {
            sql.append(" WHERE restaurant_id = ?");
        }
        sql.append(" ORDER BY category ASC");

        List<String> categories = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            if (restaurantId != null && restaurantId > 0) {
                ps.setLong(1, restaurantId);
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    categories.add(rs.getString("category"));
                }
            }
        }
        return categories;
    }

    public Food create(Food f) throws SQLException {
        String sql = "INSERT INTO food_items "
            + "(restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url) "
            + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setLong(1, f.getRestaurantId());
            ps.setString(2, f.getName());
            ps.setString(3, f.getCategory());
            ps.setString(4, f.getDescription() != null ? f.getDescription() : "");
            ps.setBigDecimal(5, f.getPrice());
            ps.setBoolean(6, f.isVeg());
            ps.setBoolean(7, f.isBestseller());
            ps.setBoolean(8, f.isAvailable());
            ps.setDouble(9, f.getRating());
            ps.setString(10, f.getImage() != null && !f.getImage().isBlank()
                ? f.getImage() : "assets/images/foods/paneer-tikka.jpg");

            if (ps.executeUpdate() == 0) {
                throw new SQLException("Creating food item failed, no rows affected.");
            }
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    f.setId(keys.getLong(1));
                }
            }
            return findById(f.getId());
        }
    }

    public boolean update(Food f) throws SQLException {
        String sql = "UPDATE food_items SET "
            + "restaurant_id = ?, name = ?, category = ?, description = ?, price = ?, "
            + "is_veg = ?, is_bestseller = ?, is_available = ?, image_url = ? "
            + "WHERE id = ?";

        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, f.getRestaurantId());
            ps.setString(2, f.getName());
            ps.setString(3, f.getCategory());
            ps.setString(4, f.getDescription() != null ? f.getDescription() : "");
            ps.setBigDecimal(5, f.getPrice());
            ps.setBoolean(6, f.isVeg());
            ps.setBoolean(7, f.isBestseller());
            ps.setBoolean(8, f.isAvailable());
            ps.setString(9, f.getImage() != null && !f.getImage().isBlank()
                ? f.getImage() : "assets/images/foods/paneer-tikka.jpg");
            ps.setLong(10, f.getId());
            return ps.executeUpdate() > 0;
        }
    }

    public boolean updateAvailability(long id, boolean available) throws SQLException {
        String sql = "UPDATE food_items SET is_available = ? WHERE id = ?";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setBoolean(1, available);
            ps.setLong(2, id);
            return ps.executeUpdate() > 0;
        }
    }

    public boolean delete(long id) throws SQLException {
        String sql = "DELETE FROM food_items WHERE id = ?";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, id);
            return ps.executeUpdate() > 0;
        }
    }

    private Food mapRow(ResultSet rs) throws SQLException {
        Food f = new Food();
        f.setId(rs.getLong("id"));
        f.setRestaurantId(rs.getLong("restaurant_id"));
        f.setRestaurantName(rs.getString("restaurant_name"));
        f.setDeliveryTime(rs.getString("delivery_time"));
        f.setRestaurantOpen(rs.getBoolean("restaurant_open"));
        f.setName(rs.getString("name"));
        f.setCategory(rs.getString("category"));
        f.setDescription(rs.getString("description"));
        f.setPrice(rs.getBigDecimal("price"));
        f.setVeg(rs.getBoolean("is_veg"));
        f.setBestseller(rs.getBoolean("is_bestseller"));
        f.setAvailable(rs.getBoolean("is_available"));
        f.setRating(rs.getDouble("rating"));
        f.setImage(rs.getString("image_url"));
        f.setCreatedAt(rs.getTimestamp("created_at"));
        f.setUpdatedAt(rs.getTimestamp("updated_at"));
        return f;
    }
}
