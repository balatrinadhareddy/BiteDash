package com.foodorder.model;

import com.foodorder.util.JsonUtil;
import java.io.Serializable;
import java.sql.Timestamp;

/**
 * User Model (POJO / JavaBean) representing a row in the `users` table.
 * Implements Serializable so safe instances can reside in HttpSession.
 */
public class User implements Serializable {

    private static final long serialVersionUID = 1L;

    private long id;
    private String name;
    private String email;
    private String phone;
    private String passwordHash;
    private String role;
    private boolean active;
    private Timestamp createdAt;
    private Timestamp updatedAt;

    public User() {
        this.role = "CUSTOMER";
        this.active = true;
    }

    public User(String name, String email, String phone, String passwordHash, String role) {
        this.name = name;
        this.email = email;
        this.phone = phone;
        this.passwordHash = passwordHash;
        this.role = role != null ? role : "CUSTOMER";
        this.active = true;
    }

    public long getId() {
        return id;
    }

    public void setId(long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public Timestamp getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Timestamp createdAt) {
        this.createdAt = createdAt;
    }

    public Timestamp getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Timestamp updatedAt) {
        this.updatedAt = updatedAt;
    }

    /**
     * Returns a copy of this User without the password hash for safe session storage.
     */
    public User toSafeCopy() {
        User copy = new User();
        copy.setId(this.id);
        copy.setName(this.name);
        copy.setEmail(this.email);
        copy.setPhone(this.phone);
        copy.setRole(this.role);
        copy.setActive(this.active);
        copy.setCreatedAt(this.createdAt);
        copy.setUpdatedAt(this.updatedAt);
        return copy;
    }

    /**
     * Serializes public user attributes to JSON. NEVER includes passwordHash.
     */
    public String toJson() {
        String createdStr = createdAt != null ? createdAt.toInstant().toString() : null;
        return "{"
            + "\"id\":" + id
            + ",\"name\":" + JsonUtil.quote(name)
            + ",\"email\":" + JsonUtil.quote(email)
            + ",\"phone\":" + JsonUtil.quote(phone)
            + ",\"role\":" + JsonUtil.quote(role)
            + ",\"active\":" + active
            + ",\"joinedAt\":" + JsonUtil.quote(createdStr)
            + "}";
    }
}
