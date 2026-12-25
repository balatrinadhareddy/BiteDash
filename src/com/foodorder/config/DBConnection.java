package com.foodorder.config;

import java.sql.Connection;
import java.sql.SQLException;

/**
 * Compatibility delegate pointing to {@link DatabaseConnection}.
 */
public final class DBConnection {

    private DBConnection() {
        // Utility class
    }

    public static Connection getConnection() throws SQLException {
        return DatabaseConnection.getConnection();
    }

    public static boolean testConnection() {
        return DatabaseConnection.testConnection();
    }
}
