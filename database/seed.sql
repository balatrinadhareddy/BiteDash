-- =============================================================================
-- NOTE: Superseded by database/database.sql (includes sample data matching the
-- canonical 8-table schema). Run database/database.sql in MySQL 8.0 instead.
-- =============================================================================
-- BiteDash — Seed Data (Authentication Module)
-- All passwords are pre-hashed using salted PBKDF2WithHmacSHA256 (120,000 iters).
-- NO plain-text passwords are stored in the database.
--
-- Demo credentials for testing:
--   Customer: aarav@bitedash.in  / Password@123
--   Admin:    admin@bitedash.in  / Admin@123
-- =============================================================================

USE online_food_ordering;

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

-- Default saved addresses for Aarav Sharma
INSERT INTO user_addresses (user_id, label, address_line, city_area, phone, is_default)
SELECT u.id, 'Home', 'Flat 402, Oakwood Residency, 12th Main Road, HAL 2nd Stage', 'Indiranagar, Bengaluru - 560038', '9876543210', 1
FROM users u
WHERE u.email = 'aarav@bitedash.in'
  AND NOT EXISTS (
    SELECT 1 FROM user_addresses ua WHERE ua.user_id = u.id AND ua.label = 'Home'
  );

INSERT INTO user_addresses (user_id, label, address_line, city_area, phone, is_default)
SELECT u.id, 'Work', 'Floor 6, Horizon Tech Park, 80 Feet Road', 'Koramangala 4th Block, Bengaluru - 560034', '9876543210', 0
FROM users u
WHERE u.email = 'aarav@bitedash.in'
  AND NOT EXISTS (
    SELECT 1 FROM user_addresses ua WHERE ua.user_id = u.id AND ua.label = 'Work'
  );

-- -----------------------------------------------------------------------------
-- Seed Restaurants (idempotent)
-- -----------------------------------------------------------------------------
INSERT INTO restaurants (name, description, cuisines, area, address, rating, review_count, delivery_time, cost_for_two, is_pure_veg, is_open, offer_text, image_url)
SELECT * FROM (
  SELECT 'Royal Nizam Kitchen' AS name, 'Authentic Hyderabadi dum biryanis & slow-cooked Mughlai curries.' AS description,
         'Biryani, North Indian, Mughlai' AS cuisines, 'Indiranagar · 1.8 km' AS area,
         '100 Feet Road, Near Metro Station, Indiranagar, Bengaluru' AS address,
         4.6 AS rating, 3420 AS review_count, '25-30' AS delivery_time, 550 AS cost_for_two,
         0 AS is_pure_veg, 1 AS is_open, '50% OFF up to ₹120' AS offer_text,
         'assets/images/foods/biryani.jpg' AS image_url
) AS tmp WHERE NOT EXISTS (SELECT 1 FROM restaurants WHERE name = 'Royal Nizam Kitchen');

INSERT INTO restaurants (name, description, cuisines, area, address, rating, review_count, delivery_time, cost_for_two, is_pure_veg, is_open, offer_text, image_url)
SELECT * FROM (
  SELECT 'Forno Verde Pizzeria', 'Wood-fired Neapolitan sourdough pizzas & fresh Italian desserts.',
         'Pizza, Italian, Desserts', 'Koramangala · 2.4 km',
         '5th Block, 1st A Cross Road, Koramangala, Bengaluru',
         4.7, 2890, '20-25', 650, 1, 1, 'FLAT ₹100 OFF above ₹399',
         'assets/images/foods/pizza.jpg'
) AS tmp WHERE NOT EXISTS (SELECT 1 FROM restaurants WHERE name = 'Forno Verde Pizzeria');

INSERT INTO restaurants (name, description, cuisines, area, address, rating, review_count, delivery_time, cost_for_two, is_pure_veg, is_open, offer_text, image_url)
SELECT * FROM (
  SELECT 'Ember & Bun Burger Co.', 'Juicy smash burgers, toasted brioche buns & crispy street tacos.',
         'Burgers, American, Beverages', 'HSR Layout · 2.9 km',
         '27th Main Road, Sector 1, HSR Layout, Bengaluru',
         4.5, 1940, '22-28', 480, 0, 1, 'FREE DELIVERY above ₹149',
         'assets/images/foods/burger.jpg'
) AS tmp WHERE NOT EXISTS (SELECT 1 FROM restaurants WHERE name = 'Ember & Bun Burger Co.');

INSERT INTO restaurants (name, description, cuisines, area, address, rating, review_count, delivery_time, cost_for_two, is_pure_veg, is_open, offer_text, image_url)
SELECT * FROM (
  SELECT 'Dakshin Tiffin Express', 'Paper-thin ghee roast dosas, steaming sambar & fresh filter coffee.',
         'South Indian, Pure Veg, Breakfast', 'Domlur · 1.5 km',
         '1st Main, Inner Ring Road, Domlur, Bengaluru',
         4.8, 4180, '15-20', 280, 1, 1, '₹60 OFF above ₹199',
         'assets/images/foods/masala-dosa.jpg'
) AS tmp WHERE NOT EXISTS (SELECT 1 FROM restaurants WHERE name = 'Dakshin Tiffin Express');

INSERT INTO restaurants (name, description, cuisines, area, address, rating, review_count, delivery_time, cost_for_two, is_pure_veg, is_open, offer_text, image_url)
SELECT * FROM (
  SELECT 'Wok & Bamboo Asian', 'Smoky Indo-Chinese hakka noodles, tandoori momos & sushi platters.',
         'Chinese, Asian, Momos', 'Koramangala · 2.1 km',
         '80 Feet Road, 6th Block, Koramangala, Bengaluru',
         4.4, 1730, '26-32', 500, 0, 1, '20% OFF up to ₹80',
         'assets/images/foods/hakka-noodles.jpg'
) AS tmp WHERE NOT EXISTS (SELECT 1 FROM restaurants WHERE name = 'Wok & Bamboo Asian');

INSERT INTO restaurants (name, description, cuisines, area, address, rating, review_count, delivery_time, cost_for_two, is_pure_veg, is_open, offer_text, image_url)
SELECT * FROM (
  SELECT 'Copper Handi House', 'Charred tandoori starters, smoky paneer tikka & hearty north Indian meals.',
         'North Indian, Tandoor, Biryani', 'Indiranagar · 1.2 km',
         'CMH Road, Indiranagar, Bengaluru',
         4.5, 2510, '28-35', 600, 0, 1, '40% OFF up to ₹100',
         'assets/images/foods/paneer-tikka.jpg'
) AS tmp WHERE NOT EXISTS (SELECT 1 FROM restaurants WHERE name = 'Copper Handi House');

INSERT INTO restaurants (name, description, cuisines, area, address, rating, review_count, delivery_time, cost_for_two, is_pure_veg, is_open, offer_text, image_url)
SELECT * FROM (
  SELECT 'Kyoto Maki & Sushi Bar', 'Fresh hand-rolled sushi platters, nigiri & wholesome quinoa bowls.',
         'Sushi, Japanese, Healthy', 'Ulsoor · 3.1 km',
         'Cambridge Layout, Ulsoor, Bengaluru',
         4.7, 980, '30-35', 950, 0, 1, 'FREE GYOZA above ₹699',
         'assets/images/foods/sushi.jpg'
) AS tmp WHERE NOT EXISTS (SELECT 1 FROM restaurants WHERE name = 'Kyoto Maki & Sushi Bar');

INSERT INTO restaurants (name, description, cuisines, area, address, rating, review_count, delivery_time, cost_for_two, is_pure_veg, is_open, offer_text, image_url)
SELECT * FROM (
  SELECT 'Verde Mesa Mexican', 'Crunchy street tacos, fresh guacamole & vibrant Mediterranean bowls.',
         'Mexican, Healthy, Bowls', 'Indiranagar · 2.0 km',
         '12th Main, Defence Colony, Indiranagar, Bengaluru',
         4.5, 1120, '24-30', 520, 1, 1, 'BUY 1 GET 1 on Tacos',
         'assets/images/foods/tacos.jpg'
) AS tmp WHERE NOT EXISTS (SELECT 1 FROM restaurants WHERE name = 'Verde Mesa Mexican');

INSERT INTO restaurants (name, description, cuisines, area, address, rating, review_count, delivery_time, cost_for_two, is_pure_veg, is_open, offer_text, image_url)
SELECT * FROM (
  SELECT 'Velvet Roast Cafe & Bakery', 'Artisanal iced lattes, flaky croissants, desserts & brunch bowls.',
         'Cafe, Desserts, Healthy', 'Indiranagar · 1.1 km',
         '100 Feet Road, Near ESI Hospital, Indiranagar, Bengaluru',
         4.8, 2290, '18-22', 420, 1, 1, '30% OFF up to ₹90',
         'assets/images/foods/cold-coffee.jpg'
) AS tmp WHERE NOT EXISTS (SELECT 1 FROM restaurants WHERE name = 'Velvet Roast Cafe & Bakery');

-- -----------------------------------------------------------------------------
-- Seed Food Menu Items (idempotent)
-- -----------------------------------------------------------------------------
INSERT INTO foods (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Hyderabadi Chicken Dum Biryani', 'Biryani', 'Slow-cooked saffron basmati rice layered with marinated chicken, caramelized onions, mint, and raita.', 329.00, 0, 1, 1, 4.8, 'assets/images/foods/biryani.jpg'
FROM restaurants r WHERE r.name = 'Royal Nizam Kitchen'
AND NOT EXISTS (SELECT 1 FROM foods f WHERE f.restaurant_id = r.id AND f.name = 'Hyderabadi Chicken Dum Biryani');

INSERT INTO foods (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Paneer Zafrani Biryani', 'Biryani', 'Char-grilled cottage cheese cubes cooked with fragrant whole spices and aged basmati rice.', 279.00, 1, 1, 1, 4.5, 'assets/images/foods/paneer-tikka.jpg'
FROM restaurants r WHERE r.name = 'Royal Nizam Kitchen'
AND NOT EXISTS (SELECT 1 FROM foods f WHERE f.restaurant_id = r.id AND f.name = 'Paneer Zafrani Biryani');

INSERT INTO foods (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Smoky Paneer Tikka Skewers', 'Starters', 'Skewered malai paneer marinated in hung curd, Kashmiri chili, and roasted with crisp peppers.', 269.00, 1, 0, 1, 4.6, 'assets/images/foods/paneer-tikka.jpg'
FROM restaurants r WHERE r.name = 'Royal Nizam Kitchen'
AND NOT EXISTS (SELECT 1 FROM foods f WHERE f.restaurant_id = r.id AND f.name = 'Smoky Paneer Tikka Skewers');

INSERT INTO foods (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Neapolitan Margherita Pizza', 'Pizza', 'Hand-stretched sourdough base topped with San Marzano tomatoes, fresh fior di latte, and sweet basil.', 349.00, 1, 1, 1, 4.8, 'assets/images/foods/pizza.jpg'
FROM restaurants r WHERE r.name = 'Forno Verde Pizzeria'
AND NOT EXISTS (SELECT 1 FROM foods f WHERE f.restaurant_id = r.id AND f.name = 'Neapolitan Margherita Pizza');

INSERT INTO foods (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Truffle Mushroom & Herb Pizza', 'Pizza', 'Roasted wild mushrooms, caramelized shallots, mozzarella, thyme, and aromatic white truffle oil.', 429.00, 1, 1, 1, 4.7, 'assets/images/foods/pizza.jpg'
FROM restaurants r WHERE r.name = 'Forno Verde Pizzeria'
AND NOT EXISTS (SELECT 1 FROM foods f WHERE f.restaurant_id = r.id AND f.name = 'Truffle Mushroom & Herb Pizza');

INSERT INTO foods (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Iced Caramel Latte Dessert Pairing', 'Desserts', 'Espresso swirled over chilled milk with caramel drizzle and flaky butter croissants.', 219.00, 1, 1, 1, 4.8, 'assets/images/foods/cold-coffee.jpg'
FROM restaurants r WHERE r.name = 'Forno Verde Pizzeria'
AND NOT EXISTS (SELECT 1 FROM foods f WHERE f.restaurant_id = r.id AND f.name = 'Iced Caramel Latte Dessert Pairing');

INSERT INTO foods (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Double Smash Cheeseburger', 'Burgers', 'Two seared juicy patties, melted aged cheddar, pickles, caramelized onions, and orange sauce on brioche.', 289.00, 0, 1, 1, 4.8, 'assets/images/foods/burger.jpg'
FROM restaurants r WHERE r.name = 'Ember & Bun Burger Co.'
AND NOT EXISTS (SELECT 1 FROM foods f WHERE f.restaurant_id = r.id AND f.name = 'Double Smash Cheeseburger');

INSERT INTO foods (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Crispy Fiery Paneer Burger', 'Burgers', 'Crunchy spiced paneer fillet, crisp iceberg slaw, jalapeños, and tangy chipotle mayo.', 239.00, 1, 1, 1, 4.5, 'assets/images/foods/burger.jpg'
FROM restaurants r WHERE r.name = 'Ember & Bun Burger Co.'
AND NOT EXISTS (SELECT 1 FROM foods f WHERE f.restaurant_id = r.id AND f.name = 'Crispy Fiery Paneer Burger');

INSERT INTO foods (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Loaded Street Taco Trio', 'Mexican', 'Three toasted corn tortillas packed with roasted veggies, guacamole, salsa fresca, and lime.', 259.00, 1, 0, 1, 4.4, 'assets/images/foods/tacos.jpg'
FROM restaurants r WHERE r.name = 'Ember & Bun Burger Co.'
AND NOT EXISTS (SELECT 1 FROM foods f WHERE f.restaurant_id = r.id AND f.name = 'Loaded Street Taco Trio');

INSERT INTO foods (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Classic Ghee Roast Masala Dosa', 'South Indian', 'Paper-thin fermented crepe roasted in pure cow ghee with potato masala, sambar, and 3 chutneys.', 149.00, 1, 1, 1, 4.9, 'assets/images/foods/masala-dosa.jpg'
FROM restaurants r WHERE r.name = 'Dakshin Tiffin Express'
AND NOT EXISTS (SELECT 1 FROM foods f WHERE f.restaurant_id = r.id AND f.name = 'Classic Ghee Roast Masala Dosa');

INSERT INTO foods (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Mysore Garlic Masala Dosa', 'South Indian', 'Crispy dosa layered with fiery Mysore red garlic chutney and buttery potato palya.', 169.00, 1, 1, 1, 4.7, 'assets/images/foods/masala-dosa.jpg'
FROM restaurants r WHERE r.name = 'Dakshin Tiffin Express'
AND NOT EXISTS (SELECT 1 FROM foods f WHERE f.restaurant_id = r.id AND f.name = 'Mysore Garlic Masala Dosa');

INSERT INTO foods (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Wok-Tossed Hakka Noodles & Manchurian', 'Chinese', 'Smoky stir-fried noodles with bell peppers, scallions, sesame, and saucy veg Manchurian balls.', 249.00, 1, 1, 1, 4.6, 'assets/images/foods/hakka-noodles.jpg'
FROM restaurants r WHERE r.name = 'Wok & Bamboo Asian'
AND NOT EXISTS (SELECT 1 FROM foods f WHERE f.restaurant_id = r.id AND f.name = 'Wok-Tossed Hakka Noodles & Manchurian');

INSERT INTO foods (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Tandoori Glazed Momos (8 pcs)', 'Chinese', 'Juicy steamed dumplings coated in smoky red spice marinade and roasted to perfection.', 229.00, 1, 1, 1, 4.8, 'assets/images/foods/momos.jpg'
FROM restaurants r WHERE r.name = 'Wok & Bamboo Asian'
AND NOT EXISTS (SELECT 1 FROM foods f WHERE f.restaurant_id = r.id AND f.name = 'Tandoori Glazed Momos (8 pcs)');

INSERT INTO foods (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Charred Tandoori Paneer Tikka', 'North Indian', 'Clay-oven roasted cottage cheese chunks tossed in aromatic chaat spice with mint dip.', 289.00, 1, 1, 1, 4.6, 'assets/images/foods/paneer-tikka.jpg'
FROM restaurants r WHERE r.name = 'Copper Handi House'
AND NOT EXISTS (SELECT 1 FROM foods f WHERE f.restaurant_id = r.id AND f.name = 'Charred Tandoori Paneer Tikka');

INSERT INTO foods (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Royal Chicken Dum Biryani', 'Biryani', 'Aromatic spiced basmati rice slow-steamed with tender chicken and fried onions.', 339.00, 0, 0, 1, 4.5, 'assets/images/foods/biryani.jpg'
FROM restaurants r WHERE r.name = 'Copper Handi House'
AND NOT EXISTS (SELECT 1 FROM foods f WHERE f.restaurant_id = r.id AND f.name = 'Royal Chicken Dum Biryani');

INSERT INTO foods (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Chef''s Salmon & Avocado Sushi Box', 'Sushi', 'Hand-rolled Norwegian salmon nigiri and Hass avocado maki served with wasabi and soy dip.', 549.00, 0, 1, 1, 4.9, 'assets/images/foods/sushi.jpg'
FROM restaurants r WHERE r.name = 'Kyoto Maki & Sushi Bar'
AND NOT EXISTS (SELECT 1 FROM foods f WHERE f.restaurant_id = r.id AND f.name = 'Chef''s Salmon & Avocado Sushi Box');

INSERT INTO foods (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Green Harvest Quinoa Bowl', 'Healthy', 'Protein-rich quinoa, avocado, roasted chickpeas, cherry tomatoes, cucumber, and tahini dressing.', 329.00, 1, 1, 1, 4.6, 'assets/images/foods/quinoa-bowl.jpg'
FROM restaurants r WHERE r.name = 'Kyoto Maki & Sushi Bar'
AND NOT EXISTS (SELECT 1 FROM foods f WHERE f.restaurant_id = r.id AND f.name = 'Green Harvest Quinoa Bowl');

INSERT INTO foods (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Charred Veggie Street Tacos', 'Mexican', 'Three soft corn tacos filled with fajita peppers, whipped guacamole, purple slaw, and pico de gallo.', 269.00, 1, 1, 1, 4.7, 'assets/images/foods/tacos.jpg'
FROM restaurants r WHERE r.name = 'Verde Mesa Mexican'
AND NOT EXISTS (SELECT 1 FROM foods f WHERE f.restaurant_id = r.id AND f.name = 'Charred Veggie Street Tacos');

INSERT INTO foods (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Iced Caramel Latte & Croissant Combo', 'Desserts', 'Chilled artisanal caramel latte paired with two freshly baked flaky butter croissants.', 269.00, 1, 1, 1, 4.9, 'assets/images/foods/cold-coffee.jpg'
FROM restaurants r WHERE r.name = 'Velvet Roast Cafe & Bakery'
AND NOT EXISTS (SELECT 1 FROM foods f WHERE f.restaurant_id = r.id AND f.name = 'Iced Caramel Latte & Croissant Combo');

INSERT INTO foods (restaurant_id, name, category, description, price, is_veg, is_bestseller, is_available, rating, image_url)
SELECT r.id, 'Avocado Chickpea Power Bowl', 'Healthy', 'Freshly sliced avocado, roasted chickpeas, cherry tomatoes, feta, and lemon tahini drizzle.', 299.00, 1, 0, 1, 4.6, 'assets/images/foods/quinoa-bowl.jpg'
FROM restaurants r WHERE r.name = 'Velvet Roast Cafe & Bakery'
AND NOT EXISTS (SELECT 1 FROM foods f WHERE f.restaurant_id = r.id AND f.name = 'Avocado Chickpea Power Bowl');
