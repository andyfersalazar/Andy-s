// Sin conexión: primero la red para el código, primero la caché para lo pesado
const C = 'tempo-9', CORE = ['./', 'index.html', 'app.css', 'icono.svg', 'manifest.webmanifest', ...['main', 'ui', 'icons', 'fx', 'scenes', 'ideas', 'coach', 'armar', 'path', 'mail', 'store', 'board', 'engine', 'rival', 'play', 'review', 'train', 'learn', 'progreso', 'home', 'data-juego', 'data-lecciones', 'vendor/chess'].map(f => `js/${f}.js`), 'data/ejercicios.json', 'data/piezas/tempo.json', 'engine/stockfish.js', 'engine/stockfish-wasm.txt']
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('tempo-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())))
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !/^https?:/.test(u.protocol)) return
  const heavy = /engine\/|data\/|gstatic/.test(u.href), net = () => fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)) } return r })
  e.respondWith(heavy ? caches.match(e.request).then(r => r || net()) : net().catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())))
})
