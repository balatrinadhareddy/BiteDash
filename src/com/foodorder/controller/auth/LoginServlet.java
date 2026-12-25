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
 * Handles customer & admin login:
 *   POST /api/auth/login
 *
 * Verifies email and salted PBKDF2WithHmacSHA256 password hash, prevents
 * session fixation via changeSessionId(), and populates HttpSession.
 */
@WebServlet("/api/auth/login")
public class LoginServlet extends HttpServlet {

    private final UserDAO userDAO = new UserDAO();

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        Map<String, String> fields = ResponseUtil.readRequestFields(request);

        String email = ValidationUtil.normalizeEmail(fields.get("email"));
        String password = fields.getOrDefault("password", "");

        Map<String, String> errors = new LinkedHashMap<>();
        if (!ValidationUtil.isValidEmail(email)) {
            errors.put("email", "Please enter a valid email address.");
        }
        if (ValidationUtil.isBlank(password)) {
            errors.put("password", "Please enter your password.");
        }
        if (!errors.isEmpty()) {
            ResponseUtil.sendValidationErrors(response, errors);
            return;
        }

        try {
            User user = userDAO.findByEmail(email);

            // Use same generic error message to prevent account enumeration
            if (user == null || !PasswordUtil.verifyPassword(password, user.getPasswordHash())) {
                ResponseUtil.sendError(
                    response,
                    HttpServletResponse.SC_UNAUTHORIZED,
                    "Invalid email address or password."
                );
                return;
            }

            if (!user.isActive()) {
                ResponseUtil.sendError(
                    response,
                    HttpServletResponse.SC_FORBIDDEN,
                    "Your account has been deactivated. Please contact support."
                );
                return;
            }

            // Session fixation protection: rotate session ID after authentication
            HttpSession session = request.getSession(true);
            request.changeSessionId();

            User safeUser = user.toSafeCopy();
            session.setMaxInactiveInterval(AppConfig.SESSION_TIMEOUT_SECONDS);
            session.setAttribute(AppConfig.SESSION_USER_ID, safeUser.getId());
            session.setAttribute(AppConfig.SESSION_USER_EMAIL, safeUser.getEmail());
            session.setAttribute(AppConfig.SESSION_USER_NAME, safeUser.getName());
            session.setAttribute(AppConfig.SESSION_USER_ROLE, safeUser.getRole());
            session.setAttribute(AppConfig.SESSION_USER_OBJ, safeUser);

            ResponseUtil.sendSuccessWithData(
                response,
                HttpServletResponse.SC_OK,
                "Welcome back, " + safeUser.getName() + "!",
                "user",
                safeUser.toJson()
            );
        } catch (SQLException e) {
            getServletContext().log("[LoginServlet] Database error during login", e);
            ResponseUtil.sendError(
                response,
                HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                "Unable to sign in right now. Please verify the database connection and try again."
            );
        }
    }
}
