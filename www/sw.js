const CACHE_NAME = 'pop-beat-v34';
const ASSETS = [
  './',
  './index.html',
  './privacy.html',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './og-card.png',
  './css/style.css',
  './js/config.js',
  './js/main.js',
  './js/game.js',
  './js/renderer.js',
  './js/shapes.js',
  './js/audio.js',
  './js/bgm.js',
  './js/relics.js',
  './js/daily.js',
  './js/achievements.js',
  './js/missions.js',
  './js/leaderboard.js',
  './js/pvp.js',
  './js/skins.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
