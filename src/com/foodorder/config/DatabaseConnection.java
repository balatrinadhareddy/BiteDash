package com.foodorder.config;

import java.io.IOException;
import java.io.InputStream;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Properties;

public final class DatabaseConnection {

    private static final String PROPERTIES_FILE = "db.properties";
    private static volatile boolean initialized = false;

    private static String url;
    private static String username;
    private static String password;

    private DatabaseConnection() {
    }

    private static synchronized void loadConfiguration() throws SQLException {
        if (initialized) {
            return;
        }

        Properties props = new Properties();

        try (InputStream in = DatabaseConnection.class
                .getClassLoader().getResourceAsStream(PROPERTIES_FILE)) {
            if (in != null) {
                props.load(in);
            }
        } catch (IOException e) {
            throw new SQLException("Error reading database configuration.", e);
        }

        String driver = getConfig("DB_DRIVER", props, "db.driver",
                "com.mysql.cj.jdbc.Driver");

        url = getConfig("DB_URL", props, "db.url", "");
        username = getConfig("DB_USERNAME", props, "db.username", "");
        password = getConfig("DB_PASSWORD", props, "db.password", "");

        if (url.isEmpty() || username.isEmpty()) {
            throw new SQLException("Database URL or username is missing.");
        }

        try {
            Class.forName(driver);
        } catch (ClassNotFoundException e) {
            throw new SQLException("MySQL JDBC driver not found.", e);
        }

        initialized = true;
    }

    private static String getConfig(
            String envName, Properties props,
            String propertyName, String defaultValue) {

        String value = System.getenv(envName);

        if (value != null && !value.trim().isEmpty()) {
            return value.trim();
        }

        return props.getProperty(propertyName, defaultValue).trim();
    }

    public static Connection getConnection() throws SQLException {
        if (!initialized) {
            loadConfiguration();
        }

        return DriverManager.getConnection(url, username, password);
    }

    public static void rollbackQuietly(Connection conn) {
        if (conn != null) {
            try {
                if (!conn.getAutoCommit()) {
                    conn.rollback();
                }
            } catch (SQLException ignored) {
            }
        }
    }

    public static boolean testConnection() {
        try (Connection conn = getConnection()) {
            return conn != null && conn.isValid(3);
        } catch (SQLException e) {
            System.err.println("[DatabaseConnection] Connection failed: "
                    + e.getMessage());
            return false;
        }
    }

    public static void main(String[] args) {
        boolean ok = testConnection();
        System.out.println(ok
                ? "MySQL JDBC Connection: SUCCESS"
                : "MySQL JDBC Connection: FAILED");
    }
}
