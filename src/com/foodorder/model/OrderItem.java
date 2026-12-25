package com.foodorder.model;

import com.foodorder.util.JsonUtil;
import java.io.Serializable;
import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * OrderItem Model representing a purchased food snapshot in `order_items`.
 */
public class OrderItem implements Serializable {

    private static final long serialVersionUID = 1L;

    private long id;
    private long orderId;
    private Long foodId;
    private String restaurantName;
    private String foodName;
    private String foodImage;
    private boolean veg;
    private BigDecimal unitPrice = BigDecimal.ZERO;
    private int quantity;
    private BigDecimal lineTotal = BigDecimal.ZERO;

    public long getId() { return id; }
    public void setId(long id) { this.id = id; }

    public long getOrderId() { return orderId; }
    public void setOrderId(long orderId) { this.orderId = orderId; }

    public Long getFoodId() { return foodId; }
    public void setFoodId(Long foodId) { this.foodId = foodId; }

    public String getRestaurantName() { return restaurantName; }
    public void setRestaurantName(String restaurantName) { this.restaurantName = restaurantName; }

    public String getFoodName() { return foodName; }
    public void setFoodName(String foodName) { this.foodName = foodName; }

    public String getFoodImage() { return foodImage; }
    public void setFoodImage(String foodImage) { this.foodImage = foodImage; }

    public boolean isVeg() { return veg; }
    public void setVeg(boolean veg) { this.veg = veg; }

    public BigDecimal getUnitPrice() { return unitPrice; }
    public void setUnitPrice(BigDecimal unitPrice) {
        this.unitPrice = unitPrice != null ? unitPrice : BigDecimal.ZERO;
    }

    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }

    public BigDecimal getLineTotal() { return lineTotal; }
    public void setLineTotal(BigDecimal lineTotal) {
        this.lineTotal = lineTotal != null ? lineTotal : BigDecimal.ZERO;
    }

    public String toJson() {
        return "{"
            + "\"id\":" + id
            + ",\"foodId\":" + (foodId != null ? foodId : "null")
            + ",\"restaurantName\":" + JsonUtil.quote(restaurantName != null ? restaurantName : "")
            + ",\"name\":" + JsonUtil.quote(foodName)
            + ",\"image\":" + JsonUtil.quote(foodImage != null ? foodImage : "assets/images/foods/paneer-tikka.jpg")
            + ",\"isVeg\":" + veg
            + ",\"price\":" + unitPrice.setScale(2, RoundingMode.HALF_UP).toPlainString()
            + ",\"quantity\":" + quantity
            + ",\"lineTotal\":" + lineTotal.setScale(2, RoundingMode.HALF_UP).toPlainString()
            + "}";
    }
}
