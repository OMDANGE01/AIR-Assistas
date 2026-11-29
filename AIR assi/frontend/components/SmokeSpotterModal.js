/**
 * Smoke & Hazard Spotter Modal Component (Hack2Skill Feature #3)
 * Uses Gemini Multimodal Vision to inspect photographs of outdoor smoke plumes,
 * garbage burning, or indoor kitchen hazards, and provides safety protocols and reporting guidance.
 */

import { spotSmokeHazard } from "../lib/api.js";

export function createSmokeSpotterModal({ onClose }) {
  const backdrop = document.createElement("div");
  backdrop.className = "drawer-backdrop open";

  const panel = document.createElement("div");
  panel.className = "drawer-panel";
  panel.style.maxWidth = "480px";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Visual Smoke & Hazard Spotter");

  panel.innerHTML = `
    <div class="drawer-header">
      <div class="drawer-title-row">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--primary);">
          <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
          <circle cx="12" cy="13" r="4"></circle>
        </svg>
        <h3 style="font-size: var(--text-base); font-weight: 600; margin: 0;">Smoke & Hazard Spotter</h3>
      </div>
      <button type="button" id="close-spotter-btn" class="btn btn-outline btn-sm" style="padding: 4px 8px;">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    </div>

    <div class="drawer-messages-area" style="padding: var(--space-4); display: flex; flex-direction: column; gap: var(--space-3);">
      <p style="font-size: 13px; color: var(--muted); margin: 0; line-height: 1.45;">
        Upload or snap a photo of outdoor smoke, burning leaves, industrial exhaust, or indoor cooking haze. Gemini Vision will assess the hazard level and recommend immediate action.
      </p>

      <!-- Upload Trigger Box -->
      <label for="smoke-file-input" style="border: 2px dashed var(--border); border-radius: var(--radius-sm); padding: var(--space-6); text-align: center; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 8px; background: var(--surface-sub);">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--primary);">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
          <circle cx="8.5" cy="8.5" r="1.5"></circle>
          <polyline points="21 15 16 10 5 21"></polyline>
        </svg>
        <span style="font-size: 13px; font-weight: 600; color: var(--ink);">Click to select or capture photo</span>
        <span style="font-size: 11px; color: var(--muted);">JPEG, PNG or WebP up to 5MB</span>
      </label>
      <input type="file" id="smoke-file-input" accept="image/*" style="display: none;">

      <!-- Image Preview -->
      <div id="image-preview-container" style="display: none; border-radius: var(--radius-sm); overflow: hidden; max-height: 200px; text-align: center; background: #000;">
        <img id="image-preview" src="" alt="Hazard photo" style="max-height: 200px; max-width: 100%; object-fit: contain;">
      </div>

      <!-- Caption Input -->
      <div class="form-group">
        <input type="text" id="spotter-caption" class="input-field" placeholder="Optional notes (e.g. 'Street corner garbage fire outside balcony')...">
      </div>

      <button type="button" id="analyze-photo-btn" class="btn btn-primary btn-block" disabled>
        <span class="btn-text">Analyze Hazard with Gemini Vision</span>
        <span class="btn-spinner" style="display: none;"></span>
      </button>

      <!-- Analysis Results Box -->
      <div id="spotter-result-box" style="display: none; background: var(--surface-sub); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); padding: var(--space-4); font-size: 13px; line-height: 1.55;"></div>
    </div>
  `;

  backdrop.appendChild(panel);

  const fileInput = panel.querySelector("#smoke-file-input");
  const previewContainer = panel.querySelector("#image-preview-container");
  const previewImg = panel.querySelector("#image-preview");
  const captionInput = panel.querySelector("#spotter-caption");
  const analyzeBtn = panel.querySelector("#analyze-photo-btn");
  const btnText = analyzeBtn.querySelector(".btn-text");
  const btnSpinner = analyzeBtn.querySelector(".btn-spinner");
  const resBox = panel.querySelector("#spotter-result-box");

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

  let selectedBase64 = null;
  let selectedMime = "image/jpeg";

  fileInput.addEventListener("change", () => {
    const file = fileInput.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      resBox.textContent = "Image exceeds the 5 MB limit. Please select a smaller JPEG, PNG, or WebP photo.";
      resBox.style.display = "block";
      fileInput.value = "";
      return;
    }

    selectedMime = file.type || "image/jpeg";
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target.result;
      previewImg.src = dataUrl;
      previewContainer.style.display = "block";
      selectedBase64 = dataUrl.split(",")[1];
      analyzeBtn.disabled = false;
      resBox.style.display = "none";
    };
    reader.readAsDataURL(file);
  });

  analyzeBtn.addEventListener("click", async () => {
    if (!selectedBase64) return;

    analyzeBtn.disabled = true;
    btnText.style.display = "none";
    btnSpinner.style.display = "inline-block";
    resBox.style.display = "none";

    try {
      const res = await spotSmokeHazard(selectedBase64, selectedMime, captionInput.value.trim());
      resBox.innerHTML = formatSafeMarkdown(res.analysis);
      resBox.style.display = "block";
    } catch {
      resBox.textContent = "Unable to process image. Move at least 50 meters upwind and keep windows sealed.";
      resBox.style.display = "block";
    } finally {
      analyzeBtn.disabled = false;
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

  // Close
  panel.querySelector("#close-spotter-btn").addEventListener("click", closeModal);

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeModal();
  });

  return backdrop;
}
