# BiteDash — Online Food Ordering System (`PROJECT_STATUS.md`)

**Inspection Date:** 2026-12-24  
**Project Root:** `OnlineFoodOrderingSystem/`  
**Target Runtime:** Apache Tomcat `10.1.57` (Jakarta Servlet `6.0`) · MySQL `8.0` · MySQL Connector/J `9.7.0` · JDK `22` (`--release 17`)

---

## 1. Executive Summary

The codebase is **complete, compiled with 0 errors, and unit-tested (49/49 assertions passed)**. All core customer and admin modules are implemented with strict MVC separation, Jakarta Servlets, `PreparedStatement`-only JDBC DAOs, salted `PBKDF2WithHmacSHA256` password hashing, and server-side role-based access control.

**Deployment Status:** Code-ready, **pending local MySQL import, `db.properties` password check, `JAVA_HOME` fix, and Tomcat deployment** (live MySQL/Tomcat execution cannot be performed inside the offline sandbox).

### Inventory Counts
| Layer | Count | Status |
| :--- | ---: | :--- |
| HTML Pages (`webapp/`) | 10 | All present, `viewport` meta verified, 0 broken local links |
| CSS Stylesheets (`webapp/css/`) | 10 | Modular, responsive Flexbox/Grid, orange & white theme |
| JavaScript Files (`webapp/js/`) | 16 | All pass `node --check` (0 syntax errors) |
| Java Source Files (`src/`) | 35 | All compile cleanly (`--release 17`, Jakarta EE 10) |
| Compiled `.class` Files (`WEB-INF/classes/`) | 38 | Up to date via `scripts/build.bat` |
| Food/Hero Images (`webapp/assets/images/`) | 12 | Local JPGs (553–849 KB each), offline-safe |
| Runtime JDBC Driver (`WEB-INF/lib/`) | 1 | `mysql-connector-j-9.7.0.jar` present |

---

## 2. Completed Modules

### A. Frontend UI (HTML5, CSS3, Vanilla JS)
- [x] **Home Page** (`webapp/index.html`, `css/home.css`, `js/pages/home.js`) — Full-bleed food hero (`"Delicious Food Delivered To Your Doorstep"`), live search, popular categories (`Pizza`, `Burgers`, `Biryani`, `Chinese`, `Desserts`, etc.), featured restaurants, popular food items with add-to-cart, special offers (click-to-copy), customer testimonials, footer.
- [x] **Login & Registration** (`login.html`, `register.html`, `css/auth.css`, `js/pages/login.js`, `js/pages/register.js`) — Split-screen visual cards, inline server validation errors, alert banners, password strength bar, visibility toggle, redirect notices (`?auth=required`).
- [x] **Restaurants Listing** (`restaurants.html`, `css/restaurants.css`, `js/pages/restaurants.js`) — Live DB search, sorting, Pure Veg / Open Now / Offers / cuisine filter chips.
- [x] **Restaurant Menu** (`restaurant-menu.html`, `css/menu.css`, `js/pages/restaurant-menu.js`) — Restaurant hero & Open/Closed indicator, category jump nav, dish search, veg toggle, **price sort (`Low → High` / `High → Low`)**, availability badges, quantity steppers, floating cart bar.
- [x] **Shopping Cart** (`cart.html`, `css/cart.css`, `js/pages/cart.js`) — Grouped restaurant display, qty steppers, remove/clear confirmation, server-verified subtotal / packaging / delivery fee / GST / final total, unavailable-item checkout guard, empty cart state.
- [x] **Checkout & Order Confirmation** (`checkout.html`, `js/pages/checkout.js`) — Delivery address & instructions, live item review, server-verified bill breakdown, **Cash on Delivery** & **Simulated Online Payment (Demo Only)** with explicit disclosure, unique Order ID confirmation modal.
- [x] **Order History & Details** (`orders.html`, `css/orders.css`, `js/pages/orders.js`) — Status filter tabs, 4-step delivery progress tracker, receipt details modal, cancel `PENDING`/`CONFIRMED` orders.
- [x] **Customer Profile & Saved Addresses** (`profile.html`, `js/pages/profile.js`) — Live MySQL profile edit, PBKDF2 password update, saved address CRUD (add, delete, transactional default toggle).
- [x] **Admin Dashboard** (`admin/dashboard.html`, `css/admin.css`, `js/pages/admin/dashboard.js`) — Unified responsive sidebar portal covering Overview KPIs (including **completed/delivered revenue**), 7-day orders & revenue chart, order status breakdown chart, Recent Orders, Order Management, Restaurant CRUD, Food Item CRUD, and Customer Management with search & filtering on every table.
- [x] **Shared UI & API Layer** (`js/config.js`, `js/api.js`, `js/ui.js`, `js/utils.js`, `js/store.js`, `js/data.js`).

### B. Backend Java Layer (Jakarta Servlet 6.0 / Tomcat 10.1)
- [x] **Configuration:** `AppConfig.java`, `DatabaseConnection.java` (loads `db.properties`), `DBConnection.java` (compatibility delegate).
- [x] **Models (8):** `User`, `Restaurant`, `Food`, `Cart`, `CartItem`, `Order`, `OrderItem`, `Address`.
- [x] **DAOs (6 — 100% `PreparedStatement`):** `UserDAO` (incl. customer stats & active status), `RestaurantDAO`, `FoodDAO` (queries `food_items`), `CartDAO` (normalized `cart` → `cart_items`, transactional `addItem`), `OrderDAO` (explicit MySQL transaction with `FOR UPDATE` locking, `commit()` / `rollback()`), `AddressDAO` (transactional `create` & `setDefaultAddress`).
- [x] **Servlets (11):**
  - `POST /api/auth/register` — `RegisterServlet`
  - `POST /api/auth/login` — `LoginServlet` (rotates session ID via `changeSessionId()`)
  - `POST /api/auth/logout` — `LogoutServlet` (invalidates session & clears `JSESSIONID`)
  - `GET /api/auth/me` — `SessionServlet`
  - `GET/POST/PUT/DELETE /api/restaurants/*` — `RestaurantServlet` (public `GET`, `ADMIN`-only mutations)
  - `GET/POST/PUT/DELETE /api/foods/*` — `FoodServlet` (public `GET`, `/categories`, `ADMIN`-only mutations)
  - `GET/POST/PUT/DELETE /api/cart/*` — `CartServlet` (authenticated session required, server-side bill math & availability checks)
  - `GET/POST/PUT /api/orders/*` — `OrderServlet` (authenticated session; owner/`ADMIN` receipt checks; all 6 statuses)
  - `GET/POST/PUT/DELETE /api/profile/*` — `ProfileServlet` (profile, password change, saved addresses CRUD)
  - `GET /api/admin/dashboard` — `AdminDashboardServlet` (`ADMIN` role required)
  - `GET/PUT /api/admin/customers/*` — `AdminCustomerServlet` (`ADMIN` role required, prevents self-deactivation)
- [x] **Filters (3) & `web.xml`:** `EncodingFilter` (UTF-8 + security headers), `AuthFilter` (protects customer pages & APIs), `AdminFilter` (protects `/admin/*` & `/api/admin/*`). Valid Jakarta Servlet `6.0` descriptor with 30-min session timeout, `HttpOnly`, and `SameSite=Lax` cookie attributes.
- [x] **Utilities (4):** `PasswordUtil` (`PBKDF2WithHmacSHA256`, 16-byte `SecureRandom` salt, 120,000 iterations, constant-time verify), `ValidationUtil`, `JsonUtil` (zero external JSON JARs), `ResponseUtil`.

### C. Database (`database/database.sql`)
All 8 normalized InnoDB tables (`utf8mb4_unicode_ci`) with PKs, FKs, `NOT NULL`, `UNIQUE`, `CHECK`, timestamps, and indexes:
1. `users`
2. `restaurants`
3. `food_items`
4. `cart`
5. `cart_items`
6. `addresses`
7. `orders`
8. `order_items`

Includes idempotent sample data for **2 hashed demo accounts**, **2 saved addresses**, **6 restaurants**, and **11 food items**.

---

## 3. Incomplete Modules & Intentional Scope Boundaries

| Item | Status | Notes |
| :--- | :--- | :--- |
| Server-side coupon redemption (`WELCOME50`, `FLAT100`, `FREEDEL`) | Not implemented | Coupons are shown on the home page for copy-to-clipboard, while `Cart` / `OrderDAO` deliberately compute authoritative prices without unvalidated client discounts. |
| Real online payment gateway (Razorpay / Stripe) | Simulated only | `SIMULATED_ONLINE` is clearly disclosed in both UI and API responses as a demonstration payment with no real charge. |
| Separate `admin/*.html` sub-pages & `item-detail.html` | Consolidated | All 5 admin sections live inside `webapp/admin/dashboard.html`; dish details display directly on `webapp/restaurant-menu.html`. (Update `README.md` only if desired.) |
| Home page cuisine strip & testimonials | Static UI data | `home.js` reads decorative category tiles and 3 testimonial cards from `SEED_DATA` in `js/data.js`. All restaurants, foods, carts, orders, addresses, users, and analytics load live from MySQL. |
| Saved address picker inside `checkout.html` | Manual form | `checkout.js` accepts typed delivery addresses (saved addresses are managed in `profile.html` via MySQL `AddressDAO`). Optionally can be added as a dropdown on checkout later. |
| 2 unique food photos (butter chicken, lava cake) | Reused local JPGs | North Indian curries and Desserts reuse `paneer-tikka.jpg` and `cold-coffee.jpg` due to a temporary image-generator quota limit (0 broken images). |

---

## 4. Errors Found During Inspection

- **Code / Compilation Errors:** **0** (`scripts\build.bat` succeeded cleanly; 38 `.class` files generated).
- **JavaScript Syntax Errors:** **0** (all 16 files passed `node --check`).
- **Broken Local Links / Missing Viewport Meta:** **0** (all 10 HTML pages checked).
- **SQL Injection / Stale Table Name Issues:** **0** (`PreparedStatement` used everywhere; all DAOs aligned to the 8-table `database.sql` schema).
- **XML Errors (`web.xml`):** **0** (valid Jakarta Servlet `6.0` XML).
- **Unit Test Failures:** **0** (`AuthSelfTest`: 17/17, `CartSelfTest`: 18/18, `OrderSelfTest`: 14/14 — **49/49 assertions passed**).

*(Legacy draft files `database/schema.sql` and `database/seed.sql` remain in the folder with header notices pointing to `database/database.sql` to avoid accidental use of the earlier draft.)*

---

## 5. Missing Configurations / Pending Local Setup

1. **`JAVA_HOME` points to a missing folder:** Currently `C:\Program Files\Java\jdk-17` (does **not** exist on this machine). Installed JDKs are `jdk-22`, `jdk-25`, and `jdk-26.0.1` under `C:\Program Files\Java\`. `scripts\build.bat` automatically falls back to `jdk-22`, **but Apache Tomcat's `startup.bat` requires `JAVA_HOME` to be valid.**
2. **`CATALINA_HOME` environment variable is unset.**
3. **`resources/db.properties` password:** Currently set to placeholder `root` — update to match your actual local MySQL 8.0 root password, then re-run `scripts\build.bat` so it copies to `WEB-INF\classes\db.properties`.
4. **Database not yet imported:** `database/database.sql` must be executed in your local MySQL 8.0 Server (service status could not be checked from inside the sandbox due to Windows Service Control Manager privileges).
5. **Webapp not yet deployed to Tomcat:** `C:\Program Files\apache-tomcat-10.1.57-windows-x64\apache-tomcat-10.1.57\webapps\OnlineFoodOrderingSystem` does not exist yet.
6. **Live HTTP end-to-end test pending:** Must be verified in a real browser against running MySQL 8.0 + Tomcat 10.1 outside this offline sandbox.

---

## 6. Exact Next Steps to Run Locally

### Step 1 — Import the MySQL database & sample data
```bat
mysql -u root -p < "c:\Users\balat\Downloads\ONLINE-COMPLAINT-REGISTRATION-main (1)\OnlineFoodOrderingSystem\database\database.sql"
```
*(Or open `database\database.sql` in MySQL Workbench and execute the entire script.)*

### Step 2 — Update MySQL credentials
Edit `OnlineFoodOrderingSystem\resources\db.properties` and set `db.password` to your local MySQL password.

### Step 3 — Compile, test JDBC connectivity & deploy to Tomcat
```bat
cd /d "c:\Users\balat\Downloads\ONLINE-COMPLAINT-REGISTRATION-main (1)\OnlineFoodOrderingSystem"
scripts\build.bat
"C:\Program Files\Java\jdk-22\bin\java.exe" -cp "webapp\WEB-INF\classes;webapp\WEB-INF\lib\*" com.foodorder.config.DatabaseConnection
scripts\deploy.bat
```
Confirm it prints **`MySQL JDBC Connection: SUCCESS`** before moving to Step 4.

### Step 4 — Start Apache Tomcat 10.1
```bat
set "JAVA_HOME=C:\Program Files\Java\jdk-22"
set "CATALINA_HOME=C:\Program Files\apache-tomcat-10.1.57-windows-x64\apache-tomcat-10.1.57"
"%CATALINA_HOME%\bin\startup.bat"
```

### Step 5 — Verify in your browser
- **Home:** `http://localhost:8080/OnlineFoodOrderingSystem/`
- **Restaurants:** `http://localhost:8080/OnlineFoodOrderingSystem/restaurants.html`
- **Register / Login:** `http://localhost:8080/OnlineFoodOrderingSystem/login.html`
  - Customer Demo: `aarav@bitedash.in` / `Password@123`
  - Admin Demo: `admin@bitedash.in` / `Admin@123`
- **Cart / Checkout / Orders / Profile:**
  - `http://localhost:8080/OnlineFoodOrderingSystem/cart.html`
  - `http://localhost:8080/OnlineFoodOrderingSystem/checkout.html`
  - `http://localhost:8080/OnlineFoodOrderingSystem/orders.html`
  - `http://localhost:8080/OnlineFoodOrderingSystem/profile.html`
- **Admin Dashboard:** `http://localhost:8080/OnlineFoodOrderingSystem/admin/dashboard.html`

### Step 6 — Stop Tomcat when done
```bat
"%CATALINA_HOME%\bin\shutdown.bat"
```
