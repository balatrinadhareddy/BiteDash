/* ==========================================================================
   Checkout Page Script (pages/checkout.js)
   Loads authoritative cart totals from MySQL (CartServlet) and submits
   orders transactionally via OrderServlet (POST /api/orders).
   ========================================================================== */

document.addEventListener("DOMContentLoaded", async () => {
  UI.initShell("checkout");
  const mount = document.getElementById("checkout-mount");

  let cart = null;
  let user = Store.getCurrentUser();
  let selectedPayment = "COD";

  const renderEmpty = () => {
    mount.innerHTML = `
      <div class="empty-state" style="margin:40px 0 64px;">
        <div class="empty-state-icon">${UI.icons.bag}</div>
        <h3>Nothing to check out yet</h3>
        <p>Add food items to your cart before proceeding to checkout.</p>
        <a href="restaurants.html" class="btn btn-primary btn-lg">Explore Restaurants</a>
      </div>
    `;
  };

  const renderUnauth = () => {
    mount.innerHTML = `
      <div class="empty-state" style="margin:40px 0 64px;">
        <div class="empty-state-icon">${UI.icons.user}</div>
        <h3>Please log in to place your order</h3>
        <p>Sign in so we can securely save your order history and delivery updates.</p>
        <a href="login.html?auth=required&next=checkout.html" class="btn btn-primary btn-lg">Login to Continue</a>
      </div>
    `;
  };

  const renderCheckout = () => {
    const items = cart?.items || [];
    if (items.length === 0) {
      renderEmpty();
      return;
    }

    const deliveryFee = Number(cart.deliveryFee) || 0;
    const paymentNote =
      selectedPayment === "SIMULATED_ONLINE"
        ? `<div class="payment-extra" style="background:var(--warning-soft);border-color:#fde68a;color:#92400e;">
             <strong>Demo Payment Notice:</strong> Simulated online payment is strictly for demonstration purposes. No real payment gateway is connected and no money will be charged.
           </div>`
        : `<div class="payment-extra text-xs text-muted">
             Pay <strong>${Utils.formatPrice(cart.total)}</strong> in cash directly to the delivery partner when your order arrives.
           </div>`;

    mount.innerHTML = `
      <form id="checkout-form" class="checkout-layout">
        <div>
          <!-- Step 1: Delivery Details -->
          <div class="panel-card">
            <div class="panel-header">
              <h2><span class="step-badge">1</span> Delivery Address</h2>
            </div>

            <div class="form-row cols-2">
              <div class="form-group">
                <label class="form-label" for="addr-name">Recipient Name</label>
                <input id="addr-name" class="form-input" value="${Utils.escapeHtml(user?.name || "")}" placeholder="Full name" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="addr-phone">Mobile Number</label>
                <input id="addr-phone" class="form-input" value="${Utils.escapeHtml(user?.phone || "")}" placeholder="10-digit mobile" maxlength="10" required />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="addr-line">Street Address / Apartment / Landmark</label>
              <input id="addr-line" class="form-input" placeholder="e.g. Flat 402, Oakwood Residency, 12th Main Road" required />
            </div>

            <div class="form-row cols-2">
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label" for="addr-city">Area, City & PIN</label>
                <input id="addr-city" class="form-input" value="${Utils.escapeHtml(Store.getLocation())}" required />
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label" for="delivery-notes">Delivery Instructions (Optional)</label>
                <input id="delivery-notes" class="form-input" placeholder="e.g. Ring bell twice, avoid cutlery" />
              </div>
            </div>
          </div>

          <!-- Step 2: Payment Method -->
          <div class="panel-card">
            <div class="panel-header">
              <h2><span class="step-badge">2</span> Payment Method</h2>
            </div>
            <div class="option-grid">
              <label class="select-card ${selectedPayment === "COD" ? "selected" : ""}">
                <input type="radio" name="payment" value="COD" ${selectedPayment === "COD" ? "checked" : ""} />
                <div>
                  <strong>Cash on Delivery (COD)</strong>
                  <small>Pay upon receiving your order at the doorstep</small>
                </div>
              </label>
              <label class="select-card ${selectedPayment === "SIMULATED_ONLINE" ? "selected" : ""}">
                <input type="radio" name="payment" value="SIMULATED_ONLINE" ${selectedPayment === "SIMULATED_ONLINE" ? "checked" : ""} />
                <div>
                  <strong>Simulated Online Payment (Demo Only)</strong>
                  <small>For project demonstration — no real payment gateway is integrated</small>
                </div>
              </label>
            </div>
            ${paymentNote}
          </div>
        </div>

        <!-- Order Summary -->
        <aside class="summary-sticky">
          <div class="panel-card">
            <div class="panel-header">
              <h2>Order Review</h2>
              <a href="cart.html" class="text-xs fw-700 text-primary">Edit Cart</a>
            </div>
            <div style="margin-bottom:14px;padding-bottom:12px;border-bottom:1px solid var(--border);">
              ${items
                .map(
                  (i) => `
                  <div class="mini-order-item">
                    <span>${i.quantity} × ${Utils.escapeHtml(i.name)}</span>
                    <strong>${Utils.formatPrice(i.lineTotal)}</strong>
                  </div>`
                )
                .join("")}
            </div>
            <div class="bill-line"><span>Subtotal</span><span>${Utils.formatPrice(cart.subtotal)}</span></div>
            <div class="bill-line"><span>Packaging Charges</span><span>${Utils.formatPrice(cart.packagingFee)}</span></div>
            <div class="bill-line"><span>Delivery Charges</span><span>${deliveryFee === 0 ? `<strong class="text-success">FREE</strong>` : Utils.formatPrice(deliveryFee)}</span></div>
            <div class="bill-line"><span>GST & Taxes (5%)</span><span>${Utils.formatPrice(cart.tax)}</span></div>
            <div class="bill-total"><span>Final Amount</span><span>${Utils.formatPrice(cart.total)}</span></div>
            <div id="checkout-err" class="form-error" style="margin-bottom:10px;"></div>
            ${
              cart.hasUnavailableItems
                ? `<button type="button" class="btn btn-primary btn-lg btn-full" disabled>Remove Unavailable Items in Cart</button>`
                : `<button type="submit" id="place-order-btn" class="btn btn-primary btn-lg btn-full">Place Order · ${Utils.formatPrice(cart.total)}</button>`
            }
            <p class="text-xs text-muted" style="text-align:center;margin-top:10px;">Prices & quantities re-validated inside a MySQL transaction</p>
          </div>
        </aside>
      </form>
    `;

    mount.querySelectorAll("input[name='payment']").forEach((radio) => {
      radio.addEventListener("change", () => {
        selectedPayment = radio.value;
        // Keep user input values when toggling payment radio
        const savedName = document.getElementById("addr-name")?.value || "";
        const savedPhone = document.getElementById("addr-phone")?.value || "";
        const savedLine = document.getElementById("addr-line")?.value || "";
        const savedCity = document.getElementById("addr-city")?.value || "";
        const savedNotes = document.getElementById("delivery-notes")?.value || "";
        renderCheckout();
        document.getElementById("addr-name").value = savedName;
        document.getElementById("addr-phone").value = savedPhone;
        document.getElementById("addr-line").value = savedLine;
        document.getElementById("addr-city").value = savedCity;
        document.getElementById("delivery-notes").value = savedNotes;
      });
    });

    document.getElementById("checkout-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const errBox = document.getElementById("checkout-err");
      const btn = document.getElementById("place-order-btn");
      errBox.textContent = "";

      const deliveryName = document.getElementById("addr-name").value.trim();
      const deliveryPhone = document.getElementById("addr-phone").value.trim();
      const line = document.getElementById("addr-line").value.trim();
      const city = document.getElementById("addr-city").value.trim();
      const notes = document.getElementById("delivery-notes").value.trim();
      const deliveryAddress = `${line}, ${city}`;

      if (!deliveryName || deliveryName.length < 2) {
        errBox.textContent = "Please enter recipient name.";
        return;
      }
      if (!Utils.isValidPhone(deliveryPhone)) {
        errBox.textContent = "Please enter a valid 10-digit mobile number.";
        return;
      }
      if (line.length < 6 || !city) {
        errBox.textContent = "Please enter a complete street address and city.";
        return;
      }

      btn.disabled = true;
      btn.textContent = "Placing Order...";

      try {
        const res = await OrderAPI.place({
          deliveryName,
          deliveryPhone,
          deliveryAddress,
          notes,
          paymentMethod: selectedPayment
        });

        if (res.status === 401) {
          renderUnauth();
          return;
        }
        if (!res.ok) {
          errBox.textContent = res.message || "Could not place order.";
          btn.disabled = false;
          btn.textContent = `Place Order · ${Utils.formatPrice(cart.total)}`;
          return;
        }

        const order = res.order;
        const isSim = order.paymentMethod === "SIMULATED_ONLINE";
        const modal = document.createElement("div");
        modal.className = "modal-backdrop open";
        modal.innerHTML = `
          <div class="modal-box" style="text-align:center;max-width:470px;">
            <div class="empty-state-icon" style="background:var(--success-soft);color:var(--success);width:76px;height:76px;font-size:2rem;">✓</div>
            <h2 style="margin-bottom:8px;">Order Confirmed!</h2>
            <p class="text-sm text-muted" style="margin-bottom:14px;">
              Your unique Order ID is <strong class="text-primary">${Utils.escapeHtml(order.orderCode)}</strong>.
            </p>
            <div class="card" style="padding:14px;background:var(--bg-subtle);margin-bottom:14px;text-align:left;font-size:var(--text-xs);">
              <div class="bill-line"><span>Restaurant</span><strong>${Utils.escapeHtml(order.restaurantName)}</strong></div>
              <div class="bill-line"><span>Status</span><span class="badge ${Utils.statusBadgeClass(order.status)}">${Utils.statusLabel(order.status)}</span></div>
              <div class="bill-line"><span>Payment Method</span><strong>${Utils.escapeHtml(order.paymentMethodLabel)}</strong></div>
              <div class="bill-line"><span>Final Amount</span><strong>${Utils.formatPrice(order.total)}</strong></div>
            </div>
            ${isSim ? `<p class="text-xs" style="color:#92400e;background:var(--warning-soft);padding:8px 12px;border-radius:8px;margin-bottom:16px;">Note: Online payment was simulated for demonstration purposes only.</p>` : ""}
            <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
              <a href="orders.html" class="btn btn-primary btn-lg">View Order History</a>
              <a href="index.html" class="btn btn-outline btn-lg">Back to Home</a>
            </div>
          </div>
        `;
        document.body.appendChild(modal);
      } catch {
        errBox.textContent = "Server error while placing order. Please try again.";
        btn.disabled = false;
        btn.textContent = `Place Order · ${Utils.formatPrice(cart.total)}`;
      }
    });
  };

  mount.innerHTML = `<p class="text-sm text-muted" style="padding:48px 0;text-align:center;">Loading checkout summary...</p>`;
  try {
    const cartRes = await CartAPI.get();
    if (cartRes.status === 401) {
      renderUnauth();
      return;
    }
    if (!cartRes.ok) {
      mount.innerHTML = `<div class="empty-state" style="margin:40px 0;"><h3>Unable to load checkout</h3><p>${Utils.escapeHtml(cartRes.message || "Database error")}</p></div>`;
      return;
    }
    cart = cartRes.cart;
    renderCheckout();
  } catch {
    mount.innerHTML = `
      <div class="empty-state" style="margin:40px 0;">
        <h3>Server unavailable</h3>
        <p>Start Apache Tomcat & MySQL and visit http://localhost:8080/OnlineFoodOrderingSystem/checkout.html</p>
      </div>`;
  }
});
