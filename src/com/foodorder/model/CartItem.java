package com.foodorder.model;

import com.foodorder.util.JsonUtil;
import java.io.Serializable;
import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * CartItem Model representing a single line item in a customer's shopping cart,
 * hydrated with authoritative price & availability from `foods` and `restaurants`.
 */
public class CartItem implements Serializable {

    private static final long serialVersionUID = 1L;

    private long id;
    private long userId;
    private long foodId;
    private long restaurantId;
    private String restaurantName;
    private boolean restaurantOpen = true;
    private String name;
    private String category;
    private String image;
    private boolean veg;
    private boolean available = true;
    private BigDecimal unitPrice = BigDecimal.ZERO;
    private int quantity;

    public long getId() { return id; }
    public void setId(long id) { this.id = id; }

    public long getUserId() { return userId; }
    public void setUserId(long userId) { this.userId = userId; }

    public long getFoodId() { return foodId; }
    public void setFoodId(long foodId) { this.foodId = foodId; }

    public long getRestaurantId() { return restaurantId; }
    public void setRestaurantId(long restaurantId) { this.restaurantId = restaurantId; }

    public String getRestaurantName() { return restaurantName; }
    public void setRestaurantName(String restaurantName) { this.restaurantName = restaurantName; }

    public boolean isRestaurantOpen() { return restaurantOpen; }
    public void setRestaurantOpen(boolean restaurantOpen) { this.restaurantOpen = restaurantOpen; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }

    public boolean isVeg() { return veg; }
    public void setVeg(boolean veg) { this.veg = veg; }

    public boolean isAvailable() { return available; }
    public void setAvailable(boolean available) { this.available = available; }

    public BigDecimal getUnitPrice() { return unitPrice; }
    public void setUnitPrice(BigDecimal unitPrice) {
        this.unitPrice = unitPrice != null ? unitPrice : BigDecimal.ZERO;
    }

    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }

    /** Server-computed line subtotal = unitPrice * quantity */
    public BigDecimal getLineTotal() {
        return unitPrice.multiply(BigDecimal.valueOf(quantity)).setScale(2, RoundingMode.HALF_UP);
    }

    public String toJson() {
        return "{"
            + "\"cartItemId\":" + id
            + ",\"id\":" + foodId
            + ",\"foodId\":" + foodId
            + ",\"restaurantId\":" + restaurantId
            + ",\"restaurantName\":" + JsonUtil.quote(restaurantName != null ? restaurantName : "")
            + ",\"restaurantOpen\":" + restaurantOpen
            + ",\"name\":" + JsonUtil.quote(name)
            + ",\"category\":" + JsonUtil.quote(category != null ? category : "")
            + ",\"image\":" + JsonUtil.quote(image != null ? image : "assets/images/foods/paneer-tikka.jpg")
            + ",\"isVeg\":" + veg
            + ",\"available\":" + available
            + ",\"price\":" + unitPrice.setScale(2, RoundingMode.HALF_UP).toPlainString()
            + ",\"quantity\":" + quantity
            + ",\"lineTotal\":" + getLineTotal().toPlainString()
            + "}";
    }
}
