package com.foodorder.model;

import com.foodorder.util.JsonUtil;
import java.io.Serializable;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/**
 * Order Model representing a customer order header in the `orders` table.
 */
public class Order implements Serializable {

    private static final long serialVersionUID = 1L;

    public static final Set<String> VALID_STATUSES = Set.of(
        "PENDING", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"
    );

    public static final Set<String> VALID_PAYMENT_METHODS = Set.of("COD", "SIMULATED_ONLINE");

    private long id;
    private String orderCode;
    private long userId;
    private String userName;
    private String userEmail;
    private Long restaurantId;
    private String restaurantName;
    private String restaurantImage;
    private String deliveryName;
    private String deliveryPhone;
    private String deliveryAddress;
    private String deliveryNotes;
    private String paymentMethod;   // COD or SIMULATED_ONLINE
    private String paymentStatus;   // PENDING or SIMULATED_PAID
    private String status;          // PENDING..CANCELLED
    private BigDecimal subtotal = BigDecimal.ZERO;
    private BigDecimal packagingFee = BigDecimal.ZERO;
    private BigDecimal deliveryFee = BigDecimal.ZERO;
    private BigDecimal taxAmount = BigDecimal.ZERO;
    private BigDecimal totalAmount = BigDecimal.ZERO;
    private Timestamp createdAt;
    private Timestamp updatedAt;
    private List<OrderItem> items = new ArrayList<>();

    public long getId() { return id; }
    public void setId(long id) { this.id = id; }

    public String getOrderCode() { return orderCode; }
    public void setOrderCode(String orderCode) { this.orderCode = orderCode; }

    public long getUserId() { return userId; }
    public void setUserId(long userId) { this.userId = userId; }

    public String getUserName() { return userName; }
    public void setUserName(String userName) { this.userName = userName; }

    public String getUserEmail() { return userEmail; }
    public void setUserEmail(String userEmail) { this.userEmail = userEmail; }

    public Long getRestaurantId() { return restaurantId; }
    public void setRestaurantId(Long restaurantId) { this.restaurantId = restaurantId; }

    public String getRestaurantName() { return restaurantName; }
    public void setRestaurantName(String restaurantName) { this.restaurantName = restaurantName; }

    public String getRestaurantImage() { return restaurantImage; }
    public void setRestaurantImage(String restaurantImage) { this.restaurantImage = restaurantImage; }

    public String getDeliveryName() { return deliveryName; }
    public void setDeliveryName(String deliveryName) { this.deliveryName = deliveryName; }

    public String getDeliveryPhone() { return deliveryPhone; }
    public void setDeliveryPhone(String deliveryPhone) { this.deliveryPhone = deliveryPhone; }

    public String getDeliveryAddress() { return deliveryAddress; }
    public void setDeliveryAddress(String deliveryAddress) { this.deliveryAddress = deliveryAddress; }

    public String getDeliveryNotes() { return deliveryNotes; }
    public void setDeliveryNotes(String deliveryNotes) { this.deliveryNotes = deliveryNotes; }

    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }

    public String getPaymentStatus() { return paymentStatus; }
    public void setPaymentStatus(String paymentStatus) { this.paymentStatus = paymentStatus; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public BigDecimal getSubtotal() { return subtotal; }
    public void setSubtotal(BigDecimal subtotal) { this.subtotal = subtotal != null ? subtotal : BigDecimal.ZERO; }

    public BigDecimal getPackagingFee() { return packagingFee; }
    public void setPackagingFee(BigDecimal packagingFee) { this.packagingFee = packagingFee != null ? packagingFee : BigDecimal.ZERO; }

    public BigDecimal getDeliveryFee() { return deliveryFee; }
    public void setDeliveryFee(BigDecimal deliveryFee) { this.deliveryFee = deliveryFee != null ? deliveryFee : BigDecimal.ZERO; }

    public BigDecimal getTaxAmount() { return taxAmount; }
    public void setTaxAmount(BigDecimal taxAmount) { this.taxAmount = taxAmount != null ? taxAmount : BigDecimal.ZERO; }

    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount != null ? totalAmount : BigDecimal.ZERO; }

    public Timestamp getCreatedAt() { return createdAt; }
    public void setCreatedAt(Timestamp createdAt) { this.createdAt = createdAt; }

    public Timestamp getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Timestamp updatedAt) { this.updatedAt = updatedAt; }

    public List<OrderItem> getItems() { return items; }
    public void setItems(List<OrderItem> items) { this.items = items != null ? items : new ArrayList<>(); }

    public static String normalizeStatus(String status) {
        if (status == null) return "";
        String norm = status.trim().toUpperCase().replace('-', '_').replace(' ', '_');
        return VALID_STATUSES.contains(norm) ? norm : "";
    }

    public static String formatPaymentMethodLabel(String method) {
        return "SIMULATED_ONLINE".equalsIgnoreCase(method)
            ? "Simulated Online Payment (Demo)"
            : "Cash on Delivery";
    }

    public String toJson() {
        StringBuilder itemsJson = new StringBuilder("[");
        for (int i = 0; i < items.size(); i++) {
            if (i > 0) itemsJson.append(',');
            itemsJson.append(items.get(i).toJson());
        }
        itemsJson.append(']');

        String createdStr = createdAt != null ? createdAt.toInstant().toString() : null;
        return "{"
            + "\"id\":" + id
            + ",\"orderCode\":" + JsonUtil.quote(orderCode)
            + ",\"userId\":" + userId
            + ",\"userName\":" + JsonUtil.quote(userName != null ? userName : deliveryName)
            + ",\"userEmail\":" + JsonUtil.quote(userEmail != null ? userEmail : "")
            + ",\"restaurantId\":" + (restaurantId != null ? restaurantId : "null")
            + ",\"restaurantName\":" + JsonUtil.quote(restaurantName)
            + ",\"restaurantImage\":" + JsonUtil.quote(restaurantImage != null ? restaurantImage : "assets/images/foods/biryani.jpg")
            + ",\"deliveryName\":" + JsonUtil.quote(deliveryName)
            + ",\"deliveryPhone\":" + JsonUtil.quote(deliveryPhone)
            + ",\"deliveryAddress\":" + JsonUtil.quote(deliveryAddress)
            + ",\"deliveryNotes\":" + JsonUtil.quote(deliveryNotes != null ? deliveryNotes : "")
            + ",\"paymentMethod\":" + JsonUtil.quote(paymentMethod)
            + ",\"paymentMethodLabel\":" + JsonUtil.quote(formatPaymentMethodLabel(paymentMethod))
            + ",\"paymentStatus\":" + JsonUtil.quote(paymentStatus)
            + ",\"status\":" + JsonUtil.quote(status)
            + ",\"subtotal\":" + subtotal.setScale(2, RoundingMode.HALF_UP).toPlainString()
            + ",\"packagingFee\":" + packagingFee.setScale(2, RoundingMode.HALF_UP).toPlainString()
            + ",\"deliveryFee\":" + deliveryFee.setScale(2, RoundingMode.HALF_UP).toPlainString()
            + ",\"tax\":" + taxAmount.setScale(2, RoundingMode.HALF_UP).toPlainString()
            + ",\"total\":" + totalAmount.setScale(2, RoundingMode.HALF_UP).toPlainString()
            + ",\"createdAt\":" + JsonUtil.quote(createdStr)
            + ",\"items\":" + itemsJson
            + "}";
    }
}
