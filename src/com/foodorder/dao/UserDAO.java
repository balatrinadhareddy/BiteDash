package com.foodorder.dao;

import com.foodorder.config.DBConnection;
import com.foodorder.model.User;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

/**
 * Data Access Object (DAO) for the `users` table.
 * Every SQL operation strictly uses PreparedStatement to prevent SQL injection.
 */
public class UserDAO {

    private static final String SQL_EMAIL_EXISTS =
        "SELECT 1 FROM users WHERE email = ? LIMIT 1";

    private static final String SQL_INSERT_USER =
        "INSERT INTO users (full_name, email, phone, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?, ?)";

    private static final String SQL_FIND_BY_EMAIL =
        "SELECT id, full_name, email, phone, password_hash, role, is_active, created_at, updated_at "
        + "FROM users WHERE email = ? LIMIT 1";

    private static final String SQL_FIND_BY_ID =
        "SELECT id, full_name, email, phone, password_hash, role, is_active, created_at, updated_at "
        + "FROM users WHERE id = ? LIMIT 1";

    private static final String SQL_UPDATE_PROFILE =
        "UPDATE users SET full_name = ?, email = ?, phone = ? WHERE id = ?";

    private static final String SQL_UPDATE_PASSWORD =
        "UPDATE users SET password_hash = ? WHERE id = ?";

    private static final String SQL_FIND_ALL =
        "SELECT id, full_name, email, phone, role, is_active, created_at, updated_at "
        + "FROM users ORDER BY created_at DESC";

    private static final String SQL_UPDATE_ACTIVE =
        "UPDATE users SET is_active = ? WHERE id = ?";

    /**
     * Checks whether an account already exists for the given email.
     */
    public boolean emailExists(String email) throws SQLException {
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(SQL_EMAIL_EXISTS)) {
            ps.setString(1, email);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        }
    }

    /**
     * Inserts a new user with a hashed password and returns the persisted User with generated ID.
     */
    public User createUser(User user) throws SQLException {
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(SQL_INSERT_USER, Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, user.getName());
            ps.setString(2, user.getEmail());
            ps.setString(3, user.getPhone());
            ps.setString(4, user.getPasswordHash());
            ps.setString(5, user.getRole());
            ps.setBoolean(6, user.isActive());

            int affected = ps.executeUpdate();
            if (affected == 0) {
                throw new SQLException("Creating user failed, no rows affected.");
            }

            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    user.setId(keys.getLong(1));
                }
            }
            return user;
        }
    }

    /**
     * Retrieves a user by normalized email (includes password_hash for login verification).
     */
    public User findByEmail(String email) throws SQLException {
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(SQL_FIND_BY_EMAIL)) {
            ps.setString(1, email);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapRow(rs, true);
                }
                return null;
            }
        }
    }

    /**
     * Retrieves a user by primary key ID (excludes password_hash by default).
     */
    public User findById(long id) throws SQLException {
        return findById(id, false);
    }

    public User findById(long id, boolean includePasswordHash) throws SQLException {
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(SQL_FIND_BY_ID)) {
            ps.setLong(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapRow(rs, includePasswordHash);
                }
                return null;
            }
        }
    }

    /**
     * Updates a user's profile fields (name, email, phone).
     */
    public boolean updateProfile(long userId, String name, String email, String phone) throws SQLException {
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(SQL_UPDATE_PROFILE)) {
            ps.setString(1, name);
            ps.setString(2, email);
            ps.setString(3, phone);
            ps.setLong(4, userId);
            return ps.executeUpdate() > 0;
        }
    }

    /**
     * Replaces a user's password hash securely.
     */
    public boolean updatePassword(long userId, String newPasswordHash) throws SQLException {
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(SQL_UPDATE_PASSWORD)) {
            ps.setString(1, newPasswordHash);
            ps.setLong(2, userId);
            return ps.executeUpdate() > 0;
        }
    }

    /**
     * Lists all users for the admin directory (never fetches password hashes).
     */
    public List<User> findAllUsers() throws SQLException {
        List<User> users = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(SQL_FIND_ALL);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                users.add(mapRow(rs, false));
            }
        }
        return users;
    }

    /**
     * Searches/filters users with aggregated order counts and total delivered spend
     * for the Admin Customer Management table. Uses PreparedStatement exclusively.
     */
    public List<CustomerSummary> findUsersWithStats(String search, String roleFilter) throws SQLException {
        StringBuilder sql = new StringBuilder(
            "SELECT u.id, u.full_name, u.email, u.phone, u.role, u.is_active, u.created_at, "
            + "COUNT(o.id) AS order_count, "
            + "COALESCE(SUM(CASE WHEN o.status = 'DELIVERED' THEN o.total_amount ELSE 0 END), 0) AS total_spent "
            + "FROM users u "
            + "LEFT JOIN orders o ON o.user_id = u.id "
            + "WHERE 1=1"
        );
        List<Object> params = new ArrayList<>();

        if (roleFilter != null && !roleFilter.isBlank() && !"ALL".equalsIgnoreCase(roleFilter)) {
            sql.append(" AND u.role = ?");
            params.add(roleFilter.trim().toUpperCase());
        }
        if (search != null && !search.isBlank()) {
            String like = "%" + search.trim() + "%";
            sql.append(" AND (u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)");
            params.add(like);
            params.add(like);
            params.add(like);
        }
        sql.append(" GROUP BY u.id, u.full_name, u.email, u.phone, u.role, u.is_active, u.created_at ");
        sql.append(" ORDER BY u.created_at DESC");

        List<CustomerSummary> list = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                ps.setObject(i + 1, params.get(i));
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(new CustomerSummary(
                        rs.getLong("id"),
                        rs.getString("full_name"),
                        rs.getString("email"),
                        rs.getString("phone"),
                        rs.getString("role"),
                        rs.getBoolean("is_active"),
                        rs.getTimestamp("created_at") != null ? rs.getTimestamp("created_at").toInstant().toString() : null,
                        rs.getInt("order_count"),
                        rs.getBigDecimal("total_spent")
                    ));
                }
            }
        }
        return list;
    }

    /**
     * Activates or deactivates a user account.
     */
    public boolean updateActiveStatus(long userId, boolean active) throws SQLException {
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(SQL_UPDATE_ACTIVE)) {
            ps.setBoolean(1, active);
            ps.setLong(2, userId);
            return ps.executeUpdate() > 0;
        }
    }

    /**
     * Read-only projection for the Admin Customer Management directory (no password hash).
     */
    public record CustomerSummary(
        long id,
        String name,
        String email,
        String phone,
        String role,
        boolean active,
        String joinedAt,
        int orderCount,
        java.math.BigDecimal totalSpent
    ) {
        public String toJson() {
            return "{"
                + "\"id\":" + id
                + ",\"name\":" + com.foodorder.util.JsonUtil.quote(name)
                + ",\"email\":" + com.foodorder.util.JsonUtil.quote(email)
                + ",\"phone\":" + com.foodorder.util.JsonUtil.quote(phone)
                + ",\"role\":" + com.foodorder.util.JsonUtil.quote(role)
                + ",\"active\":" + active
                + ",\"joinedAt\":" + com.foodorder.util.JsonUtil.quote(joinedAt)
                + ",\"orderCount\":" + orderCount
                + ",\"totalSpent\":" + (totalSpent != null ? totalSpent.toPlainString() : "0.00")
                + "}";
        }
    }

    private User mapRow(ResultSet rs, boolean includePasswordHash) throws SQLException {
        User user = new User();
        user.setId(rs.getLong("id"));
        user.setName(rs.getString("full_name"));
        user.setEmail(rs.getString("email"));
        user.setPhone(rs.getString("phone"));
        if (includePasswordHash) {
            user.setPasswordHash(rs.getString("password_hash"));
        }
        user.setRole(rs.getString("role"));
        user.setActive(rs.getBoolean("is_active"));
        user.setCreatedAt(rs.getTimestamp("created_at"));
        user.setUpdatedAt(rs.getTimestamp("updated_at"));
        return user;
    }
}
