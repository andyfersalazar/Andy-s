// Sin conexión y aperturas instantáneas: todo sale de la caché. Cada versión trae la suya completa (la sella tools/ajedrez/empaqueta.mjs),
// así que nunca se mezclan archivos de dos versiones; la nueva se descarga detrás y entra en la siguiente apertura.
const C = 'tempo-409fa7f176', CORE = ['./', 'app.css', 'onest.woff2', 'icono.svg', 'manifest.webmanifest', 'js/app.js', 'data/reto.json', 'data/ejercicios.json', 'data/piezas/tempo.json'], HEAVY = ['engine/stockfish.js', 'engine/stockfish-wasm.txt']
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('tempo-') && x !== C && x !== 'tempo-motor').map(x => caches.delete(x)))).then(() => self.clients.claim()).then(() => caches.open('tempo-motor')).then(async c => { for (const u of HEAVY) if (!await c.match(u)) await c.add(u).catch(() => {}) })))
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return
  const store = /engine\//.test(u.pathname) ? 'tempo-motor' : C, key = e.request.mode === 'navigate' ? './' : e.request
  e.respondWith(caches.open(store).then(c => c.match(key, { ignoreSearch: true }).then(r => r || fetch(e.request).then(n => { if (n.ok) c.put(key, n.clone()); return n }))))
})
