/* ==========================================================================
   Registration Page Script (pages/register.js)
   Validates client-side and submits to Java Servlet (POST /api/auth/register)
   which performs server-side validation, PBKDF2 hashing & MySQL persistence.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  UI.initShell("register");

  const form = document.getElementById("register-form");
  const submitBtn = form?.querySelector("button[type='submit']");
  const pwInput = document.getElementById("reg-password");
  const strengthBar = document.getElementById("pw-strength-bar");
  const alertBox = document.getElementById("register-alert");

  const showAlert = (message, type = "error") => {
    if (!alertBox) return;
    const icon = type === "success" ? "✓" : type === "info" ? "!" : "✕";
    alertBox.className = `alert-banner ${type}`;
    alertBox.textContent = `${icon} ${message}`;
  };

  const hideAlert = () => {
    if (alertBox) alertBox.className = "alert-banner hidden";
  };

  document.getElementById("toggle-reg-pw")?.addEventListener("click", () => {
    pwInput.type = pwInput.type === "password" ? "text" : "password";
  });

  // Live password strength indicator
  pwInput?.addEventListener("input", () => {
    const val = pwInput.value;
    let score = 0;
    if (val.length >= 8) score += 25;
    if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score += 25;
    if (/[0-9]/.test(val)) score += 25;
    if (/[^A-Za-z0-9]/.test(val)) score += 25;

    strengthBar.style.width = `${score}%`;
    strengthBar.style.background =
      score < 50 ? "#dc2626" : score < 100 ? "#d97706" : "#16a34a";
  });

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideAlert();

    const name = document.getElementById("reg-name").value.trim();
    const email = document.getElementById("reg-email").value.trim();
    const phone = document.getElementById("reg-phone").value.trim();
    const password = pwInput.value;
    const confirmPassword = document.getElementById("reg-confirm").value;
    const terms = document.getElementById("reg-terms").checked;

    const errs = {
      name: document.getElementById("reg-name-err"),
      email: document.getElementById("reg-email-err"),
      phone: document.getElementById("reg-phone-err"),
      password: document.getElementById("reg-password-err"),
      confirm: document.getElementById("reg-confirm-err"),
      general: document.getElementById("reg-general-err")
    };
    Object.values(errs).forEach((el) => (el.textContent = ""));

    let valid = true;
    if (name.length < 2) {
      errs.name.textContent = "Please enter your full name.";
      valid = false;
    }
    if (!Utils.isValidEmail(email)) {
      errs.email.textContent = "Enter a valid email address.";
      valid = false;
    }
    if (!Utils.isValidPhone(phone)) {
      errs.phone.textContent = "Enter a valid 10-digit Indian mobile number.";
      valid = false;
    }
    if (password.length < 8) {
      errs.password.textContent = "Password must be at least 8 characters.";
      valid = false;
    } else if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
      errs.password.textContent = "Include uppercase, lowercase, number, and special character.";
      valid = false;
    }
    if (password !== confirmPassword) {
      errs.confirm.textContent = "Passwords do not match.";
      valid = false;
    }
    if (!terms) {
      errs.general.textContent = "Please accept the Terms of Service to continue.";
      valid = false;
    }
    if (!valid) return;

    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = "Creating account...";

    try {
      const result = await AuthAPI.register({ name, email, phone, password, confirmPassword });

      if (!result.ok) {
        if (result.errors) {
          if (result.errors.name) errs.name.textContent = result.errors.name;
          if (result.errors.email) errs.email.textContent = result.errors.email;
          if (result.errors.phone) errs.phone.textContent = result.errors.phone;
          if (result.errors.password) errs.password.textContent = result.errors.password;
          if (result.errors.confirmPassword) errs.confirm.textContent = result.errors.confirmPassword;
        }
        showAlert(result.message || "Could not create account.", "error");
        return;
      }

      const firstName = (result.user?.name || name).split(" ")[0];
      showAlert(`Account created! Welcome to BiteDash, ${firstName}. Redirecting...`, "success");
      Utils.toast(`Welcome to BiteDash, ${firstName}!`, "success");
      setTimeout(() => {
        window.location.href = "index.html";
      }, 750);
    } catch {
      showAlert("Network error. Please make sure Apache Tomcat is running.", "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });
});
