// Offline support: cache-first for app shell, stale-while-revalidate for fonts.
const VERSION = 'odisea-v2';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/ui/dom.js', 'js/ui/board.js', 'js/ui/game.js', 'js/ui/screens.js', 'js/ui/fx.js', 'js/ui/audio.js', 'js/ui/rules.js', 'js/ui/academy.js',
  'js/core/rng.js', 'js/core/solver.js', 'js/core/generator.js', 'js/core/variants.js', 'js/core/techniques.js', 'js/academy/lessons.js', 'js/academy/examples.js',
  'js/game/store.js', 'js/game/levels.js', 'js/game/achievements.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req).then((res) => {
        if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
