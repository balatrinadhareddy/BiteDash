-- =============================================================================
-- BiteDash — Online Food Ordering System
-- Complete MySQL 8.0 Database Schema & Sample Data (database.sql)
--
-- Tables (8):
--   1. users         — Customer & Admin accounts (salted PBKDF2 password hashes)
--   2. restaurants   — Partner restaurants & availability
--   3. food_items    — Menu items belonging to restaurants
--   4. cart          — Persistent shopping cart header (one per user)
--   5. cart_items    — Line items inside each user's cart
--   6. orders        — Customer orders with status lifecycle & totals
--   7. order_items   — Snapshotted purchased food items per order
--   8. addresses     — Saved delivery addresses per user
-- =============================================================================

CREATE DATABASE IF NOT EXISTS online_food_ordering
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE online_food_ordering;

-- -----------------------------------------------------------------------------
-- 1. users
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id             BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name      VARCHAR(100) NOT NULL,
  email          VARCHAR(150) NOT NULL,
  phone          VARCHAR(15)  NOT NULL,
  password_hash  VARCHAR(255) NOT NULL,
  role           ENUM('CUSTOMER', 'ADMIN') NOT NULL DEFAULT 'CUSTOMER',
  is_active      TINYINT(1)   NOT NULL DEFAULT 1,
  created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uk_users_email UNIQUE (email),
  INDEX idx_users_role (role),
  INDEX idx_users_phone (phone),
  INDEX idx_users_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 2. restaurants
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
  CONSTRAINT chk_restaurants_rating CHECK (rating >= 0.0 AND rating <= 5.0),
  INDEX idx_restaurants_open (is_open),
  INDEX idx_restaurants_rating (rating),
  INDEX idx_restaurants_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 3. food_items
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS food_items (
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
  CONSTRAINT fk_food_items_restaurant FOREIGN KEY (restaurant_id)
    REFERENCES restaurants(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_food_items_price CHECK (price >= 0.00),
  INDEX idx_food_items_restaurant (restaurant_id),
  INDEX idx_food_items_category (category),
  INDEX idx_food_items_price (price),
  INDEX idx_food_items_available (is_available)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 4. cart
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cart (
  id             BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id        BIGINT UNSIGNED NOT NULL,
  created_at     TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uk_cart_user UNIQUE (user_id),
  CONSTRAINT fk_cart_user_id FOREIGN KEY (user_id)
    REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 5. cart_items
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cart_items (
  id             BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cart_id        BIGINT UNSIGNED NOT NULL,
  food_id        BIGINT UNSIGNED NOT NULL,
  quantity       INT UNSIGNED    NOT NULL DEFAULT 1,
  created_at     TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uk_cart_items_cart_food UNIQUE (cart_id, food_id),
  CONSTRAINT fk_cart_items_cart FOREIGN KEY (cart_id)
    REFERENCES cart(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_cart_items_food FOREIGN KEY (food_id)
    REFERENCES food_items(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_cart_items_qty CHECK (quantity >= 1 AND quantity <= 25),
  INDEX idx_cart_items_cart (cart_id),
  INDEX idx_cart_items_food (food_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 6. addresses
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS addresses (
  id             BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id        BIGINT UNSIGNED NOT NULL,
  label          VARCHAR(40)  NOT NULL DEFAULT 'Home',
  recipient_name VARCHAR(100) NOT NULL DEFAULT '',
  phone          VARCHAR(15)  NOT NULL,
  address_line   VARCHAR(255) NOT NULL,
  city_area      VARCHAR(120) NOT NULL,
  is_default     TINYINT(1)   NOT NULL DEFAULT 0,
  created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_addresses_user_id FOREIGN KEY (user_id)
    REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_addresses_user (user_id),
  INDEX idx_addresses_default (user_id, is_default)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 7. orders
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
  id                BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_code        VARCHAR(32)   NOT NULL,
  user_id           BIGINT UNSIGNED NOT NULL,
  restaurant_id     BIGINT UNSIGNED NULL,
  address_id        BIGINT UNSIGNED NULL,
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
  CONSTRAINT fk_orders_user_id FOREIGN KEY (user_id)
    REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_orders_restaurant_id FOREIGN KEY (restaurant_id)
    REFERENCES restaurants(id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_orders_address_id FOREIGN KEY (address_id)
    REFERENCES addresses(id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT chk_orders_total CHECK (total_amount >= 0.00),
  INDEX idx_orders_user (user_id),
  INDEX idx_orders_restaurant (restaurant_id),
  INDEX idx_orders_status (status),
  INDEX idx_orders_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 8. order_items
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
  CONSTRAINT fk_order_items_order_id FOREIGN KEY (order_id)
    REFERENCES orders(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_order_items_food_id FOREIGN KEY (food_id)
    REFERENCES food_items(id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT chk_order_items_qty CHECK (quantity >= 1),
  INDEX idx_order_items_order (order_id),
  INDEX idx_order_items_food (food_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- Sample Data (Idempotent — safe to run multiple times)
-- Demo accounts (passwords hashed with salted PBKDF2WithHmacSHA256):
--   Customer: aarav@bitedash.in  / Password@123
--   Admin:    admin@bitedash.in  / Admin@123
-- =============================================================================

INSERT INTO users (full_name, email, phone, password_hash, role, is_active)
VALUES
  (
    'Aarav Sharma',
    'aarav@bitedash.in',
    '9876543210',
    'pbkdf2_sha256$120000$eBLOXNpkqRinIwtJ1Py1vA==$coEQdbso7cQbK1YrL/tnaJUyHUxBJezdW1JTuPZYvUU=',
    'CUSTOMER',
    1
  ),
  (
    'Priya Nair',
    'admin@bitedash.in',
    '9845012345',
    'pbkdf2_sha256$120000$W4DWUfsSTkaqWinA2pYpaA==$GzcJWTUxW9r1A7/YYsO3Fgq169IuvudjQ4JWsPG4jHU=',
    'ADMIN',
    1
  )
ON DUPLICATE KEY UPDATE
  full_name = VALUES(full_name),
  phone = VALUES(phone);

-- Sample saved addresses
INSERT INTO addresses (user_id, label, recipient_name, phone, address_line, city_area, is_default)
SELECT u.id, 'Home', u.full_name, u.phone,
       'Flat 402, Oakwood Residency, 12th Main Road, HAL 2nd Stage',
       'Indiranagar, Bengaluru - 560038', 1
FROM users u
WHERE u.email = 'aarav@bitedash.in'
  AND NOT EXISTS (SELECT 1 FROM addresses a WHERE a.user_id = u.id AND a.label = 'Home');

INSERT INTO addresses (user_id, label, recipient_name, phone, address_line, city_area, is_default)
SELECT u.id, 'Work', u.full_name, u.phone,
       'Floor 6, Horizon Tech Park, 80 Feet Road',
       'Koramangala 4th Block, Bengaluru - 560034', 0
FROM users u
WHERE u.email = 'aarav@bitedash.in'
  AND NOT EXISTS (SELECT 1 FROM addresses a WHERE a.user_id = u.id AND a.label = 'Work');

-- Sample restaurants
INSERT INTO restaurants (name, description, cuisines, area, address, rating, review_count, delivery_time, cost_for_two, is_pure_veg, is_open, offer_text, image_url)
SELECT * FROM (
  SELECT 'Royal Nizam Kitchen' AS name, 'Authentic Hyderabadi dum biryanis & slow-cooked Mughlai curries.' AS description,
         'Biryani, North Indian, Mughlai' AS cuisines, 'Indiranagar · 1.8 km' AS area,
         '100 Feet Road, Near Metro Station, Indiranagar, Bengaluru' AS address,
         4.6 AS rating, 3420 AS review_count, '25-30' AS delivery_time, 550 AS cost_for_two,
         0 AS is_pure_veg, 1 AS is_open, '50% OFF up to ₹120' AS offer_text,
         'assets/images/foods/biryani.jpg' AS image_url
) AS t WHERE NOT EXISTS (SELECT 1 FROM restaurants WHERE name = 'Royal Nizam Kitchen');

INSERT INTO restaurants (name, description, cuisines, area, address, rating, review_count, delivery_time, cost_for_two, is_pure_veg, is_open, offer_text, image_url)
SELECT * FROM (
  SELECT 'Forno Verde Pizzeria', 'Wood-fired Neapolitan sourdough pizzas & fresh Italian desserts.',
         'Pizza, Italian, Desserts', 'Koramangala · 2.4 km',
         '5th Block, 1st A Cross Road, Koramangala, Bengaluru',
         4.7, 2890, '20-25', 650, 1, 1, 'FLAT ₹100 OFF above ₹399',
         'assets/images/foods/pizza.jpg'
) AS t WHERE NOT EXISTS (SELECT 1 FROM restaurants WHERE name = 'Forno Verde Pizzeria');

INSERT INTO restaurants (name, description, cuisines, area, address, rating, review_count, delivery_time, cost_for_two, is_pure_veg, is_open, offer_text, image_url)
SELECT * FROM (
  SELECT 'Ember & Bun Burger Co.', 'Juicy smash burgers, toasted brioche buns & crispy street tacos.',
         'Burgers, American, Beverages', 'HSR Layout · 2.9 km',
         '27th Main Road, Sector 1, HSR Layout, Bengaluru',
         4.5, 1940, '22-28', 480, 0, 1, 'FREE DELIVERY above ₹149',
         'assets/images/foods/burger.jpg'
) AS t WHERE NOT EXISTS (SELECT 1 FROM restaurants WHERE name = 'Ember & Bun Burger Co.');

INSERT INTO restaurants (name, description, cuisines, area, address, rating, review_count, delivery_time, cost_for_two, is_pure_veg, is_open, offer_text, image_url)
SELECT * FROM (
  SELECT 'Dakshin Tiffin Express', 'Paper-thin ghee roast dosas, steaming sambar & fresh filter coffee.',
         'South Indian, Pure Veg, Breakfast', 'Domlur · 1.5 km',
         '1st Main, Inner Ring Road, Domlur, Bengaluru',
         4.8, 4180, '15-20', 280, 1, 1, '₹60 OFF above ₹199',
         'assets/images/foods/masala-dosa.jpg'
) AS t WHERE NOT EXISTS (SELECT 1 FROM restaurants WHERE name = 'Dakshin Tiffin Express');

INSERT INTO restaurants (name, description, cuisines, area, address, rating, review_count, delivery_time, cost_for_two, is_pure_veg, is_open, offer_text, image_url)
SELECT * FROM (
  SELECT 'Wok & Bamboo Asian', 'Smoky Indo-Chinese hakka noodles, tandoori momos & sushi platters.',
         'Chinese, Asian, Momos', 'Koramangala · 2.1 km',
         '80 Feet Road, 6th Block, Koramangala, Bengaluru',
         4.4, 1730, '26-32', 500, 0, 1, '20% OFF up to ₹80',
         'assets/images/foods/hakka-noodles.jpg'
) AS t WHERE NOT EXISTS (SELECT 1 FROM restaurants WHERE name = 'Wok & Bamboo Asian');

INSERT INTO restaurants (name, description, cuisines, area, address, rating, review_count, delivery_time, cost_for_two, is_pure_veg, is_open, offer_text, image_url)
SELECT * FROM (
  SELECT 'Velvet Roast Cafe & Bakery', 'Artisanal iced lattes, flaky croissants, desserts & brunch bowls.',
         'Cafe, Desserts, Healthy', 'Indiranagar · 1.1 km',
         '100 Feet Road, Near ESI Hospital, Indiranagar, Bengaluru',
         4.8, 2290, '18-22', 420, 1, 1, '30% OFF up to ₹90',
         'assets/images/foods/cold-coffee.jpg'
) AS t WHERE NOT EXISTS (SELECT 1 FROM restaurants WHERE name = 'Velvet Roast Cafe & Bakery');

-- Sample food items
INSERT INTO food_items (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Hyderabadi Chicken Dum Biryani', 'Biryani', 'Slow-cooked saffron basmati rice layered with marinated chicken, caramelized onions, mint, and raita.', 329.00, 0, 1, 1, 4.8, 'assets/images/foods/biryani.jpg'
FROM restaurants r WHERE r.name = 'Royal Nizam Kitchen'
AND NOT EXISTS (SELECT 1 FROM food_items f WHERE f.restaurant_id = r.id AND f.name = 'Hyderabadi Chicken Dum Biryani');

INSERT INTO food_items (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Paneer Zafrani Biryani', 'Biryani', 'Char-grilled cottage cheese cubes cooked with fragrant whole spices and aged basmati rice.', 279.00, 1, 1, 1, 4.5, 'assets/images/foods/paneer-tikka.jpg'
FROM restaurants r WHERE r.name = 'Royal Nizam Kitchen'
AND NOT EXISTS (SELECT 1 FROM food_items f WHERE f.restaurant_id = r.id AND f.name = 'Paneer Zafrani Biryani');

INSERT INTO food_items (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Neapolitan Margherita Pizza', 'Pizza', 'Hand-stretched sourdough base topped with San Marzano tomatoes, fresh fior di latte, and sweet basil.', 349.00, 1, 1, 1, 4.8, 'assets/images/foods/pizza.jpg'
FROM restaurants r WHERE r.name = 'Forno Verde Pizzeria'
AND NOT EXISTS (SELECT 1 FROM food_items f WHERE f.restaurant_id = r.id AND f.name = 'Neapolitan Margherita Pizza');

INSERT INTO food_items (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Truffle Mushroom & Herb Pizza', 'Pizza', 'Roasted wild mushrooms, caramelized shallots, mozzarella, thyme, and white truffle oil.', 429.00, 1, 1, 1, 4.7, 'assets/images/foods/pizza.jpg'
FROM restaurants r WHERE r.name = 'Forno Verde Pizzeria'
AND NOT EXISTS (SELECT 1 FROM food_items f WHERE f.restaurant_id = r.id AND f.name = 'Truffle Mushroom & Herb Pizza');

INSERT INTO food_items (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Double Smash Cheeseburger', 'Burgers', 'Two seared juicy patties, melted aged cheddar, pickles, caramelized onions, and orange sauce on brioche.', 289.00, 0, 1, 1, 4.8, 'assets/images/foods/burger.jpg'
FROM restaurants r WHERE r.name = 'Ember & Bun Burger Co.'
AND NOT EXISTS (SELECT 1 FROM food_items f WHERE f.restaurant_id = r.id AND f.name = 'Double Smash Cheeseburger');

INSERT INTO food_items (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Crispy Fiery Paneer Burger', 'Burgers', 'Crunchy spiced paneer fillet, crisp iceberg slaw, jalapeños, and tangy chipotle mayo.', 239.00, 1, 1, 1, 4.5, 'assets/images/foods/burger.jpg'
FROM restaurants r WHERE r.name = 'Ember & Bun Burger Co.'
AND NOT EXISTS (SELECT 1 FROM food_items f WHERE f.restaurant_id = r.id AND f.name = 'Crispy Fiery Paneer Burger');

INSERT INTO food_items (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Classic Ghee Roast Masala Dosa', 'South Indian', 'Paper-thin fermented crepe roasted in pure cow ghee with potato masala, sambar, and 3 chutneys.', 149.00, 1, 1, 1, 4.9, 'assets/images/foods/masala-dosa.jpg'
FROM restaurants r WHERE r.name = 'Dakshin Tiffin Express'
AND NOT EXISTS (SELECT 1 FROM food_items f WHERE f.restaurant_id = r.id AND f.name = 'Classic Ghee Roast Masala Dosa');

INSERT INTO food_items (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Wok-Tossed Hakka Noodles & Manchurian', 'Chinese', 'Smoky stir-fried noodles with bell peppers, scallions, sesame, and saucy veg Manchurian balls.', 249.00, 1, 1, 1, 4.6, 'assets/images/foods/hakka-noodles.jpg'
FROM restaurants r WHERE r.name = 'Wok & Bamboo Asian'
AND NOT EXISTS (SELECT 1 FROM food_items f WHERE f.restaurant_id = r.id AND f.name = 'Wok-Tossed Hakka Noodles & Manchurian');

INSERT INTO food_items (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Tandoori Glazed Momos (8 pcs)', 'Chinese', 'Juicy steamed dumplings coated in smoky red spice marinade and roasted to perfection.', 229.00, 1, 1, 1, 4.8, 'assets/images/foods/momos.jpg'
FROM restaurants r WHERE r.name = 'Wok & Bamboo Asian'
AND NOT EXISTS (SELECT 1 FROM food_items f WHERE f.restaurant_id = r.id AND f.name = 'Tandoori Glazed Momos (8 pcs)');

INSERT INTO food_items (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Iced Caramel Latte & Croissant Combo', 'Desserts', 'Chilled artisanal caramel latte paired with two freshly baked flaky butter croissants.', 269.00, 1, 1, 1, 4.9, 'assets/images/foods/cold-coffee.jpg'
FROM restaurants r WHERE r.name = 'Velvet Roast Cafe & Bakery'
AND NOT EXISTS (SELECT 1 FROM food_items f WHERE f.restaurant_id = r.id AND f.name = 'Iced Caramel Latte & Croissant Combo');

INSERT INTO food_items (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Avocado Chickpea Power Bowl', 'Healthy', 'Freshly sliced avocado, roasted chickpeas, cherry tomatoes, feta, and lemon tahini drizzle.', 299.00, 1, 0, 1, 4.6, 'assets/images/foods/quinoa-bowl.jpg'
FROM restaurants r WHERE r.name = 'Velvet Roast Cafe & Bakery'
AND NOT EXISTS (SELECT 1 FROM food_items f WHERE f.restaurant_id = r.id AND f.name = 'Avocado Chickpea Power Bowl');
