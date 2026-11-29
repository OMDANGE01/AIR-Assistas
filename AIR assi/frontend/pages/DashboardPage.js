/**
 * Protected Dashboard Page (/)
 * Assembles live Open-Meteo atmospheric readings, Google Gemini GenAI daily plans,
 * indoor hacks, sustainable alternatives, weekly impact dashboard, and multimodal modals.
 */

import { createNavbar } from "../components/Navbar.js";
import { createAqiHero } from "../components/AqiHero.js";
import { createPollutants } from "../components/Pollutants.js";
import { createTrendChart } from "../components/TrendChart.js";
import { createDailyRoutine } from "../components/DailyRoutine.js";
import { createIndoorHacks } from "../components/IndoorHacks.js";
import { createSustainableAlternatives } from "../components/SustainableAlternatives.js";
import { createImpactDashboard } from "../components/ImpactDashboard.js";
import { createAiAssistant } from "../components/AiAssistant.js";
import { createProfileModal } from "../components/ProfileModal.js";
import { createDayPlannerModal } from "../components/DayPlannerModal.js";
import { createSmokeSpotterModal } from "../components/SmokeSpotterModal.js";
import { fetchAirQuality, searchCities, reverseGeocode, fetchGenAiPlan } from "../lib/api.js";
import { getUserProfile, getCurrentUser } from "../lib/firebase.js";
import { getLanguage } from "../lib/i18n.js";

export function renderDashboardPage(container, { user, navigate }) {
  const page = document.createElement("div");
  page.className = "dashboard-page";

  const CITY_COORDS = {
    delhi: { name: "Delhi", lat: 28.6139, lon: 77.209, country: "India" },
    mumbai: { name: "Mumbai", lat: 19.076, lon: 72.8777, country: "India" },
    bengaluru: { name: "Bengaluru", lat: 12.9716, lon: 77.5946, country: "India" },
    kolkata: { name: "Kolkata", lat: 22.5726, lon: 88.3639, country: "India" },
    london: { name: "London", lat: 51.5074, lon: -0.1278, country: "United Kingdom" },
    newyork: { name: "New York", lat: 40.7128, lon: -74.006, country: "United States" }
  };

  // State (scoped per user uid so switching accounts keeps preferences isolated)
  const profileStorageKey = `aq_user_profile_${user?.uid || "guest"}`;
  let currentProfile = {
    city: user?.city || "Delhi",
    has_kids: false,
    has_elderly: false,
    has_asthma: false,
    has_pregnant: false,
    commute_mode: "metro",
    commute_km: 10,
    work_type: "indoor",
    home_type: "apartment",
    has_purifier: false,
    has_chimney: true,
    has_ac: false,
    cooking_fuel: "lpg",
    budget_tier: "free",
    language: getLanguage()
  };

  try {
    const saved = localStorage.getItem(profileStorageKey);
    if (saved) currentProfile = { ...currentProfile, ...JSON.parse(saved) };
  } catch (e) {}
  // Always honor active UI language switcher over stale saved language
  currentProfile.language = getLanguage();

  let currentCity = currentProfile.city || user?.city || "Delhi";
  let currentCountry = "";
  let currentCoords = CITY_COORDS[currentCity.toLowerCase()] || null;
  let airData = null;
  let genAiPlan = null;

  // Active Modals State
  let isAssistantOpen = false;
  let isProfileOpen = false;
  let isDayPlannerOpen = false;
  let isSmokeSpotterOpen = false;

  page.innerHTML = `
    <!-- Top Navbar Placeholder -->
    <div id="navbar-mount"></div>

    <!-- Smog Alert Banner (shown when AQI > 200) -->
    <div id="smog-alert-banner" style="display: none; background: #FFF5F5; border-bottom: 2px solid #D64545; color: #742A2A; font-size: 12px; padding: 10px 16px; text-align: center; font-weight: 500;">
      ⚠️ <strong>Health Alert:</strong> Elevated winter smog levels in ${currentCity}. Sensitive groups (children, seniors, asthma) should avoid outdoor workouts.
    </div>

    <!-- Offline Banner -->
    <div id="offline-banner" class="offline-banner" style="display: none;">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="1" y1="1" x2="23" y2="23"></line>
        <path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"></path>
        <path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"></path>
      </svg>
      <span>Internet connection lost. Displaying cached atmospheric readings.</span>
    </div>

    <!-- Main Content Area -->
    <main class="dashboard-main-content">
      <div id="dashboard-grid" class="dashboard-grid"></div>
    </main>

    <!-- Modals Mount Point -->
    <div id="modals-mount"></div>
  `;

  function renderNav() {
    const mount = page.querySelector("#navbar-mount");
    if (!mount) return;
    mount.innerHTML = "";
    mount.appendChild(
      createNavbar({
        user,
        activeCity: currentCity,
        onCityChange: async ({ name, lat, lon, country }) => {
          currentCity = name;
          currentCountry = country || "";
          currentCoords = { lat, lon };
          currentProfile.city = name;
          await loadData();
        },
        onUseLocation: async (lat, lon) => {
          currentCoords = { lat, lon };
          const geo = await reverseGeocode(lat, lon);
          currentCity = geo.name || "My Location";
          currentCountry = geo.country || "";
          currentProfile.city = currentCity;
          renderNav();
          await loadData();
        },
        onOpenProfile: () => {
          isProfileOpen = true;
          renderModals();
        },
        onOpenDayPlanner: () => {
          isDayPlannerOpen = true;
          renderModals();
        },
        onOpenSmokeSpotter: () => {
          isSmokeSpotterOpen = true;
          renderModals();
        }
      })
    );
  }

  function renderSkeletons() {
    const grid = page.querySelector("#dashboard-grid");
    if (!grid) return;

    grid.innerHTML = `
      <div class="main-column">
        <div class="skeleton" style="height: 240px; border-radius: var(--radius-md);"></div>
        <div class="skeleton" style="height: 380px; border-radius: var(--radius-md);"></div>
        <div class="skeleton" style="height: 320px; border-radius: var(--radius-md);"></div>
        <div class="skeleton" style="height: 300px; border-radius: var(--radius-md);"></div>
      </div>
      <div class="side-column">
        <div class="skeleton" style="height: 320px; border-radius: var(--radius-md);"></div>
        <div class="skeleton" style="height: 360px; border-radius: var(--radius-md);"></div>
        <div class="skeleton" style="height: 280px; border-radius: var(--radius-md);"></div>
      </div>
    `;
  }

  function renderViews() {
    const grid = page.querySelector("#dashboard-grid");
    if (!grid || !airData) return;

    grid.innerHTML = "";

    // Smog Alert Banner check (updated dynamically with active city)
    const smogBanner = page.querySelector("#smog-alert-banner");
    if (smogBanner) {
      if (airData.aqi > 200) {
        smogBanner.textContent = "";
        const icon = document.createTextNode("⚠️ ");
        const strong = document.createElement("strong");
        strong.textContent = "Health Alert:";
        const msg = document.createTextNode(` Elevated winter smog levels in ${currentCity}. Sensitive groups (children, seniors, asthma) should avoid outdoor workouts.`);
        smogBanner.append(icon, strong, msg);
        smogBanner.style.display = "block";
      } else {
        smogBanner.style.display = "none";
      }
    }

    // MAIN COLUMN (Data & Plan)
    const mainCol = document.createElement("div");
    mainCol.className = "main-column";

    // 1. AQI Hero Card
    mainCol.appendChild(
      createAqiHero({
        aqi: airData.aqi,
        level: airData.level,
        color: airData.color,
        description: airData.description,
        city: currentCity,
        country: currentCountry,
        updatedAt: airData.updatedAt,
        currentPm25: airData.currentPm25,
        onRefresh: () => loadData()
      })
    );

    // 2. Personalized Low-Emission Daily Routine (Criterion C)
    mainCol.appendChild(
      createDailyRoutine({
        routine: genAiPlan?.daily_routine,
        bestWindow: airData.best_window,
        familyNotes: genAiPlan?.family_notes,
        onActionLogged: () => {
          // Re-render impact dashboard when user marks action done
          const impactMount = page.querySelector(".impact-dashboard-card");
          if (impactMount) {
            const newImpact = createImpactDashboard();
            impactMount.replaceWith(newImpact);
          }
        }
      })
    );

    // 3. Trend Projection Line/Area Chart
    mainCol.appendChild(
      createTrendChart({
        trend24h: airData.trend24h,
        forecast7d: airData.forecast7d
      })
    );

    // 4. Indoor Air Quality Hacks (Criterion D)
    mainCol.appendChild(
      createIndoorHacks({
        hacks: genAiPlan?.indoor_hacks
      })
    );

    // SIDE COLUMN (Impact, Alternatives, Community, Chat)
    const sideCol = document.createElement("div");
    sideCol.className = "side-column";

    // 5. Impact Dashboard ("Your Choices This Week" - Criterion F)
    sideCol.appendChild(createImpactDashboard());

    // 6. Sustainable Alternatives & Community RWA Challenge (Criterion E & H)
    sideCol.appendChild(
      createSustainableAlternatives({
        alternatives: genAiPlan?.sustainable_alternatives,
        communityActions: genAiPlan?.community_actions,
        city: currentCity,
        aqi: airData.aqi
      })
    );

    // 7. Compact Pollutants Breakdown
    sideCol.appendChild(
      createPollutants({
        pollutants: airData.pollutants
      })
    );

    // 8. AI Assistant Drawer Launcher Card
    const launcher = document.createElement("button");
    launcher.type = "button";
    launcher.className = "assistant-launcher-btn";
    launcher.innerHTML = `
      <div class="launcher-info">
        <div class="launcher-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2 2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"></path>
            <rect x="4" y="8" width="16" height="12" rx="2"></rect>
          </svg>
        </div>
        <div class="launcher-text" style="text-align: left;">
          <h4>Consult Air Science Assistant</h4>
          <p>Instant answers on masks, purifiers, and outdoor workouts</p>
        </div>
      </div>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--primary);">
        <polyline points="9 18 15 12 9 6"></polyline>
      </svg>
    `;
    launcher.addEventListener("click", () => {
      isAssistantOpen = true;
      renderModals();
    });
    sideCol.appendChild(launcher);

    grid.appendChild(mainCol);
    grid.appendChild(sideCol);
  }

  function renderModals() {
    const mount = page.querySelector("#modals-mount");
    if (!mount) return;
    mount.innerHTML = "";

    if (isAssistantOpen) {
      const drawer = createAiAssistant({
        city: currentCity,
        aqi: airData?.aqi || 120,
        pollutants: airData?.pollutants || [],
        onClose: () => {
          isAssistantOpen = false;
          renderModals();
        }
      });
      mount.appendChild(drawer);
    }

    if (isProfileOpen) {
      const modal = createProfileModal({
        profile: currentProfile,
        onSave: async (updated) => {
          currentProfile = updated;
          isProfileOpen = false;
          renderModals();
          await loadData();
        },
        onClose: () => {
          isProfileOpen = false;
          renderModals();
        }
      });
      mount.appendChild(modal);
    }

    if (isDayPlannerOpen) {
      const modal = createDayPlannerModal({
        profile: currentProfile,
        airData: airData || { aqi: 150, best_window: "1:00 PM - 3:30 PM" },
        onClose: () => {
          isDayPlannerOpen = false;
          renderModals();
        }
      });
      mount.appendChild(modal);
    }

    if (isSmokeSpotterOpen) {
      const modal = createSmokeSpotterModal({
        onClose: () => {
          isSmokeSpotterOpen = false;
          renderModals();
        }
      });
      mount.appendChild(modal);
    }
  }

  async function loadData() {
    renderSkeletons();

    try {
      if (!currentCoords || !currentCoords.lat) {
        const found = await searchCities(currentCity);
        if (found.length) {
          currentCoords = { lat: found[0].latitude, lon: found[0].longitude };
          currentCountry = found[0].country || "";
        } else {
          currentCoords = { lat: 28.6139, lon: 77.209 };
        }
      }

      // 1. Fetch live Open-Meteo telemetry
      airData = await fetchAirQuality(currentCoords.lat, currentCoords.lon);

      // 2. Fetch Gemini GenAI Plan
      genAiPlan = await fetchGenAiPlan(currentProfile, airData);

      renderViews();
      renderModals();
    } catch (err) {
      console.error("Dashboard error:", err);
      const grid = page.querySelector("#dashboard-grid");
      if (grid) {
        grid.innerHTML = `
          <div class="instrument-card" style="grid-column: 1 / -1; padding: var(--space-8); text-align: center;">
            <h3 style="color: var(--error);">Atmospheric Telemetry Error</h3>
            <p style="color: var(--muted); margin: 8px 0 16px 0;">${err.message || 'Unable to connect to air quality server.'}</p>
            <button type="button" id="dash-retry" class="btn btn-primary" style="margin: 0 auto;">Retry</button>
          </div>
        `;
        grid.querySelector("#dash-retry")?.addEventListener("click", () => loadData());
      }
    }
  }

  // Offline handler
  const offlineBanner = page.querySelector("#offline-banner");
  function handleNetwork() {
    if (!navigator.onLine) {
      offlineBanner.style.display = "flex";
    } else {
      offlineBanner.style.display = "none";
    }
  }
  window.addEventListener("online", handleNetwork);
  window.addEventListener("offline", handleNetwork);
  handleNetwork();

  renderNav();
  loadData();
  container.appendChild(page);

  return () => {
    window.removeEventListener("online", handleNetwork);
    window.removeEventListener("offline", handleNetwork);
  };
}
