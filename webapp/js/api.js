/* ==========================================================================
   BiteDash API Client (api.js)
   Communicates with Jakarta Servlets on Apache Tomcat using HttpSession cookies:
     - AuthAPI       -> /api/auth/*
     - RestaurantAPI -> /api/restaurants/*
     - FoodAPI       -> /api/foods/*
   ========================================================================== */

const API_HELPER = {
  isHttpMode() {
    if (APP_CONFIG.dataMode === "local") return false;
    return window.location.protocol === "http:" || window.location.protocol === "https:";
  },

  async request(endpoint, { method = "GET", body = null } = {}) {
    const options = {
      method,
      headers: { Accept: "application/json" },
      credentials: "same-origin"
    };
    if (body !== null) {
      options.headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(body);
    }
    const response = await fetch(`${APP_CONFIG.apiBaseUrl}${endpoint}`, options);
    let data = {};
    try {
      data = await response.json();
    } catch {
      data = { success: false, message: "Unexpected server response." };
    }
    return { ok: response.ok && data.success !== false, status: response.status, ...data };
  },

  buildQuery(params = {}) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "" && v !== false) {
        qs.set(k, String(v));
      }
    });
    const str = qs.toString();
    return str ? `?${str}` : "";
  }
};

const AuthAPI = {
  isBackendAvailable() {
    return API_HELPER.isHttpMode();
  },

  async getSession() {
    if (!this.isBackendAvailable()) {
      const user = Store.getCurrentUser();
      return { ok: true, authenticated: Boolean(user), user };
    }
    try {
      const data = await API_HELPER.request("/auth/me");
      if (data.authenticated && data.user) {
        localStorage.setItem(APP_CONFIG.storageKeys.user, JSON.stringify(data.user));
      } else {
        localStorage.removeItem(APP_CONFIG.storageKeys.user);
      }
      return { ok: data.ok, authenticated: Boolean(data.authenticated), user: data.user || null };
    } catch {
      return { ok: false, authenticated: false, user: null };
    }
  },

  async register({ name, email, phone, password, confirmPassword }) {
    if (!this.isBackendAvailable()) {
      return Store.register({ name, email, phone, password });
    }
    const res = await API_HELPER.request("/auth/register", {
      method: "POST",
      body: { name, email, phone, password, confirmPassword }
    });
    if (res.ok && res.user) {
      localStorage.setItem(APP_CONFIG.storageKeys.user, JSON.stringify(res.user));
    }
    return res;
  },

  async login({ email, password }) {
    if (!this.isBackendAvailable()) {
      return Store.login(email, password);
    }
    const res = await API_HELPER.request("/auth/login", {
      method: "POST",
      body: { email, password }
    });
    if (res.ok && res.user) {
      localStorage.setItem(APP_CONFIG.storageKeys.user, JSON.stringify(res.user));
    }
    return res;
  },

  async logout() {
    if (this.isBackendAvailable()) {
      try {
        await API_HELPER.request("/auth/logout", { method: "POST", body: {} });
      } catch {
        // Clear local cache regardless
      }
    }
    Store.logout();
    return { ok: true, message: "You have been logged out successfully." };
  }
};

const RestaurantAPI = {
  async list(params = {}) {
    const query = API_HELPER.buildQuery(params);
    return API_HELPER.request(`/restaurants${query}`);
  },

  async getById(id) {
    return API_HELPER.request(`/restaurants/${encodeURIComponent(id)}`);
  },

  async create(payload) {
    return API_HELPER.request("/restaurants", { method: "POST", body: payload });
  },

  async update(id, payload) {
    return API_HELPER.request(`/restaurants/${encodeURIComponent(id)}`, { method: "PUT", body: payload });
  },

  async toggleOpen(id, isOpen) {
    return API_HELPER.request(`/restaurants/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: { isOpen }
    });
  },

  async remove(id) {
    return API_HELPER.request(`/restaurants/${encodeURIComponent(id)}`, { method: "DELETE" });
  }
};

const FoodAPI = {
  async list(params = {}) {
    const query = API_HELPER.buildQuery(params);
    return API_HELPER.request(`/foods${query}`);
  },

  async categories(restaurantId) {
    const query = API_HELPER.buildQuery({ restaurantId });
    return API_HELPER.request(`/foods/categories${query}`);
  },

  async create(payload) {
    return API_HELPER.request("/foods", { method: "POST", body: payload });
  },

  async update(id, payload) {
    return API_HELPER.request(`/foods/${encodeURIComponent(id)}`, { method: "PUT", body: payload });
  },

  async toggleAvailable(id, available) {
    return API_HELPER.request(`/foods/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: { available }
    });
  },

  async remove(id) {
    return API_HELPER.request(`/foods/${encodeURIComponent(id)}`, { method: "DELETE" });
  }
};

const CartAPI = {
  _badgeCount: 0,

  syncBadge(count) {
    this._badgeCount = Math.max(0, Number(count) || 0);
    document.querySelectorAll("[data-cart-badge]").forEach((el) => {
      el.textContent = this._badgeCount;
      el.classList.toggle("empty", this._badgeCount === 0);
    });
  },

  async get() {
    const res = await API_HELPER.request("/cart");
    if (res.ok && res.cart) this.syncBadge(res.cart.itemCount);
    return res;
  },

  async count() {
    const res = await API_HELPER.request("/cart/count");
    if (res.ok) this.syncBadge(res.itemCount);
    return res;
  },

  async add(foodId, quantity = 1) {
    const res = await API_HELPER.request("/cart", {
      method: "POST",
      body: { foodId: Number(foodId), quantity: Number(quantity) }
    });
    if (res.ok && res.cart) this.syncBadge(res.cart.itemCount);
    return res;
  },

  async setQty(foodId, quantity) {
    const res = await API_HELPER.request(`/cart/${encodeURIComponent(foodId)}`, {
      method: "PUT",
      body: { quantity: Number(quantity) }
    });
    if (res.ok && res.cart) this.syncBadge(res.cart.itemCount);
    return res;
  },

  async deltaQty(foodId, delta) {
    const res = await API_HELPER.request(`/cart/${encodeURIComponent(foodId)}`, {
      method: "PUT",
      body: { delta: Number(delta) }
    });
    if (res.ok && res.cart) this.syncBadge(res.cart.itemCount);
    return res;
  },

  async remove(foodId) {
    const res = await API_HELPER.request(`/cart/${encodeURIComponent(foodId)}`, {
      method: "DELETE"
    });
    if (res.ok && res.cart) this.syncBadge(res.cart.itemCount);
    return res;
  },

  async clear() {
    const res = await API_HELPER.request("/cart", { method: "DELETE" });
    if (res.ok && res.cart) this.syncBadge(res.cart.itemCount);
    return res;
  }
};

const OrderAPI = {
  async list(params = {}) {
    const query = API_HELPER.buildQuery(params);
    return API_HELPER.request(`/orders${query}`);
  },

  async getById(idOrCode) {
    return API_HELPER.request(`/orders/${encodeURIComponent(idOrCode)}`);
  },

  async place(payload) {
    const res = await API_HELPER.request("/orders", { method: "POST", body: payload });
    if (res.ok && typeof CartAPI !== "undefined") {
      CartAPI.syncBadge(0);
    }
    return res;
  },

  async updateStatus(idOrCode, status) {
    return API_HELPER.request(`/orders/${encodeURIComponent(idOrCode)}`, {
      method: "PUT",
      body: { status }
    });
  }
};

const AdminAPI = {
  async dashboard() {
    return API_HELPER.request("/admin/dashboard");
  },

  async customers(params = {}) {
    const query = API_HELPER.buildQuery(params);
    return API_HELPER.request(`/admin/customers${query}`);
  },

  async toggleCustomerActive(id, active) {
    return API_HELPER.request(`/admin/customers/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: { active }
    });
  }
};

const ProfileAPI = {
  async get() {
    return API_HELPER.request("/profile");
  },

  async update(payload) {
    const res = await API_HELPER.request("/profile", { method: "PUT", body: payload });
    if (res.ok && res.user) {
      localStorage.setItem(APP_CONFIG.storageKeys.user, JSON.stringify(res.user));
    }
    return res;
  },

  async changePassword(payload) {
    return API_HELPER.request("/profile/password", { method: "PUT", body: payload });
  },

  async addAddress(payload) {
    return API_HELPER.request("/profile/addresses", { method: "POST", body: payload });
  },

  async setDefaultAddress(id) {
    return API_HELPER.request(`/profile/addresses/${encodeURIComponent(id)}/default`, { method: "PUT" });
  },

  async deleteAddress(id) {
    return API_HELPER.request(`/profile/addresses/${encodeURIComponent(id)}`, { method: "DELETE" });
  }
};
