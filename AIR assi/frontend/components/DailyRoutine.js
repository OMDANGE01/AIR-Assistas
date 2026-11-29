/**
 * Daily Routine Component
 * 4 diurnal time blocks with optimal clean-air window, scientific rationales,
 * traceable impact calculations, and interactive 'Mark as done' buttons.
 */

import { logImpactAction } from "../lib/api.js";
import { t } from "../lib/i18n.js";

export function createDailyRoutine({ routine, bestWindow, familyNotes, onActionLogged }) {
  const card = document.createElement("section");
  card.className = "instrument-card daily-routine-card";

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function extractCo2Kg(text) {
    const m = String(text || "").match(/([\d.]+)\s*kg/i);
    return m ? parseFloat(m[1]) || 0.0 : 0.0;
  }

  function extractAvoidedUg(text) {
    const m = String(text || "").match(/(\d+)\s*%/);
    const pct = m ? Math.min(95, Math.max(10, parseInt(m[1], 10))) : 45;
    return Math.round(pct * 0.85 * 10) / 10;
  }

  const items = routine || [
    {
      time_block: "Morning (6:00 AM - 9:00 AM)",
      action: "Exercise indoors and delay morning walks until solar mixing begins",
      why: "Ground-level nocturnal temperature inversion traps particulate exhaust at breathing height until sun rises.",
      impact: {
        exposure_change: "-60% inhaled PM2.5",
        emission_change: "0.0 kg CO2",
        confidence: "high",
        assumption: "Resting indoor air intake (~8 L/min) vs vigorous outdoor breathing (~45 L/min)."
      }
    },
    {
      time_block: "Afternoon (12:00 PM - 3:00 PM)",
      action: "Run essential errands and practice 15-minute burst ventilation",
      why: "Peak solar thermal mixing creates vertical dispersion, bringing ground PM2.5 to the diurnal minimum.",
      impact: {
        exposure_change: "-35% indoor smog ingress",
        emission_change: "0.0 kg CO2",
        confidence: "medium",
        assumption: "Airing during cleanest window flushes indoor CO2 without introducing dawn/dusk pollution peaks."
      }
    },
    {
      time_block: "Evening (5:00 PM - 8:00 PM)",
      action: "Take metro or carpool instead of driving single-occupancy vehicle",
      why: "Evening rush hour traffic combined with declining temperatures creates dense street-level smog plumes.",
      impact: {
        exposure_change: "-40% in-transit particulate intake",
        emission_change: "1.9 kg CO2 avoided",
        confidence: "high",
        assumption: "CPCB Urban Transport Factor: (0.19 kg/km car - 0.03 kg/km metro) × 12 km round-trip."
      }
    },
    {
      time_block: "Night (9:00 PM - 6:00 AM)",
      action: "Operate True HEPA filtration in closed bedroom with sealed door gap",
      why: "7-8 continuous hours of exposure in uncleaned bedrooms impairs nocturnal cardiovascular recovery.",
      impact: {
        exposure_change: "-80% bedroom PM2.5",
        emission_change: "0.0 kg CO2",
        confidence: "high",
        assumption: "Certified H13 True HEPA operating in ~150 sq ft room with closed door."
      }
    }
  ];

  const cardsHtml = items.map((item, idx) => {
    const co2Val = extractCo2Kg(item.impact?.emission_change);
    const ugVal = extractAvoidedUg(item.impact?.exposure_change);
    return `
    <div class="routine-block-card" style="background: var(--surface-sub); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); padding: var(--space-4); display: flex; flex-direction: column; gap: var(--space-2);">
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px;">
        <span class="preview-badge" style="background-color: var(--primary-light); color: var(--primary); font-weight: 600; font-size: 11px;">
          ${esc(item.time_block)}
        </span>
        <div style="display: flex; align-items: center; gap: 6px;">
          <span class="tabular-nums" style="font-size: 11px; font-weight: 600; color: var(--success); background: var(--success-bg); padding: 2px 6px; border-radius: 4px;">
            ${esc(item.impact?.exposure_change || '-50% PM2.5')}
          </span>
          ${item.impact?.emission_change && item.impact.emission_change !== '0.0 kg CO2' ? `
            <span class="tabular-nums" style="font-size: 11px; font-weight: 600; color: var(--primary); background: var(--primary-light); padding: 2px 6px; border-radius: 4px;">
              ${esc(item.impact.emission_change)}
            </span>
          ` : ''}
        </div>
      </div>

      <h4 style="font-size: 14px; font-weight: 600; color: var(--ink); margin: 0;">${esc(item.action)}</h4>
      <p style="font-size: 12px; color: var(--muted); margin: 0; line-height: 1.45;">${esc(item.why)}</p>

      <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 6px; padding-top: 6px; border-top: 1px dashed var(--border); font-size: 11px; gap: 8px;">
        <span style="color: var(--muted);" title="${esc(item.impact?.assumption || 'Scientific estimate')}">
          <strong style="color: var(--ink);">${t("estimate_label")}:</strong> ${esc((item.impact?.assumption || 'Based on WHO 2021 air benchmarks').substring(0, 64))}
        </span>
        <button type="button" class="btn btn-outline btn-sm done-action-btn" data-id="routine_${idx}" data-title="${esc(item.action)}" data-co2="${co2Val}" data-ug="${ugVal}" style="padding: 4px 10px; font-size: 11px; flex-shrink: 0;">
          <span>${t("mark_done")}</span>
        </button>
      </div>
    </div>
  `;
  }).join("");

  const familyNotesHtml = (familyNotes || []).map((fn) => `
    <div style="background: var(--surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); padding: 10px 12px; font-size: 12px;">
      <strong style="color: var(--primary); display: block; margin-bottom: 2px;">${esc(fn.member)}:</strong>
      <span style="color: var(--ink-secondary); line-height: 1.4;">${esc(fn.advice)}</span>
    </div>
  `).join("");

  card.innerHTML = `
    <div class="card-header-row">
      <div class="card-title-group">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--primary);">
          <circle cx="12" cy="12" r="10"></circle>
          <polyline points="12 6 12 12 16 14"></polyline>
        </svg>
        <h3>${t("daily_routine_title")}</h3>
      </div>
      <span class="preview-badge" style="background-color: var(--success-bg); color: var(--success); font-size: 11px;">
        Personalized AI Plan
      </span>
    </div>

    <p class="card-subtitle" style="margin-top: -8px;">${t("daily_routine_sub")}</p>

    <!-- Cleanest Window Callout Banner -->
    <div style="background: var(--primary-light); border: 1px solid var(--primary-ring); border-radius: var(--radius-sm); padding: 10px 14px; display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); margin-top: var(--space-3);">
      <div style="display: flex; align-items: center; gap: 8px;">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--primary);">
          <circle cx="12" cy="12" r="5"></circle>
          <line x1="12" y1="1" x2="12" y2="3"></line>
          <line x1="12" y1="21" x2="12" y2="23"></line>
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
        </svg>
        <div>
          <strong style="font-size: 13px; color: var(--primary); display: block;">${t("cleanest_window")}</strong>
          <span style="font-size: 11px; color: var(--muted);">Maximum solar radiation lifts surface boundary layer</span>
        </div>
      </div>
      <span class="tabular-nums" style="font-size: 14px; font-weight: 700; color: var(--primary); background: var(--surface); padding: 4px 10px; border-radius: var(--radius-sm); border: 1px solid var(--primary-ring);">
        ${bestWindow || "1:00 PM - 3:30 PM"}
      </span>
    </div>

    <!-- 4 Day Blocks -->
    <div style="display: flex; flex-direction: column; gap: var(--space-3); margin-top: var(--space-3);">
      ${cardsHtml}
    </div>

    <!-- Family Notes -->
    ${familyNotesHtml ? `
      <div style="margin-top: var(--space-4); border-top: 1px solid var(--border-subtle); padding-top: var(--space-3);">
        <h4 style="font-size: 13px; font-weight: 600; color: var(--ink); margin-bottom: var(--space-2);">Family-Specific Precautions</h4>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: var(--space-2);">
          ${familyNotesHtml}
        </div>
      </div>
    ` : ''}
  `;

  // Bind mark as done buttons
  card.querySelectorAll(".done-action-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      btn.disabled = true;
      btn.classList.remove("btn-outline");
      btn.classList.add("btn-primary");
      btn.innerHTML = `<span>✓ ${t("done")}</span>`;

      const actionId = btn.dataset.id;
      const title = btn.dataset.title;
      const co2 = parseFloat(btn.dataset.co2 || "0.5");
      const ug = parseFloat(btn.dataset.ug || "35.0");

      await logImpactAction(actionId, title, co2, ug);
      if (onActionLogged) onActionLogged();
    });
  });

  return card;
}
