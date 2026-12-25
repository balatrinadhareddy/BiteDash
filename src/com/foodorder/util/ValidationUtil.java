package com.foodorder.util;

import java.util.regex.Pattern;

/**
 * Reusable server-side input validation helpers.
 */
public final class ValidationUtil {

    private static final Pattern EMAIL_PATTERN =
        Pattern.compile("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    // 10-digit Indian mobile number starting with 6, 7, 8, or 9
    private static final Pattern PHONE_PATTERN =
        Pattern.compile("^[6-9]\\d{9}$");

    // Letters, spaces, apostrophes, hyphens, periods (2-100 chars)
    private static final Pattern NAME_PATTERN =
        Pattern.compile("^[A-Za-z][A-Za-z\\s.'-]{1,99}$");

    private static final Pattern HAS_UPPER = Pattern.compile("[A-Z]");
    private static final Pattern HAS_LOWER = Pattern.compile("[a-z]");
    private static final Pattern HAS_DIGIT = Pattern.compile("\\d");
    private static final Pattern HAS_SPECIAL = Pattern.compile("[^A-Za-z0-9]");

    private ValidationUtil() {
        // Utility class
    }

    public static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase();
    }

    public static String normalizePhone(String phone) {
        if (phone == null) return "";
        String digits = phone.replaceAll("\\D", "");
        if (digits.length() == 12 && digits.startsWith("91")) {
            digits = digits.substring(2);
        }
        return digits;
    }

    public static String cleanText(String text) {
        return text == null ? "" : text.trim().replaceAll("\\s+", " ");
    }

    public static boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }

    public static boolean isValidName(String name) {
        return name != null && NAME_PATTERN.matcher(name.trim()).matches();
    }

    public static boolean isValidEmail(String email) {
        return email != null && email.length() <= 150 && EMAIL_PATTERN.matcher(email.trim()).matches();
    }

    public static boolean isValidPhone(String phone) {
        return PHONE_PATTERN.matcher(normalizePhone(phone)).matches();
    }

    /**
     * Validates strong password policy and returns an error message or null if valid.
     */
    public static String validatePasswordStrength(String password) {
        if (password == null || password.length() < 8) {
            return "Password must be at least 8 characters long.";
        }
        if (password.length() > 72) {
            return "Password must not exceed 72 characters.";
        }
        if (!HAS_UPPER.matcher(password).find() || !HAS_LOWER.matcher(password).find()) {
            return "Password must include both uppercase and lowercase letters.";
        }
        if (!HAS_DIGIT.matcher(password).find()) {
            return "Password must include at least one number.";
        }
        if (!HAS_SPECIAL.matcher(password).find()) {
            return "Password must include at least one special character (e.g. @, #, !, $).";
        }
        return null;
    }
}
