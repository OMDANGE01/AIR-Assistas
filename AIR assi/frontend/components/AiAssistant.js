/**
 * AI Assistant Drawer Component
 * Professional side drawer with prompt chips, conversation stream, and typing indicator.
 */

import { sendChatMessage } from "../lib/api.js";

export function createAiAssistant({ city, aqi, pollutants, onClose }) {
  const backdrop = document.createElement("div");
  backdrop.className = "drawer-backdrop open";

  const panel = document.createElement("div");
  panel.className = "drawer-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Air Quality Science Assistant");

  const promptChips = [
    "Is it safe to run outside today?",
    "Should children wear masks to school?",
    "How does today's PM2.5 compare to WHO limits?",
    "When is the best time to open windows?"
  ];

  let messages = [
    {
      sender: "bot",
      text: `Hello! I am your atmospheric science assistant. I have live telemetry for **${city || 'your area'}** (current AQI: **${aqi || 110}**). Ask any question regarding masks, exercise, or indoor air filtration.`
    }
  ];

  function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function formatText(text) {
    let s = escapeHtml(text);
    s = s.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/\n\n/g, "<br/><br/>");
    s = s.replace(/\n- /g, "<br/>&bull; ");
    return s;
  }

  function renderMessages() {
    const list = panel.querySelector("#drawer-msgs");
    if (!list) return;

    list.innerHTML = messages
      .map(
        (m) => `
        <div class="chat-bubble ${m.sender === 'user' ? 'user-bubble' : 'bot-bubble'}">
          ${m.sender === 'bot' ? formatText(m.text) : escapeHtml(m.text)}
        </div>
      `
      )
      .join("");

    list.scrollTop = list.scrollHeight;
  }

  panel.innerHTML = `
    <div class="drawer-header">
      <div class="drawer-title-row">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--primary);">
          <path d="M12 2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2 2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"></path>
          <rect x="4" y="8" width="16" height="12" rx="2"></rect>
          <circle cx="9" cy="14" r="1"></circle>
          <circle cx="15" cy="14" r="1"></circle>
        </svg>
        <h3 style="font-size: var(--text-base); font-weight: 600; margin: 0;">Air Science Assistant</h3>
      </div>
      <div style="display: flex; align-items: center; gap: var(--space-2);">
        <span class="drawer-context-pill tabular-nums">${city || 'Delhi'} &bull; AQI ${aqi || 110}</span>
        <button type="button" id="close-drawer-btn" class="btn btn-outline btn-sm" style="padding: 4px 8px;" aria-label="Close drawer">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>
    </div>

    <!-- Suggested prompt chips -->
    <div class="suggested-prompts-bar">
      ${promptChips.map((chip) => `<button type="button" class="prompt-chip" data-q="${chip}">${chip}</button>`).join("")}
    </div>

    <!-- Message Stream -->
    <div id="drawer-msgs" class="drawer-messages-area"></div>

    <!-- Typing Indicator -->
    <div id="drawer-typing" class="typing-indicator" style="display: none; margin: 0 var(--space-4) var(--space-2);">
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
    </div>

    <!-- Input Bar -->
    <form id="drawer-form" class="drawer-input-bar">
      <input
        type="text"
        id="drawer-text-input"
        class="input-field"
        placeholder="Ask about masks, workouts, or air filters..."
        autocomplete="off"
        required
      />
      <button type="submit" class="btn btn-primary" style="padding: 8px 14px;">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="22" y1="2" x2="11" y2="13"></line>
          <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
        </svg>
      </button>
    </form>
  `;

  backdrop.appendChild(panel);

  async function askQuestion(question) {
    if (!question || !question.trim()) return;
    const q = question.trim();

    messages.push({ sender: "user", text: q });
    renderMessages();

    const input = panel.querySelector("#drawer-text-input");
    if (input) input.value = "";

    const typing = panel.querySelector("#drawer-typing");
    if (typing) typing.style.display = "flex";

    try {
      const answer = await sendChatMessage(q, { city, aqi });
      messages.push({ sender: "bot", text: answer });
    } catch {
      messages.push({
        sender: "bot",
        text: "I was unable to consult the atmospheric knowledge base right now. At elevated AQI, please minimize outdoor exertion and run HEPA air filtration."
      });
    } finally {
      if (typing) typing.style.display = "none";
      renderMessages();
    }
  }

  function closeDrawer() {
    document.removeEventListener("keydown", onKeyDown);
    backdrop.classList.remove("open");
    if (onClose) onClose();
  }

  function onKeyDown(e) {
    if (!document.body.contains(backdrop)) {
      document.removeEventListener("keydown", onKeyDown);
      return;
    }
    if (e.key === "Escape") closeDrawer();
  }
  document.addEventListener("keydown", onKeyDown);

  // Bind close
  panel.querySelector("#close-drawer-btn").addEventListener("click", closeDrawer);

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeDrawer();
  });

  // Bind chips
  panel.querySelectorAll(".prompt-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      askQuestion(btn.dataset.q);
    });
  });

  // Bind form
  panel.querySelector("#drawer-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = panel.querySelector("#drawer-text-input");
    askQuestion(input.value);
  });

  setTimeout(renderMessages, 0);
  return backdrop;
}
