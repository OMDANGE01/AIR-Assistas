/**
 * Sign In Page (/login)
 * Desktop split layout: Left = scientific brand panel with live AQI preview card; Right = sign-in form.
 * Matches design system tokens and typography hierarchy.
 */

import { loginWithEmail, loginWithGoogle, resetPassword, getAuthErrorMessage } from "../lib/firebase.js";

export function renderLoginPage(container, { navigate }) {
  const page = document.createElement("div");
  page.className = "auth-container";

  page.innerHTML = `
    <div class="auth-split-card">
      <!-- Left: Scientific Brand Panel (Desktop) -->
      <aside class="auth-brand-panel">
        <div class="brand-header-group">
          <div class="brand-badge">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
            <span>Atmospheric Telemetry</span>
          </div>
          <h1 class="brand-title">Air Quality Assistant</h1>
          <p class="brand-tagline">Continuous environmental intelligence and physiological risk guidance for your household.</p>
        </div>

        <!-- Live Preview Card -->
        <div class="brand-preview-card">
          <div class="preview-card-header">
            <span class="preview-station-tag">
              <span class="preview-pulse-dot"></span>
              <span>Delhi &bull; Continuous Ambient Station</span>
            </span>
            <span style="font-size: 11px; color: var(--muted);" class="tabular-nums">Live feed</span>
          </div>

          <div class="preview-aqi-row">
            <span class="preview-aqi-num num" style="color: var(--aqi-unhealthy);">168</span>
            <span class="preview-aqi-badge" style="background-color: var(--aqi-unhealthy-bg); color: var(--aqi-unhealthy);">Unhealthy</span>
          </div>

          <div class="preview-pollutants-mini">
            <div class="preview-pol-item">
              <span>PM2.5</span>
              <strong class="num">88.4 µg</strong>
            </div>
            <div class="preview-pol-item">
              <span>PM10</span>
              <strong class="num">142 µg</strong>
            </div>
            <div class="preview-pol-item">
              <span>NO₂</span>
              <strong class="num">38.2 µg</strong>
            </div>
          </div>
        </div>

        <!-- 3-point value proposition -->
        <ul class="brand-value-list">
          <li class="brand-value-item">
            <div class="brand-value-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
            </div>
            <div>
              <strong style="display:block; color: var(--ink);">Calibrated to WHO & CPCB Standards</strong>
              <span style="font-size: 13px; color: var(--muted);">Direct conversion from atmospheric sensor micro-readings to official AQI categories.</span>
            </div>
          </li>
          <li class="brand-value-item">
            <div class="brand-value-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
            </div>
            <div>
              <strong style="display:block; color: var(--ink);">Multi-Pollutant Tracking</strong>
              <span style="font-size: 13px; color: var(--muted);">Hourly measurements of PM2.5, PM10, NO₂, O₃, SO₂, and CO concentrations.</span>
            </div>
          </li>
          <li class="brand-value-item">
            <div class="brand-value-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
            </div>
            <div>
              <strong style="display:block; color: var(--ink);">Physiological Risk Guidance</strong>
              <span style="font-size: 13px; color: var(--muted);">Actionable mask, ventilation, and air purifier protocols for your household.</span>
            </div>
          </li>
        </ul>

        <div style="font-size: 11px; color: var(--muted);">
          <span>Scientific Data Protocol &bull; Google Hack2Skill Edition</span>
        </div>
      </aside>

      <!-- Right: Sign In Form -->
      <main class="auth-form-panel">
        <div class="auth-form-header">
          <h2 class="auth-form-title">Sign in to your account</h2>
          <p class="auth-form-subtitle">Access your air quality dashboard and household alerts.</p>
        </div>

        <!-- Alert Banner -->
        <div id="auth-alert" class="alert-box alert-error" role="alert" aria-live="polite" style="display: none;"></div>

        <form id="login-form" class="form-stack" novalidate>
          <!-- Email Field -->
          <div class="form-group">
            <label for="login-email">
              <span>Email address</span>
            </label>
            <div class="input-container">
              <input
                type="email"
                id="login-email"
                class="input-field"
                placeholder="name@example.com"
                autocomplete="email"
                required
              />
            </div>
            <span class="field-error-msg" id="email-error" aria-live="polite"></span>
          </div>

          <!-- Password Field -->
          <div class="form-group">
            <label for="login-password">
              <span>Password</span>
            </label>
            <div class="input-container">
              <input
                type="password"
                id="login-password"
                class="input-field with-toggle"
                placeholder="Enter your password"
                autocomplete="current-password"
                required
              />
              <button type="button" class="toggle-pw-btn" id="toggle-pw-btn" aria-label="Toggle password visibility">
                <svg class="eye-open" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                  <circle cx="12" cy="12" r="3"></circle>
                </svg>
                <svg class="eye-closed" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display: none;">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                  <line x1="1" y1="1" x2="23" y2="23"></line>
                </svg>
              </button>
            </div>
            <span class="field-error-msg" id="password-error" aria-live="polite"></span>
          </div>

          <!-- Remember Me + Forgot Password -->
          <div class="form-row-utility">
            <label class="checkbox-label">
              <input type="checkbox" id="remember-me" checked />
              <span>Remember me</span>
            </label>
            <button type="button" id="forgot-password-link" class="text-link" style="background:none; border:none; padding:0;">Forgot password?</button>
          </div>

          <!-- Primary Submit Button -->
          <button type="submit" id="signin-submit-btn" class="btn btn-primary btn-block">
            <span class="btn-text">Sign in</span>
            <span class="btn-spinner" style="display: none;"></span>
          </button>

          <!-- Divider -->
          <div class="auth-divider">
            <span>or</span>
          </div>

          <!-- Google Button -->
          <button type="button" id="google-auth-btn" class="btn btn-outline btn-block google-btn">
            <svg class="google-icon" width="18" height="18" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"/>
              <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"/>
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
            </svg>
            <span>Continue with Google</span>
          </button>
        </form>

        <!-- Bottom Link to Register -->
        <div class="auth-footer-line">
          <span>Don't have an account?</span>
          <a href="/register" data-link>Register</a>
        </div>
      </main>
    </div>
  `;

  // Form interactive logic
  const form = page.querySelector("#login-form");
  const emailInput = page.querySelector("#login-email");
  const passwordInput = page.querySelector("#login-password");
  const emailError = page.querySelector("#email-error");
  const passwordError = page.querySelector("#password-error");
  const alertBox = page.querySelector("#auth-alert");
  const submitBtn = page.querySelector("#signin-submit-btn");
  const btnText = submitBtn.querySelector(".btn-text");
  const btnSpinner = submitBtn.querySelector(".btn-spinner");
  const googleBtn = page.querySelector("#google-auth-btn");
  const forgotPwBtn = page.querySelector("#forgot-password-link");
  const togglePwBtn = page.querySelector("#toggle-pw-btn");
  const eyeOpen = togglePwBtn.querySelector(".eye-open");
  const eyeClosed = togglePwBtn.querySelector(".eye-closed");

  // Toggle password visibility
  togglePwBtn.addEventListener("click", () => {
    const isPassword = passwordInput.type === "password";
    passwordInput.type = isPassword ? "text" : "password";
    eyeOpen.style.display = isPassword ? "none" : "block";
    eyeClosed.style.display = isPassword ? "block" : "none";
  });

  // Forgot password flow
  forgotPwBtn.addEventListener("click", async () => {
    const email = emailInput.value.trim();
    if (!email) {
      emailError.textContent = "Please enter your email address first so we can send a reset link.";
      emailInput.classList.add("has-error");
      emailInput.focus();
      return;
    }

    try {
      forgotPwBtn.disabled = true;
      forgotPwBtn.textContent = "Sending...";
      await resetPassword(email);
      showAlert("Password reset email sent! Check your inbox for instructions.", "success");
    } catch (err) {
      showAlert(getAuthErrorMessage(err), "error");
    } finally {
      forgotPwBtn.disabled = false;
      forgotPwBtn.textContent = "Forgot password?";
    }
  });

  function showAlert(msg, type = "error") {
    alertBox.textContent = msg;
    alertBox.className = type === "success" ? "alert-box alert-success" : "alert-box alert-error";
    alertBox.style.display = "flex";
  }

  function clearAlert() {
    alertBox.style.display = "none";
    alertBox.textContent = "";
    emailError.textContent = "";
    passwordError.textContent = "";
    emailInput.classList.remove("has-error");
    passwordInput.classList.remove("has-error");
  }

  function setLoading(loading) {
    submitBtn.disabled = loading;
    googleBtn.disabled = loading;
    btnText.style.display = loading ? "none" : "inline";
    btnSpinner.style.display = loading ? "inline-block" : "none";
  }

  // Handle Form Submit
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearAlert();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    let hasError = false;
    if (!email) {
      emailError.textContent = "Please enter your email address.";
      emailInput.classList.add("has-error");
      hasError = true;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      emailError.textContent = "That email doesn't look right. Please check for typos.";
      emailInput.classList.add("has-error");
      hasError = true;
    }

    if (!password) {
      passwordError.textContent = "Please enter your password.";
      passwordInput.classList.add("has-error");
      hasError = true;
    }

    if (hasError) return;

    setLoading(true);
    try {
      await loginWithEmail(email, password);
      navigate("/");
    } catch (err) {
      showAlert(getAuthErrorMessage(err), "error");
      setLoading(false);
    }
  });

  // Handle Google Sign-in
  googleBtn.addEventListener("click", async () => {
    clearAlert();
    setLoading(true);
    try {
      await loginWithGoogle();
      navigate("/");
    } catch (err) {
      showAlert(getAuthErrorMessage(err), "error");
      setLoading(false);
    }
  });

  container.appendChild(page);
  return () => {};
}
