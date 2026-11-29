/**
 * AQI Hero Component
 * Big hero element with calibrated circular SVG gauge, tabular figures, and plain-language scientific guidance.
 */

export function createAqiHero({ aqi, level, color, description, city, country, updatedAt, currentPm25, onRefresh }) {
  const card = document.createElement("section");
  card.className = "instrument-card aqi-hero-card";
  card.style.setProperty("--hero-aqi-color", color || "var(--primary)");

  // 240-degree gauge calculation: radius = 70, stroke-width = 12
  // Circumference = 2 * PI * r = 439.8
  const clampedAqi = Math.max(0, Math.min(500, aqi || 0));
  const radius = 68;
  const circumference = 2 * Math.PI * radius;
  // Semicircular / 240 degree arc ratio = 0.72
  const maxArc = circumference * 0.72;
  const progressRatio = clampedAqi / 500;
  const strokeDashoffset = maxArc - progressRatio * maxArc;

  card.innerHTML = `
    <div class="hero-meta-top">
      <div class="location-headline">
        <h2>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
            <circle cx="12" cy="10" r="3"></circle>
          </svg>
          <span>${city || 'Delhi'}${country ? ', ' + country : ''}</span>
        </h2>
        <div class="location-sub">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
          </svg>
          <span>Telemetry &bull; <strong class="tabular-nums">${updatedAt || 'Just now'}</strong></span>
        </div>
      </div>

      <button type="button" class="btn btn-outline btn-sm" id="hero-refresh-btn" title="Refresh live atmospheric measurements">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
        </svg>
        <span>Refresh</span>
      </button>
    </div>

    <div class="hero-gauge-layout">
      <!-- Circular Gauge -->
      <div class="gauge-svg-wrapper">
        <svg viewBox="0 0 160 160">
          <circle
            class="gauge-bg-arc"
            cx="80"
            cy="80"
            r="${radius}"
            stroke-dasharray="${maxArc} ${circumference}"
            stroke-dashoffset="0"
            transform="rotate(140 80 80)"
          />
          <circle
            class="gauge-meter-arc"
            cx="80"
            cy="80"
            r="${radius}"
            stroke-dasharray="${maxArc} ${circumference}"
            stroke-dashoffset="${strokeDashoffset}"
            transform="rotate(140 80 80)"
          />
        </svg>

        <div class="gauge-inner-label">
          <span class="gauge-val-big tabular-nums">${clampedAqi}</span>
          <span class="gauge-unit">AQI</span>
        </div>
      </div>

      <!-- Information Column -->
      <div class="hero-status-details">
        <div style="display: flex; align-items: center; gap: var(--space-2); flex-wrap: wrap;">
          <span class="hero-category-pill" style="color: ${color}; background-color: ${color}15; border-color: ${color}40;">
            ${level || 'Moderate'}
          </span>
          <span style="font-size: var(--text-xs); color: var(--muted);">
            Fine Particulates (PM2.5): <strong class="tabular-nums" style="color: var(--ink);">${currentPm25} µg/m³</strong>
          </span>
        </div>

        <p class="hero-advisory-text">
          ${description || 'Current atmospheric air quality reading.'}
        </p>
      </div>
    </div>
  `;

  const refreshBtn = card.querySelector("#hero-refresh-btn");
  if (refreshBtn && onRefresh) {
    refreshBtn.addEventListener("click", () => {
      refreshBtn.disabled = true;
      onRefresh();
    });
  }

  return card;
}
