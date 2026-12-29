
const CACHE_NAME = "kiiwa-shop-v3";

const APP_FILES = [
  "./",
  "./index.html",
  "./admin.html",
  "./manifest.json",
  "./phones.webp",
  "./radios.jpeg",
  "./camera.webp",
  "./bulbs.jpeg",
  "./earphones.webp",
  "./headsets.webp",
  "./sounds.jpeg",
  "./television.jpeg",
  "./banner.jpeg",
  "./microphone.jpeg",
  "./others.jpeg",
  "./solar.jpeg",
  "./services.jpeg",
  "./usb.jpeg",
  "./wires.jpeg"
];

self.addEventListener("install", event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      await Promise.all(
        APP_FILES.map(async file => {
          try {
            const url = new URL(
              file,
              self.registration.scope
            ).href;

            await cache.add(url);
          } catch (error) {
            console.warn("Could not cache:", file);
          }
        })
      );

      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter(key =>
            key.startsWith("kiiwa-shop-") &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      );

      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    !url.href.startsWith(self.registration.scope)
  ) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const isAdminPage =
          url.pathname.endsWith("/admin.html");

        const fallbackUrl = new URL(
          isAdminPage ? "./admin.html" : "./index.html",
          self.registration.scope
        ).href;

        try {
          const response = await fetch(request);

          if (response.ok) {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(request, response.clone());
          }

          return response;

        } catch (error) {
          return (
            await caches.match(request) ||
            await caches.match(fallbackUrl) ||
            Response.error()
          );
        }
      })()
    );

    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);

      if (cached) {
        event.waitUntil(
          fetch(request)
            .then(response => {
              if (response.ok) {
                return cache.put(request, response.clone());
              }
            })
            .catch(() => {})
        );

        return cached;
      }

      try {
        const response = await fetch(request);

        if (response.ok) {
          await cache.put(request, response.clone());
        }

        return response;

      } catch (error) {
        return Response.error();
      }
    })()
  );
});
