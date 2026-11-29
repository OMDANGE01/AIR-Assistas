/**
 * Registration Page (/register)
 * Matches Sign In design language, split layout, and tokens.
 * Features: City autocomplete, real-time password strength meter, Terms checkbox, Google Sign-in.
 */

import { registerWithEmail, loginWithGoogle, getAuthErrorMessage } from "../lib/firebase.js";
import { searchCities } from "../lib/api.js";

export function renderRegisterPage(container, { navigate }) {
  const page = document.createElement("div");
  page.className = "auth-container";

  page.innerHTML = `
    <div class="auth-split-card">
      <!-- Left: Scientific Brand Panel -->
      <aside class="auth-brand-panel">
        <div class="brand-header-group">
          <div class="brand-badge">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
            <span>Atmospheric Network</span>
          </div>
          <h1 class="brand-title">Air Quality Assistant</h1>
          <p class="brand-tagline">Create your household monitoring station to receive immediate alerts and scientific health guidance.</p>
        </div>

        <!-- Ambient Monitoring Info -->
        <div class="brand-preview-card">
          <div class="preview-card-header">
            <span class="preview-station-tag">
              <span class="preview-pulse-dot"></span>
              <span>Baseline Calibration</span>
            </span>
            <span style="font-size: 11px; color: var(--muted);">WHO Benchmark</span>
          </div>
          <p style="font-size: 13px; color: var(--ink-secondary); line-height: 1.5; margin: 0;">
            Real-time calculations for PM2.5 (15 µg/m³ limit) and PM10 (45 µg/m³ limit). Stay ahead of temperature inversions and smoke plumes.
          </p>
        </div>

        <ul class="brand-value-list">
          <li class="brand-value-item">
            <div class="brand-value-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
            </div>
            <div>
              <strong style="display:block; color: var(--ink);">Default Location Benchmarking</strong>
              <span style="font-size: 13px; color: var(--muted);">Your chosen city is loaded immediately on sign in without manual search.</span>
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
              <strong style="display:block; color: var(--ink);">Personalized Family Defense</strong>
              <span style="font-size: 13px; color: var(--muted);">Calibrated actions for asthma patients, children, and active commuters.</span>
            </div>
          </li>
        </ul>

        <div style="font-size: 11px; color: var(--muted);">
          <span>CPCB Scale &bull; Zero Hallucination Environmental Data</span>
        </div>
      </aside>

      <!-- Right: Register Form -->
      <main class="auth-form-panel">
        <div class="auth-form-header">
          <h2 class="auth-form-title">Create your account</h2>
          <p class="auth-form-subtitle">Register to monitor atmospheric pollution in your area.</p>
        </div>

        <div id="auth-alert" class="alert-box alert-error" role="alert" aria-live="polite" style="display: none;"></div>

        <form id="register-form" class="form-stack" novalidate>
          <!-- Full Name -->
          <div class="form-group">
            <label for="reg-name">
              <span>Full name</span>
            </label>
            <div class="input-container">
              <input
                type="text"
                id="reg-name"
                class="input-field"
                placeholder="Dr. Maya Patel"
                autocomplete="name"
                required
              />
            </div>
            <span class="field-error-msg" id="name-error" aria-live="polite"></span>
          </div>

          <!-- Email -->
          <div class="form-group">
            <label for="reg-email">
              <span>Email address</span>
            </label>
            <div class="input-container">
              <input
                type="email"
                id="reg-email"
                class="input-field"
                placeholder="name@example.com"
                autocomplete="email"
                required
              />
            </div>
            <span class="field-error-msg" id="email-error" aria-live="polite"></span>
          </div>

          <!-- City Autocomplete -->
          <div class="form-group" style="position: relative;">
            <label for="reg-city">
              <span>City (Default AQI location)</span>
            </label>
            <div class="input-container">
              <input
                type="text"
                id="reg-city"
                class="input-field"
                placeholder="Search city (e.g. Delhi, London, Mumbai)..."
                autocomplete="off"
                required
              />
            </div>
            <ul id="reg-city-dropdown" class="autocomplete-dropdown" style="display: none;"></ul>
            <span class="field-error-msg" id="city-error" aria-live="polite"></span>
          </div>

          <!-- Password -->
          <div class="form-group">
            <label for="reg-password">
              <span>Password</span>
            </label>
            <div class="input-container">
              <input
                type="password"
                id="reg-password"
                class="input-field with-toggle"
                placeholder="At least 8 characters"
                autocomplete="new-password"
                required
              />
              <button type="button" class="toggle-pw-btn" id="reg-pw-toggle" aria-label="Toggle password visibility">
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

            <!-- Password Strength Meter -->
            <div class="pw-strength-bar">
              <div id="pw-seg-1" class="strength-segment"></div>
              <div id="pw-seg-2" class="strength-segment"></div>
              <div id="pw-seg-3" class="strength-segment"></div>
            </div>

            <ul class="pw-rules-list">
              <li id="rule-length" class="pw-rule-chip">&bull; Min 8 chars</li>
              <li id="rule-letter" class="pw-rule-chip">&bull; 1 letter</li>
              <li id="rule-number" class="pw-rule-chip">&bull; 1 number</li>
            </ul>

            <span class="field-error-msg" id="password-error" aria-live="polite"></span>
          </div>

          <!-- Confirm Password -->
          <div class="form-group">
            <label for="reg-confirm-password">
              <span>Confirm password</span>
            </label>
            <div class="input-container">
              <input
                type="password"
                id="reg-confirm-password"
                class="input-field"
                placeholder="Re-enter password"
                autocomplete="new-password"
                required
              />
            </div>
            <span class="field-error-msg" id="confirm-password-error" aria-live="polite"></span>
          </div>

          <!-- Terms Checkbox -->
          <div class="form-row-utility">
            <label class="checkbox-label">
              <input type="checkbox" id="reg-terms" required />
              <span>I agree to the <a href="#" class="text-link" onclick="event.preventDefault()">Terms & Privacy Policy</a></span>
            </label>
          </div>
          <span class="field-error-msg" id="terms-error" aria-live="polite"></span>

          <!-- Submit Button -->
          <button type="submit" id="create-account-btn" class="btn btn-primary btn-block">
            <span class="btn-text">Create account</span>
            <span class="btn-spinner" style="display: none;"></span>
          </button>

          <!-- Divider -->
          <div class="auth-divider">
            <span>or</span>
          </div>

          <!-- Google Button -->
          <button type="button" id="reg-google-btn" class="btn btn-outline btn-block google-btn">
            <svg class="google-icon" width="18" height="18" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"/>
              <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"/>
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
            </svg>
            <span>Continue with Google</span>
          </button>
        </form>

        <div class="auth-footer-line">
          <span>Already have an account?</span>
          <a href="/login" data-link>Sign in</a>
        </div>
      </main>
    </div>
  `;

  // Form interactive elements
  const form = page.querySelector("#register-form");
  const nameInput = page.querySelector("#reg-name");
  const emailInput = page.querySelector("#reg-email");
  const cityInput = page.querySelector("#reg-city");
  const cityDropdown = page.querySelector("#reg-city-dropdown");
  const passwordInput = page.querySelector("#reg-password");
  const confirmPasswordInput = page.querySelector("#reg-confirm-password");
  const termsCheckbox = page.querySelector("#reg-terms");

  const nameError = page.querySelector("#name-error");
  const emailError = page.querySelector("#email-error");
  const cityError = page.querySelector("#city-error");
  const passwordError = page.querySelector("#password-error");
  const confirmPasswordError = page.querySelector("#confirm-password-error");
  const termsError = page.querySelector("#terms-error");
  const alertBox = page.querySelector("#auth-alert");

  const submitBtn = page.querySelector("#create-account-btn");
  const btnText = submitBtn.querySelector(".btn-text");
  const btnSpinner = submitBtn.querySelector(".btn-spinner");
  const googleBtn = page.querySelector("#reg-google-btn");

  const seg1 = page.querySelector("#pw-seg-1");
  const seg2 = page.querySelector("#pw-seg-2");
  const seg3 = page.querySelector("#pw-seg-3");
  const ruleLength = page.querySelector("#rule-length");
  const ruleLetter = page.querySelector("#rule-letter");
  const ruleNumber = page.querySelector("#rule-number");

  // Show/Hide password toggle
  const togglePwBtn = page.querySelector("#reg-pw-toggle");
  const eyeOpen = togglePwBtn.querySelector(".eye-open");
  const eyeClosed = togglePwBtn.querySelector(".eye-closed");
  togglePwBtn.addEventListener("click", () => {
    const isPassword = passwordInput.type === "password";
    passwordInput.type = isPassword ? "text" : "password";
    eyeOpen.style.display = isPassword ? "none" : "block";
    eyeClosed.style.display = isPassword ? "block" : "none";
  });

  // City Autocomplete in Register Form
  let cityTimer = null;
  cityInput.addEventListener("input", () => {
    clearTimeout(cityTimer);
    const query = cityInput.value.trim();
    if (query.length < 2) {
      cityDropdown.style.display = "none";
      return;
    }

    cityTimer = setTimeout(async () => {
      const results = await searchCities(query);
      if (!results.length) {
        cityDropdown.innerHTML = `<li class="autocomplete-item" style="color: var(--muted); cursor: default;">No locations found</li>`;
        cityDropdown.style.display = "block";
        return;
      }
      cityDropdown.innerHTML = results
        .map(
          (c) => `
        <li class="autocomplete-item reg-city-item" data-name="${c.name}">
          <span>${c.name}</span>
          <span style="font-size: 11px; color: var(--muted);">${[c.admin1, c.country].filter(Boolean).join(", ")}</span>
        </li>
      `
        )
        .join("");
      cityDropdown.style.display = "block";
    }, 250);
  });

  cityDropdown.addEventListener("click", (e) => {
    const item = e.target.closest(".reg-city-item");
    if (!item) return;
    cityInput.value = item.dataset.name;
    cityDropdown.style.display = "none";
  });

  document.addEventListener("click", (e) => {
    if (!cityInput.contains(e.target) && !cityDropdown.contains(e.target)) {
      cityDropdown.style.display = "none";
    }
  });

  // Password Strength Meter
  passwordInput.addEventListener("input", () => {
    const val = passwordInput.value;
    const hasLength = val.length >= 8;
    const hasLetter = /[a-zA-Z]/.test(val);
    const hasNumber = /[0-9]/.test(val);

    ruleLength.className = `pw-rule-chip ${hasLength ? "valid" : ""}`;
    ruleLetter.className = `pw-rule-chip ${hasLetter ? "valid" : ""}`;
    ruleNumber.className = `pw-rule-chip ${hasNumber ? "valid" : ""}`;

    let score = 0;
    if (hasLength) score++;
    if (hasLetter) score++;
    if (hasNumber) score++;

    // Reset segments
    seg1.className = "strength-segment";
    seg2.className = "strength-segment";
    seg3.className = "strength-segment";

    if (score === 1) {
      seg1.classList.add("active-weak");
    } else if (score === 2) {
      seg1.classList.add("active-fair");
      seg2.classList.add("active-fair");
    } else if (score >= 3) {
      seg1.classList.add("active-strong");
      seg2.classList.add("active-strong");
      seg3.classList.add("active-strong");
    }
  });

  function clearAlerts() {
    alertBox.style.display = "none";
    nameError.textContent = "";
    emailError.textContent = "";
    cityError.textContent = "";
    passwordError.textContent = "";
    confirmPasswordError.textContent = "";
    termsError.textContent = "";
    [nameInput, emailInput, cityInput, passwordInput, confirmPasswordInput].forEach((el) => el.classList.remove("has-error"));
  }

  function showAlert(msg) {
    alertBox.textContent = msg;
    alertBox.style.display = "flex";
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
    clearAlerts();

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const city = cityInput.value.trim() || "Delhi";
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;
    const agreeTerms = termsCheckbox.checked;

    let hasError = false;

    if (!name) {
      nameError.textContent = "Please provide your full name.";
      nameInput.classList.add("has-error");
      hasError = true;
    }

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
      passwordError.textContent = "Please specify a password.";
      passwordInput.classList.add("has-error");
      hasError = true;
    } else if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
      passwordError.textContent = "Password must be at least 8 characters and contain both letters and numbers.";
      passwordInput.classList.add("has-error");
      hasError = true;
    }

    if (password !== confirmPassword) {
      confirmPasswordError.textContent = "Passwords do not match.";
      confirmPasswordInput.classList.add("has-error");
      hasError = true;
    }

    if (!agreeTerms) {
      termsError.textContent = "You must agree to the Terms & Privacy Policy to continue.";
      hasError = true;
    }

    if (hasError) return;

    setLoading(true);
    try {
      await registerWithEmail(email, password, name, city);
      navigate("/");
    } catch (err) {
      showAlert(getAuthErrorMessage(err));
      setLoading(false);
    }
  });

  // Google sign up
  googleBtn.addEventListener("click", async () => {
    clearAlerts();
    setLoading(true);
    try {
      await loginWithGoogle();
      navigate("/");
    } catch (err) {
      showAlert(getAuthErrorMessage(err));
      setLoading(false);
    }
  });

  container.appendChild(page);
  return () => {};
}
