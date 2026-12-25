package com.foodorder.config;

import java.io.IOException;
import java.io.InputStream;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Properties;

/**
 * Primary JDBC Connection Manager for BiteDash Online Food Ordering System.
 *
 * Loads MySQL credentials from classpath resource "db.properties"
 * (WEB-INF/classes/db.properties) using the official MySQL Connector/J driver.
 * Never hardcodes database passwords inside Java source code.
 */
public final class DatabaseConnection {

    private static final String PROPERTIES_FILE = "db.properties";
    private static volatile boolean initialized = false;
    private static String driver;
    private static String url;
    private static String username;
    private static String password;

    private DatabaseConnection() {
        // Prevent instantiation
    }

    private static synchronized void loadConfiguration() throws SQLException {
        if (initialized) {
            return;
        }

        Properties props = new Properties();
        try (InputStream in = DatabaseConnection.class.getClassLoader().getResourceAsStream(PROPERTIES_FILE)) {
            if (in == null) {
                throw new SQLException(
                    "Database configuration '" + PROPERTIES_FILE + "' not found on classpath."
                );
            }
            props.load(in);
        } catch (IOException e) {
            throw new SQLException("Error reading '" + PROPERTIES_FILE + "': " + e.getMessage(), e);
        }

        driver = props.getProperty("db.driver", "com.mysql.cj.jdbc.Driver").trim();
        url = props.getProperty("db.url", "").trim();
        username = props.getProperty("db.username", "").trim();
        password = props.getProperty("db.password", "");

        if (url.isEmpty() || username.isEmpty()) {
            throw new SQLException("db.url and db.username must be set in '" + PROPERTIES_FILE + "'.");
        }

        try {
            Class.forName(driver);
        } catch (ClassNotFoundException e) {
            throw new SQLException("MySQL JDBC driver not found: " + driver, e);
        }

        initialized = true;
    }

    /**
     * Opens and returns a new MySQL JDBC Connection.
     * Always close returned connections using try-with-resources.
     */
    public static Connection getConnection() throws SQLException {
        if (!initialized) {
            loadConfiguration();
        }
        return DriverManager.getConnection(url, username, password);
    }

    /**
     * Silently rolls back a transactional connection if it is non-null.
     */
    public static void rollbackQuietly(Connection conn) {
        if (conn != null) {
            try {
                if (!conn.getAutoCommit()) {
                    conn.rollback();
                }
            } catch (SQLException ignored) {
                // Suppress secondary rollback exception
            }
        }
    }

    /**
     * Safely checks whether MySQL connectivity is currently healthy.
     */
    public static boolean testConnection() {
        try (Connection conn = getConnection()) {
            return conn != null && conn.isValid(3);
        } catch (SQLException e) {
            System.err.println("[DatabaseConnection] Connection failed: " + e.getMessage());
            return false;
        }
    }

    /**
     * CLI smoke-test entry point:
     *   java -cp "webapp/WEB-INF/classes;webapp/WEB-INF/lib/*" com.foodorder.config.DatabaseConnection
     */
    public static void main(String[] args) {
        boolean ok = testConnection();
        System.out.println(ok ? "MySQL JDBC Connection: SUCCESS" : "MySQL JDBC Connection: FAILED");
    }
}
