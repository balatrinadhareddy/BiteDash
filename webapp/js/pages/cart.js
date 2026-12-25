/* ==========================================================================
   Shopping Cart Page Script (pages/cart.js)
   Persistent MySQL-backed cart via CartServlet (/api/cart/*).
   All subtotal, packaging, delivery fee, tax & final total values are
   computed and validated strictly on the server side.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  UI.initShell("cart");
  const mount = document.getElementById("cart-mount");

  const renderEmpty = () => {
    mount.innerHTML = `
      <div class="empty-state" style="margin:40px 0 64px;">
        <div class="empty-state-icon">${UI.icons.bag}</div>
        <h3>Your cart is empty</h3>
        <p>Looks like you haven't added any food items yet. Explore restaurants and discover delicious meals!</p>
        <a href="restaurants.html" class="btn btn-primary btn-lg">Browse Restaurants</a>
      </div>
    `;
  };

  const renderUnauth = () => {
    mount.innerHTML = `
      <div class="empty-state" style="margin:40px 0 64px;">
        <div class="empty-state-icon">${UI.icons.user}</div>
        <h3>Log in to view your cart</h3>
        <p>Your shopping cart is saved securely to your account across devices.</p>
        <a href="login.html?auth=required&next=cart.html" class="btn btn-primary btn-lg">Login to Continue</a>
      </div>
    `;
  };

  const renderCart = (cart) => {
    const items = cart?.items || [];
    if (items.length === 0) {
      renderEmpty();
      return;
    }

    // Group items by restaurant for Swiggy/Zomato clarity
    const groups = {};
    items.forEach((item) => {
      if (!groups[item.restaurantId]) {
        groups[item.restaurantId] = {
          name: item.restaurantName,
          isOpen: item.restaurantOpen,
          items: []
        };
      }
      groups[item.restaurantId].items.push(item);
    });

    const groupsHtml = Object.entries(groups)
      .map(
        ([restId, g]) => `
        <div class="panel-card">
          <div class="cart-group-header">
            <a href="restaurant-menu.html?id=${encodeURIComponent(restId)}">
              ${Utils.escapeHtml(g.name)}
              ${!g.isOpen ? `<span class="badge badge-danger" style="margin-left:8px;">Closed</span>` : ""}
            </a>
            <a href="restaurant-menu.html?id=${encodeURIComponent(restId)}" class="text-primary text-xs fw-700">+ Add More Items</a>
          </div>
          ${g.items
            .map((item) => {
              const unavailable = !item.available || !item.restaurantOpen;
              return `
                <div class="cart-item-row" style="${unavailable ? "opacity:0.68;" : ""}">
                  <div class="cart-item-thumb">
                    <img src="${Utils.assetUrl(item.image)}" alt="${Utils.escapeHtml(item.name)}" onerror="Utils.fallbackImageHandler(this)" />
                  </div>
                  <div class="cart-item-details">
                    <h3>
                      <span class="diet-mark ${item.isVeg ? "" : "non-veg"}"></span>
                      <span>${Utils.escapeHtml(item.name)}</span>
                      ${unavailable ? `<span class="badge badge-danger" style="padding:2px 7px;font-size:0.66rem;">${!item.available ? "Sold Out" : "Kitchen Closed"}</span>` : ""}
                    </h3>
                    <small>${Utils.formatPrice(item.price)} each · ${Utils.escapeHtml(item.category)}</small>
                  </div>
                  <div class="cart-item-actions">
                    <div class="qty-stepper">
                      <button type="button" data-action="dec" data-id="${item.foodId}" aria-label="Decrease quantity">−</button>
                      <span>${item.quantity}</span>
                      <button type="button" data-action="inc" data-id="${item.foodId}" ${unavailable ? "disabled" : ""} aria-label="Increase quantity">+</button>
                    </div>
                    <div style="display:flex;align-items:center;gap:12px;">
                      <span class="cart-item-subtotal">${Utils.formatPrice(item.lineTotal)}</span>
                      <button type="button" class="remove-link" data-action="remove" data-id="${item.foodId}">Remove</button>
                    </div>
                  </div>
                </div>`;
            })
            .join("")}
        </div>`
      )
      .join("");

    const freeLeft = Number(cart.amountForFreeDelivery) || 0;
    const deliveryFee = Number(cart.deliveryFee) || 0;

    mount.innerHTML = `
      <div class="checkout-layout">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
            <span class="text-sm fw-700">${cart.itemCount} item${cart.itemCount === 1 ? "" : "s"} in your cart</span>
            <button type="button" class="btn btn-danger btn-sm" id="clear-cart-btn">Clear Cart</button>
          </div>
          ${
            cart.hasUnavailableItems
              ? `<div class="savings-note" style="background:var(--danger-soft);color:var(--danger);border:1px solid #fecaca;">
                   ⚠ One or more items are currently unavailable or the kitchen is closed. Please remove them before checkout.
                 </div>`
              : ""
          }
          ${groupsHtml}
        </div>

        <aside class="summary-sticky">
          <div class="panel-card">
            <div class="panel-header">
              <h2>Bill Summary</h2>
              <span class="badge badge-neutral">Server Verified</span>
            </div>
            ${
              freeLeft > 0
                ? `<p class="text-xs text-muted" style="margin-bottom:10px;">Add <strong class="text-primary">${Utils.formatPrice(freeLeft)}</strong> more to unlock FREE delivery!</p>`
                : `<div class="savings-note">✓ You unlocked FREE delivery on this order!</div>`
            }
            <div class="bill-line"><span>Subtotal</span><span>${Utils.formatPrice(cart.subtotal)}</span></div>
            <div class="bill-line"><span>Packaging Charges</span><span>${Utils.formatPrice(cart.packagingFee)}</span></div>
            <div class="bill-line"><span>Delivery Charges</span><span>${deliveryFee === 0 ? `<strong class="text-success">FREE</strong>` : Utils.formatPrice(deliveryFee)}</span></div>
            <div class="bill-line"><span>GST & Taxes (5%)</span><span>${Utils.formatPrice(cart.tax)}</span></div>
            <div class="bill-total"><span>Final Total</span><span>${Utils.formatPrice(cart.total)}</span></div>
            ${
              cart.hasUnavailableItems
                ? `<button type="button" class="btn btn-primary btn-lg btn-full" disabled>Remove Unavailable Items First</button>`
                : `<a href="checkout.html" class="btn btn-primary btn-lg btn-full">Proceed to Checkout →</a>`
            }
            <p class="text-xs text-muted" style="text-align:center;margin-top:10px;">Prices & totals verified securely with MySQL</p>
          </div>
        </aside>
      </div>
    `;

    document.getElementById("clear-cart-btn")?.addEventListener("click", async () => {
      const ok = await Utils.confirm({
        title: "Clear your cart?",
        message: "All food items saved in your cart will be removed.",
        confirmText: "Clear Cart",
        danger: true
      });
      if (!ok) return;
      const res = await CartAPI.clear();
      if (res.ok) {
        Utils.toast("Cart cleared", "info");
        renderCart(res.cart);
      } else {
        Utils.toast(res.message || "Could not clear cart.", "error");
      }
    });
  };

  const loadCart = async () => {
    mount.innerHTML = `<p class="text-sm text-muted" style="padding:48px 0;text-align:center;">Loading your cart...</p>`;
    try {
      const res = await CartAPI.get();
      if (res.status === 401) {
        renderUnauth();
        return;
      }
      if (!res.ok) {
        mount.innerHTML = `<div class="empty-state" style="margin:40px 0;"><h3>Unable to load cart</h3><p>${Utils.escapeHtml(res.message || "Database error")}</p></div>`;
        return;
      }
      renderCart(res.cart);
    } catch {
      mount.innerHTML = `
        <div class="empty-state" style="margin:40px 0;">
          <h3>Server unavailable</h3>
          <p>Start Apache Tomcat & MySQL and visit http://localhost:8080/OnlineFoodOrderingSystem/cart.html</p>
        </div>`;
    }
  };

  mount.addEventListener("click", async (e) => {
    const inc = e.target.closest("[data-action='inc']");
    const dec = e.target.closest("[data-action='dec']");
    const rem = e.target.closest("[data-action='remove']");

    let res = null;
    if (inc) {
      res = await CartAPI.deltaQty(inc.dataset.id, 1);
    } else if (dec) {
      res = await CartAPI.deltaQty(dec.dataset.id, -1);
    } else if (rem) {
      res = await CartAPI.remove(rem.dataset.id);
      if (res.ok) Utils.toast("Item removed from cart", "info");
    }

    if (!res) return;
    if (res.status === 401) {
      renderUnauth();
      return;
    }
    if (!res.ok) {
      Utils.toast(res.message || "Unable to update cart.", "error");
      return;
    }
    renderCart(res.cart);
  });

  loadCart();
});
