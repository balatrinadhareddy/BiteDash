package com.foodorder.model;

import com.foodorder.util.JsonUtil;
import java.io.Serializable;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * Restaurant Model (JavaBean) representing a row in the `restaurants` table.
 */
public class Restaurant implements Serializable {

    private static final long serialVersionUID = 1L;

    private long id;
    private String name;
    private String description;
    private String cuisines; // Comma-separated in MySQL
    private String area;
    private String address;
    private double rating;
    private int reviewCount;
    private String deliveryTime;
    private int costForTwo;
    private boolean pureVeg;
    private boolean open;
    private String offer;
    private String image;
    private Timestamp createdAt;
    private Timestamp updatedAt;
    private List<Food> menu = new ArrayList<>();

    public Restaurant() {
        this.rating = 4.2;
        this.deliveryTime = "25-30";
        this.costForTwo = 400;
        this.open = true;
        this.image = "assets/images/foods/biryani.jpg";
    }

    public long getId() { return id; }
    public void setId(long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getCuisines() { return cuisines; }
    public void setCuisines(String cuisines) { this.cuisines = cuisines; }

    public List<String> getCuisineList() {
        if (cuisines == null || cuisines.trim().isEmpty()) return List.of();
        return Arrays.stream(cuisines.split(","))
            .map(String::trim)
            .filter(s -> !s.isEmpty())
            .toList();
    }

    public String getArea() { return area; }
    public void setArea(String area) { this.area = area; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public double getRating() { return rating; }
    public void setRating(double rating) { this.rating = rating; }

    public int getReviewCount() { return reviewCount; }
    public void setReviewCount(int reviewCount) { this.reviewCount = reviewCount; }

    public String getDeliveryTime() { return deliveryTime; }
    public void setDeliveryTime(String deliveryTime) { this.deliveryTime = deliveryTime; }

    public int getCostForTwo() { return costForTwo; }
    public void setCostForTwo(int costForTwo) { this.costForTwo = costForTwo; }

    public boolean isPureVeg() { return pureVeg; }
    public void setPureVeg(boolean pureVeg) { this.pureVeg = pureVeg; }

    public boolean isOpen() { return open; }
    public void setOpen(boolean open) { this.open = open; }

    public String getOffer() { return offer; }
    public void setOffer(String offer) { this.offer = offer; }

    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }

    public Timestamp getCreatedAt() { return createdAt; }
    public void setCreatedAt(Timestamp createdAt) { this.createdAt = createdAt; }

    public Timestamp getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Timestamp updatedAt) { this.updatedAt = updatedAt; }

    public List<Food> getMenu() { return menu; }
    public void setMenu(List<Food> menu) { this.menu = menu != null ? menu : new ArrayList<>(); }

    public String toJson(boolean includeMenu) {
        StringBuilder cuisinesJson = new StringBuilder("[");
        List<String> list = getCuisineList();
        for (int i = 0; i < list.size(); i++) {
            if (i > 0) cuisinesJson.append(',');
            cuisinesJson.append(JsonUtil.quote(list.get(i)));
        }
        cuisinesJson.append(']');

        StringBuilder sb = new StringBuilder();
        sb.append('{')
          .append("\"id\":").append(id)
          .append(",\"name\":").append(JsonUtil.quote(name))
          .append(",\"description\":").append(JsonUtil.quote(description != null ? description : ""))
          .append(",\"cuisines\":").append(cuisinesJson)
          .append(",\"cuisinesText\":").append(JsonUtil.quote(cuisines != null ? cuisines : ""))
          .append(",\"area\":").append(JsonUtil.quote(area != null ? area : ""))
          .append(",\"address\":").append(JsonUtil.quote(address != null ? address : ""))
          .append(",\"rating\":").append(rating)
          .append(",\"reviewCount\":").append(reviewCount)
          .append(",\"deliveryTime\":").append(JsonUtil.quote(deliveryTime != null ? deliveryTime : "25-30"))
          .append(",\"costForTwo\":").append(costForTwo)
          .append(",\"pureVeg\":").append(pureVeg)
          .append(",\"isOpen\":").append(open)
          .append(",\"offer\":").append(JsonUtil.quote(offer != null ? offer : ""))
          .append(",\"image\":").append(JsonUtil.quote(image != null ? image : "assets/images/foods/biryani.jpg"));

        if (includeMenu) {
            sb.append(",\"menu\":[");
            for (int i = 0; i < menu.size(); i++) {
                if (i > 0) sb.append(',');
                sb.append(menu.get(i).toJson());
            }
            sb.append(']');
        }
        sb.append('}');
        return sb.toString();
    }

    public String toJson() {
        return toJson(false);
    }
}
