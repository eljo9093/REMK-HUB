const CACHE_NAME = 'remk-v41-6-1-vollapk';
const CORE_ASSETS = [
  './',
  './index.html',
  './datenschutz.html',
  './remk-styles.css',
  './remk-data-bridge.js',
  './manifest.json',
  './modules/remk-bus.js',
  './modules/cafm-aufgaben.js',
  './modules/cafm-kalender.js',
  './modules/cafm-lager-einkauf.js',
  './modules/cafm-objekte-dms.js',
  './modules/cafm-zaehler.js',
  './modules/cafm-verleih.js',
  './modules/cafm-finanzen.js',
  './modules/cafm-bilder.js',
  './modules/cafm-personen.js',
  './modules/remk-wheel.js',
  './app-study/index.html',
  './app-study/courses/remk_grundlagen.js',
  './app-360/index.html',
  './app-360/remk_360_db_rezepte_bundle.js',
  './app-360/remk_v40_engine.js',
  './app-360/remk_360_db_uebungen_bundle.js',
  './app-360/lz-string.min.js',
  './app-360/icon-192.png',
  './app-360/icon-512.png'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.map((k) => (k !== CACHE_NAME ? caches.delete(k) : Promise.resolve())))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(event.request)
      .then((resp) => {
        if (resp && resp.status === 200) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        }
        return resp;
      })
      .catch(() => caches.match(event.request))
  );
});
