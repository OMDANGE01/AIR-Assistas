/**
 * Profile & Lifestyle Modal Component
 * Manages detailed household parameters, commute, home appliances, budget tier, and GDPR data erasure.
 * Stored in Firestore users/{uid} and triggers immediate GenAI plan re-calculation.
 */

import { saveUserProfile, getCurrentUser } from "../lib/firebase.js";
import { deleteUserData } from "../lib/api.js";
import { t, getLanguage, setLanguage, LANGUAGES } from "../lib/i18n.js";

export function createProfileModal({ profile, onSave, onClose }) {
  const backdrop = document.createElement("div");
  backdrop.className = "drawer-backdrop open";

  const panel = document.createElement("div");
  panel.className = "drawer-panel profile-panel";
  panel.style.maxWidth = "520px";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Profile and Lifestyle Configuration");

  const current = {
    has_kids: profile?.has_kids ?? false,
    has_elderly: profile?.has_elderly ?? false,
    has_pregnant: profile?.has_pregnant ?? false,
    has_asthma: profile?.has_asthma ?? false,
    commute_mode: profile?.commute_mode || "metro",
    commute_km: profile?.commute_km != null ? profile.commute_km : 10,
    work_type: profile?.work_type || "indoor",
    home_type: profile?.home_type || "apartment",
    has_purifier: profile?.has_purifier ?? false,
    has_chimney: profile?.has_chimney ?? true,
    has_ac: profile?.has_ac ?? false,
    cooking_fuel: profile?.cooking_fuel || "lpg",
    budget_tier: profile?.budget_tier || "free",
    language: profile?.language || getLanguage() || "en"
  };

  panel.innerHTML = `
    <div class="drawer-header">
      <div class="drawer-title-row">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--primary);">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
          <circle cx="12" cy="7" r="4"></circle>
        </svg>
        <h3 style="font-size: var(--text-base); font-weight: 600; margin: 0;">${t("profile_settings")}</h3>
      </div>
      <button type="button" id="close-profile-btn" class="btn btn-outline btn-sm" style="padding: 4px 8px;" aria-label="Close settings">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    </div>

    <div class="drawer-messages-area" style="padding: var(--space-4); display: flex; flex-direction: column; gap: var(--space-5);">
      <!-- SECTION 1: Household Members & Vulnerabilities -->
      <div class="profile-section">
        <h4 style="font-size: var(--text-sm); color: var(--ink); margin-bottom: var(--space-2); display: flex; align-items: center; gap: 6px;">
          <span>1. Household Health & Family</span>
        </h4>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-2);">
          <label class="checkbox-label" style="background: var(--surface-sub); padding: 8px 10px; border-radius: var(--radius-sm);">
            <input type="checkbox" id="prof-kids" ${current.has_kids ? "checked" : ""}>
            <span>Children (<12 yrs)</span>
          </label>
          <label class="checkbox-label" style="background: var(--surface-sub); padding: 8px 10px; border-radius: var(--radius-sm);">
            <input type="checkbox" id="prof-elderly" ${current.has_elderly ? "checked" : ""}>
            <span>Seniors (65+ yrs)</span>
          </label>
          <label class="checkbox-label" style="background: var(--surface-sub); padding: 8px 10px; border-radius: var(--radius-sm);">
            <input type="checkbox" id="prof-asthma" ${current.has_asthma ? "checked" : ""}>
            <span>Asthma / Respiratory</span>
          </label>
          <label class="checkbox-label" style="background: var(--surface-sub); padding: 8px 10px; border-radius: var(--radius-sm);">
            <input type="checkbox" id="prof-pregnant" ${current.has_pregnant ? "checked" : ""}>
            <span>Expectant Mother</span>
          </label>
        </div>
      </div>

      <!-- SECTION 2: Daily Mobility & Commute -->
      <div class="profile-section">
        <h4 style="font-size: var(--text-sm); color: var(--ink); margin-bottom: var(--space-2);">
          2. Daily Mobility & Workplace
        </h4>
        <div style="display: flex; flex-direction: column; gap: var(--space-3);">
          <div class="form-group">
            <label style="font-size: 12px; color: var(--muted);">Primary Commute Mode</label>
            <select id="prof-commute" class="input-field" style="padding: 8px 10px;">
              <option value="metro" ${current.commute_mode === "metro" ? "selected" : ""}>Metro / Electric Train (Lowest emission)</option>
              <option value="bus" ${current.commute_mode === "bus" ? "selected" : ""}>Public Bus Transit</option>
              <option value="two_wheeler" ${current.commute_mode === "two_wheeler" ? "selected" : ""}>Two-Wheeler (Motorcycle/Scooter)</option>
              <option value="car" ${current.commute_mode === "car" ? "selected" : ""}>Personal Car (Petrol/Diesel)</option>
              <option value="walk" ${current.commute_mode === "walk" ? "selected" : ""}>Walking / Cycling</option>
            </select>
          </div>

          <div class="form-group">
            <div style="display: flex; justify-content: space-between; font-size: 12px;">
              <span style="color: var(--muted);">One-Way Commute Distance:</span>
              <strong id="km-val" class="tabular-nums" style="color: var(--primary);">${current.commute_km} km</strong>
            </div>
            <input type="range" id="prof-km" min="1" max="40" step="1" value="${current.commute_km}" style="width: 100%; accent-color: var(--primary);">
          </div>

          <div class="form-group">
            <label style="font-size: 12px; color: var(--muted);">Workplace Environment</label>
            <div style="display: flex; gap: var(--space-2);">
              <label class="checkbox-label" style="flex: 1; background: var(--surface-sub); padding: 8px; border-radius: var(--radius-sm); font-size: 12px;">
                <input type="radio" name="work_type" value="indoor" ${current.work_type === "indoor" ? "checked" : ""}>
                <span>Indoor Office</span>
              </label>
              <label class="checkbox-label" style="flex: 1; background: var(--surface-sub); padding: 8px; border-radius: var(--radius-sm); font-size: 12px;">
                <input type="radio" name="work_type" value="wfh" ${current.work_type === "wfh" ? "checked" : ""}>
                <span>Work from Home</span>
              </label>
              <label class="checkbox-label" style="flex: 1; background: var(--surface-sub); padding: 8px; border-radius: var(--radius-sm); font-size: 12px;">
                <input type="radio" name="work_type" value="outdoor" ${current.work_type === "outdoor" ? "checked" : ""}>
                <span>Outdoor / Field</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      <!-- SECTION 3: Home Infrastructure & Budget Tier -->
      <div class="profile-section">
        <h4 style="font-size: var(--text-sm); color: var(--ink); margin-bottom: var(--space-2);">
          3. Home Setup & Budget Preference
        </h4>
        <div style="display: flex; flex-direction: column; gap: var(--space-3);">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-2);">
            <label class="checkbox-label" style="background: var(--surface-sub); padding: 8px 10px; border-radius: var(--radius-sm);">
              <input type="checkbox" id="prof-purifier" ${current.has_purifier ? "checked" : ""}>
              <span>Owns Air Purifier</span>
            </label>
            <label class="checkbox-label" style="background: var(--surface-sub); padding: 8px 10px; border-radius: var(--radius-sm);">
              <input type="checkbox" id="prof-chimney" ${current.has_chimney ? "checked" : ""}>
              <span>Kitchen Chimney</span>
            </label>
          </div>

          <div class="form-group">
            <label style="font-size: 12px; color: var(--muted);">Cooking Fuel</label>
            <select id="prof-fuel" class="input-field" style="padding: 8px 10px;">
              <option value="lpg" ${current.cooking_fuel === "lpg" ? "selected" : ""}>LPG Cylinder / Piped Gas</option>
              <option value="induction" ${current.cooking_fuel === "induction" ? "selected" : ""}>Electric Induction Stove</option>
              <option value="biomass" ${current.cooking_fuel === "biomass" ? "selected" : ""}>Wood / Dung Chulha (High Smoke)</option>
            </select>
          </div>

          <div class="form-group">
            <label style="font-size: 12px; color: var(--muted);">Intervention Budget Tier</label>
            <select id="prof-budget" class="input-field" style="padding: 8px 10px;">
              <option value="free" ${current.budget_tier === "free" ? "selected" : ""}>Zero-Cost Hacks (Ventilation, wet mopping, cloth sealing)</option>
              <option value="low_cost" ${current.budget_tier === "low_cost" ? "selected" : ""}>Low Cost (DIY Box fan, N95 masks, door sweeps)</option>
              <option value="premium" ${current.budget_tier === "premium" ? "selected" : ""}>Equipment (True HEPA purifiers, smart monitors)</option>
            </select>
          </div>
        </div>
      </div>

      <!-- SECTION 4: Data Privacy & Erasure -->
      <div style="padding-top: var(--space-2); border-top: 1px solid var(--border-subtle); display: flex; justify-content: space-between; align-items: center;">
        <button type="button" id="delete-data-btn" class="text-link" style="color: var(--error); font-size: 12px; background: none; border: none; padding: 0;">
          ${t("delete_my_data")}
        </button>
        <span style="font-size: 11px; color: var(--muted);">Stored securely under users/{uid}</span>
      </div>
    </div>

    <!-- Footer Save Button -->
    <div style="padding: var(--space-3) var(--space-4); border-top: 1px solid var(--border); background: var(--surface);">
      <button type="button" id="save-profile-btn" class="btn btn-primary btn-block">
        <span>Save & Re-generate AI Plan</span>
      </button>
    </div>
  `;

  backdrop.appendChild(panel);

  // Bind slider
  const kmSlider = panel.querySelector("#prof-km");
  const kmVal = panel.querySelector("#km-val");
  kmSlider.addEventListener("input", () => {
    kmVal.textContent = `${kmSlider.value} km`;
  });

  // Save handler
  panel.querySelector("#save-profile-btn").addEventListener("click", async () => {
    const workTypeEl = panel.querySelector("input[name='work_type']:checked");
    const updated = {
      ...profile,
      has_kids: panel.querySelector("#prof-kids").checked,
      has_elderly: panel.querySelector("#prof-elderly").checked,
      has_asthma: panel.querySelector("#prof-asthma").checked,
      has_pregnant: panel.querySelector("#prof-pregnant").checked,
      commute_mode: panel.querySelector("#prof-commute").value,
      commute_km: parseFloat(kmSlider.value),
      work_type: workTypeEl ? workTypeEl.value : "indoor",
      has_purifier: panel.querySelector("#prof-purifier").checked,
      has_chimney: panel.querySelector("#prof-chimney").checked,
      cooking_fuel: panel.querySelector("#prof-fuel").value,
      budget_tier: panel.querySelector("#prof-budget").value
    };

    const user = getCurrentUser();
    if (user?.uid) {
      await saveUserProfile(user.uid, updated);
    }
    const profileKey = `aq_user_profile_${user?.uid || "guest"}`;
    localStorage.setItem(profileKey, JSON.stringify(updated));

    document.removeEventListener("keydown", onKeyDown);
    backdrop.classList.remove("open");
    if (onSave) onSave(updated);
    if (onClose) onClose();
  });

  // Delete Data Handler
  panel.querySelector("#delete-data-btn").addEventListener("click", async () => {
    if (confirm("Are you sure you want to delete your stored profile and session data? This cannot be undone.")) {
      await deleteUserData();
      const user = getCurrentUser();
      localStorage.removeItem(`aq_user_profile_${user?.uid || "guest"}`);
      localStorage.removeItem("aq_user_profile");
      alert("All personal data has been erased.");
      window.location.reload();
    }
  });

  function closeModal() {
    document.removeEventListener("keydown", onKeyDown);
    backdrop.classList.remove("open");
    if (onClose) onClose();
  }

  function onKeyDown(e) {
    if (!document.body.contains(backdrop)) {
      document.removeEventListener("keydown", onKeyDown);
      return;
    }
    if (e.key === "Escape") closeModal();
  }
  document.addEventListener("keydown", onKeyDown);

  // Close handlers
  panel.querySelector("#close-profile-btn").addEventListener("click", closeModal);

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeModal();
  });

  return backdrop;
}
