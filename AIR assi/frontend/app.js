/**
 * Air Quality Assistant - Application Bootstrap
 * Connects modular pages, client-side router, and auth guard.
 */

import { initRouter } from "./lib/router.js";
import { renderLoginPage } from "./pages/LoginPage.js";
import { renderRegisterPage } from "./pages/RegisterPage.js";
import { renderDashboardPage } from "./pages/DashboardPage.js";

// Restore stored theme or default to system preference
(function initTheme() {
  const saved = localStorage.getItem("aq_theme");
  if (saved) {
    document.documentElement.setAttribute("data-theme", saved);
  } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    document.documentElement.setAttribute("data-theme", "dark");
  } else {
    document.documentElement.setAttribute("data-theme", "light");
  }
})();

function start() {
  initRouter({
    "/": renderDashboardPage,
    "/login": renderLoginPage,
    "/register": renderRegisterPage
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start);
} else {
  start();
}
