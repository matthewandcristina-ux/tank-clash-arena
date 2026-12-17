const prefix = `tank-clash-arena:${self.registration.scope}:`;
const cacheName = `${prefix}4`;
const assets = ["./", "./manifest.webmanifest", "./app-install.js?refresh=2",
  "./roaming-180.png?v=2", "./roaming-192.png?v=2", "./roaming-512.png?v=2"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(assets)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys
    .filter((key) => key.startsWith(prefix) && key !== cacheName).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      try {
        const response = await fetch(request, { cache: "no-store" });
        if (response.ok && ["", "index.html"].includes(new URL(request.url).pathname.slice(new URL(self.registration.scope).pathname.length))) {
          await cache.put("./", response.clone()).catch(() => {});
        }
        return response;
      } catch {
        return (await cache.match("./")) || Response.error();
      }
    })());
  } else if (assets.slice(1).some((asset) => new URL(asset, self.registration.scope).href === request.url)) {
    event.respondWith(fetch(request).catch(() => caches.open(cacheName).then((cache) => cache.match(request))));
  }
});
