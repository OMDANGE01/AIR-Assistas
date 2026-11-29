/**
 * Client-Side SPA Router with Auth Route Protection
 * Manages /login, /register, and protected / routes.
 */

import { subscribeAuth, getCurrentUser } from "./firebase.js";

let currentRoute = null;
let currentCleanup = null;
let routes = {};
let authResolved = false;
let authUser = null;

export function registerRoutes(routeMap) {
  routes = routeMap;
}

export function navigate(path, replace = false) {
  if (replace) {
    window.history.replaceState({}, "", path);
  } else {
    window.history.pushState({}, "", path);
  }
  handleRoute();
}

function renderAuthSkeleton() {
  const root = document.getElementById("root");
  if (!root) return;

  root.innerHTML = `
    <div style="min-height: 100vh; display: flex; flex-direction: column; background-color: var(--bg);">
      <header style="height: 64px; border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; padding: 0 var(--space-6); background: var(--surface);">
        <div class="skeleton" style="width: 180px; height: 28px; border-radius: 4px;"></div>
        <div class="skeleton" style="width: 220px; height: 36px; border-radius: 6px;"></div>
        <div class="skeleton" style="width: 90px; height: 36px; border-radius: 6px;"></div>
      </header>
      <main style="max-width: var(--max-width); width: 100%; margin: var(--space-8) auto; padding: 0 var(--space-6); display: grid; grid-template-columns: 2fr 1fr; gap: var(--space-6);">
        <div style="display: flex; flex-direction: column; gap: var(--space-6);">
          <div class="skeleton" style="height: 240px; border-radius: var(--radius-md);"></div>
          <div class="skeleton" style="height: 280px; border-radius: var(--radius-md);"></div>
          <div class="skeleton" style="height: 200px; border-radius: var(--radius-md);"></div>
        </div>
        <div style="display: flex; flex-direction: column; gap: var(--space-6);">
          <div class="skeleton" style="height: 340px; border-radius: var(--radius-md);"></div>
          <div class="skeleton" style="height: 380px; border-radius: var(--radius-md);"></div>
        </div>
      </main>
    </div>
  `;
}

export function handleRoute() {
  const root = document.getElementById("root");
  if (!root) return;

  // Show skeleton while auth is resolving
  if (!authResolved) {
    renderAuthSkeleton();
    return;
  }

  const rawPath = window.location.pathname || "/";
  // Normalize path (handle trailing slash except root)
  const path = rawPath.length > 1 && rawPath.endsWith("/") ? rawPath.slice(0, -1) : rawPath;

  // AUTH GUARD LOGIC
  const isLoggedIn = Boolean(authUser);

  if (!isLoggedIn) {
    // Unauthenticated user trying to access protected route (e.g. "/")
    if (path !== "/login" && path !== "/register") {
      navigate("/login", true);
      return;
    }
  } else {
    // Authenticated user trying to access /login or /register
    if (path === "/login" || path === "/register") {
      navigate("/", true);
      return;
    }
  }

  // Lookup target page handler
  const renderPage = routes[path] || routes["/"] || routes["/login"];
  if (!renderPage) return;

  // Cleanup prior route listeners if any
  if (typeof currentCleanup === "function") {
    try {
      currentCleanup();
    } catch (err) {
      console.warn("Error running route cleanup:", err);
    }
    currentCleanup = null;
  }

  currentRoute = path;
  root.innerHTML = "";
  currentCleanup = renderPage(root, { user: authUser, navigate });

  // Update Page Title
  if (path === "/login") {
    document.title = "Sign In | Air Quality Assistant";
  } else if (path === "/register") {
    document.title = "Create Account | Air Quality Assistant";
  } else {
    document.title = "Dashboard | Air Quality Assistant";
  }
}

/**
 * Initialize Router and Listeners
 */
export function initRouter(routeMap) {
  registerRoutes(routeMap);

  // Global click interceptor for SPA navigation
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[data-link]");
    if (link) {
      e.preventDefault();
      const href = link.getAttribute("href");
      if (href) navigate(href);
    }
  });

  // History popstate listener
  window.addEventListener("popstate", () => {
    handleRoute();
  });

  // Subscribe to Firebase Auth
  subscribeAuth((user) => {
    authResolved = true;
    authUser = user;
    handleRoute();
  });
}
