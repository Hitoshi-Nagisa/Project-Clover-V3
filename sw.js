const CACHE = "project-clover-v3-shell-2";
const FILES = ["./", "./index.html", "./styles.css", "./app.js", "./manifest.webmanifest"];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(FILES);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    // Delete only the previous Clover V3 shell cache. Never delete unrelated caches
    // that may belong to libraries or model storage.
    const keys = await caches.keys();
    await Promise.all(keys.filter(key =>
      key.startsWith("project-clover-v3-shell-") && key !== CACHE
    ).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || request.method !== "GET") return;

  // HTML and app code are network-first so GitHub Pages updates are not hidden
  // behind an old shell cache. Cached files remain a fallback when offline.
  const isAppFile = ["./", "./index.html", "./app.js", "./styles.css", "./manifest.webmanifest"]
    .some(path => new URL(path, self.location.href).pathname === url.pathname);

  if (isAppFile) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const fresh = await fetch(request, { cache: "no-store" });
        if (fresh && fresh.ok) await cache.put(request, fresh.clone());
        return fresh;
      } catch {
        return (await cache.match(request)) || Response.error();
      }
    })());
  }
});
