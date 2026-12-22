// Service worker: keeps a copy of the app on the phone, so it opens even in flight mode.
const CACHE = "billbook-v1";
const FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./libs/qrcode.min.js",
  "./icon-192.png",
  "./icon-512.png"
];

// First visit: save every file the app needs
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())
  );
});

// Remove copies saved by older versions
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Every request: answer from the saved copy first (works offline).
// If internet is there, quietly fetch a fresh copy for next time.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request).then((res) => {
      if (res && res.ok) cache.put(e.request, res.clone());
      return res;
    });
    if (saved) {
      e.waitUntil(fresh.catch(() => {}));
      return saved;
    }
    return fresh;
  })());
});