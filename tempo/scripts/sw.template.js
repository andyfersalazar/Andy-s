/* Tempo sin conexión: la aplicación se guarda entera; el motor potente, justo después. */
const APP = __APP__, MOTOR = __MOTOR__, CORE = __CORE__, ENGINE = __ENGINE__;

self.addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('tempo-') && k !== APP && k !== MOTOR) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => {
  if (e.data === 'motor') e.waitUntil((async () => { const c = await caches.open(MOTOR); for (const f of ENGINE) if (!(await c.match(f))) await c.add(f).catch(() => {}); })());
  if (e.data === 'actualizar') self.skipWaiting();
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    if (r.mode === 'navigate') return (await (await caches.open(APP)).match('./')) ?? fetch(r);
    const name = u.pathname.includes('/motor/') ? MOTOR : APP, hit = await (await caches.open(name)).match(r, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(r);
    if (res.ok && res.status === 200) { const copy = res.clone(); e.waitUntil(caches.open(name).then(c => c.put(r, copy))); }
    return res;
  })());
});
