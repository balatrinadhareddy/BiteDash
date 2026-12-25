/* ==========================================================================
   BiteDash Shared UI Components (ui.js)
   Renders sticky Navbar, Location Modal, Mobile Drawer, Footer,
   Restaurant Cards & Quick Dish Cards consistently across all pages.
   ========================================================================== */

const UI = {
  /** SVG Icon Library (crisp inline Lucide-style icons) */
  icons: {
    flame: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>`,
    pin: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`,
    search: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
    bag: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`,
    user: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    star: `<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`,
    menu: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>`,
    chevronDown: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`,
    arrowRight: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`,
    clock: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    receipt: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/></svg>`,
    shield: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    logout: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>`
  },

  /** Mount Navbar, Mobile Drawer & Footer on standard customer pages */
  initShell(activePage = "home") {
    this.renderNavbar(activePage);
    this.renderFooter();

    window.addEventListener("scroll", () => {
      const nav = document.querySelector(".navbar");
      if (nav) nav.classList.toggle("scrolled", window.scrollY > 10);
    });

    window.addEventListener("bitedash:cart-updated", () => this.updateCartBadges());

    // Sync live server HttpSession & persistent MySQL cart count on Tomcat
    if (typeof AuthAPI !== "undefined" && typeof API_HELPER !== "undefined" && API_HELPER.isHttpMode()) {
      const hadCachedUser = Boolean(Store.getCurrentUser());
      AuthAPI.getSession()
        .then((sess) => {
          if (Boolean(sess.authenticated) !== hadCachedUser) {
            this.renderNavbar(activePage);
          }
          if (sess.authenticated && typeof CartAPI !== "undefined") {
            CartAPI.count().catch(() => {});
          }
        })
        .catch(() => {});
    }
  },

  renderNavbar(activePage) {
    const mount = document.getElementById("navbar-mount");
    if (!mount) return;

    const p = Utils.rootPrefix();
    const user = Store.getCurrentUser();
    const cartCount = Store.getCartCount();
    const location = Store.getLocation();

    const authDesktop = user
      ? `
        <div class="nav-user-menu">
          <button type="button" class="user-pill" id="user-menu-btn" aria-haspopup="true" aria-expanded="false">
            <span class="user-avatar">${Utils.escapeHtml(Utils.initials(user.name))}</span>
            <span>${Utils.escapeHtml(user.name.split(" ")[0])}</span>
            ${this.icons.chevronDown}
          </button>
          <div class="dropdown-panel" id="user-dropdown">
            <div class="dropdown-header">
              <strong>${Utils.escapeHtml(user.name)}</strong>
              <small>${Utils.escapeHtml(user.email)}</small>
            </div>
            <a href="${p}profile.html" class="dropdown-item">${this.icons.user} My Profile</a>
            <a href="${p}orders.html" class="dropdown-item">${this.icons.receipt} Order History</a>
            ${user.role === "ADMIN" ? `<a href="${p}admin/dashboard.html" class="dropdown-item">${this.icons.shield} Admin Dashboard</a>` : ""}
            <button type="button" class="dropdown-item danger" data-action="logout">${this.icons.logout} Logout</button>
          </div>
        </div>
      `
      : `
        <div class="nav-user-menu">
          <a href="${p}login.html" class="btn btn-ghost btn-sm">Login</a>
          <a href="${p}register.html" class="btn btn-primary btn-sm">Sign Up</a>
        </div>
      `;

    const authMobile = user
      ? `
        <a href="${p}profile.html" class="btn btn-outline btn-full">Profile (${Utils.escapeHtml(user.name.split(" ")[0])})</a>
        <button type="button" class="btn btn-danger btn-full" data-action="logout">Logout</button>
      `
      : `
        <a href="${p}login.html" class="btn btn-outline btn-full">Login</a>
        <a href="${p}register.html" class="btn btn-primary btn-full">Create Account</a>
      `;

    mount.innerHTML = `
      <header class="navbar">
        <div class="container navbar-inner">
          <div class="nav-left">
            <a href="${p}index.html" class="brand">
              <span class="brand-mark">${this.icons.flame}</span>
              <span>Bite<em>Dash</em></span>
            </a>
            <button type="button" class="location-btn" id="open-location-btn" title="Change delivery location">
              <span style="color:var(--primary);display:grid;">${this.icons.pin}</span>
              <strong id="nav-location-label">${Utils.escapeHtml(location)}</strong>
              ${this.icons.chevronDown}
            </button>
          </div>

          <nav class="nav-links" aria-label="Main navigation">
            <a href="${p}index.html" class="nav-link ${activePage === "home" ? "active" : ""}">Home</a>
            <a href="${p}restaurants.html" class="nav-link ${activePage === "restaurants" ? "active" : ""}">Restaurants</a>
            <a href="${p}orders.html" class="nav-link ${activePage === "orders" ? "active" : ""}">My Orders</a>
            <a href="${p}profile.html" class="nav-link ${activePage === "profile" ? "active" : ""}">Profile</a>
            <a href="${p}admin/dashboard.html" class="nav-link ${activePage === "admin" ? "active" : ""}">Admin</a>
          </nav>

          <div class="nav-right">
            <a href="${p}cart.html" class="nav-cart-btn ${activePage === "cart" ? "active" : ""}" aria-label="Shopping cart">
              ${this.icons.bag}
              <span>Cart</span>
              <span class="cart-badge ${cartCount === 0 ? "empty" : ""}" data-cart-badge>${cartCount}</span>
            </a>
            ${authDesktop}
            <button type="button" class="menu-toggle" id="open-drawer-btn" aria-label="Open menu">
              ${this.icons.menu}
            </button>
          </div>
        </div>
      </header>

      <div class="mobile-drawer-backdrop" id="drawer-backdrop"></div>
      <aside class="mobile-drawer" id="mobile-drawer" aria-label="Mobile menu">
        <div class="mobile-drawer-header">
          <a href="${p}index.html" class="brand">
            <span class="brand-mark">${this.icons.flame}</span>
            <span>Bite<em>Dash</em></span>
          </a>
          <button type="button" class="modal-close" id="close-drawer-btn" aria-label="Close menu">✕</button>
        </div>
        <button type="button" class="location-btn" style="display:flex;max-width:100%;margin-bottom:14px;" id="mobile-location-btn">
          <span style="color:var(--primary);display:grid;">${this.icons.pin}</span>
          <strong>${Utils.escapeHtml(location)}</strong>
        </button>
        <div class="mobile-nav-list">
          <a href="${p}index.html" class="mobile-nav-link ${activePage === "home" ? "active" : ""}">Home</a>
          <a href="${p}restaurants.html" class="mobile-nav-link ${activePage === "restaurants" ? "active" : ""}">Restaurants</a>
          <a href="${p}cart.html" class="mobile-nav-link ${activePage === "cart" ? "active" : ""}">Shopping Cart (${cartCount})</a>
          <a href="${p}checkout.html" class="mobile-nav-link ${activePage === "checkout" ? "active" : ""}">Checkout</a>
          <a href="${p}orders.html" class="mobile-nav-link ${activePage === "orders" ? "active" : ""}">Order History</a>
          <a href="${p}profile.html" class="mobile-nav-link ${activePage === "profile" ? "active" : ""}">My Profile</a>
          <a href="${p}admin/dashboard.html" class="mobile-nav-link ${activePage === "admin" ? "active" : ""}">Admin Dashboard</a>
        </div>
        <div class="mobile-drawer-footer">${authMobile}</div>
      </aside>
    `;

    // Bind dropdown
    const userBtn = document.getElementById("user-menu-btn");
    const dropdown = document.getElementById("user-dropdown");
    if (userBtn && dropdown) {
      userBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = dropdown.classList.toggle("open");
        userBtn.setAttribute("aria-expanded", String(isOpen));
      });
      document.addEventListener("click", () => {
        dropdown.classList.remove("open");
        userBtn.setAttribute("aria-expanded", "false");
      });
    }

    // Bind mobile drawer
    const drawer = document.getElementById("mobile-drawer");
    const backdrop = document.getElementById("drawer-backdrop");
    const toggleDrawer = (open) => {
      drawer?.classList.toggle("open", open);
      backdrop?.classList.toggle("open", open);
    };
    document.getElementById("open-drawer-btn")?.addEventListener("click", () => toggleDrawer(true));
    document.getElementById("close-drawer-btn")?.addEventListener("click", () => toggleDrawer(false));
    backdrop?.addEventListener("click", () => toggleDrawer(false));

    // Bind logout (calls LogoutServlet on Tomcat + clears client cache)
    mount.querySelectorAll("[data-action='logout']").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (typeof AuthAPI !== "undefined") {
          await AuthAPI.logout();
        } else {
          Store.logout();
        }
        Utils.toast("You have been logged out.", "info");
        setTimeout(() => {
          window.location.href = `${p}index.html`;
        }, 450);
      });
    });

    // Bind location picker modal
    document.getElementById("open-location-btn")?.addEventListener("click", () => this.openLocationModal());
    document.getElementById("mobile-location-btn")?.addEventListener("click", () => {
      toggleDrawer(false);
      this.openLocationModal();
    });
  },

  updateCartBadges() {
    const count = Store.getCartCount();
    document.querySelectorAll("[data-cart-badge]").forEach((el) => {
      el.textContent = count;
      el.classList.toggle("empty", count === 0);
    });
  },

  openLocationModal() {
    const current = Store.getLocation();
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop open";
    backdrop.innerHTML = `
      <div class="modal-box" role="dialog" aria-modal="true" style="max-width:440px;">
        <div class="modal-header">
          <h3>Choose Delivery Location</h3>
          <button type="button" class="modal-close" data-close>✕</button>
        </div>
        <div class="form-group">
          <label class="form-label" for="custom-location-input">Enter area or landmark</label>
          <div style="display:flex;gap:8px;">
            <input id="custom-location-input" class="form-input" value="${Utils.escapeHtml(current)}" placeholder="e.g. Indiranagar, Bengaluru" />
            <button type="button" class="btn btn-primary" id="save-custom-loc">Save</button>
          </div>
        </div>
        <p class="text-xs fw-700 text-muted" style="margin:14px 0 8px;text-transform:uppercase;">Popular Neighborhoods</p>
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${APP_CONFIG.savedLocations
            .map(
              (loc) => `
              <button type="button" class="dropdown-item" data-pick-loc="${Utils.escapeHtml(loc)}" style="${loc === current ? "background:var(--primary-soft);color:var(--primary);font-weight:700;" : ""}">
                ${this.icons.pin} ${Utils.escapeHtml(loc)}
              </button>`
            )
            .join("")}
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    const close = () => {
      backdrop.classList.remove("open");
      setTimeout(() => backdrop.remove(), 200);
    };

    const setLoc = (loc) => {
      if (!loc.trim()) return;
      Store.setLocation(loc.trim());
      document.querySelectorAll("#nav-location-label, #mobile-location-btn strong").forEach((el) => {
        el.textContent = loc.trim();
      });
      Utils.toast(`Delivering to ${loc.trim()}`, "success");
      close();
    };

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop || e.target.closest("[data-close]")) close();
      const pick = e.target.closest("[data-pick-loc]");
      if (pick) setLoc(pick.dataset.pickLoc);
    });
    backdrop.querySelector("#save-custom-loc").addEventListener("click", () => {
      setLoc(backdrop.querySelector("#custom-location-input").value);
    });
  },

  renderFooter() {
    const mount = document.getElementById("footer-mount");
    if (!mount) return;
    const p = Utils.rootPrefix();
    mount.innerHTML = `
      <footer class="footer">
        <div class="container">
          <div class="footer-grid">
            <div>
              <a href="${p}index.html" class="brand">
                <span class="brand-mark">${this.icons.flame}</span>
                <span>Bite<em>Dash</em></span>
              </a>
              <p class="footer-desc">
                Fresh meals from your city's top-rated kitchens, delivered hot to your doorstep in under 30 minutes. Crafted for effortless ordering.
              </p>
              <div class="social-row">
                <a href="#" class="social-btn" aria-label="Instagram" onclick="event.preventDefault();Utils.toast('Follow @bitedash.in on Instagram','info')">IG</a>
                <a href="#" class="social-btn" aria-label="Twitter" onclick="event.preventDefault();Utils.toast('Follow @bitedash on X','info')">X</a>
                <a href="#" class="social-btn" aria-label="Facebook" onclick="event.preventDefault();Utils.toast('Visit BiteDash on Facebook','info')">FB</a>
              </div>
            </div>
            <div>
              <h4>Explore</h4>
              <div class="footer-links">
                <a href="${p}index.html">Home</a>
                <a href="${p}restaurants.html">All Restaurants</a>
                <a href="${p}restaurants.html?filter=offers">Top Offers</a>
                <a href="${p}restaurants.html?filter=veg">Pure Veg Kitchens</a>
              </div>
            </div>
            <div>
              <h4>Account</h4>
              <div class="footer-links">
                <a href="${p}login.html">Login</a>
                <a href="${p}register.html">Create Account</a>
                <a href="${p}cart.html">Shopping Cart</a>
                <a href="${p}orders.html">Order History</a>
                <a href="${p}profile.html">My Profile</a>
              </div>
            </div>
            <div>
              <h4>Operations & Support</h4>
              <div class="footer-links">
                <a href="${p}admin/dashboard.html">Admin Dashboard</a>
                <a href="mailto:support@bitedash.in">support@bitedash.in</a>
                <a href="tel:+918040001234">+91 80 4000 1234</a>
                <span style="color:#71717a;font-size:var(--text-xs);">Open daily · 7:00 AM – 1:00 AM</span>
              </div>
            </div>
          </div>
          <div class="footer-bottom">
            <span>© 2026 BiteDash Technologies Pvt. Ltd. All rights reserved.</span>
            <span>Online Food Ordering System · HTML5 · CSS3 · JavaScript · Java Servlets · MySQL</span>
          </div>
        </div>
      </footer>
    `;
  },

  /** Reusable Restaurant Card HTML */
  restaurantCard(rest) {
    const p = Utils.rootPrefix();
    const ratingClass = rest.rating < 4.0 ? "mid" : "";
    return `
      <a href="${p}restaurant-menu.html?id=${encodeURIComponent(rest.id)}" class="rest-card">
        <div class="rest-card-media">
          <img src="${Utils.assetUrl(rest.image)}" alt="${Utils.escapeHtml(rest.name)}" loading="lazy" onerror="Utils.fallbackImageHandler(this)">
          <span class="rest-time-chip">${Utils.escapeHtml(rest.deliveryTime)} mins</span>
          ${rest.offer ? `<div class="rest-offer-ribbon"><span>OFFER</span> · ${Utils.escapeHtml(rest.offer)}</div>` : ""}
          ${!rest.isOpen ? `<div class="rest-closed-overlay">Currently Closed</div>` : ""}
        </div>
        <div class="rest-card-body">
          <div class="rest-card-top">
            <h3 class="rest-card-title">${Utils.escapeHtml(rest.name)}</h3>
            <span class="rating-pill ${ratingClass}">${this.icons.star} ${Number(rest.rating).toFixed(1)}</span>
          </div>
          <p class="rest-card-cuisines">${Utils.escapeHtml(rest.cuisines.join(", "))}</p>
          <div class="rest-card-meta">
            <span>${Utils.escapeHtml(rest.area)}</span>
            <span>₹${rest.costForTwo} for two</span>
          </div>
        </div>
      </a>
    `;
  },

  /** Reusable Popular Dish Quick Card HTML */
  quickDishCard(dish) {
    const p = Utils.rootPrefix();
    const qty = Store.getCartItemQty(dish.id);
    const control = qty > 0
      ? `<div class="qty-stepper" data-qty-id="${Utils.escapeHtml(dish.id)}">
           <button type="button" data-action="dec" data-id="${Utils.escapeHtml(dish.id)}" aria-label="Decrease">−</button>
           <span>${qty}</span>
           <button type="button" data-action="inc" data-id="${Utils.escapeHtml(dish.id)}" aria-label="Increase">+</button>
         </div>`
      : `<button type="button" class="btn btn-secondary btn-sm" data-action="add" data-id="${Utils.escapeHtml(dish.id)}" data-rest="${Utils.escapeHtml(dish.restaurantId)}">ADD +</button>`;

    return `
      <article class="dish-quick-card">
        <a href="${p}restaurant-menu.html?id=${encodeURIComponent(dish.restaurantId)}" class="dish-quick-img">
          <img src="${Utils.assetUrl(dish.image)}" alt="${Utils.escapeHtml(dish.name)}" loading="lazy" onerror="Utils.fallbackImageHandler(this)">
          ${dish.bestseller ? `<span class="dish-bestseller">★ Bestseller</span>` : ""}
        </a>
        <div class="dish-quick-body">
          <a href="${p}restaurant-menu.html?id=${encodeURIComponent(dish.restaurantId)}" class="dish-quick-rest">${Utils.escapeHtml(dish.restaurantName)} · ${dish.deliveryTime} mins</a>
          <h3 class="dish-quick-title">
            <span class="diet-mark ${dish.isVeg ? "" : "non-veg"}"></span>
            <span>${Utils.escapeHtml(dish.name)}</span>
          </h3>
          <div class="dish-quick-foot">
            <span class="dish-price">${Utils.formatPrice(dish.price)}</span>
            ${control}
          </div>
        </div>
      </article>
    `;
  }
};
