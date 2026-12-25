package com.foodorder.controller.menu;

import com.foodorder.config.AppConfig;
import com.foodorder.dao.FoodDAO;
import com.foodorder.dao.RestaurantDAO;
import com.foodorder.model.Food;
import com.foodorder.util.JsonUtil;
import com.foodorder.util.ResponseUtil;
import com.foodorder.util.ValidationUtil;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.math.BigDecimal;
import java.sql.SQLException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Food Menu Controller Servlet:
 *   GET    /api/foods                -> list/search/filter/sort foods (?restaurantId=&q=&category=&veg=&available=&bestseller=&sort=price_asc|price_desc|rating|name)
 *   GET    /api/foods/categories     -> list distinct food categories
 *   GET    /api/foods/{id}           -> single food item details
 *   POST   /api/foods                -> [ADMIN] create food item
 *   PUT    /api/foods/{id}           -> [ADMIN] edit food details/price or toggle availability
 *   DELETE /api/foods/{id}           -> [ADMIN] delete food item
 */
@WebServlet("/api/foods/*")
public class FoodServlet extends HttpServlet {

    private final FoodDAO foodDAO = new FoodDAO();
    private final RestaurantDAO restaurantDAO = new RestaurantDAO();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String pathInfo = request.getPathInfo();

        try {
            // Distinct categories endpoint
            if ("/categories".equalsIgnoreCase(pathInfo)) {
                Long restId = parseLong(request.getParameter("restaurantId"));
                List<String> categories = foodDAO.findDistinctCategories(restId);
                StringBuilder json = new StringBuilder("[");
                for (int i = 0; i < categories.size(); i++) {
                    if (i > 0) json.append(',');
                    json.append(JsonUtil.quote(categories.get(i)));
                }
                json.append(']');
                ResponseUtil.sendSuccessWithData(response, HttpServletResponse.SC_OK, "Categories loaded.", "categories", json.toString());
                return;
            }

            // Single food item
            Long pathId = extractIdFromPath(pathInfo);
            if (pathId != null) {
                Food food = foodDAO.findById(pathId);
                if (food == null) {
                    ResponseUtil.sendError(response, HttpServletResponse.SC_NOT_FOUND, "Food item not found.");
                    return;
                }
                ResponseUtil.sendSuccessWithData(response, HttpServletResponse.SC_OK, "Food item fetched.", "food", food.toJson());
                return;
            }

            Long restaurantId = parseLong(request.getParameter("restaurantId"));
            String search = request.getParameter("q");
            String category = request.getParameter("category");
            boolean vegOnly = "true".equalsIgnoreCase(request.getParameter("veg"));
            boolean availableOnly = "true".equalsIgnoreCase(request.getParameter("available"));
            boolean bestsellersOnly = "true".equalsIgnoreCase(request.getParameter("bestseller"));
            String sortBy = request.getParameter("sort");

            List<Food> foods = foodDAO.findFoods(restaurantId, search, category, vegOnly, availableOnly, bestsellersOnly, sortBy);
            StringBuilder json = new StringBuilder("[");
            for (int i = 0; i < foods.size(); i++) {
                if (i > 0) json.append(',');
                json.append(foods.get(i).toJson());
            }
            json.append(']');

            ResponseUtil.sendSuccessWithData(response, HttpServletResponse.SC_OK, "Food items fetched.", "foods", json.toString());
        } catch (SQLException e) {
            getServletContext().log("[FoodServlet] GET failed", e);
            ResponseUtil.sendError(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Failed to load food menu from database.");
        }
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        if (!requireAdmin(request, response)) return;

        Map<String, String> fields = ResponseUtil.readRequestFields(request);
        Food food = new Food();
        Map<String, String> errors = populateAndValidate(food, fields, false);
        if (!errors.isEmpty()) {
            ResponseUtil.sendValidationErrors(response, errors);
            return;
        }

        try {
            if (restaurantDAO.findById(food.getRestaurantId()) == null) {
                ResponseUtil.sendError(response, HttpServletResponse.SC_BAD_REQUEST, "Selected restaurant does not exist.");
                return;
            }
            Food created = foodDAO.create(food);
            ResponseUtil.sendSuccessWithData(
                response,
                HttpServletResponse.SC_CREATED,
                "Food item '" + created.getName() + "' added successfully.",
                "food",
                created.toJson()
            );
        } catch (SQLException e) {
            getServletContext().log("[FoodServlet] POST failed", e);
            ResponseUtil.sendError(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Unable to add food item.");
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
            ResponseUtil.sendError(response, HttpServletResponse.SC_BAD_REQUEST, "Valid food ID is required.");
            return;
        }

        try {
            Food existing = foodDAO.findById(id);
            if (existing == null) {
                ResponseUtil.sendError(response, HttpServletResponse.SC_NOT_FOUND, "Food item not found.");
                return;
            }

            // Fast availability-only toggle
            if (fields.containsKey("available") && !fields.containsKey("name") && !fields.containsKey("price")) {
                boolean available = Boolean.parseBoolean(fields.get("available"));
                foodDAO.updateAvailability(id, available);
                existing.setAvailable(available);
                ResponseUtil.sendSuccessWithData(
                    response,
                    HttpServletResponse.SC_OK,
                    existing.getName() + " marked as " + (available ? "Available" : "Sold Out") + ".",
                    "food",
                    existing.toJson()
                );
                return;
            }

            Map<String, String> errors = populateAndValidate(existing, fields, true);
            if (!errors.isEmpty()) {
                ResponseUtil.sendValidationErrors(response, errors);
                return;
            }

            foodDAO.update(existing);
            Food refreshed = foodDAO.findById(id);
            ResponseUtil.sendSuccessWithData(
                response,
                HttpServletResponse.SC_OK,
                "Food item '" + refreshed.getName() + "' updated successfully.",
                "food",
                refreshed.toJson()
            );
        } catch (SQLException e) {
            getServletContext().log("[FoodServlet] PUT failed", e);
            ResponseUtil.sendError(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Unable to update food item.");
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
            ResponseUtil.sendError(response, HttpServletResponse.SC_BAD_REQUEST, "Valid food ID is required.");
            return;
        }

        try {
            if (!foodDAO.delete(id)) {
                ResponseUtil.sendError(response, HttpServletResponse.SC_NOT_FOUND, "Food item not found.");
                return;
            }
            ResponseUtil.sendSuccess(response, HttpServletResponse.SC_OK, "Food item deleted successfully.");
        } catch (SQLException e) {
            getServletContext().log("[FoodServlet] DELETE failed", e);
            ResponseUtil.sendError(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Unable to delete food item.");
        }
    }

    private Map<String, String> populateAndValidate(Food f, Map<String, String> fields, boolean isUpdate) {
        Map<String, String> errors = new LinkedHashMap<>();

        if (fields.containsKey("restaurantId") || !isUpdate) {
            Long restId = parseLong(fields.get("restaurantId"));
            if (restId == null || restId <= 0) {
                errors.put("restaurantId", "Please select a valid restaurant.");
            } else {
                f.setRestaurantId(restId);
            }
        }

        String name = ValidationUtil.cleanText(fields.getOrDefault("name", isUpdate ? f.getName() : ""));
        String category = ValidationUtil.cleanText(fields.getOrDefault("category", isUpdate ? f.getCategory() : ""));
        String description = ValidationUtil.cleanText(fields.getOrDefault("description", isUpdate && f.getDescription() != null ? f.getDescription() : ""));
        String image = ValidationUtil.cleanText(fields.getOrDefault("image", isUpdate ? f.getImage() : "assets/images/foods/paneer-tikka.jpg"));

        if (ValidationUtil.isBlank(name) || name.length() < 2) {
            errors.put("name", "Dish name must be at least 2 characters.");
        }
        if (ValidationUtil.isBlank(category)) {
            errors.put("category", "Category is required (e.g. Pizza, Biryani, Desserts).");
        }

        if (fields.containsKey("price") || !isUpdate) {
            try {
                BigDecimal price = new BigDecimal(String.valueOf(fields.get("price")).trim());
                if (price.compareTo(BigDecimal.ONE) < 0 || price.compareTo(new BigDecimal("50000")) > 0) {
                    errors.put("price", "Price must be between ₹1 and ₹50,000.");
                } else {
                    f.setPrice(price);
                }
            } catch (Exception e) {
                errors.put("price", "Please enter a valid price.");
            }
        }

        f.setName(name);
        f.setCategory(category);
        f.setDescription(description);
        f.setImage(ValidationUtil.isBlank(image) ? "assets/images/foods/paneer-tikka.jpg" : image);
        if (fields.containsKey("isVeg")) {
            f.setVeg(Boolean.parseBoolean(fields.get("isVeg")));
        }
        if (fields.containsKey("bestseller")) {
            f.setBestseller(Boolean.parseBoolean(fields.get("bestseller")));
        }
        if (fields.containsKey("available")) {
            f.setAvailable(Boolean.parseBoolean(fields.get("available")));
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
