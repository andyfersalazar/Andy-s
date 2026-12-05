/* Holo service worker: app shell SWR, imágenes cache-first, APIs network-first con respaldo. */
const V = 'holo-v1'
const SHELL = `${V}-shell`, IMG = `${V}-img`, API = `${V}-api`
const IMG_MAX = 400

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(['./', './index.html'])).catch(() => {}))
  self.skipWaiting()
})
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => !k.startsWith(V)).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  )
})

async function trim(name, max) {
  const c = await caches.open(name)
  const keys = await c.keys()
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i])
}

async function cacheFirst(req, name) {
  const c = await caches.open(name)
  const hit = await c.match(req)
  if (hit) return hit
  const res = await fetch(req)
  if (res.ok || res.type === 'opaque') { c.put(req, res.clone()); trim(name, IMG_MAX) }
  return res
}

async function networkFirst(req, name, ms) {
  const c = await caches.open(name)
  try {
    const res = await Promise.race([fetch(req), new Promise((_, rj) => setTimeout(() => rj(new Error('timeout')), ms))])
    if (res.ok) c.put(req, res.clone())
    return res
  } catch (err) {
    const hit = await c.match(req)
    if (hit) return hit
    throw err
  }
}

async function swr(req, name) {
  const c = await caches.open(name)
  const hit = await c.match(req)
  const net = fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res }).catch(() => hit)
  return hit || net
}

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  const h = url.hostname
  if (h === 'images.pokemontcg.io' || h === 'assets.tcgdex.net' || h === 'fonts.gstatic.com') {
    e.respondWith(cacheFirst(req, IMG))
  } else if (h === 'api.pokemontcg.io' || h === 'api.tcgdex.net' || h === 'open.er-api.com') {
    e.respondWith(networkFirst(req, API, 12000))
  } else if (url.origin === self.location.origin || h === 'fonts.googleapis.com') {
    if (req.mode === 'navigate') e.respondWith(networkFirst(req, SHELL, 4000).catch(() => caches.match('./index.html')))
    else e.respondWith(swr(req, SHELL))
  }
})
