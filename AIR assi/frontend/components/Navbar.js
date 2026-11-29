/**
 * Top Navbar Component
 * Data-first scientific top bar with city search, language switcher (EN/HI/MR),
 * Senior / Large Text mode toggle, feature shortcuts, and user avatar dropdown.
 */

import { logoutUser } from "../lib/firebase.js";
import { searchCities } from "../lib/api.js";
import { t, getLanguage, setLanguage, LANGUAGES } from "../lib/i18n.js";

export function createNavbar({ user, activeCity, onCityChange, onUseLocation, onOpenProfile, onOpenDayPlanner, onOpenSmokeSpotter }) {
  const nav = document.createElement("header");
  nav.className = "top-navbar";

  const initials = user?.displayName
    ? user.displayName.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()
    : (user?.email?.[0] || "U").toUpperCase();

  const currentTheme = document.documentElement.getAttribute("data-theme") || "light";
  const currentLang = getLanguage();

  nav.innerHTML = `
    <div class="navbar-inner">
      <!-- Left: Brand -->
      <a href="/" class="nav-brand" data-link>
        <svg class="nav-logo-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
        </svg>
        <span class="nav-brand-text">${t("app_title")}</span>
      </a>

      <!-- Center: City Search with Autocomplete & Geolocation -->
      <div class="nav-search-wrap">
        <svg class="search-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
        <input
          type="text"
          id="nav-search-city"
          class="nav-search-input"
          placeholder="${t("search_placeholder")}"
          value="${activeCity || user?.city || 'Delhi'}"
          autocomplete="off"
        />
        <button type="button" id="geo-location-btn" class="btn btn-sm btn-outline" style="padding: 6px 10px; font-size: 12px; gap: 4px;" title="Use my current location">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <circle cx="12" cy="12" r="3"></circle>
          </svg>
          <span>${t("locate_me")}</span>
        </button>
        <ul id="nav-city-dropdown" class="autocomplete-dropdown" style="display: none;"></ul>
      </div>

      <!-- Right: Feature Actions, Language, Senior Mode & Avatar -->
      <div class="nav-actions">
        <!-- Feature 1: Day Planner Trigger -->
        <button type="button" id="nav-planner-btn" class="btn btn-outline btn-sm" style="font-size: 12px; padding: 6px 10px;" title="Plan my schedule around clean air windows">
          📅 <span>${t("ask_day_btn")}</span>
        </button>

        <!-- Feature 3: Smoke Spotter Trigger -->
        <button type="button" id="nav-spotter-btn" class="btn btn-outline btn-sm" style="font-size: 12px; padding: 6px 10px;" title="Spot outdoor smoke or garbage burning">
          📷 <span>${t("smoke_spotter_btn")}</span>
        </button>

        <!-- Trilingual Language Select -->
        <select id="nav-lang-select" class="input-field" style="padding: 4px 6px; font-size: 12px; width: auto; background: var(--surface);">
          ${LANGUAGES.map((l) => `<option value="${l.code}" ${l.code === currentLang ? "selected" : ""}>${l.label}</option>`).join("")}
        </select>

        <!-- Senior Mode Toggle -->
        <button type="button" id="nav-senior-btn" class="btn btn-outline btn-sm" style="padding: 6px 8px; font-size: 12px;" title="Toggle Large Text / Senior Accessibility Mode">
          <span>Aa</span>
        </button>

        <!-- Theme Toggle -->
        <button type="button" id="nav-theme-btn" class="btn btn-outline btn-sm" style="padding: 6px 8px;" title="Toggle dark/light theme" aria-label="Toggle theme">
          ${
            currentTheme === "dark"
              ? `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`
              : `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`
          }
        </button>

        <!-- Avatar Menu -->
        <div class="avatar-menu-container">
          <button type="button" id="nav-avatar-btn" class="avatar-btn" aria-haspopup="true" aria-expanded="false">
            <span>${initials}</span>
          </button>
          <div id="nav-avatar-dropdown" class="avatar-dropdown">
            <div class="dropdown-user-info">
              <div class="dropdown-user-name">${user?.displayName || "Researcher"}</div>
              <div class="dropdown-user-email">${user?.email || "user@example.com"}</div>
              <div style="font-size: 11px; color: var(--muted); margin-top: 2px;">City: ${user?.city || "Delhi"}</div>
            </div>
            <button type="button" id="nav-profile-btn" class="dropdown-item">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="3"></circle>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
              </svg>
              <span>${t("profile_settings")}</span>
            </button>
            <button type="button" id="nav-signout-btn" class="dropdown-item danger-item">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                <polyline points="16 17 21 12 16 7"></polyline>
                <line x1="21" y1="12" x2="9" y2="12"></line>
              </svg>
              <span>${t("logout")}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  // Language select handler
  const langSelect = nav.querySelector("#nav-lang-select");
  langSelect.addEventListener("change", () => {
    setLanguage(langSelect.value);
    window.location.reload();
  });

  // Senior mode handler
  const seniorBtn = nav.querySelector("#nav-senior-btn");
  let isSenior = localStorage.getItem("aq_senior_mode") === "true";
  function syncSeniorVisual(active) {
    if (active) {
      document.documentElement.setAttribute("data-senior", "true");
      seniorBtn.classList.remove("btn-outline");
      seniorBtn.classList.add("btn-primary");
      seniorBtn.setAttribute("aria-pressed", "true");
    } else {
      document.documentElement.removeAttribute("data-senior");
      seniorBtn.classList.remove("btn-primary");
      seniorBtn.classList.add("btn-outline");
      seniorBtn.setAttribute("aria-pressed", "false");
    }
  }
  syncSeniorVisual(isSenior);

  seniorBtn.addEventListener("click", () => {
    isSenior = !isSenior;
    localStorage.setItem("aq_senior_mode", String(isSenior));
    syncSeniorVisual(isSenior);
  });

  // Autocomplete
  const input = nav.querySelector("#nav-search-city");
  const dropdown = nav.querySelector("#nav-city-dropdown");
  let debounceTimer = null;

  input.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    const query = input.value.trim();
    if (query.length < 2) {
      dropdown.style.display = "none";
      return;
    }

    debounceTimer = setTimeout(async () => {
      const results = await searchCities(query);
      if (!results.length) {
        dropdown.innerHTML = `<li class="autocomplete-item" style="color: var(--muted); cursor: default;">No locations found</li>`;
        dropdown.style.display = "block";
        return;
      }

      dropdown.innerHTML = results
        .map(
          (item) => `
        <li class="autocomplete-item nav-city-item" data-lat="${item.latitude}" data-lon="${item.longitude}" data-name="${item.name}" data-country="${item.country}">
          <span style="font-weight: 500;">${item.name}</span>
          <span style="font-size: 11px; color: var(--muted);">${[item.admin1, item.country].filter(Boolean).join(", ")}</span>
        </li>
      `
        )
        .join("");
      dropdown.style.display = "block";
    }, 250);
  });

  dropdown.addEventListener("click", (e) => {
    const item = e.target.closest(".nav-city-item");
    if (!item) return;

    const lat = parseFloat(item.dataset.lat);
    const lon = parseFloat(item.dataset.lon);
    const name = item.dataset.name;
    const country = item.dataset.country;

    input.value = name;
    dropdown.style.display = "none";

    if (onCityChange) {
      onCityChange({ name, lat, lon, country });
    }
  });

  // Geolocation button
  const geoBtn = nav.querySelector("#geo-location-btn");
  geoBtn.addEventListener("click", () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }
    geoBtn.disabled = true;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        geoBtn.disabled = false;
        if (onUseLocation) {
          onUseLocation(pos.coords.latitude, pos.coords.longitude);
        }
      },
      (err) => {
        geoBtn.disabled = false;
        alert("Unable to retrieve location. Please check browser permissions.");
      },
      { timeout: 8000 }
    );
  });

  // Feature modals triggers
  nav.querySelector("#nav-planner-btn").addEventListener("click", () => {
    if (onOpenDayPlanner) onOpenDayPlanner();
  });

  nav.querySelector("#nav-spotter-btn").addEventListener("click", () => {
    if (onOpenSmokeSpotter) onOpenSmokeSpotter();
  });

  // Theme toggle
  const themeBtn = nav.querySelector("#nav-theme-btn");
  themeBtn.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("aq_theme", next);
    window.location.reload();
  });

  // Avatar Menu Toggle
  const avatarBtn = nav.querySelector("#nav-avatar-btn");
  const avatarDropdown = nav.querySelector("#nav-avatar-dropdown");

  avatarBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    avatarDropdown.classList.toggle("open");
  });

  nav.querySelector("#nav-profile-btn").addEventListener("click", () => {
    avatarDropdown.classList.remove("open");
    if (onOpenProfile) onOpenProfile();
  });

  document.addEventListener("click", (e) => {
    if (!nav.contains(e.target)) {
      dropdown.style.display = "none";
      avatarDropdown.classList.remove("open");
    }
  });

  // Logout
  nav.querySelector("#nav-signout-btn").addEventListener("click", async () => {
    await logoutUser();
  });

  return nav;
}
