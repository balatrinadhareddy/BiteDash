/* ==========================================================================
   Customer Profile Page Script (pages/profile.js)
   Connected strictly to MySQL via ProfileServlet (/api/profile/*)
   and AuthAPI (/api/auth/*). Zero mock data.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", async () => {
  UI.initShell("profile");
  const mount = document.getElementById("profile-mount");

  let activeTab = "details";
  let profileData = null;

  const renderUnauth = () => {
    mount.innerHTML = `
      <div class="empty-state" style="margin:40px 0 64px;">
        <div class="empty-state-icon">${UI.icons.user}</div>
        <h3>Sign in to view your profile</h3>
        <p>Log in to manage your personal details, saved delivery addresses, and password securely in MySQL.</p>
        <a href="login.html?auth=required&next=profile.html" class="btn btn-primary btn-lg">Login</a>
      </div>
    `;
  };

  const renderProfile = () => {
    if (!profileData || !profileData.user) {
      renderUnauth();
      return;
    }

    const user = profileData.user;
    const addresses = profileData.addresses || [];
    const orderCount = Number(profileData.orderCount) || 0;

    let tabContent = "";
    if (activeTab === "details") {
      tabContent = `
        <div class="panel-card">
          <div class="panel-header"><h2>Personal Details</h2></div>
          <form id="profile-details-form">
            <div class="form-row cols-2">
              <div class="form-group">
                <label class="form-label" for="prof-name">Full Name</label>
                <input id="prof-name" class="form-input" value="${Utils.escapeHtml(user.name)}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="prof-phone">Mobile Number</label>
                <input id="prof-phone" class="form-input" value="${Utils.escapeHtml(user.phone || "")}" maxlength="10" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="prof-email">Email Address</label>
              <input id="prof-email" type="email" class="form-input" value="${Utils.escapeHtml(user.email)}" required />
            </div>
            <button type="submit" class="btn btn-primary">Save Changes</button>
          </form>
        </div>
      `;
    } else if (activeTab === "addresses") {
      tabContent = `
        <div class="panel-card">
          <div class="panel-header">
            <h2>Saved Delivery Addresses</h2>
            <button type="button" class="btn btn-primary btn-sm" id="add-addr-btn">+ Add Address</button>
          </div>
          ${
            addresses.length === 0
              ? `<p class="text-sm text-muted">No saved addresses yet. Add one for faster checkout.</p>`
              : `<div class="address-grid">
                   ${addresses
                     .map(
                       (a) => `
                       <div class="address-card ${a.isDefault ? "default" : ""}">
                         <div class="address-card-head">
                           <strong>${Utils.escapeHtml(a.label)}</strong>
                           ${a.isDefault ? `<span class="badge badge-orange">Default</span>` : ""}
                         </div>
                         <p>${Utils.escapeHtml(a.addressLine)}<br />${Utils.escapeHtml(a.cityArea)}<br />Phone: ${Utils.escapeHtml(a.phone)}</p>
                         <div class="address-card-actions">
                           ${!a.isDefault ? `<button type="button" class="btn btn-outline btn-sm" data-set-default="${a.id}">Set Default</button>` : ""}
                           <button type="button" class="btn btn-danger btn-sm" data-del-addr="${a.id}">Delete</button>
                         </div>
                       </div>`
                     )
                     .join("")}
                 </div>`
          }
        </div>
      `;
    } else {
      tabContent = `
        <div class="panel-card">
          <div class="panel-header"><h2>Change Password</h2></div>
          <form id="password-form">
            <div class="form-group">
              <label class="form-label" for="cur-pw">Current Password</label>
              <input id="cur-pw" type="password" class="form-input" required />
            </div>
            <div class="form-row cols-2">
              <div class="form-group">
                <label class="form-label" for="new-pw">New Password</label>
                <input id="new-pw" type="password" class="form-input" placeholder="8+ chars, upper, lower, digit, symbol" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="cfm-pw">Confirm New Password</label>
                <input id="cfm-pw" type="password" class="form-input" required />
              </div>
            </div>
            <button type="submit" class="btn btn-primary">Update Password</button>
          </form>
        </div>
      `;
    }

    mount.innerHTML = `
      <div class="profile-layout">
        <aside class="profile-sidebar">
          <div class="profile-avatar-lg">${Utils.escapeHtml(Utils.initials(user.name))}</div>
          <h2>${Utils.escapeHtml(user.name)}</h2>
          <p>${Utils.escapeHtml(user.email)}</p>
          <span class="badge badge-orange" style="margin-top:8px;">${Utils.escapeHtml(user.role)}</span>
          <div class="profile-stats">
            <div><strong>${orderCount}</strong><small>Orders</small></div>
            <div><strong>${addresses.length}</strong><small>Addresses</small></div>
          </div>
          <nav class="profile-menu">
            <button type="button" class="profile-menu-btn ${activeTab === "details" ? "active" : ""}" data-tab="details">${UI.icons.user} Personal Details</button>
            <button type="button" class="profile-menu-btn ${activeTab === "addresses" ? "active" : ""}" data-tab="addresses">${UI.icons.pin} Saved Addresses</button>
            <button type="button" class="profile-menu-btn ${activeTab === "security" ? "active" : ""}" data-tab="security">${UI.icons.shield} Change Password</button>
            <a href="orders.html" class="profile-menu-btn">${UI.icons.receipt} Order History</a>
            <button type="button" class="profile-menu-btn text-danger" id="prof-logout-btn">${UI.icons.logout} Logout</button>
          </nav>
        </aside>
        <div>${tabContent}</div>
      </div>
    `;

    mount.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.tab;
        renderProfile();
      });
    });

    document.getElementById("prof-logout-btn")?.addEventListener("click", async () => {
      await AuthAPI.logout();
      Utils.toast("Logged out successfully", "info");
      setTimeout(() => (window.location.href = "index.html"), 450);
    });

    document.getElementById("profile-details-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const res = await ProfileAPI.update({
        name: document.getElementById("prof-name").value.trim(),
        phone: document.getElementById("prof-phone").value.trim(),
        email: document.getElementById("prof-email").value.trim()
      });
      Utils.toast(res.message || "Updated", res.ok ? "success" : "error");
      if (res.ok && res.user) {
        profileData.user = res.user;
        UI.renderNavbar("profile");
        renderProfile();
      }
    });

    document.getElementById("password-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const res = await ProfileAPI.changePassword({
        currentPassword: document.getElementById("cur-pw").value,
        newPassword: document.getElementById("new-pw").value,
        confirmPassword: document.getElementById("cfm-pw").value
      });
      Utils.toast(res.message || "Updated", res.ok ? "success" : "error");
      if (res.ok) e.target.reset();
    });

    document.getElementById("add-addr-btn")?.addEventListener("click", openAddressModal);

    mount.querySelectorAll("[data-set-default]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const res = await ProfileAPI.setDefaultAddress(btn.dataset.setDefault);
        Utils.toast(res.message || "Updated", res.ok ? "success" : "error");
        if (res.ok) await loadProfile();
      });
    });

    mount.querySelectorAll("[data-del-addr]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const res = await ProfileAPI.deleteAddress(btn.dataset.delAddr);
        Utils.toast(res.message || "Deleted", res.ok ? "info" : "error");
        if (res.ok) await loadProfile();
      });
    });
  };

  const openAddressModal = () => {
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop open";
    backdrop.innerHTML = `
      <div class="modal-box">
        <div class="modal-header">
          <h3>Add New Address</h3>
          <button type="button" class="modal-close" data-close>✕</button>
        </div>
        <form id="modal-addr-form">
          <div class="form-row cols-2">
            <div class="form-group">
              <label class="form-label" for="m-label">Label</label>
              <select id="m-label" class="form-select">
                <option value="Home">Home</option>
                <option value="Work">Work</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="m-phone">Phone</label>
              <input id="m-phone" class="form-input" placeholder="10-digit mobile" maxlength="10" required />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="m-line">Street / Flat / Building</label>
            <input id="m-line" class="form-input" placeholder="Flat 201, Green Park Apartments" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="m-city">Area, City & PIN</label>
            <input id="m-city" class="form-input" value="${Utils.escapeHtml(Store.getLocation())}" required />
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" data-close>Cancel</button>
            <button type="submit" class="btn btn-primary">Save Address</button>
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
    backdrop.querySelector("#modal-addr-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const res = await ProfileAPI.addAddress({
        label: backdrop.querySelector("#m-label").value,
        phone: backdrop.querySelector("#m-phone").value.trim(),
        addressLine: backdrop.querySelector("#m-line").value.trim(),
        cityArea: backdrop.querySelector("#m-city").value.trim()
      });
      Utils.toast(res.message || "Saved", res.ok ? "success" : "error");
      if (res.ok) {
        close();
        await loadProfile();
      }
    });
  };

  const loadProfile = async () => {
    mount.innerHTML = `<p class="text-sm text-muted" style="padding:48px 0;text-align:center;">Loading your profile...</p>`;
    try {
      const res = await ProfileAPI.get();
      if (res.status === 401) {
        renderUnauth();
        return;
      }
      if (!res.ok) {
        mount.innerHTML = `<div class="empty-state" style="margin:40px 0;"><h3>Unable to load profile</h3><p>${Utils.escapeHtml(res.message || "Database error")}</p></div>`;
        return;
      }
      profileData = res.profile;
      renderProfile();
    } catch {
      mount.innerHTML = `
        <div class="empty-state" style="margin:40px 0;">
          <h3>Server unavailable</h3>
          <p>Start Apache Tomcat & MySQL and visit http://localhost:8080/OnlineFoodOrderingSystem/profile.html</p>
        </div>`;
    }
  };

  loadProfile();
});
