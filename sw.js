const CACHE = 'virtual-chemistry-lab-v17';
const ASSETS = [
  './index.html',
  './manifest.webmanifest',
  './css/base.css?v=7',
  './css/layout.css?v=7',
  './css/shelf.css?v=8',
  './css/bench.css?v=7',
  './css/panels.css?v=7',
  './css/responsive.css?v=8',
  './css/theme.css?v=21',
  './css/advanced.css?v=1',
  './js/reagent-catalog.js?v=2',
  './js/app.js?v=27',
  './js/advanced-lab.js?v=1',
  './js/stage3d.bundle.js?v=15',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './icons/icon-180.png'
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
    event.respondWith(
      fetch(event.request).catch(() => caches.match('./index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then(hit => {
      if (hit) return hit;
      return fetch(event.request).then(response => {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(event.request, copy)).catch(() => {});
        return response;
      });
    })
  );
});





