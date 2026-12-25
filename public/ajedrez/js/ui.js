// Navegación, hojas, avisos y utilidades de interfaz
import { S, save } from './store.js'
import { opts, play, buzz, tween, reduced } from './fx.js'
import { LINE, FILL } from './icons.js'
export const $ = (s, r = document) => r.querySelector(s)
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
// Iconos de línea; con «fill» se usa la versión rellena. Las piezas (P N B R Q K) son siempre rellenas.
export const ic = (n, c = '') => /^[PNBRQK]$/.test(n) || / ?fill/.test(c) ? `<svg class="ic fl ${c}" data-i="${n}" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${FILL[n]}"/></svg>` : `<svg class="ic ${c}" data-i="${n}" viewBox="0 0 24 24" aria-hidden="true"><path d="${LINE[n]}"/></svg>`
export const btn = (a, label, c = '', icon) => `<button class="btn ${c}" data-a="${a}">${icon ? ic(icon) : ''}<span>${label}</span></button>`
export const ring = (v, inner = '', c = '') => `<span class="rg ${c}" style="--v:${Math.max(0, Math.min(1, v))}"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.500"/><circle class="f" pathLength="1" cx="18" cy="18" r="15.500"/></svg><span>${inner}</span></span>`
export const bar = v => `<span class="pbar"><i style="transform:scaleX(${Math.max(0, Math.min(1, v))})"></i></span>`
export const stars = n => `<span class="stars" aria-label="${n} de 3 estrellas">${[1, 2, 3].map(i => ic('star', 'fill' + (i <= n ? ' on' : ''))).join('')}</span>`
export const pc = (id, c = '') => `<i class="im pcs ${id} ${c}" aria-hidden="true"></i>`

// Control segmentado: el fondo se desliza hasta la opción elegida
export const seg = (a, L, cur) => `<div class="seg" style="--n:${L.length};--i:${Math.max(0, L.findIndex(([k]) => String(k) === String(cur)))}">${L.map(([k, n]) => `<button class="${String(k) === String(cur) ? 'on' : ''}" aria-pressed="${String(k) === String(cur)}" data-a="${a}:${k}">${n}</button>`).join('')}</div>`
// Fila de lista: icono sin caja, texto y un remate a la derecha
export const row = (a, icon, h, d = '', r = ic('next', 'sml'), x = '') => `<button class="li" data-a="${a}" ${x}>${icon ? (icon[0] === '<' ? icon : ic(icon)) : ''}<span class="g"><h3>${h}</h3>${d ? `<p>${d}</p>` : ''}</span>${r}</button>`
// Pestañas con subrayado que viaja
export const tabs = (L, cur) => `<div class="tabs" role="tablist">${L.map(([k, n]) => `<button role="tab" class="${k === cur ? 'on' : ''}" aria-selected="${k === cur}" data-a="tab:${k}">${n}</button>`).join('')}<i></i></div>`
export function tabTo(el, cur, quiet) { let on; el.querySelectorAll('button').forEach(b => { const y = b.dataset.a === 'tab:' + cur; b.classList.toggle('on', y); b.setAttribute('aria-selected', y); if (y) on = b }); const i = el.lastElementChild; if (quiet) i.style.transition = 'none'; i.style.transform = `translateX(${on.offsetLeft}px) scaleX(${on.offsetWidth / 100})`; if (quiet) { void i.offsetWidth; i.style.transition = '' } el.scrollTo({ left: on.offsetLeft - el.clientWidth / 2 + on.offsetWidth / 2, behavior: quiet || reduced() ? 'auto' : 'smooth' }) }

// Actualiza un bloque tocando solo lo que cambia: sin reconstruir, sin parpadeo y sin perder el desplazamiento
export function patch(el, html) { if (!el.firstChild) { el.innerHTML = html; return } const t = document.createElement('template'); t.innerHTML = html; kids(el, t.content) }
function kids(a, b) {
  const A = [...a.childNodes], B = [...b.childNodes]; for (let i = A.length - 1; i >= B.length; i--) A[i].remove()
  B.forEach((y, i) => { const x = A[i]; if (!x) return a.append(y); if (x.nodeName !== y.nodeName) return x.replaceWith(y); if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; return }
    for (const { name } of [...x.attributes]) if (name !== 'src' && !y.hasAttribute(name)) x.removeAttribute(name); for (const { name, value } of y.attributes) if (x.getAttribute(name) !== value) x.setAttribute(name, value); kids(x, y) })
}

// ---- pantallas ----
const screens = {}; export const register = (name, fn) => screens[name] = fn
export const TABS = ['hoy', 'jugar', 'entrenar', 'progreso'], OLD = { aprender: 'entrenar', perfil: 'progreso' }
let now = null, params = {}, prev = ''; const stack = []
export function go(name, p) { if (name === now?.name) { params[name] = p; return show(name) } params[name] = p; location.hash = name }
export const swap = name => location.replace('#' + name) // sin dejar rastro en el historial
export function back(to) { const p = stack[stack.length - 2]; if (p && (!to || p === to)) history.back(); else go(to || 'hoy') }
export function show(name) {
  if (name.startsWith('r=')) { params.correo = { code: decodeURIComponent(name.slice(2)) }; return location.replace('#correo') }
  if (OLD[name]) return location.replace('#' + OLD[name]); if (!screens[name]) name = 'hoy'; now?.leave?.(); closeSheet(true)
  if (stack[stack.length - 2] === name) stack.pop(); else if (stack[stack.length - 1] !== name) stack.push(name)
  const tab = TABS.includes(name), dir = tab && TABS.includes(prev) ? (TABS.indexOf(name) > TABS.indexOf(prev) ? 'r' : 'l') : tab ? 'b' : 'u'; prev = name
  document.body.classList.toggle('stage', !tab); document.querySelectorAll('#nav a').forEach(a => { const on = a.hash === '#' + name; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current') })
  const from = $('.bot.on .av, .li.go .av')?.getBoundingClientRect(), v = document.createElement('main'); v.id = 'view'; v.className = 'v-' + name + (now ? ' in-' + dir : ' first'); $('#view').replaceWith(v)
  const Q = params[name] ||= {}; if (dir === 'l' || dir === 'r') Q.q = '' // la búsqueda solo se conserva al volver atrás
  now = { name, ...(screens[name](v, Q) || {}) }; now.name = name
  const to = from && tab === false && $('.ttl .av, .who .av', v); if (to && !reduced()) { to.style.cssText += ';position:relative;z-index:9'; const r = to.getBoundingClientRect(), z = from.width / r.width; to.animate([{ transform: `translate(${from.left + from.width / 2 - r.left - r.width / 2}px,${from.top + from.height / 2 - r.top - r.height / 2}px) scale(${z})` }, { transform: 'none' }], { duration: 520 / opts.speed, easing: 'cubic-bezier(.3,0,.1,1)' }) }
}
export const refresh = () => now && show(now.name)
export const here = () => now?.name
addEventListener('hashchange', () => show(location.hash.slice(1) || 'hoy'))
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const [a, ...x] = b.dataset.a.split(':'), arg = x.join(':'), box = b.closest('.sheet'), f = box?._acts?.[a] || now?.acts?.[a] || common[a]
  if (f) { buzz(5); nudge(b); f(arg, b) }
})
// Cada icono responde con un gesto propio: girar gira, deshacer retrocede, la bombilla se enciende
export function nudge(b) { const i = b.querySelector('.ic:not(.sml)'); if (!i || reduced()) return; i.classList.remove('hit'); void i.getBoundingClientRect(); i.classList.add('hit'); i.onanimationend = () => i.classList.remove('hit') }
addEventListener('keydown', e => { if (e.key === 'Escape' && $('.sheet')) return closeSheet(); if (!/INPUT|TEXTAREA/.test(e.target.tagName)) now?.key?.(e) })
const common = { go: n => go(n), back: () => back(), close: () => closeSheet() }

// ---- hoja inferior con arrastre para cerrar ----
let onClose = null, focus0 = null
export function sheet(html, acts = {}, { close, lock, cls = '' } = {}) {
  closeSheet(true); focus0 = document.activeElement; const w = document.createElement('div'); w.className = 'scrim'; w.innerHTML = `<section class="sheet ${cls}" role="dialog" aria-modal="true" tabindex="-1">${lock ? '' : '<button class="grab" data-a="close" aria-label="Cerrar"></button>'}<div class="body">${html}</div></section>`
  document.body.append(w); const s = $('.sheet', w); s._acts = acts; onClose = close; s.focus({ preventScroll: true })
  if (!lock) {
    // Se arrastra con inercia: cuenta la distancia o la velocidad, y hacia arriba opone resistencia
    w.addEventListener('pointerdown', e => { if (e.target === w) closeSheet() }); let y0 = null, dy = 0, vy = 0, ly = 0, lt = 0; const g = $('.grab', s), H = () => s.offsetHeight || 1
    g.addEventListener('pointerdown', e => { y0 = ly = e.clientY; lt = e.timeStamp; dy = vy = 0; g.setPointerCapture(e.pointerId); s.style.animation = 'none'; s.style.transition = w.style.transition = 'none' })
    g.addEventListener('pointermove', e => { if (y0 == null) return; const d = e.clientY - y0, dt = Math.max(1, e.timeStamp - lt); vy = .6 * vy + .4 * (e.clientY - ly) / dt; ly = e.clientY; lt = e.timeStamp; dy = d > 0 ? d : -Math.sqrt(-d) * 1.6; s.style.transform = `translateY(${dy}px)`; w.style.setProperty('--o', 1 - Math.max(0, dy) / H()) })
    const end = () => { if (y0 == null) return; y0 = null; s.style.transition = w.style.transition = ''; if (dy > H() * .35 || vy > .55) closeSheet(); else { s.style.transform = ''; w.style.setProperty('--o', 1) } }; g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end); g.addEventListener('click', e => { if (Math.abs(dy) > 4) e.stopPropagation() }, true)
  }
  w.addEventListener('keydown', e => { if (e.key !== 'Tab') return; const f = [...s.querySelectorAll('button,a,input,textarea')].filter(x => !x.disabled); if (!f.length) return; if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === s)) { e.preventDefault(); f.at(-1).focus() } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus() } })
  return s
}
export function closeSheet(silent) { const w = $('.scrim:not(.bye)'); if (!w) return; const f = onClose; onClose = null; w.classList.add('bye'); setTimeout(() => w.remove(), 260); if (!silent) { f?.(); focus0?.isConnected && focus0.focus?.({ preventScroll: true }) } }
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
  r.classList.toggle('veta', !!s.veta); $('meta[name=theme-color]').content = dark ? '#101216' : '#ffffff'; try { localStorage.setItem('tempo.ui', JSON.stringify({ d: r.dataset.ui, v, p: s.pieces })) } catch {}
  Object.assign(opts, { speed: s.speed, sound: s.sound, haptic: s.haptic, fx: s.fx })
  try { const o = await loadSet(SETS[s.pieces] ? s.pieces : 'tempo'); if (S.set.pieces !== s.pieces) return; $('#pieces').textContent = Object.entries(o).map(([k, x]) => `.im.${k}{background-image:url("${uri(x)}")}`).join('\n') } catch { if (s.pieces !== 'tempo') { s.pieces = 'tempo'; look() } }
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => S.set.theme === 'auto' && look())
export function setLook(p) { Object.assign(S.set, p); save(true); return look() }

export const uci = m => ({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] })
// Estructura común de las pantallas con tablero
export function layout(v, { title = '', right = '', pre = '', post = '', side = '', chrome = 300, head, ev }) {
  v.innerHTML = `<div class="play" style="--chrome:${chrome}px"><div class="top"><button class="ibtn" data-a="back" aria-label="Volver">${ic('back')}</button>${head || `<div class="ttl">${title}</div>`}${right || `<button class="ibtn" data-a="go:ajustes" aria-label="Ajustes">${ic('gear')}</button>`}</div><div class="main">${pre}<div class="bw">${ev ? '<div class="ev"><i></i></div>' : ''}</div>${post}</div><div class="side">${side}</div></div>`
}
