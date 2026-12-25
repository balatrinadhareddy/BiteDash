/* ==========================================================================
   Admin Dashboard Script (pages/admin/dashboard.js)
   100% MySQL/JDBC-backed Admin Portal with server-verified ADMIN authorization:
     - Overview KPIs, 7-Day Revenue/Orders Chart, Status Breakdown, Recent Orders
     - Orders Management (search, status filter, view details, update status)
     - Restaurants Management (search, open/closed filter, full CRUD)
     - Food Items Management (search, availability filter, full CRUD)
     - Customer Management (search, role filter, order stats, activate/deactivate)
   ========================================================================== */

document.addEventListener("DOMContentLoaded", async () => {
  const sidebar = document.getElementById("admin-sidebar");
  const backdrop = document.getElementById("admin-backdrop");
  const content = document.getElementById("admin-content");
  const pageTitle = document.getElementById("admin-page-title");

  // Defense-in-depth session verification (server AdminFilter already blocks non-admins)
  let adminUser = null;
  try {
    const sess = await AuthAPI.getSession();
    if (!sess.authenticated || !sess.user) {
      window.location.href = "../login.html?auth=required&next=admin/dashboard.html";
      return;
    }
    if (String(sess.user.role).toUpperCase() !== "ADMIN") {
      window.location.href = "../index.html?error=forbidden";
      return;
    }
    adminUser = sess.user;
  } catch {
    content.innerHTML = `
      <div class="empty-state">
        <h3>Server unavailable</h3>
        <p>Start Apache Tomcat & MySQL and open http://localhost:8080/OnlineFoodOrderingSystem/admin/dashboard.html</p>
      </div>`;
    return;
  }

  document.getElementById("admin-name").textContent = adminUser.name;
  document.getElementById("admin-avatar").textContent = Utils.initials(adminUser.name);
  document.getElementById("admin-role-badge").textContent = adminUser.role;

  let activeSection = "overview";
  let cachedRestaurants = [];
  let cachedFoods = [];
  let cachedOrders = [];
  let cachedCustomers = [];

  const statuses = ["PENDING", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];

  const toggleSidebar = (open) => {
    sidebar.classList.toggle("open", open);
    backdrop.classList.toggle("open", open);
  };
  document.getElementById("admin-menu-btn")?.addEventListener("click", () => toggleSidebar(true));
  backdrop?.addEventListener("click", () => toggleSidebar(false));

  document.getElementById("admin-logout-btn")?.addEventListener("click", async () => {
    await AuthAPI.logout();
    Utils.toast("Signed out of admin portal", "info");
    setTimeout(() => (window.location.href = "../index.html"), 450);
  });

  const navBtns = document.querySelectorAll(".admin-nav-btn[data-section]");
  const switchSection = (name) => {
    activeSection = name;
    navBtns.forEach((b) => b.classList.toggle("active", b.dataset.section === name));
    toggleSidebar(false);
    renderSection();
  };
  navBtns.forEach((btn) => btn.addEventListener("click", () => switchSection(btn.dataset.section)));

  const renderErrorState = (title, message) => {
    content.innerHTML = `
      <div class="empty-state">
        <h3>${Utils.escapeHtml(title)}</h3>
        <p>${Utils.escapeHtml(message)}</p>
      </div>`;
  };

  /* ======================= 1. OVERVIEW ======================= */
  const renderOverview = async () => {
    pageTitle.textContent = "Dashboard Overview";
    content.innerHTML = `<p class="text-sm text-muted" style="padding:24px;">Loading live analytics from MySQL...</p>`;

    let data;
    try {
      const res = await AdminAPI.dashboard();
      if (!res.ok || !res.dashboard) {
        renderErrorState("Access denied or unavailable", res.message || "Unable to fetch dashboard metrics.");
        return;
      }
      data = res.dashboard;
    } catch {
      renderErrorState("Server error", "Unable to reach /api/admin/dashboard. Ensure Tomcat & MySQL are running.");
      return;
    }

    const daily = data.dailyStats || [];
    const maxRev = Math.max(...daily.map((d) => Number(d.revenue) || 0), 1);
    const maxOrders = Math.max(...daily.map((d) => Number(d.orders) || 0), 1);
    const totalForBars = Math.max(Number(data.totalOrders) || 0, 1);
    const counts = data.statusCounts || {};
    const recent = data.recentOrders || [];

    content.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-head"><span>Customers</span><div class="kpi-icon green">👥</div></div>
          <div class="kpi-value">${data.totalCustomers}</div>
          <div class="kpi-trend">Registered accounts</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-head"><span>Restaurants</span><div class="kpi-icon amber">🏪</div></div>
          <div class="kpi-value">${data.totalRestaurants}</div>
          <div class="kpi-trend">${data.openRestaurants} currently open</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-head"><span>Food Items</span><div class="kpi-icon">🍽</div></div>
          <div class="kpi-value">${data.totalFoods}</div>
          <div class="kpi-trend">${data.availableFoods} available</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-head"><span>Total Orders</span><div class="kpi-icon blue">🧾</div></div>
          <div class="kpi-value">${data.totalOrders}</div>
          <div class="kpi-trend">${counts.DELIVERED || 0} completed</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-head"><span>Completed Revenue</span><div class="kpi-icon green">₹</div></div>
          <div class="kpi-value">${Utils.formatPrice(data.totalRevenue)}</div>
          <div class="kpi-trend">From delivered orders</div>
        </div>
      </div>

      <div class="admin-two-col">
        <div class="card" style="padding:20px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <h2 style="font-size:var(--text-md);font-weight:800;">Last 7 Days Orders & Revenue</h2>
            <span class="badge badge-orange">MySQL Live</span>
          </div>
          <div class="revenue-chart">
            ${daily
              .map((d) => {
                const rev = Number(d.revenue) || 0;
                const ord = Number(d.orders) || 0;
                const pct = rev > 0 ? Math.max(12, Math.round((rev / maxRev) * 140)) : Math.max(6, Math.round((ord / maxOrders) * 90));
                return `
                  <div class="chart-col">
                    <strong>${rev > 0 ? Utils.formatPrice(rev) : `${ord} ord`}</strong>
                    <div class="chart-bar" style="height:${pct}px;${ord === 0 ? "opacity:0.25;" : ""}" title="${d.label}: ${ord} orders · ${Utils.formatPrice(rev)} completed revenue"></div>
                    <small>${Utils.escapeHtml(d.label)}</small>
                  </div>`;
              })
              .join("")}
          </div>
        </div>

        <div class="card" style="padding:20px;">
          <h2 style="font-size:var(--text-md);font-weight:800;margin-bottom:14px;">Order Status Breakdown</h2>
          <div class="status-bars-list">
            ${statuses
              .map((s) => {
                const val = Number(counts[s] || 0);
                const pct = Math.round((val / totalForBars) * 100);
                return `
                  <div class="status-bar-row">
                    <div class="status-bar-meta">
                      <span>${Utils.statusLabel(s)}</span>
                      <span>${val} (${pct}%)</span>
                    </div>
                    <div class="status-bar-track">
                      <div class="status-bar-fill ${s}" style="width:${pct}%;"></div>
                    </div>
                  </div>`;
              })
              .join("")}
          </div>
        </div>
      </div>

      <div class="table-card">
        <div class="table-toolbar">
          <h2>Recent Orders</h2>
          <button type="button" class="btn btn-secondary btn-sm" id="view-all-orders-btn">Manage All Orders →</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Order ID</th><th>Customer</th><th>Restaurant</th><th>Payment</th><th>Total</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              ${
                recent.length === 0
                  ? `<tr><td colspan="7" style="text-align:center;padding:24px;" class="text-muted">No orders yet.</td></tr>`
                  : recent
                      .map(
                        (o) => `
                        <tr>
                          <td><strong>${Utils.escapeHtml(o.orderCode)}</strong></td>
                          <td>${Utils.escapeHtml(o.deliveryName || o.userName)}</td>
                          <td>${Utils.escapeHtml(o.restaurantName)}</td>
                          <td class="text-xs">${Utils.escapeHtml(o.paymentMethodLabel)}</td>
                          <td><strong>${Utils.formatPrice(o.total)}</strong></td>
                          <td><span class="badge ${Utils.statusBadgeClass(o.status)}">${Utils.statusLabel(o.status)}</span></td>
                          <td><button type="button" class="btn btn-outline btn-sm" data-recent-detail="${Utils.escapeHtml(o.orderCode)}">Details</button></td>
                        </tr>`
                      )
                      .join("")
              }
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("view-all-orders-btn")?.addEventListener("click", () => switchSection("orders"));
    content.querySelectorAll("[data-recent-detail]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const order = recent.find((o) => o.orderCode === btn.dataset.recentDetail);
        if (order) openOrderDetailsModal(order);
      });
    });
  };

  /* ======================= 2. ORDERS ======================= */
  const renderOrders = async () => {
    pageTitle.textContent = "Order Management";
    content.innerHTML = `<p class="text-sm text-muted" style="padding:24px;">Loading customer orders...</p>`;

    try {
      const res = await OrderAPI.list();
      if (!res.ok) {
        renderErrorState("Failed to load orders", res.message || "Permission denied or database error.");
        return;
      }
      cachedOrders = res.orders || [];
    } catch {
      renderErrorState("Backend unavailable", "Start Apache Tomcat & MySQL to manage orders.");
      return;
    }

    content.innerHTML = `
      <div class="table-card">
        <div class="table-toolbar">
          <h2>All Customer Orders (<span id="ord-count">${cachedOrders.length}</span>)</h2>
          <div class="table-filters">
            <input type="text" id="ord-search" class="form-input" placeholder="Search ID, customer, phone..." />
            <select id="ord-status-filter" class="form-select">
              <option value="ALL">All Statuses</option>
              ${statuses.map((s) => `<option value="${s}">${Utils.statusLabel(s)}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Order ID</th><th>Customer</th><th>Restaurant</th><th>Payment</th><th>Total</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody id="ord-tbody"></tbody>
          </table>
        </div>
      </div>
    `;

    const drawRows = () => {
      const q = document.getElementById("ord-search").value.trim().toLowerCase();
      const st = document.getElementById("ord-status-filter").value;
      const filtered = cachedOrders.filter((o) => {
        if (st !== "ALL" && o.status !== st) return false;
        if (q) {
          const hay = `${o.orderCode} ${o.deliveryName} ${o.userName} ${o.userEmail} ${o.deliveryPhone} ${o.restaurantName}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      document.getElementById("ord-count").textContent = filtered.length;
      document.getElementById("ord-tbody").innerHTML = filtered.length === 0
        ? `<tr><td colspan="7" style="text-align:center;padding:24px;" class="text-muted">No orders match your filters.</td></tr>`
        : filtered
            .map(
              (o) => `
              <tr>
                <td><strong>${Utils.escapeHtml(o.orderCode)}</strong><div class="text-xs text-muted">${Utils.formatDateTime(o.createdAt)}</div></td>
                <td>${Utils.escapeHtml(o.deliveryName || o.userName)}<div class="text-xs text-muted">${Utils.escapeHtml(o.deliveryPhone)}</div></td>
                <td>${Utils.escapeHtml(o.restaurantName)}</td>
                <td class="text-xs">${Utils.escapeHtml(o.paymentMethodLabel)}</td>
                <td><strong>${Utils.formatPrice(o.total)}</strong></td>
                <td>
                  <select class="status-select" data-order-status="${Utils.escapeHtml(o.orderCode)}">
                    ${statuses.map((s) => `<option value="${s}" ${o.status === s ? "selected" : ""}>${Utils.statusLabel(s)}</option>`).join("")}
                  </select>
                </td>
                <td><button type="button" class="btn btn-outline btn-sm" data-view-order="${Utils.escapeHtml(o.orderCode)}">Details</button></td>
              </tr>`
            )
            .join("");
    };

    drawRows();
    document.getElementById("ord-search").addEventListener("input", drawRows);
    document.getElementById("ord-status-filter").addEventListener("change", drawRows);

    document.getElementById("ord-tbody").addEventListener("change", async (e) => {
      const sel = e.target.closest("[data-order-status]");
      if (!sel) return;
      const res = await OrderAPI.updateStatus(sel.dataset.orderStatus, sel.value);
      Utils.toast(res.message || "Updated", res.ok ? "success" : "error");
      if (res.ok && res.order) {
        const idx = cachedOrders.findIndex((o) => o.orderCode === res.order.orderCode);
        if (idx !== -1) cachedOrders[idx] = res.order;
      } else {
        drawRows();
      }
    });

    document.getElementById("ord-tbody").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-view-order]");
      if (!btn) return;
      const order = cachedOrders.find((o) => o.orderCode === btn.dataset.viewOrder);
      if (order) openOrderDetailsModal(order);
    });
  };

  /* ======================= 3. RESTAURANTS ======================= */
  const renderRestaurants = async () => {
    pageTitle.textContent = "Restaurant Management";
    content.innerHTML = `<p class="text-sm text-muted" style="padding:24px;">Loading restaurants...</p>`;

    try {
      const res = await RestaurantAPI.list({ sort: "name" });
      if (!res.ok) {
        renderErrorState("Failed to load restaurants", res.message || "Database error");
        return;
      }
      cachedRestaurants = res.restaurants || [];
    } catch {
      renderErrorState("Backend unavailable", "Start Apache Tomcat & MySQL to manage restaurants.");
      return;
    }

    content.innerHTML = `
      <div class="table-card">
        <div class="table-toolbar">
          <h2>Partner Restaurants (<span id="rest-count">${cachedRestaurants.length}</span>)</h2>
          <div class="table-filters">
            <input type="text" id="rest-search-tbl" class="form-input" placeholder="Search name, cuisine, area..." />
            <select id="rest-status-tbl" class="form-select">
              <option value="ALL">All Status</option>
              <option value="OPEN">Open Only</option>
              <option value="CLOSED">Closed Only</option>
            </select>
            <button type="button" class="btn btn-primary btn-sm" id="add-rest-btn">+ Add Restaurant</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Restaurant</th><th>Cuisines</th><th>Delivery</th><th>Cost/Two</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody id="rest-tbody"></tbody>
          </table>
        </div>
      </div>
    `;

    const drawRows = () => {
      const q = document.getElementById("rest-search-tbl").value.trim().toLowerCase();
      const st = document.getElementById("rest-status-tbl").value;
      const filtered = cachedRestaurants.filter((r) => {
        if (st === "OPEN" && !r.isOpen) return false;
        if (st === "CLOSED" && r.isOpen) return false;
        if (q && !`${r.name} ${(r.cuisines || []).join(" ")} ${r.area}`.toLowerCase().includes(q)) return false;
        return true;
      });
      document.getElementById("rest-count").textContent = filtered.length;
      document.getElementById("rest-tbody").innerHTML = filtered.length === 0
        ? `<tr><td colspan="6" style="text-align:center;padding:24px;" class="text-muted">No restaurants match your filters.</td></tr>`
        : filtered
            .map(
              (r) => `
              <tr>
                <td>
                  <div class="table-item-cell">
                    <img src="${Utils.assetUrl(r.image)}" alt="${Utils.escapeHtml(r.name)}" class="table-thumb" onerror="Utils.fallbackImageHandler(this)" />
                    <div><strong>${Utils.escapeHtml(r.name)}</strong><div class="text-xs text-muted">${Utils.escapeHtml(r.area)}</div></div>
                  </div>
                </td>
                <td>${Utils.escapeHtml((r.cuisines || []).join(", "))}</td>
                <td>${Utils.escapeHtml(r.deliveryTime)} mins</td>
                <td>₹${r.costForTwo}</td>
                <td><span class="badge ${r.isOpen ? "badge-success" : "badge-danger"}">${r.isOpen ? "Open" : "Closed"}</span></td>
                <td>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button type="button" class="btn btn-secondary btn-sm" data-edit-rest="${r.id}">Edit</button>
                    <button type="button" class="btn btn-outline btn-sm" data-toggle-open="${r.id}">${r.isOpen ? "Close" : "Open"}</button>
                    <button type="button" class="btn btn-danger btn-sm" data-del-rest="${r.id}">Delete</button>
                  </div>
                </td>
              </tr>`
            )
            .join("");
    };

    drawRows();
    document.getElementById("rest-search-tbl").addEventListener("input", drawRows);
    document.getElementById("rest-status-tbl").addEventListener("change", drawRows);
    document.getElementById("add-rest-btn").addEventListener("click", () => openRestaurantModal(null));

    document.getElementById("rest-tbody").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-edit-rest]");
      const toggleBtn = e.target.closest("[data-toggle-open]");
      const delBtn = e.target.closest("[data-del-rest]");

      if (editBtn) {
        const rest = cachedRestaurants.find((r) => String(r.id) === String(editBtn.dataset.editRest));
        if (rest) openRestaurantModal(rest);
      } else if (toggleBtn) {
        const rest = cachedRestaurants.find((r) => String(r.id) === String(toggleBtn.dataset.toggleOpen));
        if (!rest) return;
        const res = await RestaurantAPI.toggleOpen(rest.id, !rest.isOpen);
        Utils.toast(res.message || "Updated", res.ok ? "success" : "error");
        if (res.ok) renderRestaurants();
      } else if (delBtn) {
        const ok = await Utils.confirm({
          title: "Delete restaurant?",
          message: "This will permanently delete the restaurant and all its food items from MySQL.",
          confirmText: "Delete",
          danger: true
        });
        if (!ok) return;
        const res = await RestaurantAPI.remove(delBtn.dataset.delRest);
        Utils.toast(res.message || "Deleted", res.ok ? "info" : "error");
        if (res.ok) renderRestaurants();
      }
    });
  };

  /* ======================= 4. FOOD ITEMS ======================= */
  const renderMenu = async () => {
    pageTitle.textContent = "Food Item Management";
    content.innerHTML = `<p class="text-sm text-muted" style="padding:24px;">Loading food items...</p>`;

    try {
      const [restRes, foodRes] = await Promise.all([
        RestaurantAPI.list({ sort: "name" }),
        FoodAPI.list({ sort: "name" })
      ]);
      cachedRestaurants = restRes.ok ? (restRes.restaurants || []) : [];
      cachedFoods = foodRes.ok ? (foodRes.foods || []) : [];
    } catch {
      renderErrorState("Backend unavailable", "Start Apache Tomcat & MySQL to manage food items.");
      return;
    }

    const categories = [...new Set(cachedFoods.map((f) => f.category))].sort();
    content.innerHTML = `
      <div class="table-card">
        <div class="table-toolbar">
          <h2>All Food Items (<span id="food-count">${cachedFoods.length}</span>)</h2>
          <div class="table-filters">
            <input type="text" id="food-search-tbl" class="form-input" placeholder="Search dish or restaurant..." />
            <select id="food-cat-tbl" class="form-select">
              <option value="ALL">All Categories</option>
              ${categories.map((c) => `<option value="${Utils.escapeHtml(c)}">${Utils.escapeHtml(c)}</option>`).join("")}
            </select>
            <select id="food-avail-tbl" class="form-select">
              <option value="ALL">All Availability</option>
              <option value="AVAILABLE">Available</option>
              <option value="SOLD_OUT">Sold Out</option>
            </select>
            <button type="button" class="btn btn-primary btn-sm" id="add-dish-btn">+ Add Food Item</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Dish</th><th>Restaurant</th><th>Category</th><th>Price</th><th>Availability</th><th>Actions</th></tr></thead>
            <tbody id="food-tbody"></tbody>
          </table>
        </div>
      </div>
    `;

    const drawRows = () => {
      const q = document.getElementById("food-search-tbl").value.trim().toLowerCase();
      const cat = document.getElementById("food-cat-tbl").value;
      const avail = document.getElementById("food-avail-tbl").value;
      const filtered = cachedFoods.filter((f) => {
        if (cat !== "ALL" && f.category !== cat) return false;
        if (avail === "AVAILABLE" && !f.available) return false;
        if (avail === "SOLD_OUT" && f.available) return false;
        if (q && !`${f.name} ${f.restaurantName} ${f.category}`.toLowerCase().includes(q)) return false;
        return true;
      });
      document.getElementById("food-count").textContent = filtered.length;
      document.getElementById("food-tbody").innerHTML = filtered.length === 0
        ? `<tr><td colspan="6" style="text-align:center;padding:24px;" class="text-muted">No food items match your filters.</td></tr>`
        : filtered
            .map(
              (m) => `
              <tr>
                <td>
                  <div class="table-item-cell">
                    <img src="${Utils.assetUrl(m.image)}" alt="${Utils.escapeHtml(m.name)}" class="table-thumb" onerror="Utils.fallbackImageHandler(this)" />
                    <span class="diet-mark ${m.isVeg ? "" : "non-veg"}"></span>
                    <strong>${Utils.escapeHtml(m.name)}</strong>
                  </div>
                </td>
                <td>${Utils.escapeHtml(m.restaurantName)}</td>
                <td>${Utils.escapeHtml(m.category)}</td>
                <td><strong>${Utils.formatPrice(m.price)}</strong></td>
                <td><span class="badge ${m.available ? "badge-success" : "badge-danger"}">${m.available ? "Available" : "Sold Out"}</span></td>
                <td>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button type="button" class="btn btn-secondary btn-sm" data-edit-dish="${m.id}">Edit</button>
                    <button type="button" class="btn btn-outline btn-sm" data-toggle-dish="${m.id}">${m.available ? "Sold Out" : "Available"}</button>
                    <button type="button" class="btn btn-danger btn-sm" data-del-dish="${m.id}">Delete</button>
                  </div>
                </td>
              </tr>`
            )
            .join("");
    };

    drawRows();
    document.getElementById("food-search-tbl").addEventListener("input", drawRows);
    document.getElementById("food-cat-tbl").addEventListener("change", drawRows);
    document.getElementById("food-avail-tbl").addEventListener("change", drawRows);
    document.getElementById("add-dish-btn").addEventListener("click", () => openFoodModal(null));

    document.getElementById("food-tbody").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-edit-dish]");
      const toggleBtn = e.target.closest("[data-toggle-dish]");
      const delBtn = e.target.closest("[data-del-dish]");

      if (editBtn) {
        const food = cachedFoods.find((f) => String(f.id) === String(editBtn.dataset.editDish));
        if (food) openFoodModal(food);
      } else if (toggleBtn) {
        const food = cachedFoods.find((f) => String(f.id) === String(toggleBtn.dataset.toggleDish));
        if (!food) return;
        const res = await FoodAPI.toggleAvailable(food.id, !food.available);
        Utils.toast(res.message || "Updated", res.ok ? "success" : "error");
        if (res.ok) renderMenu();
      } else if (delBtn) {
        const ok = await Utils.confirm({
          title: "Delete food item?",
          message: "This will permanently remove this dish from MySQL.",
          confirmText: "Delete",
          danger: true
        });
        if (!ok) return;
        const res = await FoodAPI.remove(delBtn.dataset.delDish);
        Utils.toast(res.message || "Deleted", res.ok ? "info" : "error");
        if (res.ok) renderMenu();
      }
    });
  };

  /* ======================= 5. CUSTOMERS ======================= */
  const renderCustomers = async () => {
    pageTitle.textContent = "Customer Management";
    content.innerHTML = `<p class="text-sm text-muted" style="padding:24px;">Loading customers from MySQL...</p>`;

    try {
      const res = await AdminAPI.customers();
      if (!res.ok) {
        renderErrorState("Access denied", res.message || "Unable to fetch customer directory.");
        return;
      }
      cachedCustomers = res.customers || [];
    } catch {
      renderErrorState("Backend unavailable", "Start Apache Tomcat & MySQL to manage customers.");
      return;
    }

    content.innerHTML = `
      <div class="table-card">
        <div class="table-toolbar">
          <h2>Users & Customers (<span id="cust-count">${cachedCustomers.length}</span>)</h2>
          <div class="table-filters">
            <input type="text" id="cust-search-tbl" class="form-input" placeholder="Search name, email, phone..." />
            <select id="cust-role-tbl" class="form-select">
              <option value="ALL">All Roles</option>
              <option value="CUSTOMER">Customers</option>
              <option value="ADMIN">Admins</option>
            </select>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>User</th><th>Contact</th><th>Role</th><th>Orders</th><th>Spent (Completed)</th><th>Status</th><th>Action</th></tr></thead>
            <tbody id="cust-tbody"></tbody>
          </table>
        </div>
      </div>
    `;

    const drawRows = () => {
      const q = document.getElementById("cust-search-tbl").value.trim().toLowerCase();
      const role = document.getElementById("cust-role-tbl").value;
      const filtered = cachedCustomers.filter((u) => {
        if (role !== "ALL" && u.role !== role) return false;
        if (q && !`${u.name} ${u.email} ${u.phone}`.toLowerCase().includes(q)) return false;
        return true;
      });
      document.getElementById("cust-count").textContent = filtered.length;
      document.getElementById("cust-tbody").innerHTML = filtered.length === 0
        ? `<tr><td colspan="7" style="text-align:center;padding:24px;" class="text-muted">No users match your filters.</td></tr>`
        : filtered
            .map((u) => {
              const isSelf = String(u.id) === String(adminUser.id);
              return `
                <tr>
                  <td>
                    <div class="table-item-cell">
                      <span class="user-avatar">${Utils.escapeHtml(Utils.initials(u.name))}</span>
                      <div><strong>${Utils.escapeHtml(u.name)}</strong><div class="text-xs text-muted">Joined ${u.joinedAt ? Utils.formatDateTime(u.joinedAt) : "-"}</div></div>
                    </div>
                  </td>
                  <td>${Utils.escapeHtml(u.email)}<div class="text-xs text-muted">${Utils.escapeHtml(u.phone || "-")}</div></td>
                  <td><span class="badge ${u.role === "ADMIN" ? "badge-orange" : "badge-neutral"}">${Utils.escapeHtml(u.role)}</span></td>
                  <td><strong>${u.orderCount}</strong></td>
                  <td><strong>${Utils.formatPrice(u.totalSpent)}</strong></td>
                  <td><span class="badge ${u.active ? "badge-success" : "badge-danger"}">${u.active ? "Active" : "Inactive"}</span></td>
                  <td>
                    ${isSelf
                      ? `<span class="text-xs text-muted">Current Admin</span>`
                      : `<button type="button" class="btn ${u.active ? "btn-danger" : "btn-secondary"} btn-sm" data-toggle-user="${u.id}" data-next-active="${!u.active}">${u.active ? "Deactivate" : "Activate"}</button>`}
                  </td>
                </tr>`;
            })
            .join("");
    };

    drawRows();
    document.getElementById("cust-search-tbl").addEventListener("input", drawRows);
    document.getElementById("cust-role-tbl").addEventListener("change", drawRows);

    document.getElementById("cust-tbody").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-toggle-user]");
      if (!btn) return;
      const nextActive = btn.dataset.nextActive === "true";
      const res = await AdminAPI.toggleCustomerActive(btn.dataset.toggleUser, nextActive);
      Utils.toast(res.message || "Updated", res.ok ? "success" : "error");
      if (res.ok) renderCustomers();
    });
  };

  /* ======================= MODALS ======================= */
  const openOrderDetailsModal = (o) => {
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop open";
    backdrop.innerHTML = `
      <div class="modal-box" style="max-width:540px;">
        <div class="modal-header">
          <div>
            <h3>Order ${Utils.escapeHtml(o.orderCode)}</h3>
            <small class="text-muted">${Utils.formatDateTime(o.createdAt)}</small>
          </div>
          <button type="button" class="modal-close" data-close>✕</button>
        </div>
        <div class="card" style="padding:12px;background:var(--bg-subtle);margin-bottom:14px;font-size:var(--text-xs);line-height:1.6;">
          <div><strong>Customer:</strong> ${Utils.escapeHtml(o.userName)} (${Utils.escapeHtml(o.userEmail)})</div>
          <div><strong>Recipient:</strong> ${Utils.escapeHtml(o.deliveryName)} · ${Utils.escapeHtml(o.deliveryPhone)}</div>
          <div><strong>Address:</strong> ${Utils.escapeHtml(o.deliveryAddress)}</div>
          ${o.deliveryNotes ? `<div><strong>Notes:</strong> ${Utils.escapeHtml(o.deliveryNotes)}</div>` : ""}
          <div><strong>Payment:</strong> ${Utils.escapeHtml(o.paymentMethodLabel)} · ${Utils.escapeHtml(o.paymentStatus)}</div>
        </div>
        <div style="margin-bottom:12px;border-top:1px solid var(--border);border-bottom:1px solid var(--border);padding:8px 0;">
          ${(o.items || [])
            .map((i) => `<div class="bill-line" style="font-size:var(--text-xs);"><span>${i.quantity} × ${Utils.escapeHtml(i.name)} (${Utils.formatPrice(i.price)})</span><strong>${Utils.formatPrice(i.lineTotal)}</strong></div>`)
            .join("")}
        </div>
        <div class="bill-line"><span>Subtotal</span><span>${Utils.formatPrice(o.subtotal)}</span></div>
        <div class="bill-line"><span>Packaging</span><span>${Utils.formatPrice(o.packagingFee)}</span></div>
        <div class="bill-line"><span>Delivery</span><span>${Number(o.deliveryFee) === 0 ? "FREE" : Utils.formatPrice(o.deliveryFee)}</span></div>
        <div class="bill-line"><span>GST (5%)</span><span>${Utils.formatPrice(o.tax)}</span></div>
        <div class="bill-total" style="margin-bottom:0;"><span>Final Amount</span><span>${Utils.formatPrice(o.total)}</span></div>
      </div>
    `;
    document.body.appendChild(backdrop);
    const close = () => {
      backdrop.classList.remove("open");
      setTimeout(() => backdrop.remove(), 200);
    };
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop || e.target.closest("[data-close]")) close();
    });
  };

  const openRestaurantModal = (rest) => {
    const isEdit = Boolean(rest);
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop open";
    backdrop.innerHTML = `
      <div class="modal-box">
        <div class="modal-header">
          <h3>${isEdit ? "Edit Restaurant" : "Add New Restaurant"}</h3>
          <button type="button" class="modal-close" data-close>✕</button>
        </div>
        <form id="rest-modal-form">
          <div class="form-group"><label class="form-label">Restaurant Name</label><input id="r-name" class="form-input" value="${Utils.escapeHtml(rest?.name || "")}" required /></div>
          <div class="form-group"><label class="form-label">Description</label><input id="r-desc" class="form-input" value="${Utils.escapeHtml(rest?.description || "")}" /></div>
          <div class="form-row cols-2">
            <div class="form-group"><label class="form-label">Cuisines (comma separated)</label><input id="r-cuisines" class="form-input" value="${Utils.escapeHtml((rest?.cuisines || []).join(", "))}" required /></div>
            <div class="form-group"><label class="form-label">Area / Distance</label><input id="r-area" class="form-input" value="${Utils.escapeHtml(rest?.area || "")}" required /></div>
          </div>
          <div class="form-group"><label class="form-label">Full Address</label><input id="r-address" class="form-input" value="${Utils.escapeHtml(rest?.address || "")}" required /></div>
          <div class="form-row cols-3">
            <div class="form-group"><label class="form-label">Delivery (mins)</label><input id="r-time" class="form-input" value="${Utils.escapeHtml(rest?.deliveryTime || "25-30")}" required /></div>
            <div class="form-group"><label class="form-label">Cost for Two (₹)</label><input id="r-cost" type="number" class="form-input" value="${rest?.costForTwo || 450}" required /></div>
            <div class="form-group"><label class="form-label">Status</label><select id="r-open" class="form-select"><option value="true" ${rest?.isOpen !== false ? "selected" : ""}>Open</option><option value="false" ${rest?.isOpen === false ? "selected" : ""}>Closed</option></select></div>
          </div>
          <div class="form-row cols-2">
            <div class="form-group"><label class="form-label">Offer Tag</label><input id="r-offer" class="form-input" value="${Utils.escapeHtml(rest?.offer || "")}" /></div>
            <div class="form-group"><label class="form-label">Image Path</label><input id="r-image" class="form-input" value="${Utils.escapeHtml(rest?.image || "assets/images/foods/biryani.jpg")}" /></div>
          </div>
          <div class="checkbox-row"><label class="checkbox-label"><input type="checkbox" id="r-veg" ${rest?.pureVeg ? "checked" : ""} /><span>Pure Vegetarian Restaurant</span></label></div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" data-close>Cancel</button>
            <button type="submit" class="btn btn-primary">${isEdit ? "Save Changes" : "Create Restaurant"}</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(backdrop);
    const close = () => {
      backdrop.classList.remove("open");
      setTimeout(() => backdrop.remove(), 200);
    };
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop || e.target.closest("[data-close]")) close();
    });
    backdrop.querySelector("#rest-modal-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        name: backdrop.querySelector("#r-name").value.trim(),
        description: backdrop.querySelector("#r-desc").value.trim(),
        cuisines: backdrop.querySelector("#r-cuisines").value.trim(),
        area: backdrop.querySelector("#r-area").value.trim(),
        address: backdrop.querySelector("#r-address").value.trim(),
        deliveryTime: backdrop.querySelector("#r-time").value.trim(),
        costForTwo: backdrop.querySelector("#r-cost").value.trim(),
        isOpen: backdrop.querySelector("#r-open").value === "true",
        pureVeg: backdrop.querySelector("#r-veg").checked,
        offer: backdrop.querySelector("#r-offer").value.trim(),
        image: backdrop.querySelector("#r-image").value.trim()
      };
      const res = isEdit ? await RestaurantAPI.update(rest.id, payload) : await RestaurantAPI.create(payload);
      Utils.toast(res.message || "Saved", res.ok ? "success" : "error");
      if (res.ok) {
        close();
        renderRestaurants();
      }
    });
  };

  const openFoodModal = (food) => {
    const isEdit = Boolean(food);
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop open";
    backdrop.innerHTML = `
      <div class="modal-box">
        <div class="modal-header">
          <h3>${isEdit ? "Edit Food Item" : "Add Food Item"}</h3>
          <button type="button" class="modal-close" data-close>✕</button>
        </div>
        <form id="food-modal-form">
          <div class="form-group"><label class="form-label">Restaurant</label><select id="d-rest" class="form-select" required>${cachedRestaurants.map((r) => `<option value="${r.id}" ${String(food?.restaurantId) === String(r.id) ? "selected" : ""}>${Utils.escapeHtml(r.name)}</option>`).join("")}</select></div>
          <div class="form-group"><label class="form-label">Food Name</label><input id="d-name" class="form-input" value="${Utils.escapeHtml(food?.name || "")}" required /></div>
          <div class="form-row cols-3">
            <div class="form-group"><label class="form-label">Category</label><input id="d-cat" class="form-input" value="${Utils.escapeHtml(food?.category || "Main Course")}" required /></div>
            <div class="form-group"><label class="form-label">Price (₹)</label><input id="d-price" type="number" step="0.01" class="form-input" value="${food?.price ?? 249}" required /></div>
            <div class="form-group"><label class="form-label">Diet</label><select id="d-veg" class="form-select"><option value="true" ${food?.isVeg !== false ? "selected" : ""}>Veg</option><option value="false" ${food?.isVeg === false ? "selected" : ""}>Non-Veg</option></select></div>
          </div>
          <div class="form-group"><label class="form-label">Description</label><textarea id="d-desc" class="form-textarea">${Utils.escapeHtml(food?.description || "")}</textarea></div>
          <div class="form-group"><label class="form-label">Image Path</label><input id="d-img" class="form-input" value="${Utils.escapeHtml(food?.image || "assets/images/foods/paneer-tikka.jpg")}" /></div>
          <div style="display:flex;gap:18px;flex-wrap:wrap;margin-bottom:8px;">
            <label class="checkbox-label"><input type="checkbox" id="d-avail" ${food?.available !== false ? "checked" : ""} /><span>Available to Order</span></label>
            <label class="checkbox-label"><input type="checkbox" id="d-best" ${food?.bestseller ? "checked" : ""} /><span>Mark as Bestseller</span></label>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" data-close>Cancel</button>
            <button type="submit" class="btn btn-primary">${isEdit ? "Save Changes" : "Add Food Item"}</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(backdrop);
    const close = () => {
      backdrop.classList.remove("open");
      setTimeout(() => backdrop.remove(), 200);
    };
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop || e.target.closest("[data-close]")) close();
    });
    backdrop.querySelector("#food-modal-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        restaurantId: backdrop.querySelector("#d-rest").value,
        name: backdrop.querySelector("#d-name").value.trim(),
        category: backdrop.querySelector("#d-cat").value.trim(),
        price: backdrop.querySelector("#d-price").value.trim(),
        isVeg: backdrop.querySelector("#d-veg").value === "true",
        description: backdrop.querySelector("#d-desc").value.trim(),
        image: backdrop.querySelector("#d-img").value.trim(),
        available: backdrop.querySelector("#d-avail").checked,
        bestseller: backdrop.querySelector("#d-best").checked
      };
      const res = isEdit ? await FoodAPI.update(food.id, payload) : await FoodAPI.create(payload);
      Utils.toast(res.message || "Saved", res.ok ? "success" : "error");
      if (res.ok) {
        close();
        renderMenu();
      }
    });
  };

  const renderSection = () => {
    if (activeSection === "overview") renderOverview();
    else if (activeSection === "orders") renderOrders();
    else if (activeSection === "restaurants") renderRestaurants();
    else if (activeSection === "menu") renderMenu();
    else if (activeSection === "customers") renderCustomers();
  };

  renderSection();
});
