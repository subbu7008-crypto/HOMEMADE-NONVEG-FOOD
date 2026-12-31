const CACHE_NAME = "hnf-pwa-v3";

const APP_FILES = [
  "./index.html",
  "./manifest.json"
];

// Install the new version immediately.
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_FILES);
    await self.skipWaiting();
  })());
});

// Remove old website caches.
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();

    await Promise.all(
      cacheNames
        .filter(name =>
          name.startsWith("hnf-pwa-") &&
          name !== CACHE_NAME
        )
        .map(name => caches.delete(name))
    );

    await self.clients.claim();
  })());
});

// Always get the latest website HTML from the network.
self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Do not intercept Supabase or external requests.
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request, {
          cache: "no-store"
        });

        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put("./index.html", response.clone());
        }

        return response;
      } catch (error) {
        return await caches.match("./index.html") ||
          new Response(
            "You are offline. Please check your internet connection.",
            { status: 503 }
          );
      }
    })());

    return;
  }

  const isStaticAsset = [
    "script", "style", "image", "font", "manifest"
  ].includes(request.destination);

  if (!isStaticAsset) return;

  event.respondWith((async () => {
    try {
      const response = await fetch(request);

      if (response.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }

      return response;
    } catch (error) {
      return await caches.match(request) ||
        new Response("Offline", { status: 503 });
    }
  })());
});