package com.foodorder.controller.profile;

import com.foodorder.config.AppConfig;
import com.foodorder.dao.AddressDAO;
import com.foodorder.dao.OrderDAO;
import com.foodorder.dao.UserDAO;
import com.foodorder.model.Address;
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
import java.util.List;
import java.util.Map;

/**
 * Customer Profile & Saved Addresses Servlet (requires authenticated HttpSession):
 *   GET    /api/profile                         -> user profile, addresses & order count
 *   PUT    /api/profile                         -> update name, email & phone in MySQL
 *   PUT    /api/profile/password                -> verify current password & store new PBKDF2 hash
 *   GET    /api/profile/addresses               -> list saved addresses
 *   POST   /api/profile/addresses               -> add new address
 *   PUT    /api/profile/addresses/{id}/default  -> set default address (transactional)
 *   DELETE /api/profile/addresses/{id}          -> delete own saved address
 */
@WebServlet("/api/profile/*")
public class ProfileServlet extends HttpServlet {

    private final UserDAO userDAO = new UserDAO();
    private final AddressDAO addressDAO = new AddressDAO();
    private final OrderDAO orderDAO = new OrderDAO();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        Long userId = getAuthUserId(request, response);
        if (userId == null) return;

        String path = request.getPathInfo();
        try {
            if ("/addresses".equalsIgnoreCase(path)) {
                ResponseUtil.sendSuccessWithData(
                    response,
                    HttpServletResponse.SC_OK,
                    "Addresses fetched.",
                    "addresses",
                    addressesToJson(addressDAO.findByUserId(userId))
                );
                return;
            }

            User user = userDAO.findById(userId, false);
            if (user == null) {
                ResponseUtil.sendError(response, HttpServletResponse.SC_NOT_FOUND, "User not found.");
                return;
            }

            List<Address> addresses = addressDAO.findByUserId(userId);
            int orderCount = orderDAO.findByUserId(userId, null).size();

            String payload = "{"
                + "\"user\":" + user.toJson()
                + ",\"addresses\":" + addressesToJson(addresses)
                + ",\"orderCount\":" + orderCount
                + "}";
            ResponseUtil.sendSuccessWithData(response, HttpServletResponse.SC_OK, "Profile loaded.", "profile", payload);
        } catch (SQLException e) {
            getServletContext().log("[ProfileServlet] GET failed", e);
            ResponseUtil.sendError(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Unable to load profile.");
        }
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        Long userId = getAuthUserId(request, response);
        if (userId == null) return;

        if (!"/addresses".equalsIgnoreCase(request.getPathInfo())) {
            ResponseUtil.sendError(response, HttpServletResponse.SC_NOT_FOUND, "Endpoint not found.");
            return;
        }

        Map<String, String> fields = ResponseUtil.readRequestFields(request);
        String label = ValidationUtil.cleanText(fields.getOrDefault("label", "Home"));
        String line = ValidationUtil.cleanText(fields.get("addressLine"));
        String city = ValidationUtil.cleanText(fields.get("cityArea"));
        String phone = ValidationUtil.normalizePhone(fields.get("phone"));
        String recipient = ValidationUtil.cleanText(
            fields.getOrDefault("recipientName", String.valueOf(request.getSession(false).getAttribute(AppConfig.SESSION_USER_NAME)))
        );

        Map<String, String> errors = new LinkedHashMap<>();
        if (ValidationUtil.isBlank(line) || line.length() < 5) {
            errors.put("addressLine", "Please enter a valid street address.");
        }
        if (ValidationUtil.isBlank(city)) {
            errors.put("cityArea", "Please enter area, city and PIN code.");
        }
        if (!ValidationUtil.isValidPhone(phone)) {
            errors.put("phone", "Please enter a valid 10-digit mobile number.");
        }
        if (!errors.isEmpty()) {
            ResponseUtil.sendValidationErrors(response, errors);
            return;
        }

        try {
            boolean makeDefault = addressDAO.findByUserId(userId).isEmpty()
                || Boolean.parseBoolean(fields.get("isDefault"));

            Address addr = new Address();
            addr.setUserId(userId);
            addr.setLabel(ValidationUtil.isBlank(label) ? "Home" : label);
            addr.setRecipientName(recipient);
            addr.setPhone(phone);
            addr.setAddressLine(line);
            addr.setCityArea(city);
            addr.setDefault(makeDefault);

            Address created = addressDAO.create(addr);
            ResponseUtil.sendSuccessWithData(
                response,
                HttpServletResponse.SC_CREATED,
                "Address saved successfully.",
                "address",
                created.toJson()
            );
        } catch (SQLException e) {
            getServletContext().log("[ProfileServlet] POST address failed", e);
            ResponseUtil.sendError(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Unable to save address.");
        }
    }

    @Override
    protected void doPut(HttpServletRequest request, HttpServletResponse response) throws IOException {
        Long userId = getAuthUserId(request, response);
        if (userId == null) return;

        String path = request.getPathInfo() != null ? request.getPathInfo() : "";
        Map<String, String> fields = ResponseUtil.readRequestFields(request);

        try {
            // PUT /api/profile/password
            if ("/password".equalsIgnoreCase(path)) {
                String currentPw = fields.getOrDefault("currentPassword", "");
                String newPw = fields.getOrDefault("newPassword", "");
                String confirmPw = fields.get("confirmPassword");

                User fullUser = userDAO.findById(userId, true);
                if (fullUser == null || !PasswordUtil.verifyPassword(currentPw, fullUser.getPasswordHash())) {
                    ResponseUtil.sendError(response, HttpServletResponse.SC_BAD_REQUEST, "Current password is incorrect.");
                    return;
                }
                String pwErr = ValidationUtil.validatePasswordStrength(newPw);
                if (pwErr != null) {
                    ResponseUtil.sendError(response, HttpServletResponse.SC_BAD_REQUEST, pwErr);
                    return;
                }
                if (confirmPw != null && !newPw.equals(confirmPw)) {
                    ResponseUtil.sendError(response, HttpServletResponse.SC_BAD_REQUEST, "New passwords do not match.");
                    return;
                }

                userDAO.updatePassword(userId, PasswordUtil.hashPassword(newPw));
                ResponseUtil.sendSuccess(response, HttpServletResponse.SC_OK, "Password updated successfully.");
                return;
            }

            // PUT /api/profile/addresses/{id}/default
            if (path.matches("^/addresses/\\d+/default/?$")) {
                long addrId = Long.parseLong(path.split("/")[2]);
                if (!addressDAO.setDefaultAddress(userId, addrId)) {
                    ResponseUtil.sendError(response, HttpServletResponse.SC_NOT_FOUND, "Address not found.");
                    return;
                }
                ResponseUtil.sendSuccess(response, HttpServletResponse.SC_OK, "Default address updated.");
                return;
            }

            // PUT /api/profile -> update profile details
            String name = ValidationUtil.cleanText(fields.get("name"));
            String email = ValidationUtil.normalizeEmail(fields.get("email"));
            String phone = ValidationUtil.normalizePhone(fields.get("phone"));

            Map<String, String> errors = new LinkedHashMap<>();
            if (!ValidationUtil.isValidName(name)) {
                errors.put("name", "Please enter a valid full name.");
            }
            if (!ValidationUtil.isValidEmail(email)) {
                errors.put("email", "Please enter a valid email address.");
            }
            if (!ValidationUtil.isValidPhone(phone)) {
                errors.put("phone", "Please enter a valid 10-digit mobile number.");
            }
            if (!errors.isEmpty()) {
                ResponseUtil.sendValidationErrors(response, errors);
                return;
            }

            User existingByEmail = userDAO.findByEmail(email);
            if (existingByEmail != null && existingByEmail.getId() != userId) {
                ResponseUtil.sendError(response, HttpServletResponse.SC_CONFLICT, "This email is already in use by another account.");
                return;
            }

            userDAO.updateProfile(userId, name, email, phone);
            User updated = userDAO.findById(userId, false).toSafeCopy();

            // Refresh HttpSession attributes
            HttpSession session = request.getSession(false);
            if (session != null) {
                session.setAttribute(AppConfig.SESSION_USER_NAME, updated.getName());
                session.setAttribute(AppConfig.SESSION_USER_EMAIL, updated.getEmail());
                session.setAttribute(AppConfig.SESSION_USER_OBJ, updated);
            }

            ResponseUtil.sendSuccessWithData(response, HttpServletResponse.SC_OK, "Profile updated successfully.", "user", updated.toJson());
        } catch (SQLException e) {
            getServletContext().log("[ProfileServlet] PUT failed", e);
            ResponseUtil.sendError(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Unable to update profile.");
        }
    }

    @Override
    protected void doDelete(HttpServletRequest request, HttpServletResponse response) throws IOException {
        Long userId = getAuthUserId(request, response);
        if (userId == null) return;

        String path = request.getPathInfo() != null ? request.getPathInfo() : "";
        if (!path.matches("^/addresses/\\d+/?$")) {
            ResponseUtil.sendError(response, HttpServletResponse.SC_BAD_REQUEST, "Valid address ID is required.");
            return;
        }

        long addrId = Long.parseLong(path.split("/")[2]);
        try {
            if (!addressDAO.delete(addrId, userId)) {
                ResponseUtil.sendError(response, HttpServletResponse.SC_NOT_FOUND, "Address not found.");
                return;
            }
            ResponseUtil.sendSuccess(response, HttpServletResponse.SC_OK, "Address deleted.");
        } catch (SQLException e) {
            getServletContext().log("[ProfileServlet] DELETE address failed", e);
            ResponseUtil.sendError(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Unable to delete address.");
        }
    }

    private String addressesToJson(List<Address> list) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < list.size(); i++) {
            if (i > 0) sb.append(',');
            sb.append(list.get(i).toJson());
        }
        sb.append(']');
        return sb.toString();
    }

    private Long getAuthUserId(HttpServletRequest request, HttpServletResponse response) throws IOException {
        HttpSession session = request.getSession(false);
        Object userIdObj = session != null ? session.getAttribute(AppConfig.SESSION_USER_ID) : null;
        if (userIdObj == null) {
            ResponseUtil.sendError(response, HttpServletResponse.SC_UNAUTHORIZED, "Please log in to manage your profile.");
            return null;
        }
        return userIdObj instanceof Long l ? l : ((Number) userIdObj).longValue();
    }
}
