/**
 * Health Advice Component
 * Actionable protective measures calibrated to current ambient reading.
 */

export function createHealthAdvice({ aqi }) {
  const card = document.createElement("section");
  card.className = "instrument-card";

  const aqiVal = aqi || 100;

  let outdoorTitle = "Normal Outdoor Activities";
  let outdoorDesc = "Air quality is favorable. Safe for running, cycling, and sports.";

  let maskTitle = "Masks Not Required";
  let maskDesc = "Particulate levels are within acceptable thresholds for the general public.";

  let ventTitle = "Natural Ventilation Encouraged";
  let ventDesc = "Open cross-facing windows to circulate fresh ambient air and reduce indoor stale CO₂.";

  let purifierTitle = "Standby Filtration";
  let purifierDesc = "Standard ventilation is sufficient. HEPA purifiers can remain on auto/eco mode.";

  if (aqiVal > 300) {
    outdoorTitle = "Avoid All Outdoor Exertion";
    outdoorDesc = "Extreme particulate levels. Outdoor exercise poses severe acute respiratory risks.";
    maskTitle = "N95 / FFP2 Respirator Mandatory";
    maskDesc = "Wear a well-fitted certified N95 respirator for any unavoidable outdoor transit.";
    ventTitle = "Keep Windows Sealed";
    ventDesc = "Seal window cracks and door sweeps to prevent outdoor fine dust penetration.";
    purifierTitle = "Run HEPA Purifier Continuously";
    purifierDesc = "Operate certified True HEPA purifiers on high fan speed in living rooms and bedrooms.";
  } else if (aqiVal > 200) {
    outdoorTitle = "Avoid Strenuous Outdoor Exercise";
    outdoorDesc = "Substitute outdoor cardio with indoor workouts. Heavy exertion drastically increases particulate intake.";
    maskTitle = "N95 Respirator Recommended";
    maskDesc = "Children, elderly, and active commuters should wear N95 respirators near traffic.";
    ventTitle = "Keep Windows Closed";
    ventDesc = "Avoid opening windows during morning and evening rush hours when thermal inversion traps exhaust.";
    purifierTitle = "Run HEPA Purifiers";
    purifierDesc = "Run air purifiers in rooms where family members spend the most time.";
  } else if (aqiVal > 100) {
    outdoorTitle = "Sensitive Groups Limit Exposure";
    outdoorDesc = "Asthma or cardiovascular patients should reduce prolonged outdoor workouts.";
    maskTitle = "Mask Advised for Sensitive Groups";
    maskDesc = "Keep an N95 respirator accessible during prolonged exposure or transit near roads.";
    ventTitle = "Brief Mid-day Ventilation";
    ventDesc = "Open windows briefly around 2:00 PM when atmospheric solar mixing is highest.";
    purifierTitle = "Air Purifier on Auto";
    purifierDesc = "Set home HEPA units to auto-sensing mode to capture transient cooking or street dust spikes.";
  }

  card.innerHTML = `
    <div class="card-header-row">
      <div class="card-title-group">
        <h3>Physiological Risk Protocol</h3>
      </div>
      <span class="card-subtitle">Calibrated to AQI ${aqiVal}</span>
    </div>

    <div class="advice-items-grid">
      <!-- Outdoor -->
      <div class="advice-card">
        <div class="advice-icon-badge">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path>
            <line x1="4" y1="22" x2="4" y2="15"></line>
          </svg>
        </div>
        <div class="advice-content">
          <h4>${outdoorTitle}</h4>
          <p>${outdoorDesc}</p>
        </div>
      </div>

      <!-- Mask -->
      <div class="advice-card">
        <div class="advice-icon-badge">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
          </svg>
        </div>
        <div class="advice-content">
          <h4>${maskTitle}</h4>
          <p>${maskDesc}</p>
        </div>
      </div>

      <!-- Ventilation -->
      <div class="advice-card">
        <div class="advice-icon-badge">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="12" y1="3" x2="12" y2="21"></line>
          </svg>
        </div>
        <div class="advice-content">
          <h4>${ventTitle}</h4>
          <p>${ventDesc}</p>
        </div>
      </div>

      <!-- Purifier -->
      <div class="advice-card">
        <div class="advice-icon-badge">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <path d="M12 6v6l4 2"></path>
          </svg>
        </div>
        <div class="advice-content">
          <h4>${purifierTitle}</h4>
          <p>${purifierDesc}</p>
        </div>
      </div>
    </div>
  `;

  return card;
}
