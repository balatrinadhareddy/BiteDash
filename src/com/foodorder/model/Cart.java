package com.foodorder.model;

import com.foodorder.config.AppConfig;
import java.io.Serializable;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

/**
 * Cart Model representing a customer's complete shopping cart.
 * Performs ALL authoritative monetary calculations server-side using BigDecimal.
 */
public class Cart implements Serializable {

    private static final long serialVersionUID = 1L;

    private final List<CartItem> items;
    private int itemCount;
    private BigDecimal subtotal = BigDecimal.ZERO;
    private BigDecimal packagingFee = BigDecimal.ZERO;
    private BigDecimal deliveryFee = BigDecimal.ZERO;
    private BigDecimal tax = BigDecimal.ZERO;
    private BigDecimal total = BigDecimal.ZERO;
    private BigDecimal freeDeliveryThreshold = BigDecimal.valueOf(AppConfig.FREE_DELIVERY_THRESHOLD);
    private BigDecimal amountForFreeDelivery = BigDecimal.ZERO;
    private boolean hasUnavailableItems;

    public Cart(List<CartItem> items) {
        this.items = items != null ? items : new ArrayList<>();
        recalculate();
    }

    /**
     * Authoritative server-side bill calculation.
     */
    public final void recalculate() {
        BigDecimal runningSubtotal = BigDecimal.ZERO;
        int count = 0;
        boolean unavailableFound = false;

        for (CartItem item : items) {
            count += item.getQuantity();
            runningSubtotal = runningSubtotal.add(item.getLineTotal());
            if (!item.isAvailable() || !item.isRestaurantOpen()) {
                unavailableFound = true;
            }
        }

        this.itemCount = count;
        this.hasUnavailableItems = unavailableFound;
        this.subtotal = runningSubtotal.setScale(2, RoundingMode.HALF_UP);

        if (this.subtotal.compareTo(BigDecimal.ZERO) == 0) {
            this.packagingFee = BigDecimal.ZERO;
            this.deliveryFee = BigDecimal.ZERO;
            this.tax = BigDecimal.ZERO;
            this.total = BigDecimal.ZERO;
            this.amountForFreeDelivery = this.freeDeliveryThreshold;
            return;
        }

        this.packagingFee = BigDecimal.valueOf(AppConfig.PACKAGING_FEE).setScale(2, RoundingMode.HALF_UP);

        if (this.subtotal.compareTo(this.freeDeliveryThreshold) >= 0) {
            this.deliveryFee = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            this.amountForFreeDelivery = BigDecimal.ZERO;
        } else {
            this.deliveryFee = BigDecimal.valueOf(AppConfig.DELIVERY_FEE).setScale(2, RoundingMode.HALF_UP);
            this.amountForFreeDelivery = this.freeDeliveryThreshold.subtract(this.subtotal).setScale(2, RoundingMode.HALF_UP);
        }

        this.tax = this.subtotal
            .multiply(BigDecimal.valueOf(AppConfig.TAX_RATE))
            .setScale(0, RoundingMode.HALF_UP)
            .setScale(2, RoundingMode.HALF_UP);

        this.total = this.subtotal
            .add(this.packagingFee)
            .add(this.deliveryFee)
            .add(this.tax)
            .setScale(2, RoundingMode.HALF_UP);
    }

    public List<CartItem> getItems() { return items; }
    public int getItemCount() { return itemCount; }
    public BigDecimal getSubtotal() { return subtotal; }
    public BigDecimal getPackagingFee() { return packagingFee; }
    public BigDecimal getDeliveryFee() { return deliveryFee; }
    public BigDecimal getTax() { return tax; }
    public BigDecimal getTotal() { return total; }
    public BigDecimal getFreeDeliveryThreshold() { return freeDeliveryThreshold; }
    public BigDecimal getAmountForFreeDelivery() { return amountForFreeDelivery; }
    public boolean isHasUnavailableItems() { return hasUnavailableItems; }

    public String toJson() {
        StringBuilder itemsJson = new StringBuilder("[");
        for (int i = 0; i < items.size(); i++) {
            if (i > 0) itemsJson.append(',');
            itemsJson.append(items.get(i).toJson());
        }
        itemsJson.append(']');

        return "{"
            + "\"items\":" + itemsJson
            + ",\"itemCount\":" + itemCount
            + ",\"subtotal\":" + subtotal.toPlainString()
            + ",\"packagingFee\":" + packagingFee.toPlainString()
            + ",\"deliveryFee\":" + deliveryFee.toPlainString()
            + ",\"tax\":" + tax.toPlainString()
            + ",\"total\":" + total.toPlainString()
            + ",\"freeDeliveryThreshold\":" + freeDeliveryThreshold.toPlainString()
            + ",\"amountForFreeDelivery\":" + amountForFreeDelivery.toPlainString()
            + ",\"hasUnavailableItems\":" + hasUnavailableItems
            + "}";
    }
}
