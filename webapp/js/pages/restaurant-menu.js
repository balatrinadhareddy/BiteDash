/* ==========================================================================
   Restaurant Menu Page Script (pages/restaurant-menu.js)
   Loads restaurant details & menu items strictly from MySQL via:
     - GET /api/restaurants/{id}
     - GET /api/foods?restaurantId=&q=&category=&veg=&sort=
   Supports search, category filter, veg toggle, and sorting by price.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", async () => {
  UI.initShell("restaurants");

  const restId = Utils.getParam("id");
  const heroMount = document.getElementById("rest-hero-mount");
  const searchInput = document.getElementById("menu-search");
  const sortSelect = document.getElementById("menu-sort");
  const vegToggle = document.getElementById("veg-only-toggle");
  const catNav = document.getElementById("cat-nav-list");
  const mount = document.getElementById("menu-sections-mount");
  const floatingBar = document.getElementById("floating-cart-bar");
  const floatSummary = document.getElementById("float-cart-summary");

  let restaurant = null;
  let allFoods = [];
  let cartQtyMap = {};
  let activeCategory = "All";
  let searchTimer = null;

  const updateFloatingCart = (cart) => {
    if (cart) {
      cartQtyMap = {};
      (cart.items || []).forEach((i) => {
        cartQtyMap[String(i.foodId)] = i.quantity;
      });
      floatSummary.textContent = `${cart.itemCount} item${cart.itemCount === 1 ? "" : "s"} · ${Utils.formatPrice(cart.subtotal)}`;
      floatingBar.classList.toggle("visible", cart.itemCount > 0);
    }
  };

  const syncServerCart = async () => {
    if (!Store.getCurrentUser()) return;
    try {
      const res = await CartAPI.get();
      if (res.ok && res.cart) updateFloatingCart(res.cart);
    } catch {
      // ignore if offline
    }
  };

  const renderHero = (r) => {
    document.title = `${r.name} Menu — BiteDash`;
    document.getElementById("crumb-rest-name").textContent = r.name;

    heroMount.innerHTML = `
      <div class="rest-hero-card">
        <div class="rest-hero-img">
          <img src="${Utils.assetUrl(r.image)}" alt="${Utils.escapeHtml(r.name)}" onerror="Utils.fallbackImageHandler(this)" />
          ${!r.isOpen ? `<div class="rest-closed-overlay">Currently Closed</div>` : ""}
        </div>
        <div class="rest-hero-info">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
            ${r.pureVeg ? `<span class="badge badge-success">Pure Veg</span>` : ""}
            ${r.offer ? `<span class="badge badge-orange">${Utils.escapeHtml(r.offer)}</span>` : ""}
            <span class="badge ${r.isOpen ? "badge-success" : "badge-danger"}">${r.isOpen ? "Open Now" : "Closed"}</span>
          </div>
          <h1>${Utils.escapeHtml(r.name)}</h1>
          <p class="rest-hero-cuisines">${Utils.escapeHtml((r.cuisines || []).join(", "))}</p>
          <p class="rest-hero-address">${Utils.escapeHtml(r.address || r.area)}</p>
          ${r.description ? `<p class="text-sm text-muted" style="margin-bottom:10px;">${Utils.escapeHtml(r.description)}</p>` : ""}
          <div class="rest-meta-strip">
            <div class="rest-meta-item">
              <strong style="color:var(--success);">★ ${Number(r.rating).toFixed(1)}</strong>
              <small>${Number(r.reviewCount || 0).toLocaleString("en-IN")}+ ratings</small>
            </div>
            <div class="rest-meta-item">
              <strong>${Utils.escapeHtml(r.deliveryTime)} mins</strong>
              <small>Delivery time</small>
            </div>
            <div class="rest-meta-item">
              <strong>₹${r.costForTwo}</strong>
              <small>Cost for two</small>
            </div>
          </div>
          ${!r.isOpen ? `<p class="text-xs text-danger fw-600">This restaurant is currently closed and not accepting new orders.</p>` : `<p class="text-xs text-muted">Free delivery on orders above ₹${APP_CONFIG.freeDeliveryAbove}</p>`}
        </div>
      </div>
    `;
  };

  const renderCategorySidebar = (categories) => {
    catNav.innerHTML = `
      <button type="button" class="cat-nav-btn ${activeCategory === "All" ? "active" : ""}" data-cat="All">
        <span>All Categories</span>
      </button>
      ${categories
        .map(
          (cat) => `
          <button type="button" class="cat-nav-btn ${activeCategory === cat ? "active" : ""}" data-cat="${Utils.escapeHtml(cat)}">
            <span>${Utils.escapeHtml(cat)}</span>
          </button>`
        )
        .join("")}
    `;
  };

  const renderFoods = (foods) => {
    if (!foods || foods.length === 0) {
      mount.innerHTML = `
        <div class="empty-state">
          <h3>No dishes match your filter</h3>
          <p>Try clearing your search text, switching category, or turning off Veg Only.</p>
        </div>`;
      return;
    }

    const sortBy = sortSelect?.value || "default";
    // When sorting by price/rating/name, show a flat sorted grid so order is crystal clear!
    if (sortBy !== "default") {
      mount.innerHTML = `
        <div class="menu-section">
          <div class="menu-section-header">
            <h2>Menu Items (${foods.length})</h2>
          </div>
          <div class="menu-item-list">${foods.map(renderDishCard).join("")}</div>
        </div>`;
      return;
    }

    const grouped = {};
    foods.forEach((item) => {
      if (!grouped[item.category]) grouped[item.category] = [];
      grouped[item.category].push(item);
    });

    mount.innerHTML = Object.keys(grouped)
      .map(
        (cat) => `
        <div class="menu-section">
          <div class="menu-section-header">
            <h2>${Utils.escapeHtml(cat)} (${grouped[cat].length})</h2>
          </div>
          <div class="menu-item-list">${grouped[cat].map(renderDishCard).join("")}</div>
        </div>`
      )
      .join("");
  };

  const renderDishCard = (item) => {
    const qty = cartQtyMap[String(item.id)] || 0;
    const canOrder = restaurant.isOpen && item.available;
    const actionHtml = !canOrder
      ? `<span class="badge badge-neutral">${!restaurant.isOpen ? "Closed" : "Sold Out"}</span>`
      : qty > 0
      ? `<div class="qty-stepper">
           <button type="button" data-action="dec" data-id="${Utils.escapeHtml(item.id)}" aria-label="Decrease">−</button>
           <span>${qty}</span>
           <button type="button" data-action="inc" data-id="${Utils.escapeHtml(item.id)}" aria-label="Increase">+</button>
         </div>`
      : `<button type="button" class="btn-add-item" data-action="add" data-id="${Utils.escapeHtml(item.id)}">ADD</button>`;

    return `
      <article class="menu-item-card ${canOrder ? "" : "unavailable"}">
        <div class="menu-item-info">
          <div class="menu-item-top">
            <span class="diet-mark ${item.isVeg ? "" : "non-veg"}"></span>
            <span class="badge badge-neutral" style="padding:2px 8px;font-size:0.68rem;">${Utils.escapeHtml(item.category)}</span>
            ${item.bestseller ? `<span class="badge badge-orange" style="padding:2px 8px;font-size:0.68rem;">★ Bestseller</span>` : ""}
          </div>
          <h3>${Utils.escapeHtml(item.name)}</h3>
          <span class="menu-item-price">${Utils.formatPrice(item.price)}</span>
          <p class="menu-item-desc">${Utils.escapeHtml(item.description)}</p>
          <span class="menu-item-rating">★ ${Number(item.rating || 4.4).toFixed(1)}</span>
        </div>
        <div class="menu-item-media">
          <div class="menu-item-img">
            <img src="${Utils.assetUrl(item.image)}" alt="${Utils.escapeHtml(item.name)}" loading="lazy" onerror="Utils.fallbackImageHandler(this)" />
          </div>
          <div class="menu-add-slot">${actionHtml}</div>
        </div>
      </article>`;
  };

  const loadFoodsFromDb = async () => {
    if (!restaurant) return;
    const res = await FoodAPI.list({
      restaurantId: restaurant.id,
      q: searchInput.value.trim(),
      category: activeCategory === "All" ? "" : activeCategory,
      veg: vegToggle.checked,
      sort: sortSelect?.value || "default"
    });
    if (res.ok) {
      allFoods = res.foods || [];
      renderFoods(allFoods);
    } else {
      mount.innerHTML = `<div class="empty-state"><h3>Failed to load menu</h3><p>${Utils.escapeHtml(res.message || "Database error")}</p></div>`;
    }
  };

  // Load initial restaurant + categories from MySQL via Servlets
  try {
    let targetId = restId;
    if (!targetId) {
      const listRes = await RestaurantAPI.list({});
      targetId = listRes.restaurants?.[0]?.id;
    }

    if (!targetId) {
      mount.innerHTML = `
        <div class="empty-state">
          <h3>No restaurants available</h3>
          <p>Seed the MySQL database or add a restaurant from the Admin Dashboard.</p>
          <a href="restaurants.html" class="btn btn-primary">Back to Restaurants</a>
        </div>`;
      return;
    }

    const res = await RestaurantAPI.getById(targetId);
    if (!res.ok || !res.restaurant) {
      mount.innerHTML = `
        <div class="empty-state">
          <h3>Restaurant not found</h3>
          <p>${Utils.escapeHtml(res.message || "This restaurant does not exist.")}</p>
          <a href="restaurants.html" class="btn btn-primary">Browse Restaurants</a>
        </div>`;
      return;
    }

    restaurant = res.restaurant;
    allFoods = restaurant.menu || [];
    renderHero(restaurant);

    const catRes = await FoodAPI.categories(restaurant.id);
    renderCategorySidebar(catRes.categories || [...new Set(allFoods.map((f) => f.category))]);
    renderFoods(allFoods);
  } catch {
    mount.innerHTML = `
      <div class="empty-state">
        <h3>Unable to connect to backend</h3>
        <p>Ensure Apache Tomcat and MySQL are running, then open http://localhost:8080/OnlineFoodOrderingSystem/restaurant-menu.html</p>
      </div>`;
    return;
  }

  catNav.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cat]");
    if (!btn) return;
    activeCategory = btn.dataset.cat;
    catNav.querySelectorAll(".cat-nav-btn").forEach((b) => b.classList.toggle("active", b === btn));
    loadFoodsFromDb();
  });

  mount.addEventListener("click", async (e) => {
    const addBtn = e.target.closest("[data-action='add']");
    const incBtn = e.target.closest("[data-action='inc']");
    const decBtn = e.target.closest("[data-action='dec']");
    if (!addBtn && !incBtn && !decBtn) return;

    let res;
    if (addBtn) {
      res = await CartAPI.add(addBtn.dataset.id, 1);
    } else if (incBtn) {
      res = await CartAPI.deltaQty(incBtn.dataset.id, 1);
    } else {
      res = await CartAPI.deltaQty(decBtn.dataset.id, -1);
    }

    if (res.status === 401) {
      Utils.toast("Please log in to add items to your cart.", "info");
      setTimeout(() => {
        window.location.href = `login.html?auth=required&next=${encodeURIComponent(`restaurant-menu.html?id=${restaurant.id}`)}`;
      }, 650);
      return;
    }
    if (!res.ok) {
      Utils.toast(res.message || "Could not update cart.", "error");
      return;
    }
    if (addBtn) Utils.toast(res.message || "Added to cart", "success");
    updateFloatingCart(res.cart);
    renderFoods(allFoods);
  });

  searchInput.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(loadFoodsFromDb, 220);
  });
  vegToggle.addEventListener("change", loadFoodsFromDb);
  sortSelect?.addEventListener("change", loadFoodsFromDb);

  await syncServerCart();
  renderFoods(allFoods);
});
