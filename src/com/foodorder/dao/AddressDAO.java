package com.foodorder.dao;

import com.foodorder.config.DatabaseConnection;
import com.foodorder.model.Address;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

/**
 * Data Access Object (DAO) for the `addresses` table.
 * Uses PreparedStatement everywhere and a MySQL transaction when updating
 * default delivery addresses.
 */
public class AddressDAO {

    private static final String BASE_SELECT =
        "SELECT id, user_id, label, recipient_name, phone, address_line, city_area, is_default, created_at, updated_at "
        + "FROM addresses";

    public List<Address> findByUserId(long userId) throws SQLException {
        String sql = BASE_SELECT + " WHERE user_id = ? ORDER BY is_default DESC, created_at DESC";
        List<Address> list = new ArrayList<>();
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapRow(rs));
                }
            }
        }
        return list;
    }

    public Address findByIdAndUser(long addressId, long userId) throws SQLException {
        String sql = BASE_SELECT + " WHERE id = ? AND user_id = ? LIMIT 1";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, addressId);
            ps.setLong(2, userId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? mapRow(rs) : null;
            }
        }
    }

    public Address create(Address addr) throws SQLException {
        Connection conn = null;
        try {
            conn = DatabaseConnection.getConnection();
            conn.setAutoCommit(false);

            if (addr.isDefault()) {
                try (PreparedStatement clear = conn.prepareStatement(
                    "UPDATE addresses SET is_default = 0 WHERE user_id = ?"
                )) {
                    clear.setLong(1, addr.getUserId());
                    clear.executeUpdate();
                }
            }

            String sql = "INSERT INTO addresses (user_id, label, recipient_name, phone, address_line, city_area, is_default) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?)";
            try (PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
                ps.setLong(1, addr.getUserId());
                ps.setString(2, addr.getLabel());
                ps.setString(3, addr.getRecipientName() != null ? addr.getRecipientName() : "");
                ps.setString(4, addr.getPhone());
                ps.setString(5, addr.getAddressLine());
                ps.setString(6, addr.getCityArea());
                ps.setBoolean(7, addr.isDefault());
                ps.executeUpdate();

                try (ResultSet keys = ps.getGeneratedKeys()) {
                    if (keys.next()) {
                        addr.setId(keys.getLong(1));
                    }
                }
            }

            conn.commit();
            return addr;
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

    public boolean setDefaultAddress(long userId, long addressId) throws SQLException {
        Connection conn = null;
        try {
            conn = DatabaseConnection.getConnection();
            conn.setAutoCommit(false);

            try (PreparedStatement clear = conn.prepareStatement(
                "UPDATE addresses SET is_default = 0 WHERE user_id = ?"
            )) {
                clear.setLong(1, userId);
                clear.executeUpdate();
            }

            int updated;
            try (PreparedStatement mark = conn.prepareStatement(
                "UPDATE addresses SET is_default = 1 WHERE id = ? AND user_id = ?"
            )) {
                mark.setLong(1, addressId);
                mark.setLong(2, userId);
                updated = mark.executeUpdate();
            }

            conn.commit();
            return updated > 0;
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

    public boolean delete(long addressId, long userId) throws SQLException {
        String sql = "DELETE FROM addresses WHERE id = ? AND user_id = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, addressId);
            ps.setLong(2, userId);
            return ps.executeUpdate() > 0;
        }
    }

    private Address mapRow(ResultSet rs) throws SQLException {
        Address a = new Address();
        a.setId(rs.getLong("id"));
        a.setUserId(rs.getLong("user_id"));
        a.setLabel(rs.getString("label"));
        a.setRecipientName(rs.getString("recipient_name"));
        a.setPhone(rs.getString("phone"));
        a.setAddressLine(rs.getString("address_line"));
        a.setCityArea(rs.getString("city_area"));
        a.setDefault(rs.getBoolean("is_default"));
        a.setCreatedAt(rs.getTimestamp("created_at"));
        a.setUpdatedAt(rs.getTimestamp("updated_at"));
        return a;
    }
}
