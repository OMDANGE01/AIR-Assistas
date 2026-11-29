// Air Quality Assistant - Service Worker v2.2
const CACHE_NAME = 'air-quality-assistant-v2.4';

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.svg',
  '/styles/tokens.css',
  '/styles/main.css?v=2.4',
  '/app.js?v=2.4',
  '/lib/api.js',
  '/lib/i18n.js',
  '/lib/firebase.js',
  '/lib/router.js',
  '/pages/DashboardPage.js',
  '/pages/LoginPage.js',
  '/pages/RegisterPage.js',
  '/components/Navbar.js',
  '/components/AqiHero.js',
  '/components/DailyRoutine.js',
  '/components/ImpactDashboard.js',
  '/components/IndoorHacks.js',
  '/components/SustainableAlternatives.js',
  '/components/DayPlannerModal.js',
  '/components/SmokeSpotterModal.js',
  '/components/ProfileModal.js',
  '/components/AiAssistant.js',
  '/components/Pollutants.js',
  '/components/TrendChart.js',
  '/components/HealthAdvice.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('[SW] Pre-caching asset warning:', err);
      });
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // For API telemetry requests, try network first, then return last cached or safe fallback
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response.status === 200 && event.request.method === 'GET') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(event.request);
          if (cached) return cached;
          return new Response(JSON.stringify({ offline: true, error: "Network unavailable. Serving offline mode." }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          });
        })
    );
    return;
  }

  // For static app assets, use Stale-While-Revalidate
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchPromise = fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone));
          }
          return networkResponse;
        })
        .catch(() => cachedResponse);

      return cachedResponse || fetchPromise;
    })
  );
});
