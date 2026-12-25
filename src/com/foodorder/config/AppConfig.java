package com.foodorder.config;

/**
 * Central application-wide constants for BiteDash Online Food Ordering System.
 */
public final class AppConfig {

    private AppConfig() {
        // Prevent instantiation
    }

    public static final String APP_NAME = "BiteDash";

    // HttpSession attribute keys
    public static final String SESSION_USER_ID = "AUTH_USER_ID";
    public static final String SESSION_USER_EMAIL = "AUTH_USER_EMAIL";
    public static final String SESSION_USER_NAME = "AUTH_USER_NAME";
    public static final String SESSION_USER_ROLE = "AUTH_USER_ROLE";
    public static final String SESSION_USER_OBJ = "AUTH_USER";

    // Session lifetime (30 minutes)
    public static final int SESSION_TIMEOUT_SECONDS = 30 * 60;

    // User roles
    public static final String ROLE_CUSTOMER = "CUSTOMER";
    public static final String ROLE_ADMIN = "ADMIN";

    // Billing constants
    public static final double TAX_RATE = 0.05;
    public static final double DELIVERY_FEE = 39.0;
    public static final double FREE_DELIVERY_THRESHOLD = 499.0;
    public static final double PACKAGING_FEE = 15.0;
}
