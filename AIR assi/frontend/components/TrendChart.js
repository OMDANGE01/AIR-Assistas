/**
 * Trend Chart Component
 * Interactive SVG line/area chart showing 24-hour hourly trend and 7-day forecast.
 */

export function createTrendChart({ trend24h, forecast7d }) {
  const card = document.createElement("section");
  card.className = "instrument-card";

  let activeTab = "24h";

  function renderChartContent() {
    const is24h = activeTab === "24h";
    const data = is24h ? (trend24h || []) : (forecast7d || []);

    if (!data.length) {
      return `<div style="padding: var(--space-6); text-align: center; color: var(--muted); font-size: var(--text-sm);">Synchronizing atmospheric observation series...</div>`;
    }

    const svgWidth = 680;
    const svgHeight = 200;
    const pad = { top: 20, right: 20, bottom: 30, left: 40 };
    const w = svgWidth - pad.left - pad.right;
    const h = svgHeight - pad.top - pad.bottom;

    const maxVal = Math.max(120, ...data.map((d) => d.pm25 || d.aqi || 50));
    const yMax = Math.ceil((maxVal * 1.15) / 50) * 50;

    const points = data.map((d, i) => {
      const x = pad.left + (i / (data.length - 1 || 1)) * w;
      const yVal = d.pm25 != null ? d.pm25 : d.aqi;
      const y = pad.top + h - (yVal / yMax) * h;
      return { x, y, item: d };
    });

    const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
    const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(pad.top + h).toFixed(1)} L ${points[0].x.toFixed(1)} ${(pad.top + h).toFixed(1)} Z`;

    const gridLines = [0, yMax / 2, yMax].map((val) => {
      const yPos = pad.top + h - (val / yMax) * h;
      return `
        <line class="chart-axis-line" x1="${pad.left}" y1="${yPos}" x2="${svgWidth - pad.right}" y2="${yPos}" />
        <text class="chart-axis-text tabular-nums" x="${pad.left - 8}" y="${yPos + 4}" text-anchor="end">${Math.round(val)}</text>
      `;
    }).join("");

    const xStep = is24h ? Math.ceil(data.length / 6) : 1;
    const xLabels = data.map((d, i) => {
      if (i % xStep !== 0 && i !== data.length - 1) return "";
      const xPos = pad.left + (i / (data.length - 1 || 1)) * w;
      const label = is24h ? d.time : d.label;
      return `
        <text class="chart-axis-text tabular-nums" x="${xPos}" y="${svgHeight - 10}" text-anchor="middle">${label}</text>
      `;
    }).join("");

    const circles = points.map((p) => {
      const label = is24h ? p.item.time : p.item.label;
      const val = p.item.pm25 != null ? `${p.item.pm25} µg/m³ (AQI ${p.item.aqi})` : `AQI ${p.item.aqi}`;
      return `
        <circle
          class="chart-point"
          cx="${p.x.toFixed(1)}"
          cy="${p.y.toFixed(1)}"
          r="3.5"
          data-label="${label}"
          data-val="${val}"
          tabindex="0"
        />
      `;
    }).join("");

    return `
      <div class="svg-chart-container">
        <svg class="svg-chart" viewBox="0 0 ${svgWidth} ${svgHeight}" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="var(--primary)" stop-opacity="0.25" />
              <stop offset="100%" stop-color="var(--primary)" stop-opacity="0.0" />
            </linearGradient>
          </defs>
          ${gridLines}
          <path class="chart-area-gradient" d="${areaPath}" />
          <path class="chart-data-line" d="${linePath}" />
          ${xLabels}
          ${circles}
        </svg>
        <div id="chart-tooltip" class="chart-tooltip-box"></div>
      </div>
    `;
  }

  function render() {
    card.innerHTML = `
      <div class="card-header-row">
        <div class="card-title-group">
          <h3>Particulate Trend Projection</h3>
        </div>
        <div class="chart-tabs-bar">
          <button type="button" class="chart-tab-btn ${activeTab === '24h' ? 'active' : ''}" data-tab="24h">
            24h Hourly
          </button>
          <button type="button" class="chart-tab-btn ${activeTab === '7d' ? 'active' : ''}" data-tab="7d">
            7-Day Forecast
          </button>
        </div>
      </div>

      <div style="margin-top: var(--space-3);">
        ${renderChartContent()}
      </div>
    `;

    card.querySelectorAll(".chart-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.tab;
        render();
      });
    });

    const container = card.querySelector(".svg-chart-container");
    const tooltip = card.querySelector("#chart-tooltip");
    if (container && tooltip) {
      container.querySelectorAll(".chart-point").forEach((dot) => {
        dot.addEventListener("mouseenter", () => {
          const rect = container.getBoundingClientRect();
          const dotRect = dot.getBoundingClientRect();
          tooltip.innerHTML = `<strong>${dot.dataset.label}</strong>: ${dot.dataset.val}`;
          tooltip.style.left = `${dotRect.left - rect.left + dotRect.width / 2}px`;
          tooltip.style.top = `${dotRect.top - rect.top}px`;
          tooltip.style.display = "block";
        });
        dot.addEventListener("mouseleave", () => {
          tooltip.style.display = "none";
        });
      });
    }
  }

  render();
  return card;
}
