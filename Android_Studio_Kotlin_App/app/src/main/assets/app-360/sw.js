const CACHE_NAME = 'remk-app-v41-6-vollapk';
const ASSETS = [
  './',
  './index.html',
  './remk_science_brain.json',
  './manifest.json',
  './logo.jpg',
  './icon-192.png',
  './icon-512.png',
  './lz-string.min.js',
  './remk_360_db_rezepte_bundle.js',
  './remk_v40_engine.js',
  './remk_360_db_uebungen_bundle.js'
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
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});
