package com.foodorder.controller.auth;

import com.foodorder.config.AppConfig;
import com.foodorder.dao.UserDAO;
import com.foodorder.model.User;
import com.foodorder.util.PasswordUtil;
import com.foodorder.util.ResponseUtil;
import com.foodorder.util.ValidationUtil;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.sql.SQLException;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Handles customer registration:
 *   POST /api/auth/register
 *
 * Validates inputs server-side, checks duplicate email, hashes password with
 * PBKDF2WithHmacSHA256 + random salt, persists via UserDAO (PreparedStatement),
 * and establishes an authenticated HttpSession.
 */
@WebServlet("/api/auth/register")
public class RegisterServlet extends HttpServlet {

    private final UserDAO userDAO = new UserDAO();

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        Map<String, String> fields = ResponseUtil.readRequestFields(request);

        String name = ValidationUtil.cleanText(fields.get("name"));
        String email = ValidationUtil.normalizeEmail(fields.get("email"));
        String phone = ValidationUtil.normalizePhone(fields.get("phone"));
        String password = fields.getOrDefault("password", "");
        String confirmPassword = fields.get("confirmPassword");

        // Server-side validation
        Map<String, String> errors = new LinkedHashMap<>();

        if (!ValidationUtil.isValidName(name)) {
            errors.put("name", "Please enter a valid full name (2–100 letters).");
        }
        if (!ValidationUtil.isValidEmail(email)) {
            errors.put("email", "Please enter a valid email address.");
        }
        if (!ValidationUtil.isValidPhone(phone)) {
            errors.put("phone", "Please enter a valid 10-digit mobile number.");
        }
        String pwError = ValidationUtil.validatePasswordStrength(password);
        if (pwError != null) {
            errors.put("password", pwError);
        }
        if (confirmPassword != null && !password.equals(confirmPassword)) {
            errors.put("confirmPassword", "Passwords do not match.");
        }

        if (!errors.isEmpty()) {
            ResponseUtil.sendValidationErrors(response, errors);
            return;
        }

        try {
            if (userDAO.emailExists(email)) {
                errors.put("email", "An account with this email address already exists.");
                ResponseUtil.sendJson(
                    response,
                    HttpServletResponse.SC_CONFLICT,
                    "{\"success\":false,\"message\":\"An account with this email address already exists.\",\"errors\":{\"email\":\"An account with this email address already exists.\"}}"
                );
                return;
            }

            // Hash password securely — never store plain-text password!
            String passwordHash = PasswordUtil.hashPassword(password);
            User newUser = new User(name, email, phone, passwordHash, AppConfig.ROLE_CUSTOMER);
            User savedUser = userDAO.createUser(newUser);
            User safeUser = savedUser.toSafeCopy();

            // Create authenticated HttpSession with session fixation protection
            HttpSession existing = request.getSession(false);
            if (existing != null) {
                existing.invalidate();
            }
            HttpSession session = request.getSession(true);
            session.setMaxInactiveInterval(AppConfig.SESSION_TIMEOUT_SECONDS);
            session.setAttribute(AppConfig.SESSION_USER_ID, safeUser.getId());
            session.setAttribute(AppConfig.SESSION_USER_EMAIL, safeUser.getEmail());
            session.setAttribute(AppConfig.SESSION_USER_NAME, safeUser.getName());
            session.setAttribute(AppConfig.SESSION_USER_ROLE, safeUser.getRole());
            session.setAttribute(AppConfig.SESSION_USER_OBJ, safeUser);

            ResponseUtil.sendSuccessWithData(
                response,
                HttpServletResponse.SC_CREATED,
                "Account created successfully! Welcome to BiteDash, " + safeUser.getName() + ".",
                "user",
                safeUser.toJson()
            );
        } catch (SQLException e) {
            // Handle race-condition unique constraint violations cleanly
            if ("23000".equals(e.getSQLState())) {
                ResponseUtil.sendError(
                    response,
                    HttpServletResponse.SC_CONFLICT,
                    "An account with this email address already exists."
                );
                return;
            }
            getServletContext().log("[RegisterServlet] Database error during registration", e);
            ResponseUtil.sendError(
                response,
                HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                "Unable to complete registration right now. Please verify the database connection and try again."
            );
        }
    }
}
