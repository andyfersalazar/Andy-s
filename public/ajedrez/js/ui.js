// Navegación, hojas, avisos y utilidades de interfaz
import { S, save } from './store.js'
import { opts, play, buzz, tween } from './fx.js'
export const $ = (s, r = document) => r.querySelector(s)
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const P = {
  hoy: 'M4 11l8-7 8 7v8a1.5 1.5 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 19zM9.500 20v-6h5v6', jugar: 'M8 20h8M9 20c0-4 1.500-5 1.500-8h3c0 3 1.500 4 1.500 8M9 12h6M12 12a4 4 0 1 1 0-8 4 4 0 0 1 0 8', aprender: 'M12 6.500C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500v13', perfil: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4.500 20c.8-3.500 3.800-5 7.500-5s6.700 1.500 7.500 5',
  ice: 'M12 3l7 3v5.500c0 4.500-3 7.700-7 9.500-4-1.800-7-5-7-9.500V6zM9 12l2.200 2.200L15.500 10', send: 'M4 12l16-8-6 16-3-6.500z', path: 'M7 20a3 3 0 1 0 0-6 3 3 0 0 0 0 6M17 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M10 17h5a3.500 3.500 0 0 0 0-7H9a3 3 0 0 1 0-6h5',
  vol: 'M4 10v4h4l5 4V6l-5 4zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11', mute: 'M4 10v4h4l5 4V6l-5 4zM17 10l4 4M21 10l-4 4',
  edit: 'M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500', erase: 'M9 20h11M5 14l8.500-8.500a2 2 0 0 1 2.800 0l2.700 2.700a2 2 0 0 1 0 2.800L10.500 19.500H8l-3-3a1.800 1.800 0 0 1 0-2.500M10 9l5.500 5.500',
  plan: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M15.500 8.500l-2 5-5 2 2-5z',
  back: 'M14.500 5l-7 7 7 7', close: 'M6 6l12 12M18 6L6 18', undo: 'M9 14l-5-5 5-5M4 9h10a6 6 0 0 1 0 12h-3', hint: 'M9.500 18h5M10.500 21h3M12 3a6 6 0 0 0-3.500 10.900c.7.6 1 1.100 1 2.100h5c0-1 .3-1.500 1-2.100A6 6 0 0 0 12 3', flip: 'M7 4v14M3.500 14.500L7 18l3.500-3.500M17 20V6M13.500 9.500L17 6l3.500 3.500', flag: 'M6 21V4M6 5h11l-2 4 2 4H6', next: 'M9.500 5l7 7-7 7', first: 'M17 5l-7 7 7 7M7 5v14', last: 'M7 5l7 7-7 7M17 5v14', style: 'M12 3a9 9 0 1 0 0 18c1.500 0 2-1 1.500-2.200-.6-1.500.3-2.800 2-2.800H18a3 3 0 0 0 3-3c0-5.500-4-10-9-10M7.500 11.500h.01M10.500 7.500h.01M15 8h.01', flame: 'M12 3c.5 3.500 5.500 5.500 5.500 11a5.500 5.500 0 0 1-11 0c0-2 1-3.500 2-4.500.3 1.500 1 2.200 1.700 2.500C10 9 10 6 12 3', check: 'M5 12.500l4.500 4.500L19 7.500', star: 'M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z', bolt: 'M13 3L5 14h6l-1 7 8-11h-6z', target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 12h.01', repeat: 'M4 11a7 7 0 0 1 12-4l3 3M19 5v5h-5M20 13a7 7 0 0 1-12 4l-3-3M5 19v-5h5', chart: 'M4 19h16M5 15l4-5 4 3 6-8', two: 'M8.500 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M3 19c.4-3 2.500-4.500 5.500-4.500S13.600 16 14 19M15.500 11a3 3 0 0 0 0-6M17 14.700c2.300.4 3.700 1.800 4 4.300', book: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11', crown: 'M4 18h16M4.500 15L3 7l5 3.500L12 5l4 5.500L21 7l-1.500 8z', dots: 'M5 12h.01M12 12h.01M19 12h.01', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', trash: 'M5 7h14M10 11v6M14 11v6M7 7l1 13h8l1-13M9 7V4h6v3', play: 'M7 4.500l12 7.500-12 7.500z', cap: 'M2 9l10-5 10 5-10 5zM6 11.500V16c2 2.500 10 2.500 12 0v-4.500', gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',
}
export const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`
export const btn = (a, label, c = '', icon) => `<button class="btn ${c}" data-a="${a}">${icon ? ic(icon) : ''}<span>${label}</span></button>`
export const ring = (v, inner = '', c = '') => `<span class="rg ${c}" style="--v:${Math.max(0, Math.min(1, v))}"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.500"/><circle class="f" pathLength="1" cx="18" cy="18" r="15.500"/></svg><span>${inner}</span></span>`
export const bar = v => `<span class="pbar"><i style="transform:scaleX(${Math.max(0, Math.min(1, v))})"></i></span>`
export const stars = n => `<span class="stars" aria-label="${n} de 3 estrellas">${[1, 2, 3].map(i => ic('star', i <= n ? 'on' : '')).join('')}</span>`
export const pc = (id, c = '') => `<i class="im pcs ${id} ${c}" aria-hidden="true"></i>`

// Actualiza un bloque tocando solo lo que cambia: sin reconstruir, sin parpadeo y sin perder el desplazamiento
export function patch(el, html) { if (!el.firstChild) { el.innerHTML = html; return } const t = document.createElement('template'); t.innerHTML = html; kids(el, t.content) }
function kids(a, b) {
  const A = [...a.childNodes], B = [...b.childNodes]; for (let i = A.length - 1; i >= B.length; i--) A[i].remove()
  B.forEach((y, i) => { const x = A[i]; if (!x) return a.append(y); if (x.nodeName !== y.nodeName) return x.replaceWith(y); if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; return }
    for (const { name } of [...x.attributes]) if (name !== 'src' && !y.hasAttribute(name)) x.removeAttribute(name); for (const { name, value } of y.attributes) if (x.getAttribute(name) !== value) x.setAttribute(name, value); kids(x, y) })
}

// ---- pantallas ----
const screens = {}; export const register = (name, fn) => screens[name] = fn
export const TABS = ['hoy', 'jugar', 'aprender', 'perfil']
let now = null, params = {}, prev = ''; const stack = []
export function go(name, p) { if (name === now?.name) { params[name] = p; return show(name) } params[name] = p; location.hash = name }
export const swap = name => location.replace('#' + name) // sin dejar rastro en el historial
export function back(to) { const p = stack[stack.length - 2]; if (p && (!to || p === to)) history.back(); else go(to || 'hoy') }
export function show(name) {
  if (name.startsWith('r=')) { params.correo = { code: decodeURIComponent(name.slice(2)) }; return location.replace('#correo') }
  if (!screens[name]) name = 'hoy'; now?.leave?.(); closeSheet(true)
  if (stack[stack.length - 2] === name) stack.pop(); else if (stack[stack.length - 1] !== name) stack.push(name)
  const tab = TABS.includes(name), dir = tab && TABS.includes(prev) ? (TABS.indexOf(name) > TABS.indexOf(prev) ? 'r' : 'l') : tab ? 'b' : 'u'; prev = name
  document.body.classList.toggle('stage', !tab); document.querySelectorAll('#nav a').forEach(a => { const on = a.hash === '#' + name; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current') })
  const v = document.createElement('main'); v.id = 'view'; v.className = 'v-' + name + ' in-' + dir; $('#view').replaceWith(v)
  now = { name, ...(screens[name](v, params[name] || {}) || {}) }; now.name = name
}
export const refresh = () => now && show(now.name)
export const here = () => now?.name
addEventListener('hashchange', () => show(location.hash.slice(1) || 'hoy'))
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const [a, ...x] = b.dataset.a.split(':'), arg = x.join(':'), box = b.closest('.sheet'), f = box?._acts?.[a] || now?.acts?.[a] || common[a]
  if (f) { if (!b.classList.contains('sq')) buzz(5); f(arg, b) }
})
addEventListener('keydown', e => { if (e.key === 'Escape' && $('.sheet')) return closeSheet(); if (!/INPUT|TEXTAREA/.test(e.target.tagName)) now?.key?.(e) })
const common = { go: n => go(n), back: () => back(), close: () => closeSheet() }

// ---- hoja inferior con arrastre para cerrar ----
let onClose = null, focus0 = null
export function sheet(html, acts = {}, { close, lock, cls = '' } = {}) {
  closeSheet(true); focus0 = document.activeElement; const w = document.createElement('div'); w.className = 'scrim'; w.innerHTML = `<section class="sheet ${cls}" role="dialog" aria-modal="true" tabindex="-1">${lock ? '' : '<button class="grab" data-a="close" aria-label="Cerrar"></button>'}<div class="body">${html}</div></section>`
  document.body.append(w); const s = $('.sheet', w); s._acts = acts; onClose = close; s.focus({ preventScroll: true })
  if (!lock) {
    w.addEventListener('pointerdown', e => { if (e.target === w) closeSheet() }); let y0 = null, dy = 0; const g = $('.grab', s)
    g.addEventListener('pointerdown', e => { y0 = e.clientY; dy = 0; g.setPointerCapture(e.pointerId); s.style.transition = 'none' }); g.addEventListener('pointermove', e => { if (y0 != null) { dy = Math.max(0, e.clientY - y0); s.style.transform = `translateY(${dy}px)` } })
    const end = () => { if (y0 == null) return; y0 = null; s.style.transition = ''; if (dy > 80) closeSheet(); else s.style.transform = '' }; g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end); g.addEventListener('click', e => { if (dy > 4) e.stopPropagation() }, true)
  }
  w.addEventListener('keydown', e => { if (e.key !== 'Tab') return; const f = [...s.querySelectorAll('button,a,input,textarea')].filter(x => !x.disabled); if (!f.length) return; if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === s)) { e.preventDefault(); f.at(-1).focus() } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus() } })
  return s
}
export function closeSheet(silent) { const w = $('.scrim:not(.bye)'); if (!w) return; const f = onClose; onClose = null; w.classList.add('bye'); setTimeout(() => w.remove(), 220); if (!silent) { f?.(); focus0?.isConnected && focus0.focus?.({ preventScroll: true }) } }
export function toast(html, kind = '', ms = 2600) { const t = document.createElement('div'); t.className = 'toast ' + kind; t.innerHTML = html; const b = $('#toasts'); while (b.children.length > 1) b.firstChild.remove(); b.append(t); setTimeout(() => { t.classList.add('bye'); setTimeout(() => t.remove(), 250) }, ms) }
export const say = t => { $('#say').textContent = t }
export function count(e, to, from = 0, ms = 900, suf = '') { if (!e) return; tween(ms, k => { e.textContent = Math.round(from + (to - from) * k) + suf }, null, t => 1 - (1 - t) ** 4) }
export async function copy(t) { try { await navigator.clipboard.writeText(t); toast('Copiado') } catch { sheet(`<h2>Copia el texto</h2><textarea id="copia" readonly rows="6">${esc(t)}</textarea>`); $('#copia').select() } }

// ---- apariencia ----
export const BOARDS = { pizarra: ['Pizarra', '#e9edf0', '#8ea4b4'], marmol: ['Mármol', '#f4f4f2', '#b1b5ba'], arena: ['Arena', '#f6eddd', '#cfb18a'], roble: ['Roble', '#f0d9b5', '#b58863'], nogal: ['Nogal', '#e2c094', '#80543a'], club: ['Club', '#eeeed5', '#779958'], oceano: ['Océano', '#e0eaf3', '#5e8bb3'], ciruela: ['Ciruela', '#f0e8f1', '#a088ab'], coral: ['Coral', '#fdeee8', '#e39c88'], menta: ['Menta', '#e9f4ef', '#7db3a0'], tinta: ['Tinta', '#d6d9df', '#5a6170'], papel: ['Papel', '#ffffff', '#d3d6db'] }
export const SETS = { tempo: 'Tempo', cobre: 'Cobre', moderna: 'Moderna', clasica: 'Clásica', merida: 'Mérida', torneo: 'Torneo', marfil: 'Marfil', nogal: 'Nogal', coral: 'Coral', celta: 'Celta', fantasia: 'Fantasía', papel: 'Papel', bolsillo: 'Bolsillo' }
export const ACCENTS = { bermellon: ['Bermellón', '#d93a1f', '#ff6a4d'], cobalto: ['Cobalto', '#1d5bf0', '#6d98ff'], esmeralda: ['Esmeralda', '#0a7d52', '#3fc48d'], violeta: ['Violeta', '#6740dc', '#a08aff'], frambuesa: ['Frambuesa', '#b8215f', '#ff6fa3'], grafito: ['Grafito', '#2a2f3a', '#dfe3ea'] }
const cache = {}
export const loadSet = id => cache[id] ||= fetch(`data/piezas/${id}.json`).then(r => { if (!r.ok) throw Error(id); return r.json() }).catch(e => { delete cache[id]; throw e })
export const uri = s => 'data:image/svg+xml,' + encodeURIComponent(s)
export async function look() {
  const s = S.set, r = document.documentElement, dark = s.theme === 'dark' || (s.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches)
  r.dataset.ui = dark ? 'dark' : 'light'; const b = BOARDS[s.board] || BOARDS.pizarra, a = ACCENTS[s.accent] || ACCENTS.bermellon
  const v = { '--bl': b[1], '--bd': b[2], '--accent': a[dark ? 2 : 1], '--on': dark ? '#14161b' : '#fff' }; for (const k in v) r.style.setProperty(k, v[k])
  r.classList.toggle('veta', !!s.veta); $('meta[name=theme-color]').content = dark ? '#101216' : '#ffffff'; try { localStorage.setItem('tempo.ui', JSON.stringify({ d: r.dataset.ui, v })) } catch {}
  Object.assign(opts, { speed: s.speed, sound: s.sound, haptic: s.haptic, fx: s.fx })
  try { const o = await loadSet(SETS[s.pieces] ? s.pieces : 'tempo'); if (S.set.pieces !== s.pieces) return; $('#pieces').textContent = Object.entries(o).map(([k, x]) => `.im.${k}{background-image:url("${uri(x)}")}`).join('\n') } catch { if (s.pieces !== 'tempo') { s.pieces = 'tempo'; look() } }
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => S.set.theme === 'auto' && look())
export function setLook(p) { Object.assign(S.set, p); save(true); return look() }

export const uci = m => ({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] })
// Estructura común de las pantallas con tablero
export function layout(v, { title = '', right = '', pre = '', post = '', side = '', chrome = 300, head, ev }) {
  v.innerHTML = `<div class="play" style="--chrome:${chrome}px"><div class="top"><button class="ibtn" data-a="back" aria-label="Volver">${ic('back')}</button>${head || `<div class="ttl">${title}</div>`}${right || `<button class="ibtn" data-a="go:estilo" aria-label="Apariencia">${ic('style')}</button>`}</div><div class="main">${pre}<div class="bw">${ev ? '<div class="ev"><i></i></div>' : ''}</div>${post}</div><div class="side">${side}</div></div>`
}
