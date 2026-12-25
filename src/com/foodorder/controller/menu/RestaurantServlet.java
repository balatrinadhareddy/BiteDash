package com.foodorder.controller.menu;

import com.foodorder.config.AppConfig;
import com.foodorder.dao.FoodDAO;
import com.foodorder.dao.RestaurantDAO;
import com.foodorder.model.Restaurant;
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
 * Restaurant Controller Servlet:
 *   GET    /api/restaurants           -> list restaurants (search, cuisine, veg, open, offers, sort)
 *   GET    /api/restaurants/{id}      -> single restaurant details + its menu items
 *   POST   /api/restaurants           -> [ADMIN] create restaurant
 *   PUT    /api/restaurants/{id}      -> [ADMIN] update restaurant details or availability
 *   DELETE /api/restaurants/{id}      -> [ADMIN] delete restaurant (cascades its foods)
 */
@WebServlet("/api/restaurants/*")
public class RestaurantServlet extends HttpServlet {

    private final RestaurantDAO restaurantDAO = new RestaurantDAO();
    private final FoodDAO foodDAO = new FoodDAO();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        Long pathId = extractIdFromPath(request.getPathInfo());
        try {
            if (pathId != null) {
                Restaurant restaurant = restaurantDAO.findById(pathId);
                if (restaurant == null) {
                    ResponseUtil.sendError(response, HttpServletResponse.SC_NOT_FOUND, "Restaurant not found.");
                    return;
                }
                restaurant.setMenu(foodDAO.findByRestaurantId(pathId));
                ResponseUtil.sendSuccessWithData(
                    response,
                    HttpServletResponse.SC_OK,
                    "Restaurant fetched successfully.",
                    "restaurant",
                    restaurant.toJson(true)
                );
                return;
            }

            String search = request.getParameter("q");
            String cuisine = request.getParameter("cuisine");
            boolean vegOnly = "true".equalsIgnoreCase(request.getParameter("veg"));
            boolean openOnly = "true".equalsIgnoreCase(request.getParameter("open"));
            boolean offersOnly = "true".equalsIgnoreCase(request.getParameter("offers"));
            String sortBy = request.getParameter("sort");
            boolean includeMenu = "true".equalsIgnoreCase(request.getParameter("includeMenu"));

            List<Restaurant> list = restaurantDAO.findAll(search, cuisine, vegOnly, openOnly, offersOnly, sortBy);
            StringBuilder json = new StringBuilder("[");
            for (int i = 0; i < list.size(); i++) {
                Restaurant r = list.get(i);
                if (includeMenu) {
                    r.setMenu(foodDAO.findByRestaurantId(r.getId()));
                }
                if (i > 0) json.append(',');
                json.append(r.toJson(includeMenu));
            }
            json.append(']');

            ResponseUtil.sendSuccessWithData(
                response,
                HttpServletResponse.SC_OK,
                "Restaurants fetched successfully.",
                "restaurants",
                json.toString()
            );
        } catch (SQLException e) {
            getServletContext().log("[RestaurantServlet] GET failed", e);
            ResponseUtil.sendError(
                response,
                HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                "Failed to load restaurants from the database."
            );
        }
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        if (!requireAdmin(request, response)) return;

        Map<String, String> fields = ResponseUtil.readRequestFields(request);
        Restaurant r = new Restaurant();
        Map<String, String> errors = populateAndValidate(r, fields, false);
        if (!errors.isEmpty()) {
            ResponseUtil.sendValidationErrors(response, errors);
            return;
        }

        try {
            Restaurant created = restaurantDAO.create(r);
            ResponseUtil.sendSuccessWithData(
                response,
                HttpServletResponse.SC_CREATED,
                "Restaurant '" + created.getName() + "' added successfully.",
                "restaurant",
                created.toJson(false)
            );
        } catch (SQLException e) {
            getServletContext().log("[RestaurantServlet] POST failed", e);
            ResponseUtil.sendError(
                response,
                HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                "Unable to add restaurant to the database."
            );
        }
    }

    @Override
    protected void doPut(HttpServletRequest request, HttpServletResponse response) throws IOException {
        if (!requireAdmin(request, response)) return;

        Map<String, String> fields = ResponseUtil.readRequestFields(request);
        Long id = extractIdFromPath(request.getPathInfo());
        if (id == null) {
            id = parseLong(fields.get("id"));
        }
        if (id == null || id <= 0) {
            ResponseUtil.sendError(response, HttpServletResponse.SC_BAD_REQUEST, "Valid restaurant ID is required.");
            return;
        }

        try {
            Restaurant existing = restaurantDAO.findById(id);
            if (existing == null) {
                ResponseUtil.sendError(response, HttpServletResponse.SC_NOT_FOUND, "Restaurant not found.");
                return;
            }

            // Fast availability-only toggle if only isOpen is provided
            if (fields.containsKey("isOpen") && !fields.containsKey("name")) {
                boolean isOpen = Boolean.parseBoolean(fields.get("isOpen"));
                restaurantDAO.updateAvailability(id, isOpen);
                existing.setOpen(isOpen);
                ResponseUtil.sendSuccessWithData(
                    response,
                    HttpServletResponse.SC_OK,
                    existing.getName() + " marked as " + (isOpen ? "Open" : "Closed") + ".",
                    "restaurant",
                    existing.toJson(false)
                );
                return;
            }

            Map<String, String> errors = populateAndValidate(existing, fields, true);
            if (!errors.isEmpty()) {
                ResponseUtil.sendValidationErrors(response, errors);
                return;
            }

            restaurantDAO.update(existing);
            ResponseUtil.sendSuccessWithData(
                response,
                HttpServletResponse.SC_OK,
                "Restaurant '" + existing.getName() + "' updated successfully.",
                "restaurant",
                existing.toJson(false)
            );
        } catch (SQLException e) {
            getServletContext().log("[RestaurantServlet] PUT failed", e);
            ResponseUtil.sendError(
                response,
                HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                "Unable to update restaurant in the database."
            );
        }
    }

    @Override
    protected void doDelete(HttpServletRequest request, HttpServletResponse response) throws IOException {
        if (!requireAdmin(request, response)) return;

        Long id = extractIdFromPath(request.getPathInfo());
        if (id == null) {
            id = parseLong(request.getParameter("id"));
        }
        if (id == null || id <= 0) {
            ResponseUtil.sendError(response, HttpServletResponse.SC_BAD_REQUEST, "Valid restaurant ID is required.");
            return;
        }

        try {
            boolean deleted = restaurantDAO.delete(id);
            if (!deleted) {
                ResponseUtil.sendError(response, HttpServletResponse.SC_NOT_FOUND, "Restaurant not found.");
                return;
            }
            ResponseUtil.sendSuccess(response, HttpServletResponse.SC_OK, "Restaurant deleted successfully.");
        } catch (SQLException e) {
            getServletContext().log("[RestaurantServlet] DELETE failed", e);
            ResponseUtil.sendError(
                response,
                HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                "Unable to delete restaurant from the database."
            );
        }
    }

    private Map<String, String> populateAndValidate(Restaurant r, Map<String, String> f, boolean isUpdate) {
        Map<String, String> errors = new LinkedHashMap<>();

        String name = ValidationUtil.cleanText(f.getOrDefault("name", isUpdate ? r.getName() : ""));
        String description = ValidationUtil.cleanText(f.getOrDefault("description", isUpdate && r.getDescription() != null ? r.getDescription() : ""));
        String cuisines = ValidationUtil.cleanText(f.getOrDefault("cuisines", isUpdate ? r.getCuisines() : ""));
        String area = ValidationUtil.cleanText(f.getOrDefault("area", isUpdate ? r.getArea() : ""));
        String address = ValidationUtil.cleanText(f.getOrDefault("address", isUpdate ? r.getAddress() : area));
        String deliveryTime = ValidationUtil.cleanText(f.getOrDefault("deliveryTime", isUpdate ? r.getDeliveryTime() : "25-30"));
        String offer = ValidationUtil.cleanText(f.getOrDefault("offer", isUpdate && r.getOffer() != null ? r.getOffer() : ""));
        String image = ValidationUtil.cleanText(f.getOrDefault("image", isUpdate ? r.getImage() : "assets/images/foods/biryani.jpg"));

        if (ValidationUtil.isBlank(name) || name.length() < 2) {
            errors.put("name", "Restaurant name must be at least 2 characters.");
        }
        if (ValidationUtil.isBlank(cuisines)) {
            errors.put("cuisines", "Please specify at least one cuisine.");
        }
        if (ValidationUtil.isBlank(area)) {
            errors.put("area", "Area / locality is required.");
        }

        int costForTwo = isUpdate ? r.getCostForTwo() : 450;
        if (f.containsKey("costForTwo") && !ValidationUtil.isBlank(f.get("costForTwo"))) {
            try {
                costForTwo = Integer.parseInt(f.get("costForTwo").trim());
                if (costForTwo < 50 || costForTwo > 10000) {
                    errors.put("costForTwo", "Cost for two must be between ₹50 and ₹10,000.");
                }
            } catch (NumberFormatException e) {
                errors.put("costForTwo", "Cost for two must be a valid number.");
            }
        }

        r.setName(name);
        r.setDescription(description);
        r.setCuisines(cuisines);
        r.setArea(area);
        r.setAddress(ValidationUtil.isBlank(address) ? area : address);
        r.setDeliveryTime(ValidationUtil.isBlank(deliveryTime) ? "25-30" : deliveryTime);
        r.setCostForTwo(costForTwo);
        r.setOffer(offer);
        r.setImage(ValidationUtil.isBlank(image) ? "assets/images/foods/biryani.jpg" : image);
        if (f.containsKey("pureVeg")) {
            r.setPureVeg(Boolean.parseBoolean(f.get("pureVeg")));
        }
        if (f.containsKey("isOpen")) {
            r.setOpen(Boolean.parseBoolean(f.get("isOpen")));
        }
        return errors;
    }

    private boolean requireAdmin(HttpServletRequest request, HttpServletResponse response) throws IOException {
        HttpSession session = request.getSession(false);
        if (session == null || session.getAttribute(AppConfig.SESSION_USER_ID) == null) {
            ResponseUtil.sendError(response, HttpServletResponse.SC_UNAUTHORIZED, "Please log in as an administrator.");
            return false;
        }
        String role = String.valueOf(session.getAttribute(AppConfig.SESSION_USER_ROLE));
        if (!AppConfig.ROLE_ADMIN.equalsIgnoreCase(role)) {
            ResponseUtil.sendError(response, HttpServletResponse.SC_FORBIDDEN, "Access denied. Admin privileges required.");
            return false;
        }
        return true;
    }

    private Long extractIdFromPath(String pathInfo) {
        if (pathInfo == null || pathInfo.equals("/") || pathInfo.isBlank()) return null;
        String clean = pathInfo.startsWith("/") ? pathInfo.substring(1) : pathInfo;
        return parseLong(clean.split("/")[0]);
    }

    private Long parseLong(String value) {
        if (value == null || value.isBlank()) return null;
        try {
            return Long.parseLong(value.trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
