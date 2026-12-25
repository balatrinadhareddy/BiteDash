-- =============================================================================
-- NOTE: Superseded by database/database.sql (canonical 8-table schema:
-- users, restaurants, food_items, cart, cart_items, addresses, orders, order_items).
-- Run database/database.sql in MySQL 8.0 instead of this earlier draft.
-- =============================================================================
-- BiteDash — Online Food Ordering System
-- MySQL 8.0 Database Schema (Module: Customer Authentication)
-- =============================================================================

CREATE DATABASE IF NOT EXISTS online_food_ordering
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE online_food_ordering;

-- -----------------------------------------------------------------------------
-- Table: users
-- Stores customer and admin accounts. Passwords are stored ONLY as salted
-- PBKDF2WithHmacSHA256 hashes (format: pbkdf2_sha256$<iters>$<salt>$<hash>).
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id             BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name      VARCHAR(100) NOT NULL,
  email          VARCHAR(150) NOT NULL,
  phone          VARCHAR(15)  NOT NULL,
  password_hash  VARCHAR(255) NOT NULL,
  role           ENUM('CUSTOMER', 'ADMIN') NOT NULL DEFAULT 'CUSTOMER',
  is_active      TINYINT(1) NOT NULL DEFAULT 1,
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uk_users_email UNIQUE (email),
  INDEX idx_users_role (role),
  INDEX idx_users_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Table: user_addresses
-- Stores saved delivery addresses linked to registered users.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_addresses (
  id             BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id        BIGINT UNSIGNED NOT NULL,
  label          VARCHAR(40)  NOT NULL DEFAULT 'Home',
  address_line   VARCHAR(255) NOT NULL,
  city_area      VARCHAR(120) NOT NULL,
  phone          VARCHAR(15)  NOT NULL,
  is_default     TINYINT(1) NOT NULL DEFAULT 0,
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_addresses_user FOREIGN KEY (user_id)
    REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_addresses_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Table: restaurants
-- Stores partner restaurant profiles, ratings, delivery info & availability.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS restaurants (
  id             BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name           VARCHAR(120) NOT NULL,
  description    VARCHAR(500) NOT NULL DEFAULT '',
  cuisines       VARCHAR(255) NOT NULL,
  area           VARCHAR(120) NOT NULL,
  address        VARCHAR(255) NOT NULL,
  rating         DECIMAL(2,1) NOT NULL DEFAULT 4.2,
  review_count   INT UNSIGNED NOT NULL DEFAULT 0,
  delivery_time  VARCHAR(30)  NOT NULL DEFAULT '25-30',
  cost_for_two   INT UNSIGNED NOT NULL DEFAULT 400,
  is_pure_veg    TINYINT(1)   NOT NULL DEFAULT 0,
  is_open        TINYINT(1)   NOT NULL DEFAULT 1,
  offer_text     VARCHAR(120) NOT NULL DEFAULT '',
  image_url      VARCHAR(255) NOT NULL DEFAULT 'assets/images/foods/biryani.jpg',
  created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_restaurants_open (is_open),
  INDEX idx_restaurants_rating (rating)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Table: foods
-- Stores menu items belonging to each restaurant.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS foods (
  id             BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  restaurant_id  BIGINT UNSIGNED NOT NULL,
  name           VARCHAR(140)  NOT NULL,
  category       VARCHAR(80)   NOT NULL,
  description    VARCHAR(500)  NOT NULL DEFAULT '',
  price          DECIMAL(10,2) NOT NULL,
  is_veg         TINYINT(1)    NOT NULL DEFAULT 1,
  is_bestseller  TINYINT(1)    NOT NULL DEFAULT 0,
  is_available   TINYINT(1)    NOT NULL DEFAULT 1,
  rating         DECIMAL(2,1)  NOT NULL DEFAULT 4.4,
  image_url      VARCHAR(255)  NOT NULL DEFAULT 'assets/images/foods/paneer-tikka.jpg',
  created_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_foods_restaurant FOREIGN KEY (restaurant_id)
    REFERENCES restaurants(id) ON DELETE CASCADE,
  INDEX idx_foods_restaurant (restaurant_id),
  INDEX idx_foods_category (category),
  INDEX idx_foods_price (price),
  INDEX idx_foods_available (is_available)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Table: cart_items
-- Persistent shopping cart rows linked to authenticated customers & foods.
-- Prices & totals are ALWAYS recalculated server-side by joining `foods`.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cart_items (
  id             BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id        BIGINT UNSIGNED NOT NULL,
  food_id        BIGINT UNSIGNED NOT NULL,
  quantity       INT UNSIGNED    NOT NULL DEFAULT 1,
  created_at     TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uk_cart_user_food UNIQUE (user_id, food_id),
  CONSTRAINT fk_cart_user FOREIGN KEY (user_id)
    REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_cart_food FOREIGN KEY (food_id)
    REFERENCES foods(id) ON DELETE CASCADE,
  CONSTRAINT chk_cart_quantity CHECK (quantity >= 1 AND quantity <= 25),
  INDEX idx_cart_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Table: orders
-- Stores customer order headers with server-calculated totals & status lifecycle.
-- Payment method SIMULATED_ONLINE is strictly a demonstration simulation.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
  id                BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_code        VARCHAR(32)   NOT NULL,
  user_id           BIGINT UNSIGNED NOT NULL,
  restaurant_id     BIGINT UNSIGNED NULL,
  restaurant_name   VARCHAR(180)  NOT NULL,
  restaurant_image  VARCHAR(255)  NOT NULL DEFAULT 'assets/images/foods/biryani.jpg',
  delivery_name     VARCHAR(100)  NOT NULL,
  delivery_phone    VARCHAR(15)   NOT NULL,
  delivery_address  VARCHAR(360)  NOT NULL,
  delivery_notes    VARCHAR(255)  NOT NULL DEFAULT '',
  payment_method    ENUM('COD', 'SIMULATED_ONLINE') NOT NULL DEFAULT 'COD',
  payment_status    ENUM('PENDING', 'SIMULATED_PAID') NOT NULL DEFAULT 'PENDING',
  status            ENUM('PENDING', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED')
                    NOT NULL DEFAULT 'PENDING',
  subtotal          DECIMAL(10,2) NOT NULL,
  packaging_fee     DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  delivery_fee      DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  tax_amount        DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  total_amount      DECIMAL(10,2) NOT NULL,
  created_at        TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uk_orders_code UNIQUE (order_code),
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id)
    REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_orders_restaurant FOREIGN KEY (restaurant_id)
    REFERENCES restaurants(id) ON DELETE SET NULL,
  INDEX idx_orders_user (user_id),
  INDEX idx_orders_status (status),
  INDEX idx_orders_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Table: order_items
-- Snapshots food name, unit price, quantity & line total at purchase time so
-- future menu edits never alter historical order receipts.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS order_items (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id        BIGINT UNSIGNED NOT NULL,
  food_id         BIGINT UNSIGNED NULL,
  restaurant_name VARCHAR(140)  NOT NULL,
  food_name       VARCHAR(140)  NOT NULL,
  food_image      VARCHAR(255)  NOT NULL DEFAULT 'assets/images/foods/paneer-tikka.jpg',
  is_veg          TINYINT(1)    NOT NULL DEFAULT 1,
  unit_price      DECIMAL(10,2) NOT NULL,
  quantity        INT UNSIGNED  NOT NULL,
  line_total      DECIMAL(10,2) NOT NULL,
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id)
    REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_food FOREIGN KEY (food_id)
    REFERENCES foods(id) ON DELETE SET NULL,
  INDEX idx_order_items_order (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
