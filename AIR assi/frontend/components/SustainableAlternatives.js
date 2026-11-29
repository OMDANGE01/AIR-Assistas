/**
 * Sustainable Alternatives & Community Action Component
 * "Instead of X -> Try Y", Neighbourhood challenges, and 1-tap WhatsApp sharing for Indian communities.
 */

import { t } from "../lib/i18n.js";

export function createSustainableAlternatives({ alternatives, communityActions, city, aqi }) {
  const card = document.createElement("section");
  card.className = "instrument-card sustainable-alternatives-card";

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  const defaultAlts = [
    {
      instead_of: "Burning garden dry leaves, municipal garbage, or winter wood fires",
      try: "Composting organic matter, mulching dry leaves, and reporting street burning via CPCB Sameer App or municipal helpline 1916",
      why: "Open combustion releases carbon monoxide, black carbon, and hazardous VOCs directly at street breathing height.",
      impact: {
        emission_change: "Avoids ~100g PM2.5 per 5kg waste",
        exposure_change: "Safeguards immediate street block",
        assumption: "Elimination of open ground-level smoldering."
      }
    },
    {
      instead_of: "Driving single-occupancy petrol/diesel car for short trips under 3 km",
      try: "Walking with an N95 mask during clean hours, taking electric e-rickshaws, or using public bicycles",
      why: "Cold engine starts emit 3-4x more unburned hydrocarbons and fine particles during the first 2 kilometers.",
      impact: {
        emission_change: "0.4 kg CO2 saved per trip",
        exposure_change: "-50% tailpipe soot",
        assumption: "CPCB Urban Transport factor for 2 km short trip."
      }
    }
  ];

  const items = alternatives || defaultAlts;

  const altsHtml = items.map((a) => `
    <div style="background: var(--surface-sub); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); padding: var(--space-4); display: flex; flex-direction: column; gap: var(--space-2);">
      <div style="display: flex; gap: 8px; align-items: baseline;">
        <span style="font-size: 11px; font-weight: 700; color: var(--error); background: var(--error-bg); padding: 2px 6px; border-radius: 4px; text-transform: uppercase;">Instead of</span>
        <span style="font-size: 13px; font-weight: 500; color: var(--ink); text-decoration: line-through var(--muted);">${esc(a.instead_of)}</span>
      </div>

      <div style="display: flex; gap: 8px; align-items: baseline;">
        <span style="font-size: 11px; font-weight: 700; color: var(--success); background: var(--success-bg); padding: 2px 6px; border-radius: 4px; text-transform: uppercase;">Try this</span>
        <strong style="font-size: 13px; color: var(--ink);">${esc(a.try)}</strong>
      </div>

      <p style="font-size: 12px; color: var(--muted); margin: 2px 0 0 0; line-height: 1.45;">${esc(a.why)}</p>

      <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 4px; padding-top: 6px; border-top: 1px dashed var(--border); font-size: 11px; color: var(--muted);">
        <span class="tabular-nums" style="color: var(--primary); font-weight: 600;">${esc(a.impact?.emission_change || 'Emission reduction')}</span>
        <span>${t("estimate_label")} &bull; ${esc(a.impact?.assumption || 'CPCB emission benchmark')}</span>
      </div>
    </div>
  `).join("");

  card.innerHTML = `
    <div class="card-header-row">
      <div class="card-title-group">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--primary);">
          <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
        </svg>
        <h3>${t("alternatives_title")}</h3>
      </div>
      <span class="preview-badge" style="background-color: var(--primary-light); color: var(--primary); font-size: 11px;">
        Community Impact
      </span>
    </div>

    <p class="card-subtitle" style="margin-top: -8px;">${t("alternatives_sub")}</p>

    <!-- Alternatives List -->
    <div style="display: flex; flex-direction: column; gap: var(--space-3); margin-top: var(--space-3);">
      ${altsHtml}
    </div>

    <!-- Neighbourhood Society Challenge -->
    <div style="background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: var(--space-4); margin-top: var(--space-4);">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <h4 style="font-size: 13px; font-weight: 600; margin: 0;">🏘️ Resident Society Initiative: Zero Open Burning</h4>
        <span style="font-size: 11px; font-weight: 600; color: var(--success); background: var(--success-bg); padding: 2px 6px; border-radius: 4px;">Active Challenge</span>
      </div>
      <p style="font-size: 12px; color: var(--muted); margin: 6px 0 10px 0; line-height: 1.45;">
        Encourage your apartment RWA or neighbourhood group to mulch garden clippings and report nighttime leaf smoldering to municipal helpline 1916.
      </p>

      <!-- WhatsApp Share Button -->
      <button type="button" id="share-wa-btn" class="btn btn-outline btn-block" style="border-color: #25D366; color: #128C7E; font-weight: 600; gap: 8px;">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <path d="M17.472 14.382c-.301-.15-1.78-.877-2.056-.977-.276-.101-.476-.15-.676.15s-.777.977-.952 1.178c-.176.2-.351.226-.652.075-.3-.15-1.267-.467-2.413-1.488-.893-.795-1.496-1.777-1.672-2.077-.175-.301-.019-.464.132-.614.136-.135.301-.351.452-.527.15-.175.201-.3.301-.501.101-.2.051-.376-.025-.526-.076-.15-.677-1.632-.927-2.234-.244-.587-.492-.507-.676-.516l-.577-.01c-.2 0-.527.075-.802.376s-1.053 1.028-1.053 2.508 1.078 2.91 1.228 3.111c.15.2 2.122 3.24 5.14 4.544.718.31 1.279.496 1.716.634.721.23 1.378.197 1.897.12.578-.087 1.78-.727 2.031-1.428.251-.702.251-1.303.176-1.429-.076-.125-.276-.2-.577-.35z"/>
          <path d="M12 2C6.477 2 2 6.477 2 12c0 1.765.46 3.424 1.26 4.869L2 22l5.3-1.223A9.957 9.957 0 0 0 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18.2c-1.579 0-3.048-.445-4.298-1.218l-.308-.189-3.183.734.747-3.109-.203-.326A8.17 8.17 0 0 1 3.8 12c0-4.521 3.679-8.2 8.2-8.2s8.2 3.679 8.2 8.2-3.679 8.2-8.2 8.2z"/>
        </svg>
        <span>${t("share_whatsapp")}</span>
      </button>
    </div>
  `;

  // WhatsApp click handler
  const waBtn = card.querySelector("#share-wa-btn");
  waBtn.addEventListener("click", () => {
    const text = encodeURIComponent(
      `🌬️ *Air Quality Health Advisory - ${city || 'Delhi'}*\n` +
      `Current CPCB AQI: *${aqi || 180}* (Elevated winter smog)\n\n` +
      `🛡️ *Household Protection Steps:*\n` +
      `1. Cleanest airing window today: 1:00 PM – 3:30 PM\n` +
      `2. Morning exercise indoors (avoid dawn inversion)\n` +
      `3. Wear certified N95 masks for outdoor transit\n` +
      `4. Zero leaf/garbage burning (Call 1916 to report)\n\n` +
      `Generated by Air Quality Assistant (Google Hack2Skill Edition). Stay safe!`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, "_blank");
  });

  return card;
}
