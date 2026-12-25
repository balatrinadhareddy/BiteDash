/* ==========================================================================
   Order History Page Script (pages/orders.js)
   Fetches real orders & individual receipts from MySQL via OrderServlet.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  UI.initShell("orders");

  const listEl = document.getElementById("orders-list");
  const tabsEl = document.getElementById("order-filter-tabs");
  let filter = "ALL";
  let loadedOrders = [];

  const statusOrder = ["PENDING", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"];
  const stepLabels = ["Confirmed", "Preparing", "Out for Delivery", "Delivered"];

  const renderUnauth = () => {
    listEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">${UI.icons.user}</div>
        <h3>Log in to view your orders</h3>
        <p>Sign in to track active deliveries and inspect past order receipts.</p>
        <a href="login.html?auth=required&next=orders.html" class="btn btn-primary btn-lg">Login</a>
      </div>`;
  };

  const renderOrders = (orders) => {
    const filtered = orders.filter((o) => {
      if (filter === "ACTIVE") return ["PENDING", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY"].includes(o.status);
      if (filter === "DELIVERED") return o.status === "DELIVERED";
      if (filter === "CANCELLED") return o.status === "CANCELLED";
      return true;
    });

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">${UI.icons.receipt}</div>
          <h3>No orders found</h3>
          <p>Place an order from your favorite restaurant and track every status update right here.</p>
          <a href="restaurants.html" class="btn btn-primary">Explore Restaurants</a>
        </div>`;
      return;
    }

    listEl.innerHTML = filtered
      .map((order) => {
        const rawIdx = statusOrder.indexOf(order.status);
        const stepIdx = rawIdx <= 1 ? 0 : rawIdx - 1;
        const canCancel = ["PENDING", "CONFIRMED"].includes(order.status);

        const progressHtml =
          order.status !== "CANCELLED"
            ? `<div class="order-progress">
                 ${stepLabels
                   .map((label, idx) => {
                     const cls = idx < stepIdx ? "done" : idx === stepIdx ? "current" : "";
                     return `
                       <div class="progress-step ${cls}">
                         <div class="progress-dot">${idx <= stepIdx ? "✓" : idx + 1}</div>
                         <span>${label}</span>
                       </div>`;
                   })
                   .join("")}
               </div>`
            : "";

        return `
          <article class="order-card">
            <div class="order-card-head">
              <div class="order-rest-info">
                <img src="${Utils.assetUrl(order.restaurantImage)}" alt="${Utils.escapeHtml(order.restaurantName)}" class="order-rest-thumb" onerror="Utils.fallbackImageHandler(this)" />
                <div>
                  <h3>${Utils.escapeHtml(order.restaurantName)}</h3>
                  <p class="order-meta">Order <strong>${Utils.escapeHtml(order.orderCode)}</strong> · ${Utils.formatDateTime(order.createdAt)}</p>
                  <p class="order-meta">📍 ${Utils.escapeHtml(order.deliveryAddress)}</p>
                </div>
              </div>
              <span class="badge ${Utils.statusBadgeClass(order.status)}">${Utils.statusLabel(order.status)}</span>
            </div>

            ${progressHtml}

            <div class="order-items-summary">
              ${(order.items || [])
                .map(
                  (i) => `
                  <div class="order-item-line">
                    <span><span class="diet-mark ${i.isVeg ? "" : "non-veg"}" style="vertical-align:middle;margin-right:6px;"></span>${i.quantity} × ${Utils.escapeHtml(i.name)}</span>
                    <strong>${Utils.formatPrice(i.lineTotal)}</strong>
                  </div>`
                )
                .join("")}
            </div>

            <div class="order-card-foot">
              <div>
                <span class="text-xs text-muted">Final Amount (${Utils.escapeHtml(order.paymentMethodLabel || order.paymentMethod)})</span>
                <div class="order-total-display">${Utils.formatPrice(order.total)}</div>
              </div>
              <div class="order-actions">
                <button type="button" class="btn btn-outline btn-sm" data-details="${Utils.escapeHtml(order.orderCode)}">View Details</button>
                ${canCancel ? `<button type="button" class="btn btn-danger btn-sm" data-cancel="${Utils.escapeHtml(order.orderCode)}">Cancel Order</button>` : ""}
              </div>
            </div>
          </article>`;
      })
      .join("");
  };

  const openOrderDetailsModal = async (orderCode) => {
    const res = await OrderAPI.getById(orderCode);
    if (!res.ok || !res.order) {
      Utils.toast(res.message || "Unable to load order details.", "error");
      return;
    }
    const o = res.order;
    const modal = document.createElement("div");
    modal.className = "modal-backdrop open";
    modal.innerHTML = `
      <div class="modal-box" style="max-width:540px;">
        <div class="modal-header">
          <div>
            <h3>Order ${Utils.escapeHtml(o.orderCode)}</h3>
            <small class="text-muted">${Utils.formatDateTime(o.createdAt)}</small>
          </div>
          <button type="button" class="modal-close" data-close>✕</button>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <strong>${Utils.escapeHtml(o.restaurantName)}</strong>
          <span class="badge ${Utils.statusBadgeClass(o.status)}">${Utils.statusLabel(o.status)}</span>
        </div>

        <div class="card" style="padding:12px;background:var(--bg-subtle);margin-bottom:14px;font-size:var(--text-xs);line-height:1.6;">
          <div><strong>Recipient:</strong> ${Utils.escapeHtml(o.deliveryName)} · ${Utils.escapeHtml(o.deliveryPhone)}</div>
          <div><strong>Address:</strong> ${Utils.escapeHtml(o.deliveryAddress)}</div>
          ${o.deliveryNotes ? `<div><strong>Notes:</strong> ${Utils.escapeHtml(o.deliveryNotes)}</div>` : ""}
          <div><strong>Payment:</strong> ${Utils.escapeHtml(o.paymentMethodLabel)} (${Utils.escapeHtml(o.paymentStatus)})</div>
        </div>

        <div style="margin-bottom:14px;border-top:1px solid var(--border);border-bottom:1px solid var(--border);padding:10px 0;">
          ${(o.items || [])
            .map(
              (i) => `
              <div class="bill-line" style="font-size:var(--text-xs);">
                <span>${i.quantity} × ${Utils.escapeHtml(i.name)} (${Utils.formatPrice(i.price)} each)</span>
                <strong>${Utils.formatPrice(i.lineTotal)}</strong>
              </div>`
            )
            .join("")}
        </div>

        <div class="bill-line"><span>Subtotal</span><span>${Utils.formatPrice(o.subtotal)}</span></div>
        <div class="bill-line"><span>Packaging Fee</span><span>${Utils.formatPrice(o.packagingFee)}</span></div>
        <div class="bill-line"><span>Delivery Fee</span><span>${Number(o.deliveryFee) === 0 ? `<strong class="text-success">FREE</strong>` : Utils.formatPrice(o.deliveryFee)}</span></div>
        <div class="bill-line"><span>GST (5%)</span><span>${Utils.formatPrice(o.tax)}</span></div>
        <div class="bill-total" style="margin-bottom:0;"><span>Final Amount</span><span>${Utils.formatPrice(o.total)}</span></div>
      </div>
    `;
    document.body.appendChild(modal);

    const close = () => {
      modal.classList.remove("open");
      setTimeout(() => modal.remove(), 200);
    };
    modal.addEventListener("click", (e) => {
      if (e.target === modal || e.target.closest("[data-close]")) close();
    });
  };

  const loadOrders = async () => {
    listEl.innerHTML = `<p class="text-sm text-muted" style="padding:36px 0;text-align:center;">Loading your order history...</p>`;
    try {
      const res = await OrderAPI.list({ scope: "mine" });
      if (res.status === 401) {
        renderUnauth();
        return;
      }
      if (!res.ok) {
        listEl.innerHTML = `<div class="empty-state"><h3>Unable to load orders</h3><p>${Utils.escapeHtml(res.message || "Database error")}</p></div>`;
        return;
      }
      loadedOrders = res.orders || [];
      renderOrders(loadedOrders);
    } catch {
      listEl.innerHTML = `
        <div class="empty-state">
          <h3>Server unavailable</h3>
          <p>Start Apache Tomcat & MySQL and visit http://localhost:8080/OnlineFoodOrderingSystem/orders.html</p>
        </div>`;
    }
  };

  tabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-filter]");
    if (!btn) return;
    filter = btn.dataset.filter;
    tabsEl.querySelectorAll(".tab-btn").forEach((t) => t.classList.remove("active"));
    btn.classList.add("active");
    renderOrders(loadedOrders);
  });

  listEl.addEventListener("click", async (e) => {
    const detailsBtn = e.target.closest("[data-details]");
    const cancelBtn = e.target.closest("[data-cancel]");

    if (detailsBtn) {
      openOrderDetailsModal(detailsBtn.dataset.details);
    } else if (cancelBtn) {
      const ok = await Utils.confirm({
        title: "Cancel this order?",
        message: `Are you sure you want to cancel order ${cancelBtn.dataset.cancel}?`,
        confirmText: "Yes, Cancel",
        danger: true
      });
      if (!ok) return;
      const res = await OrderAPI.updateStatus(cancelBtn.dataset.cancel, "CANCELLED");
      Utils.toast(res.message || "Updated", res.ok ? "info" : "error");
      if (res.ok) loadOrders();
    }
  });

  loadOrders();
});
