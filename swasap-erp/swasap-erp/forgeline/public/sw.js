// Forgeline ERP v2.0 - Progressive Web App Service Worker
const CACHE_NAME = "forgeline-erp-cache-v2";

// Core static assets to cache on load
const ASSETS_TO_CACHE = [
  "/",
  "/index.html",
  "/src/main.tsx",
  "/src/App.tsx",
  "/src/index.css"
];

// Installation event: cache core assets
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => {
      return self.skipWaiting(); // Force active immediately on update
    })
  );
});

// Activation event: clean up stale caches from older builds
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME) {
            console.log("[ServiceWorker] Clearing old cache store:", name);
            return caches.delete(name);
          }
        })
      );
    }).then(() => {
      return self.clients.claim(); // Immediately control all tabs
    })
  );
});

// Fetch event: Network-first approach with cache fallback for optimum cloud sync
self.addEventListener("fetch", (event) => {
  // Only intercept GET requests for assets, bypass API routes so cloud database reads are always live
  if (event.request.method !== "GET" || event.request.url.includes("/api/")) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // If successful network response, dynamic cache it
        if (response && response.status === 200 && response.type === "basic") {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return response;
      })
      .catch(() => {
        // Network offline, pull from fallback cache
        return caches.match(event.request);
      })
  );
});
