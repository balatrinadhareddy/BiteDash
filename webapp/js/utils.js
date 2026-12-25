/* ==========================================================================
   BiteDash Utilities (utils.js)
   XSS escaping, formatting, toast alerts, confirm modal, URL & validation helpers
   ========================================================================== */

const Utils = {
  /** Escape HTML to prevent XSS when inserting user or dynamic strings */
  escapeHtml(value) {
    const str = String(value ?? "");
    const map = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };
    return str.replace(/[&<>"']/g, (ch) => map[ch]);
  },

  /** Format number as Indian Rupee price string */
  formatPrice(amount) {
    const num = Number(amount) || 0;
    return `${APP_CONFIG.currency}${num.toFixed(0)}`;
  },

  /** Format ISO timestamp into friendly date & time */
  formatDateTime(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return isoString;
    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  },

  /** Get query string parameter by name */
  getParam(name) {
    return new URLSearchParams(window.location.search).get(name);
  },

  /** Determine relative path prefix based on current page depth (/admin/* vs root) */
  rootPrefix() {
    const path = window.location.pathname.replace(/\\/g, "/");
    return path.includes("/admin/") ? "../" : "";
  },

  /** Resolve asset image path correctly from root or /admin/ pages */
  assetUrl(path) {
    if (!path) return "";
    if (/^https?:\/\//i.test(path) || path.startsWith("data:")) return path;
    return `${this.rootPrefix()}${path.replace(/^\/+/, "")}`;
  },

  /** Create initials from a person's full name */
  initials(name) {
    return String(name || "U")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("");
  },

  /** Basic validators */
  isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
  },

  isValidPhone(phone) {
    return /^[6-9]\d{9}$/.test(String(phone || "").replace(/\D/g, "").slice(-10));
  },

  /** Display a sleek floating toast notification */
  toast(message, type = "info", duration = 2900) {
    let container = document.querySelector(".toast-container");
    if (!container) {
      container = document.createElement("div");
      container.className = "toast-container";
      container.setAttribute("aria-live", "polite");
      document.body.appendChild(container);
    }

    const iconMap = {
      success: "✓",
      error: "✕",
      info: "•"
    };

    const toastEl = document.createElement("div");
    toastEl.className = `toast ${type}`;
    toastEl.innerHTML = `<span>${iconMap[type] || "•"}</span><span>${this.escapeHtml(message)}</span>`;
    container.appendChild(toastEl);

    requestAnimationFrame(() => toastEl.classList.add("show"));

    setTimeout(() => {
      toastEl.classList.remove("show");
      setTimeout(() => toastEl.remove(), 260);
    }, duration);
  },

  /** Copy text to clipboard with toast feedback */
  async copyText(text, successMsg = "Copied to clipboard!") {
    try {
      await navigator.clipboard.writeText(text);
      this.toast(successMsg, "success");
    } catch {
      this.toast(`Code: ${text}`, "info");
    }
  },

  /** Reusable confirmation modal returning a Promise<boolean> */
  confirm({ title = "Please confirm", message = "Are you sure?", confirmText = "Confirm", danger = false }) {
    return new Promise((resolve) => {
      const backdrop = document.createElement("div");
      backdrop.className = "modal-backdrop open";
      backdrop.innerHTML = `
        <div class="modal-box" role="dialog" aria-modal="true" style="max-width:420px;">
          <div class="modal-header">
            <h3>${this.escapeHtml(title)}</h3>
            <button type="button" class="modal-close" data-action="cancel" aria-label="Close">✕</button>
          </div>
          <p class="text-sm text-muted" style="line-height:1.6;">${this.escapeHtml(message)}</p>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" data-action="cancel">Cancel</button>
            <button type="button" class="btn ${danger ? "btn-danger" : "btn-primary"}" data-action="confirm">
              ${this.escapeHtml(confirmText)}
            </button>
          </div>
        </div>
      `;
      document.body.appendChild(backdrop);

      const cleanup = (result) => {
        backdrop.classList.remove("open");
        setTimeout(() => backdrop.remove(), 200);
        resolve(result);
      };

      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop || e.target.closest("[data-action='cancel']")) {
          cleanup(false);
        } else if (e.target.closest("[data-action='confirm']")) {
          cleanup(true);
        }
      });
    });
  },

  /** Status badge CSS class helper */
  statusBadgeClass(status) {
    const map = {
      PENDING: "badge-warning",
      CONFIRMED: "badge-info",
      PREPARING: "badge-orange",
      OUT_FOR_DELIVERY: "badge-info",
      DELIVERED: "badge-success",
      CANCELLED: "badge-danger"
    };
    return map[status] || "badge-neutral";
  },

  /** Human-friendly order status label */
  statusLabel(status) {
    const map = {
      PENDING: "Pending",
      CONFIRMED: "Confirmed",
      PREPARING: "Preparing",
      OUT_FOR_DELIVERY: "Out for Delivery",
      DELIVERED: "Delivered",
      CANCELLED: "Cancelled"
    };
    return map[status] || status;
  },

  /** Generate clean SVG fallback when an image fails to load */
  fallbackImageHandler(img) {
    const label = encodeURIComponent(img.alt || "Delicious Food");
    img.onerror = null;
    img.src = `data:image/svg+xml;charset=UTF-8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="%23fff1eb"/><stop offset="1" stop-color="%23ffd8c2"/></linearGradient></defs><rect fill="url(%23g)" width="600" height="400"/><circle cx="300" cy="180" r="62" fill="%23ff5a1f" opacity="0.16"/><text x="300" y="190" text-anchor="middle" font-family="sans-serif" font-size="38" fill="%23ff5a1f">🍽</text><text x="300" y="275" text-anchor="middle" font-family="sans-serif" font-size="20" font-weight="700" fill="%2318181b">${label}</text></svg>`;
  }
};
