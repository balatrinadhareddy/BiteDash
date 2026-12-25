package com.foodorder.model;

import com.foodorder.util.JsonUtil;
import java.io.Serializable;
import java.math.BigDecimal;
import java.sql.Timestamp;

/**
 * Food Model (JavaBean) representing a row in the `foods` table.
 */
public class Food implements Serializable {

    private static final long serialVersionUID = 1L;

    private long id;
    private long restaurantId;
    private String restaurantName;
    private String deliveryTime;
    private boolean restaurantOpen = true;
    private String name;
    private String category;
    private String description;
    private BigDecimal price;
    private boolean veg;
    private boolean bestseller;
    private boolean available;
    private double rating;
    private String image;
    private Timestamp createdAt;
    private Timestamp updatedAt;

    public Food() {
        this.price = BigDecimal.ZERO;
        this.veg = true;
        this.available = true;
        this.rating = 4.4;
        this.image = "assets/images/foods/paneer-tikka.jpg";
    }

    public long getId() { return id; }
    public void setId(long id) { this.id = id; }

    public long getRestaurantId() { return restaurantId; }
    public void setRestaurantId(long restaurantId) { this.restaurantId = restaurantId; }

    public String getRestaurantName() { return restaurantName; }
    public void setRestaurantName(String restaurantName) { this.restaurantName = restaurantName; }

    public String getDeliveryTime() { return deliveryTime; }
    public void setDeliveryTime(String deliveryTime) { this.deliveryTime = deliveryTime; }

    public boolean isRestaurantOpen() { return restaurantOpen; }
    public void setRestaurantOpen(boolean restaurantOpen) { this.restaurantOpen = restaurantOpen; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price != null ? price : BigDecimal.ZERO; }

    public boolean isVeg() { return veg; }
    public void setVeg(boolean veg) { this.veg = veg; }

    public boolean isBestseller() { return bestseller; }
    public void setBestseller(boolean bestseller) { this.bestseller = bestseller; }

    public boolean isAvailable() { return available; }
    public void setAvailable(boolean available) { this.available = available; }

    public double getRating() { return rating; }
    public void setRating(double rating) { this.rating = rating; }

    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }

    public Timestamp getCreatedAt() { return createdAt; }
    public void setCreatedAt(Timestamp createdAt) { this.createdAt = createdAt; }

    public Timestamp getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Timestamp updatedAt) { this.updatedAt = updatedAt; }

    public String toJson() {
        return "{"
            + "\"id\":" + id
            + ",\"restaurantId\":" + restaurantId
            + ",\"restaurantName\":" + JsonUtil.quote(restaurantName != null ? restaurantName : "")
            + ",\"deliveryTime\":" + JsonUtil.quote(deliveryTime != null ? deliveryTime : "25-30")
            + ",\"isOpen\":" + restaurantOpen
            + ",\"name\":" + JsonUtil.quote(name)
            + ",\"category\":" + JsonUtil.quote(category)
            + ",\"description\":" + JsonUtil.quote(description != null ? description : "")
            + ",\"price\":" + price.stripTrailingZeros().toPlainString()
            + ",\"isVeg\":" + veg
            + ",\"bestseller\":" + bestseller
            + ",\"available\":" + available
            + ",\"rating\":" + rating
            + ",\"image\":" + JsonUtil.quote(image != null ? image : "assets/images/foods/paneer-tikka.jpg")
            + "}";
    }
}
