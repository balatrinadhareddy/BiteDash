package com.foodorder.model;

import com.foodorder.util.JsonUtil;
import java.io.Serializable;
import java.sql.Timestamp;

/**
 * Address Model (JavaBean) representing a row in the `addresses` table.
 */
public class Address implements Serializable {

    private static final long serialVersionUID = 1L;

    private long id;
    private long userId;
    private String label;
    private String recipientName;
    private String phone;
    private String addressLine;
    private String cityArea;
    private boolean isDefault;
    private Timestamp createdAt;
    private Timestamp updatedAt;

    public long getId() { return id; }
    public void setId(long id) { this.id = id; }

    public long getUserId() { return userId; }
    public void setUserId(long userId) { this.userId = userId; }

    public String getLabel() { return label; }
    public void setLabel(String label) { this.label = label; }

    public String getRecipientName() { return recipientName; }
    public void setRecipientName(String recipientName) { this.recipientName = recipientName; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getAddressLine() { return addressLine; }
    public void setAddressLine(String addressLine) { this.addressLine = addressLine; }

    public String getCityArea() { return cityArea; }
    public void setCityArea(String cityArea) { this.cityArea = cityArea; }

    public boolean isDefault() { return isDefault; }
    public void setDefault(boolean isDefault) { this.isDefault = isDefault; }

    public Timestamp getCreatedAt() { return createdAt; }
    public void setCreatedAt(Timestamp createdAt) { this.createdAt = createdAt; }

    public Timestamp getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Timestamp updatedAt) { this.updatedAt = updatedAt; }

    public String toJson() {
        return "{"
            + "\"id\":" + id
            + ",\"userId\":" + userId
            + ",\"label\":" + JsonUtil.quote(label)
            + ",\"recipientName\":" + JsonUtil.quote(recipientName != null ? recipientName : "")
            + ",\"phone\":" + JsonUtil.quote(phone)
            + ",\"addressLine\":" + JsonUtil.quote(addressLine)
            + ",\"cityArea\":" + JsonUtil.quote(cityArea)
            + ",\"isDefault\":" + isDefault
            + "}";
    }
}
