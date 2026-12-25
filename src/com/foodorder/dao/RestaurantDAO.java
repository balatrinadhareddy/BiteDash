package com.foodorder.dao;

import com.foodorder.config.DBConnection;
import com.foodorder.model.Restaurant;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

/**
 * Data Access Object (DAO) for the `restaurants` table.
 * All queries strictly use PreparedStatement to prevent SQL injection.
 */
public class RestaurantDAO {

    private static final String BASE_SELECT =
        "SELECT id, name, description, cuisines, area, address, rating, review_count, "
        + "delivery_time, cost_for_two, is_pure_veg, is_open, offer_text, image_url, created_at, updated_at "
        + "FROM restaurants";

    public List<Restaurant> findAll(String search, String cuisine, boolean vegOnly, boolean openOnly, boolean offersOnly, String sortBy)
            throws SQLException {
        StringBuilder sql = new StringBuilder(BASE_SELECT).append(" WHERE 1=1");
        List<Object> params = new ArrayList<>();

        if (vegOnly) {
            sql.append(" AND is_pure_veg = 1");
        }
        if (openOnly) {
            sql.append(" AND is_open = 1");
        }
        if (offersOnly) {
            sql.append(" AND offer_text <> ''");
        }
        if (cuisine != null && !cuisine.trim().isEmpty() && !"All".equalsIgnoreCase(cuisine.trim())) {
            sql.append(" AND cuisines LIKE ?");
            params.add("%" + cuisine.trim() + "%");
        }
        if (search != null && !search.trim().isEmpty()) {
            String like = "%" + search.trim() + "%";
            sql.append(" AND (name LIKE ? OR cuisines LIKE ? OR area LIKE ? OR description LIKE ?)");
            params.add(like);
            params.add(like);
            params.add(like);
            params.add(like);
        }

        // Strict whitelist for ORDER BY (prevents SQL injection)
        String orderClause = switch (sortBy != null ? sortBy : "rating") {
            case "cost_low" -> " ORDER BY cost_for_two ASC, rating DESC";
            case "cost_high" -> " ORDER BY cost_for_two DESC, rating DESC";
            case "name" -> " ORDER BY name ASC";
            case "time" -> " ORDER BY delivery_time ASC, rating DESC";
            default -> " ORDER BY is_open DESC, rating DESC, review_count DESC";
        };
        sql.append(orderClause);

        List<Restaurant> list = new ArrayList<>();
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

    public Restaurant findById(long id) throws SQLException {
        String sql = BASE_SELECT + " WHERE id = ? LIMIT 1";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? mapRow(rs) : null;
            }
        }
    }

    public Restaurant create(Restaurant r) throws SQLException {
        String sql = "INSERT INTO restaurants "
            + "(name, description, cuisines, area, address, rating, review_count, delivery_time, "
            + "cost_for_two, is_pure_veg, is_open, offer_text, image_url) "
            + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, r.getName());
            ps.setString(2, r.getDescription() != null ? r.getDescription() : "");
            ps.setString(3, r.getCuisines());
            ps.setString(4, r.getArea());
            ps.setString(5, r.getAddress());
            ps.setDouble(6, r.getRating());
            ps.setInt(7, r.getReviewCount());
            ps.setString(8, r.getDeliveryTime());
            ps.setInt(9, r.getCostForTwo());
            ps.setBoolean(10, r.isPureVeg());
            ps.setBoolean(11, r.isOpen());
            ps.setString(12, r.getOffer() != null ? r.getOffer() : "");
            ps.setString(13, r.getImage() != null && !r.getImage().isBlank()
                ? r.getImage() : "assets/images/foods/biryani.jpg");

            if (ps.executeUpdate() == 0) {
                throw new SQLException("Creating restaurant failed, no rows affected.");
            }
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    r.setId(keys.getLong(1));
                }
            }
            return r;
        }
    }

    public boolean update(Restaurant r) throws SQLException {
        String sql = "UPDATE restaurants SET "
            + "name = ?, description = ?, cuisines = ?, area = ?, address = ?, "
            + "delivery_time = ?, cost_for_two = ?, is_pure_veg = ?, is_open = ?, "
            + "offer_text = ?, image_url = ? "
            + "WHERE id = ?";

        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, r.getName());
            ps.setString(2, r.getDescription() != null ? r.getDescription() : "");
            ps.setString(3, r.getCuisines());
            ps.setString(4, r.getArea());
            ps.setString(5, r.getAddress());
            ps.setString(6, r.getDeliveryTime());
            ps.setInt(7, r.getCostForTwo());
            ps.setBoolean(8, r.isPureVeg());
            ps.setBoolean(9, r.isOpen());
            ps.setString(10, r.getOffer() != null ? r.getOffer() : "");
            ps.setString(11, r.getImage() != null && !r.getImage().isBlank()
                ? r.getImage() : "assets/images/foods/biryani.jpg");
            ps.setLong(12, r.getId());
            return ps.executeUpdate() > 0;
        }
    }

    public boolean updateAvailability(long id, boolean isOpen) throws SQLException {
        String sql = "UPDATE restaurants SET is_open = ? WHERE id = ?";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setBoolean(1, isOpen);
            ps.setLong(2, id);
            return ps.executeUpdate() > 0;
        }
    }

    public boolean delete(long id) throws SQLException {
        String sql = "DELETE FROM restaurants WHERE id = ?";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, id);
            return ps.executeUpdate() > 0;
        }
    }

    private Restaurant mapRow(ResultSet rs) throws SQLException {
        Restaurant r = new Restaurant();
        r.setId(rs.getLong("id"));
        r.setName(rs.getString("name"));
        r.setDescription(rs.getString("description"));
        r.setCuisines(rs.getString("cuisines"));
        r.setArea(rs.getString("area"));
        r.setAddress(rs.getString("address"));
        r.setRating(rs.getDouble("rating"));
        r.setReviewCount(rs.getInt("review_count"));
        r.setDeliveryTime(rs.getString("delivery_time"));
        r.setCostForTwo(rs.getInt("cost_for_two"));
        r.setPureVeg(rs.getBoolean("is_pure_veg"));
        r.setOpen(rs.getBoolean("is_open"));
        r.setOffer(rs.getString("offer_text"));
        r.setImage(rs.getString("image_url"));
        r.setCreatedAt(rs.getTimestamp("created_at"));
        r.setUpdatedAt(rs.getTimestamp("updated_at"));
        return r;
    }
}
