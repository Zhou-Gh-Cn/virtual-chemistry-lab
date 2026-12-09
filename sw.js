/* 由 scripts/build.mjs 生成；请修改 src/sw.template.js。 */
const CACHE = 'virtual-chemistry-lab-v151-noncommercial1';
const ASSETS = [
  "./index.html",
  "./privacy.html",
  "./manifest.webmanifest",
  "./css/base.css?v=b9805b9b",
  "./css/layout.css?v=78b20ecb",
  "./css/shelf.css?v=69e700c3",
  "./css/bench.css?v=81068028",
  "./css/panels.css?v=42e6b29e",
  "./css/responsive.css?v=f6b7be64",
  "./css/theme.css?v=797a3c97",
  "./css/advanced.css?v=ba7158d0",
  "./js/stage3d.bundle.js?v=ae5a797b",
  "./js/reagent-catalog.js?v=2bce13ee",
  "./js/thermo.js?v=5ad01d2f",
  "./js/app.js?v=369cd507",
  "./js/advanced-lab.js?v=dd7822f6",
  "./models/conical.glb",
  "./models/crucible.glb",
  "./models/flask.glb",
  "./models/gasjar.glb",
  "./models/trough.glb",
  "./models/tube.glb",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-192.png",
  "./icons/icon-maskable-512.png",
  "./icons/icon-180.png",
  "./licenses/LICENSE",
  "./licenses/NOTICE",
  "./licenses/NONCOMMERCIAL.md",
  "./licenses/THIRD_PARTY_NOTICES.md",
  "./licenses/COPYRIGHT_AUDIT.md",
  "./licenses/DISCLAIMER.md"
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.match('./index.html')));
    return;
  }

  event.respondWith(
    caches.match(event.request).then(hit => {
      if (hit) return hit;
      return fetch(event.request).then(response => {
        if (response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(event.request, copy)).catch(() => {});
        }
        return response;
      });
    })
  );
});
