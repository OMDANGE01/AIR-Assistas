/**
 * Pollutants Component
 * Compact rows for PM2.5, PM10, NO2, O3, SO2, CO with WHO 24-hour guideline progress indicators.
 */

export function createPollutants({ pollutants }) {
  const card = document.createElement("section");
  card.className = "instrument-card";

  const rowsHtml = (pollutants || []).map((p) => {
    const ratio = p.ratio || 0;
    let fillColor = "var(--success)";
    let ratioLabel = "Normal";

    if (ratio > 3.0) {
      fillColor = "var(--aqi-hazardous)";
      ratioLabel = `${ratio}× WHO`;
    } else if (ratio > 1.5) {
      fillColor = "var(--aqi-unhealthy)";
      ratioLabel = `${ratio}× WHO`;
    } else if (ratio > 1.0) {
      fillColor = "var(--aqi-moderate)";
      ratioLabel = `${ratio}× WHO`;
    }

    const barWidth = Math.min(100, Math.max(5, (ratio / 3.0) * 100));

    return `
      <div class="pollutant-row">
        <div class="pollutant-name">
          <span>${p.name}</span>
          <small>${p.label.split(' ')[0]}</small>
        </div>

        <div class="pollutant-val-col tabular-nums">
          <span>${p.value}</span>
          <small>${p.unit}</small>
        </div>

        <div class="pollutant-bar-wrap">
          <div class="pollutant-track" title="WHO 24h limit: ${p.limit} ${p.unit}">
            <div class="pollutant-fill" style="width: ${barWidth}%; background-color: ${fillColor};"></div>
          </div>
          <span class="pollutant-ratio-tag tabular-nums">${ratioLabel}</span>
        </div>
      </div>
    `;
  }).join("");

  card.innerHTML = `
    <div class="card-header-row">
      <div class="card-title-group">
        <h3>Pollutant Concentrations</h3>
      </div>
      <span class="card-subtitle">WHO 24h Guideline Benchmarks</span>
    </div>

    <div class="pollutant-rows-list">
      ${rowsHtml}
    </div>
  `;

  return card;
}
