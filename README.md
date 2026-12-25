# Online Food Ordering System

A full-stack **Online Food Ordering System** built using strict MVC architecture with zero external frameworks.

## Technology Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6+)
- **Backend:** Core Java Servlets (Jakarta Servlet 6.0)
- **Database Connectivity:** JDBC (`PreparedStatement`)
- **Database:** MySQL 8.0
- **Server:** Apache Tomcat 10.1
- **Driver:** MySQL Connector/J 9.7.0

## Detected Local Environment
- **Tomcat:** `C:\Program Files\apache-tomcat-10.1.57-windows-x64\apache-tomcat-10.1.57` (Jakarta EE 10 / `jakarta.servlet.*`)
- **MySQL Server:** `C:\Program Files\MySQL\MySQL Server 8.0`
- **MySQL Connector/J:** `C:\Program Files\mysql-connector-j-9.7.0\mysql-connector-j-9.7.0`
- **JDK:** JDK 22 / JDK 25 / JDK 26.0.1 installed under `C:\Program Files\Java\`

## Architecture (MVC)
- **Model:** `src/com/foodorder/model/` (JavaBeans/POJOs) & `src/com/foodorder/dao/` (JDBC data access)
- **View:** `webapp/` (HTML5 pages, modular CSS3, Vanilla JavaScript)
- **Controller:** `src/com/foodorder/controller/` (Jakarta HttpServlets) & `src/com/foodorder/filter/` (Auth/Admin/Encoding filters)

## Module-by-Module Build Plan
1. **Module 1 — Database & Configuration:** `schema.sql`, `seed.sql`, `db.properties`, `AppConfig.java`, `DBConnection.java`, `web.xml`, build/deploy scripts.
2. **Module 2 — Core Utilities & Models:** `PasswordUtil`, `JsonUtil`, `ValidationUtil`, `ResponseUtil`, and all model POJOs (`User`, `Category`, `MenuItem`, `CartItem`, `Order`, `OrderItem`).
3. **Module 3 — Authentication & Session Management:** `UserDAO`, `EncodingFilter`, `AuthFilter`, `AdminFilter`, Auth Servlets (`Register`, `Login`, `Logout`, `Session`), plus `login.html`, `register.html`, and shared auth JS.
4. **Module 4 — Frontend Foundation & Public Menu:** Modular CSS design system, shared layout/header/footer JS, `CategoryDAO`, `MenuItemDAO`, `CategoryServlet`, `MenuServlet`, `index.html`, `menu.html`, `item-detail.html`.
5. **Module 5 — Shopping Cart & Checkout:** `CartDAO`, `OrderDAO` (transactional), `CartServlet`, `OrderServlet`, `cart.html`, `checkout.html`, `orders.html`.
6. **Module 6 — User Profile Management:** `ProfileServlet`, `profile.html`, `profile.js`.
7. **Module 7 — Admin Dashboard & Management Panel:** Admin servlets (`Dashboard`, `Category`, `Menu`, `Order`, `User`) and `webapp/admin/*.html` + JS modules.
8. **Module 8 — Integration, Security Audit & End-to-End Verification:** Build, deploy to Tomcat, test all user & admin flows, responsive layout check.
