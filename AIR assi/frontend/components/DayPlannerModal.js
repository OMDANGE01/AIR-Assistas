/**
 * Day Planner Modal Component (Hack2Skill Feature #1)
 * "Ask About My Day": User enters natural language schedule, and Gemini schedules
 * travel and errands around the cleanest atmospheric forecast windows.
 */

import { planDayWithAi } from "../lib/api.js";
import { t } from "../lib/i18n.js";

export function createDayPlannerModal({ profile, airData, onClose }) {
  const backdrop = document.createElement("div");
  backdrop.className = "drawer-backdrop open";

  const panel = document.createElement("div");
  panel.className = "drawer-panel";
  panel.style.maxWidth = "480px";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Natural Language Day Planner");

  panel.innerHTML = `
    <div class="drawer-header">
      <div class="drawer-title-row">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--primary);">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
          <line x1="16" y1="2" x2="16" y2="6"></line>
          <line x1="8" y1="2" x2="8" y2="6"></line>
          <line x1="3" y1="10" x2="21" y2="10"></line>
        </svg>
        <h3 style="font-size: var(--text-base); font-weight: 600; margin: 0;">Ask About My Day</h3>
      </div>
      <button type="button" id="close-planner-btn" class="btn btn-outline btn-sm" style="padding: 4px 8px;">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    </div>

    <div class="drawer-messages-area" style="padding: var(--space-4); display: flex; flex-direction: column; gap: var(--space-3);">
      <p style="font-size: 13px; color: var(--muted); margin: 0; line-height: 1.45;">
        Describe your schedule today (e.g. <em>"I need to drop my 7-year-old at school at 8:00 AM, commute to work, and go for groceries at 5:30 PM"</em>). Gemini will evaluate the hourly forecast and optimize your itinerary.
      </p>

      <!-- Quick Schedule Presets -->
      <div style="display: flex; flex-wrap: wrap; gap: 6px;">
        <button type="button" class="prompt-chip preset-btn" data-text="I drop kids to school at 8 AM, work in office until 5 PM, and exercise outdoors at 6 PM.">
          School + Office + Exercise
        </button>
        <button type="button" class="prompt-chip preset-btn" data-text="I WFH all day, need to buy groceries at 4 PM, and walk my elderly parent.">
          WFH + Groceries + Senior Walk
        </button>
      </div>

      <!-- Schedule Input -->
      <div class="form-group" style="margin-top: 4px;">
        <textarea
          id="day-schedule-input"
          class="input-field"
          rows="3"
          placeholder="Type your daily routine or travel plans here..."
          style="resize: none;"
        ></textarea>
      </div>

      <button type="button" id="submit-plan-btn" class="btn btn-primary btn-block">
        <span class="btn-text">Optimize My Day with Gemini AI</span>
        <span class="btn-spinner" style="display: none;"></span>
      </button>

      <!-- Results Display Container -->
      <div id="planner-result-box" style="display: none; background: var(--surface-sub); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); padding: var(--space-4); font-size: 13px; line-height: 1.55;"></div>
    </div>
  `;

  backdrop.appendChild(panel);

  const input = panel.querySelector("#day-schedule-input");
  const submitBtn = panel.querySelector("#submit-plan-btn");
  const btnText = submitBtn.querySelector(".btn-text");
  const btnSpinner = submitBtn.querySelector(".btn-spinner");
  const resBox = panel.querySelector("#planner-result-box");

  function formatSafeMarkdown(text) {
    let s = String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    s = s.replace(/^#{1,4}\s+(.+)$/gm, '<strong style="display:block; margin: 10px 0 4px 0; color: var(--primary); font-size: 13px;">$1</strong>');
    s = s.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/^[\*\-]\s+/gm, "&bull; ");
    s = s.replace(/\n/g, "<br/>");
    return s;
  }

  // Presets
  panel.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      input.value = btn.dataset.text;
    });
  });

  submitBtn.addEventListener("click", async () => {
    const text = input.value.trim();
    if (!text) {
      input.focus();
      return;
    }

    submitBtn.disabled = true;
    btnText.style.display = "none";
    btnSpinner.style.display = "inline-block";
    resBox.style.display = "none";

    try {
      const plan = await planDayWithAi(text, profile, airData);
      resBox.innerHTML = formatSafeMarkdown(plan);
      resBox.style.display = "block";
    } catch {
      resBox.textContent = "Unable to compute day plan. Please reschedule outdoor trips between 1:00 PM and 3:30 PM.";
      resBox.style.display = "block";
    } finally {
      submitBtn.disabled = false;
      btnText.style.display = "inline";
      btnSpinner.style.display = "none";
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
  panel.querySelector("#close-planner-btn").addEventListener("click", closeModal);

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeModal();
  });

  return backdrop;
}
