// Service worker de Tempo. La interfaz se guarda al instalar; motores, redes y ejercicios, después (mensaje «todo») o al usarlos.
const V = '__V__', CORE = __CORE__, REST = __REST__, BIG = __BIG__
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(async c => {
  const old = (await caches.keys()).filter(k => k.startsWith('tempo-') && k !== V) // lo que no cambia se copia de la versión anterior
  for (const u of BIG) for (const k of old) { const r = await (await caches.open(k)).match(u); if (r) { await c.put(u, r); break } }
  await c.addAll(CORE)
}).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('tempo-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())))
self.addEventListener('message', e => { if (e.data === 'todo') e.waitUntil(caches.open(V).then(async c => { for (const u of [...REST, ...BIG]) if (!await c.match(u)) try { await c.add(u) } catch { /* se intentará en la próxima visita */ } })) })
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return
  const key = e.request.mode === 'navigate' ? './' : e.request
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(key, { ignoreSearch: true, ignoreVary: true }); if (hit) return hit
    const r = await fetch(e.request); if (r.ok && u.href.startsWith(self.registration.scope)) c.put(key, r.clone()); return r
  }))
})
