const CACHE_NAME = 'remk-app-v45-1-3-vollapk';
const ASSETS = [
  './',
  './index.html',
  './remk_360_styles_bundle.css',
  './remk_science_brain.json',
  './manifest.json',
  './logo.jpg',
  './icon-192.png',
  './icon-512.png',
  './lz-string.min.js',
  './remk_360_db_rezepte_bundle.js',
  './remk_v40_engine.js',
  './remk_360_db_uebungen_bundle.js',
  './remk_360_legacy_compat_bundle.js',
  './remk_360_visuals_bundle.js',
  './remk_360_ui_bundle.js',
  './remk_nutrition_v2.js'
];
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS).catch(() => {})));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.map((k) => k !== CACHE_NAME ? caches.delete(k) : Promise.resolve()))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((resp) => {
        if (resp && resp.status === 200) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, clone)).catch(() => {});
        }
        return resp;
      })
      .catch(() => caches.match(e.request))
  );
});
