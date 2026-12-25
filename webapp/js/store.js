/* ==========================================================================
   BiteDash State Store (store.js)
   Manages restaurants, users, auth session, cart, coupons, addresses & orders.
   Persisted in localStorage for instant interactive testing until Servlet APIs
   are connected in the backend integration phase.
   ========================================================================== */

const Store = {
  _read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },

  _write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  },

  /** Seed initial data on first visit */
  init() {
    if (!localStorage.getItem(APP_CONFIG.storageKeys.restaurants)) {
      this._write(APP_CONFIG.storageKeys.restaurants, SEED_DATA.restaurants);
    }
    if (!localStorage.getItem(APP_CONFIG.storageKeys.users)) {
      this._write(APP_CONFIG.storageKeys.users, SEED_DATA.users);
    }
    if (!localStorage.getItem(APP_CONFIG.storageKeys.addresses)) {
      this._write(APP_CONFIG.storageKeys.addresses, SEED_DATA.addresses);
    }
    if (!localStorage.getItem(APP_CONFIG.storageKeys.orders)) {
      this._write(APP_CONFIG.storageKeys.orders, SEED_DATA.orders);
    }
    if (!localStorage.getItem(APP_CONFIG.storageKeys.cart)) {
      this._write(APP_CONFIG.storageKeys.cart, []);
    }
    if (!localStorage.getItem(APP_CONFIG.storageKeys.location)) {
      this._write(APP_CONFIG.storageKeys.location, APP_CONFIG.defaultLocation);
    }
  },

  /* ---------- Location ---------- */
  getLocation() {
    return this._read(APP_CONFIG.storageKeys.location, APP_CONFIG.defaultLocation);
  },

  setLocation(location) {
    this._write(APP_CONFIG.storageKeys.location, location);
  },

  /* ---------- Restaurants & Menu ---------- */
  getRestaurants() {
    return this._read(APP_CONFIG.storageKeys.restaurants, SEED_DATA.restaurants);
  },

  saveRestaurants(list) {
    this._write(APP_CONFIG.storageKeys.restaurants, list);
  },

  getRestaurantById(id) {
    return this.getRestaurants().find((r) => r.id === id) || null;
  },

  getAllMenuItems() {
    const items = [];
    this.getRestaurants().forEach((r) => {
      (r.menu || []).forEach((item) => {
        items.push({
          ...item,
          restaurantId: r.id,
          restaurantName: r.name,
          deliveryTime: r.deliveryTime,
          isOpen: r.isOpen
        });
      });
    });
    return items;
  },

  addRestaurant(rest) {
    const list = this.getRestaurants();
    const newRest = {
      id: `rest-${Date.now()}`,
      rating: 4.5,
      reviewCount: 120,
      isOpen: true,
      menu: [],
      ...rest
    };
    list.unshift(newRest);
    this.saveRestaurants(list);
    return newRest;
  },

  updateRestaurant(id, patch) {
    const list = this.getRestaurants().map((r) => (r.id === id ? { ...r, ...patch } : r));
    this.saveRestaurants(list);
  },

  deleteRestaurant(id) {
    const list = this.getRestaurants().filter((r) => r.id !== id);
    this.saveRestaurants(list);
  },

  addMenuItem(restaurantId, item) {
    const list = this.getRestaurants().map((r) => {
      if (r.id !== restaurantId) return r;
      const newItem = {
        id: `dish-${Date.now()}`,
        rating: 4.5,
        bestseller: false,
        available: true,
        ...item
      };
      return { ...r, menu: [newItem, ...(r.menu || [])] };
    });
    this.saveRestaurants(list);
  },

  toggleMenuItemAvailability(restaurantId, itemId) {
    const list = this.getRestaurants().map((r) => {
      if (r.id !== restaurantId) return r;
      return {
        ...r,
        menu: (r.menu || []).map((m) => (m.id === itemId ? { ...m, available: !m.available } : m))
      };
    });
    this.saveRestaurants(list);
  },

  deleteMenuItem(restaurantId, itemId) {
    const list = this.getRestaurants().map((r) => {
      if (r.id !== restaurantId) return r;
      return { ...r, menu: (r.menu || []).filter((m) => m.id !== itemId) };
    });
    this.saveRestaurants(list);
  },

  /* ---------- Auth & Users ---------- */
  getUsers() {
    return this._read(APP_CONFIG.storageKeys.users, SEED_DATA.users);
  },

  getCurrentUser() {
    return this._read(APP_CONFIG.storageKeys.user, null);
  },

  login(email, password) {
    const normalized = String(email || "").trim().toLowerCase();
    const user = this.getUsers().find(
      (u) => u.email.toLowerCase() === normalized && u.password === password
    );
    if (!user) return { ok: false, message: "Invalid email address or password." };
    const { password: _, ...safeUser } = user;
    this._write(APP_CONFIG.storageKeys.user, safeUser);
    return { ok: true, user: safeUser };
  },

  register({ name, email, phone, password }) {
    const users = this.getUsers();
    const normalized = String(email || "").trim().toLowerCase();
    if (users.some((u) => u.email.toLowerCase() === normalized)) {
      return { ok: false, message: "An account with this email already exists." };
    }
    const newUser = {
      id: `usr-${Date.now()}`,
      name: name.trim(),
      email: normalized,
      phone: phone.trim(),
      password,
      role: "CUSTOMER",
      joinedAt: new Date().toISOString()
    };
    users.push(newUser);
    this._write(APP_CONFIG.storageKeys.users, users);
    const { password: _, ...safeUser } = newUser;
    this._write(APP_CONFIG.storageKeys.user, safeUser);
    return { ok: true, user: safeUser };
  },

  logout() {
    localStorage.removeItem(APP_CONFIG.storageKeys.user);
  },

  updateProfile(patch) {
    const current = this.getCurrentUser();
    if (!current) return { ok: false, message: "Please log in first." };
    const users = this.getUsers().map((u) => (u.id === current.id ? { ...u, ...patch } : u));
    this._write(APP_CONFIG.storageKeys.users, users);
    const updatedUser = { ...current, ...patch };
    delete updatedUser.password;
    this._write(APP_CONFIG.storageKeys.user, updatedUser);
    return { ok: true, user: updatedUser };
  },

  changePassword(currentPassword, newPassword) {
    const current = this.getCurrentUser();
    if (!current) return { ok: false, message: "Please log in first." };
    const users = this.getUsers();
    const idx = users.findIndex((u) => u.id === current.id);
    if (idx === -1 || users[idx].password !== currentPassword) {
      return { ok: false, message: "Current password is incorrect." };
    }
    users[idx].password = newPassword;
    this._write(APP_CONFIG.storageKeys.users, users);
    return { ok: true, message: "Password updated successfully." };
  },

  /* ---------- Cart ---------- */
  getCart() {
    return this._read(APP_CONFIG.storageKeys.cart, []);
  },

  saveCart(cart) {
    this._write(APP_CONFIG.storageKeys.cart, cart);
    window.dispatchEvent(new CustomEvent("bitedash:cart-updated"));
  },

  getCartCount() {
    return this.getCart().reduce((sum, item) => sum + item.quantity, 0);
  },

  getCartItemQty(itemId) {
    return this.getCart().find((i) => i.id === itemId)?.quantity || 0;
  },

  addToCart(item, restaurant) {
    const cart = this.getCart();
    const existing = cart.find((i) => i.id === item.id);
    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({
        id: item.id,
        name: item.name,
        price: Number(item.price),
        isVeg: Boolean(item.isVeg),
        image: item.image,
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        quantity: 1
      });
    }
    this.saveCart(cart);
    return cart;
  },

  updateCartQty(itemId, delta) {
    let cart = this.getCart();
    const idx = cart.findIndex((i) => i.id === itemId);
    if (idx === -1) return cart;
    cart[idx].quantity += delta;
    if (cart[idx].quantity <= 0) {
      cart = cart.filter((i) => i.id !== itemId);
    }
    this.saveCart(cart);
    return cart;
  },

  removeFromCart(itemId) {
    const cart = this.getCart().filter((i) => i.id !== itemId);
    this.saveCart(cart);
    return cart;
  },

  clearCart() {
    this.saveCart([]);
    localStorage.removeItem(APP_CONFIG.storageKeys.coupon);
  },

  /* ---------- Coupons & Bill Calculation ---------- */
  getAppliedCoupon() {
    return this._read(APP_CONFIG.storageKeys.coupon, null);
  },

  applyCoupon(code) {
    const normalized = String(code || "").trim().toUpperCase();
    const coupon = SEED_DATA.coupons.find((c) => c.code === normalized);
    if (!coupon) return { ok: false, message: "Invalid coupon code. Try WELCOME50, FLAT100, or FREEDEL." };
    const subtotal = this.getCart().reduce((sum, i) => sum + i.price * i.quantity, 0);
    if (subtotal < coupon.minOrder) {
      return {
        ok: false,
        message: `Add ${Utils.formatPrice(coupon.minOrder - subtotal)} more to use ${coupon.code}.`
      };
    }
    this._write(APP_CONFIG.storageKeys.coupon, coupon);
    return { ok: true, coupon };
  },

  removeCoupon() {
    localStorage.removeItem(APP_CONFIG.storageKeys.coupon);
  },

  calculateBill() {
    const cart = this.getCart();
    const itemTotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
    if (itemTotal === 0) {
      return { itemTotal: 0, packaging: 0, deliveryFee: 0, gst: 0, discount: 0, grandTotal: 0, coupon: null };
    }
    const packaging = APP_CONFIG.packagingFee;
    let deliveryFee = itemTotal >= APP_CONFIG.freeDeliveryAbove ? 0 : APP_CONFIG.deliveryFee;
    const gst = Math.round(itemTotal * APP_CONFIG.taxRate);
    let discount = 0;
    let coupon = this.getAppliedCoupon();

    if (coupon && itemTotal >= coupon.minOrder) {
      if (coupon.type === "percent") {
        discount = Math.min(Math.round((itemTotal * coupon.value) / 100), coupon.maxDiscount || 9999);
      } else if (coupon.type === "flat") {
        discount = coupon.value;
      } else if (coupon.type === "free_delivery") {
        discount = deliveryFee;
        deliveryFee = 0;
      }
    } else if (coupon) {
      coupon = null;
      this.removeCoupon();
    }

    const grandTotal = Math.max(0, itemTotal + packaging + deliveryFee + gst - discount);
    return { itemTotal, packaging, deliveryFee, gst, discount, grandTotal, coupon };
  },

  /* ---------- Addresses ---------- */
  getAddresses() {
    const user = this.getCurrentUser();
    const all = this._read(APP_CONFIG.storageKeys.addresses, SEED_DATA.addresses);
    if (!user) return [];
    return all.filter((a) => a.userId === user.id || a.userId === "usr-demo");
  },

  addAddress(addr) {
    const user = this.getCurrentUser();
    if (!user) return null;
    const all = this._read(APP_CONFIG.storageKeys.addresses, SEED_DATA.addresses);
    const newAddr = {
      id: `addr-${Date.now()}`,
      userId: user.id,
      isDefault: all.filter((a) => a.userId === user.id).length === 0,
      ...addr
    };
    if (newAddr.isDefault) {
      all.forEach((a) => {
        if (a.userId === user.id) a.isDefault = false;
      });
    }
    all.unshift(newAddr);
    this._write(APP_CONFIG.storageKeys.addresses, all);
    return newAddr;
  },

  setDefaultAddress(id) {
    const user = this.getCurrentUser();
    if (!user) return;
    const all = this._read(APP_CONFIG.storageKeys.addresses, SEED_DATA.addresses).map((a) =>
      a.userId === user.id || a.userId === "usr-demo" ? { ...a, isDefault: a.id === id } : a
    );
    this._write(APP_CONFIG.storageKeys.addresses, all);
  },

  deleteAddress(id) {
    const all = this._read(APP_CONFIG.storageKeys.addresses, SEED_DATA.addresses).filter((a) => a.id !== id);
    this._write(APP_CONFIG.storageKeys.addresses, all);
  },

  /* ---------- Orders ---------- */
  getOrders() {
    return this._read(APP_CONFIG.storageKeys.orders, SEED_DATA.orders);
  },

  getUserOrders() {
    const user = this.getCurrentUser();
    if (!user) return this.getOrders();
    if (user.role === "ADMIN") return this.getOrders();
    return this.getOrders().filter((o) => o.userId === user.id || o.userEmail === user.email);
  },

  placeOrder({ addressText, paymentMethod, notes }) {
    const user = this.getCurrentUser();
    const cart = this.getCart();
    if (cart.length === 0) return { ok: false, message: "Your cart is empty." };

    const bill = this.calculateBill();
    const firstRest = this.getRestaurantById(cart[0].restaurantId);
    const uniqueRestaurants = [...new Set(cart.map((i) => i.restaurantName))];
    const order = {
      id: `BD-${Math.floor(100000 + Math.random() * 900000)}`,
      userId: user?.id || "guest",
      userName: user?.name || "Guest Customer",
      userEmail: user?.email || "guest@bitedash.in",
      restaurantId: cart[0].restaurantId,
      restaurantName: uniqueRestaurants.length > 1
        ? `${uniqueRestaurants[0]} + ${uniqueRestaurants.length - 1} more`
        : uniqueRestaurants[0],
      restaurantImage: firstRest?.image || cart[0].image,
      items: cart.map((i) => ({ ...i })),
      address: addressText,
      paymentMethod,
      notes: notes || "",
      status: "CONFIRMED",
      subtotal: bill.itemTotal,
      discount: bill.discount,
      gst: bill.gst,
      deliveryFee: bill.deliveryFee,
      packaging: bill.packaging,
      total: bill.grandTotal,
      createdAt: new Date().toISOString()
    };

    const orders = this.getOrders();
    orders.unshift(order);
    this._write(APP_CONFIG.storageKeys.orders, orders);
    this.clearCart();
    return { ok: true, order };
  },

  updateOrderStatus(orderId, status) {
    const orders = this.getOrders().map((o) => (o.id === orderId ? { ...o, status } : o));
    this._write(APP_CONFIG.storageKeys.orders, orders);
  },

  reorder(orderId) {
    const order = this.getOrders().find((o) => o.id === orderId);
    if (!order) return false;
    this.saveCart(order.items.map((i) => ({ ...i })));
    return true;
  }
};

Store.init();
