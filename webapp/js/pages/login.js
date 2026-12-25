/* ==========================================================================
   Login Page Script (pages/login.js)
   Authenticates via Java Servlet (POST /api/auth/login) with HttpSession,
   displays clear inline error/success messages, and redirects safely.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  UI.initShell("login");

  const form = document.getElementById("login-form");
  const submitBtn = form?.querySelector("button[type='submit']");
  const emailInput = document.getElementById("login-email");
  const pwInput = document.getElementById("login-password");
  const emailErr = document.getElementById("login-email-err");
  const pwErr = document.getElementById("login-password-err");
  const generalErr = document.getElementById("login-general-err");
  const alertBox = document.getElementById("login-alert");

  const showAlert = (message, type = "error") => {
    if (!alertBox) return;
    const icon = type === "success" ? "✓" : type === "info" ? "!" : "✕";
    alertBox.className = `alert-banner ${type}`;
    alertBox.textContent = `${icon} ${message}`;
  };

  const hideAlert = () => {
    if (alertBox) alertBox.className = "alert-banner hidden";
  };

  // Show message when redirected by AuthFilter
  if (Utils.getParam("auth") === "required") {
    showAlert("Please log in to access that protected page.", "info");
  } else if (Utils.getParam("logout") === "success") {
    showAlert("You have been logged out successfully.", "success");
  }

  document.getElementById("toggle-pw-btn")?.addEventListener("click", () => {
    pwInput.type = pwInput.type === "password" ? "text" : "password";
  });

  document.getElementById("forgot-pw-link")?.addEventListener("click", (e) => {
    e.preventDefault();
    Utils.toast("Contact support@bitedash.in or use demo credentials below.", "info");
  });

  document.getElementById("fill-customer-btn")?.addEventListener("click", () => {
    emailInput.value = "aarav@bitedash.in";
    pwInput.value = "Password@123";
    emailErr.textContent = "";
    pwErr.textContent = "";
    generalErr.textContent = "";
    hideAlert();
  });

  document.getElementById("fill-admin-btn")?.addEventListener("click", () => {
    emailInput.value = "admin@bitedash.in";
    pwInput.value = "Admin@123";
    emailErr.textContent = "";
    pwErr.textContent = "";
    generalErr.textContent = "";
    hideAlert();
  });

  const safeNextUrl = (raw) => {
    if (!raw) return null;
    // Prevent open redirects to external hosts
    if (/^https?:\/\//i.test(raw) || raw.startsWith("//")) return null;
    return raw.replace(/^\/+/, "");
  };

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    emailErr.textContent = "";
    pwErr.textContent = "";
    generalErr.textContent = "";
    hideAlert();

    const email = emailInput.value.trim();
    const password = pwInput.value;
    let valid = true;

    if (!Utils.isValidEmail(email)) {
      emailErr.textContent = "Please enter a valid email address.";
      valid = false;
    }
    if (!password) {
      pwErr.textContent = "Please enter your password.";
      valid = false;
    }
    if (!valid) return;

    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = "Signing in...";

    try {
      const result = await AuthAPI.login({ email, password });

      if (!result.ok) {
        if (result.errors?.email) emailErr.textContent = result.errors.email;
        if (result.errors?.password) pwErr.textContent = result.errors.password;
        showAlert(result.message || "Invalid email address or password.", "error");
        return;
      }

      const firstName = (result.user?.name || "Customer").split(" ")[0];
      showAlert(`Welcome back, ${firstName}! Redirecting...`, "success");
      Utils.toast(`Signed in as ${firstName}`, "success");

      const next = safeNextUrl(Utils.getParam("next"));
      setTimeout(() => {
        if (next) {
          window.location.href = next;
        } else if (result.user?.role === "ADMIN") {
          window.location.href = "admin/dashboard.html";
        } else {
          window.location.href = "index.html";
        }
      }, 650);
    } catch {
      showAlert("Network error. Please make sure Apache Tomcat is running.", "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });
});
