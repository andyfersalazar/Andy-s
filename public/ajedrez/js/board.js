// Tablero: entrada (toque, arrastre, teclado), física de piezas, marcas y flechas.
// Las posiciones van en unidades de casilla y se pintan con transform en %, así no hay reflujo ni medidas al mover.
import { Body, tween, Sparks, play, buzz, reduced, opts, wake, sleep } from './fx.js'
const F = 'abcdefgh', sqx = s => F.indexOf(s[0]), sqy = s => 8 - +s[1]
const NAMES = { p: 'peón', n: 'caballo', b: 'alfil', r: 'torre', q: 'dama', k: 'rey' }
const PICK = [520, 38], SETTLE = [620, 46], FOLLOW = [2800, 98], BACK = [340, 33], SQUASH = [620, 34], TIP = [120, 9]
const el = (c, p) => { const e = document.createElement('div'); e.className = c; p?.append(e); return e }
const chip = c => c === 'w' ? ['#ffffff', '#e6e2da', '#cfcac0'] : ['#23262e', '#454a56', '#6b7180']

class Piece {
  constructor(board, id, sq) {
    this.b = board; this.id = id; this.sq = sq; this.e = el('pc', board.pl); this.sh = el('sh', this.e); this.im = el('im ' + id, this.e)
    const [x, y] = board.xy(sq)
    this.o = new Body({ x, y, z: 0, r: 0, s: 0 }, v => this.draw(v)); this.o.k.s = SQUASH; this.draw(this.o.v)
  }
  draw(v) {
    const k = 1 + v.z * .15
    const t = `translate3d(${(v.x * 100).toFixed(2)}%,${(v.y * 100).toFixed(2)}%,0)`; if (t !== this.t) this.e.style.transform = this.t = t
    const q = v.z + v.r * 7 + v.s * 131; if (q === this.q) return; this.q = q
    this.im.style.transform = `translateY(${(-v.z * 13).toFixed(2)}%) rotate(${v.r.toFixed(2)}deg) scale(${(k * (1 + v.s * .6)).toFixed(4)},${(k * (1 - v.s)).toFixed(4)})`
    this.sh.style.transform = `translate(${(v.z * 7).toFixed(1)}%,${(v.z * 9).toFixed(1)}%) scale(${(1 + v.z * .12).toFixed(3)})`
    this.sh.style.opacity = Math.min(1, .55 + v.z * .3).toFixed(2)
    const up = v.z > .02; if (up !== this.up) { this.up = up; this.e.classList.toggle('up', up) }
  }
  squash(f = 1.2) { if (reduced()) return; this.o.d.s = f; this.o.to.s = 0; wake(this.o) }
  stop() { this.cancel?.(); this.cancel = null }
  home(spring = SETTLE) { const [x, y] = this.b.xy(this.sq); this.stop(); if (reduced()) return this.o.set({ x, y, z: 0, r: 0 }); this.o.go({ x, y }, spring).go({ z: 0, r: 0 }, spring) }
  snap() { const [x, y] = this.b.xy(this.sq); this.stop(); this.o.set({ x, y, z: 0, r: 0, s: 0 }) }
  kill() { this.stop(); sleep(this.o); this.e.remove() }
  // Trayectoria de una jugada: desliza con frenada larga; la altura sigue al recorrido, no al reloj, y así no hay cabeceo
  fly(to, { hop = .22, ms, land } = {}) {
    this.stop(); this.sq = to; const [x1, y1] = this.b.xy(to), { x: x0, y: y0, z: z0 } = this.o.v, dist = Math.hypot(x1 - x0, y1 - y0)
    sleep(this.o); let hit = false
    this.cancel = tween(ms ?? Math.min(400, 215 + 58 * Math.sqrt(dist)), e => {
      this.o.set({ x: x0 + (x1 - x0) * e, y: y0 + (y1 - y0) * e, z: Math.sin(Math.PI * Math.min(1, e * 1.02)) * hop + z0 * (1 - e) ** 1.5, r: 0, s: 0 })
      if (!hit && e > .955) { hit = true; land?.() }
    }, () => { this.cancel = null; this.o.set({ x: x1, y: y1, z: 0 }); if (!hit) land?.() })
  }
  // La pieza capturada cede: se encoge y se desvanece bajo la que llega
  die(dx, dy) {
    this.stop(); sleep(this.o); const { x, y } = this.o.v, n = Math.hypot(dx, dy) || 1
    this.e.classList.add('dead')
    tween(210, e => { this.e.style.transform = `translate3d(${(x + dx / n * .16 * e) * 100}%,${(y + dy / n * .16 * e) * 100}%,0)`; this.im.style.transform = `scale(${1 - .32 * e})`; this.e.style.opacity = 1 - e }, () => this.e.remove())
  }
  fade() { this.stop(); sleep(this.o); this.e.classList.add('dead'); this.e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' }).onfinish = () => this.e.remove() }
}

export class Board {
  constructor(host, { white = true, onMove, onSay, coords = true } = {}) {
    this.white = white; this.onMove = onMove; this.onSay = onSay; this.map = new Map(); this.dests = new Map(); this.sel = null; this.side = null; this.pre = null; this.preOn = false
    this.host = host; const r = this.root = el('board', host); r.tabIndex = 0; r.setAttribute('role', 'application'); r.setAttribute('aria-label', 'Tablero de ajedrez. Flechas para moverte por las casillas, Intro para elegir.')
    this.cl = el('coords', r); this.ml = el('marks', r); this.gone = el('dots', r); this.dl = el('dots', r); this.pl = el('pieces', r)
    r.insertAdjacentHTML('beforeend', '<svg class="arrows" viewBox="0 0 8 8" aria-hidden="true"></svg>'); this.al = r.querySelector('.arrows'); this.fx = new Sparks(r)
    this.ring = el('ring', r); this.cur = el('cursor', r); this.cursor = 'e2'; this.showCoords = coords; this.coords()
    r.addEventListener('pointerdown', e => this.down(e)); r.addEventListener('pointermove', e => this.moveP(e)); r.addEventListener('pointerup', e => this.up(e)); r.addEventListener('pointercancel', () => this.abort())
    r.addEventListener('keydown', e => this.key(e)); r.addEventListener('contextmenu', e => e.preventDefault())
  }
  xy(s) { const x = sqx(s), y = sqy(s); return this.white ? [x, y] : [7 - x, 7 - y] }
  at(x, y) { if (x < 0 || y < 0 || x > 7 || y > 7) return null; return this.white ? F[x] + (8 - y) : F[7 - x] + (y + 1) }
  place(e, s) { const [x, y] = this.xy(s); e.style.transform = `translate(${x * 100}%,${y * 100}%)`; return e }
  px(s) { const [x, y] = this.xy(s), w = this.root.clientWidth / 8; return [(x + .5) * w, (y + .5) * w] }
  coords() { this.cl.innerHTML = ''; this.host.classList.toggle('hc', !!this.showCoords); if (!this.showCoords) return; for (let i = 0; i < 8; i++) { const a = el(i % 2 ? 'lt' : 'dk', this.cl), b = el(i % 2 ? 'dk' : 'lt', this.cl); a.textContent = this.white ? F[i] : F[7 - i]; a.style.cssText = `left:${i * 12.5}%;top:100%`; b.textContent = this.white ? 8 - i : i + 1; b.style.cssText = `right:100%;top:${i * 12.5}%`; a.classList.add('fl'); b.classList.add('rk') } }
  flip(w = !this.white) { if (w === this.white) return; this.white = w; this.clearSel(); this.coords(); for (const p of this.map.values()) p.home([240, 26]); this.last && this.mark(...this.last); this.paintPre(); this.chk && this.check(this.chk); this.arrows(this.arr || []); this.extra(this.ex || []) }

  // Coloca una posición; las piezas que coinciden se deslizan a su nuevo sitio
  set(fen, { animate = true, last = null } = {}) {
    this.clearSel(); this.cancelPre(); this.toppled = null; const want = new Map()
    fen.split(' ')[0].split('/').forEach((row, y) => { let x = 0; for (const c of row) if (+c) x += +c; else want.set(F[x++] + (8 - y), (c < 'a' ? 'w' : 'b') + c.toUpperCase()) })
    const old = this.map, map = new Map(), free = []
    for (const [s, p] of old) if (want.get(s) === p.id) { map.set(s, p); want.delete(s); p.sq = s; if (animate) p.home([420, 40]); else p.snap() } else free.push(p)
    for (const [s, id] of want) {
      let bi = -1, bd = 99; free.forEach((p, i) => { if (p.id === id) { const d = Math.hypot(sqx(p.sq) - sqx(s), sqy(p.sq) - sqy(s)); if (d < bd) { bd = d; bi = i } } })
      if (bi >= 0 && animate) { const p = free.splice(bi, 1)[0]; map.set(s, p); if (reduced()) { p.sq = s; p.snap() } else p.fly(s, { hop: .1, ms: 260 }) }
      else { const p = new Piece(this, id, s); map.set(s, p); if (animate && !reduced()) p.im.animate([{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.2,.9,.3,1.2)' }) }
    }
    for (const p of free) animate ? p.fade() : p.kill()
    this.map = map; this.mark(...(last || [])); this.check(null); this.arrows([]); this.extra([])
  }
  // Entrada escalonada al comenzar una partida
  deal() { if (reduced()) return; for (const [s, p] of this.map) { const [x, y] = this.xy(s), top = y < 4; p.sh.animate([{ opacity: 0 }, { opacity: .4 }], { duration: 300, delay: 220 + Math.abs(3.5 - x) * 28, fill: 'backwards' }); p.im.animate([{ opacity: 0, transform: `translateY(${top ? -34 : 34}%) scale(.94)` }, { opacity: 1, transform: 'none' }], { duration: 520, delay: Math.abs(3.5 - x) * 28 + (top ? 7 - y : y) * 8, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }) } }

  // Ejecuta una jugada (objeto verbose de chess.js). dragged: la pieza ya está en la mano del jugador
  play(m, { dragged = false, mate = false, check = false, quiet = false } = {}) {
    for (const p of this.map.values()) if (p.cancel) p.snap()
    this.clearSel(); this.arrows([]); this.extra([]); this.check(null); const p = this.map.get(m.from); if (!p) return
    const cs = m.captured ? (m.flags.includes('e') ? m.to[0] + m.from[1] : m.to) : null, victim = cs && this.map.get(cs)
    this.map.delete(m.from); if (cs) this.map.delete(cs); this.map.set(m.to, p)
    const dx = this.xy(m.to)[0] - this.xy(m.from)[0], dy = this.xy(m.to)[1] - this.xy(m.from)[1], castle = /[kq]/.test(m.flags)
    const land = () => {
      if (victim) { victim.die(dx, dy); const [x, y] = this.px(cs), n = Math.hypot(dx, dy) || 1; this.fx.burst(x, y, chip(victim.id[0]), { dx: dx / n, dy: dy / n, n: 'QR'.includes(victim.id[1]) ? 9 : 6, power: .6, size: 3, life: .4 }) }
      if (m.promotion) { p.im.classList.remove(p.id); p.id = m.color + m.promotion.toUpperCase(); p.im.classList.add(p.id); p.squash(3); const [x, y] = this.px(m.to); this.fx.burst(x, y, [css('--accent'), '#fff', css('--gold')], { n: 20, power: 1.2 }) }
      if (!quiet) { play(check ? 'check' : castle ? 'castle' : victim ? 'capture' : 'move'); buzz(victim ? [12, 20, 16] : 9) }
      if (check || mate) this.check(kingOf(this.map, m.color === 'w' ? 'b' : 'w'), mate)
    }
    if (dragged) { p.sq = m.to; p.home([820, 54]); p.squash(); land() } else p.fly(m.to, { hop: m.piece === 'n' ? .7 : victim ? .34 : .2, land })
    if (castle) { const r = m.to[1], [a, b] = m.flags.includes('k') ? ['h' + r, 'f' + r] : ['a' + r, 'd' + r], k = this.map.get(a); if (k) { this.map.delete(a); this.map.set(b, k); k.sq = b; if (reduced()) k.snap(); else setTimeout(() => k.sq === b && k.e.isConnected && k.fly(b, { hop: .5 }), dragged ? 0 : 70 / opts.speed) } }
    this.mark(m.from, m.to); this.onSay?.(`${NAMES[m.piece]} ${m.from} a ${m.to}${victim ? ', captura ' + NAMES[m.captured] : ''}${m.promotion ? ', corona ' + NAMES[m.promotion] : ''}${mate ? ', jaque mate' : check ? ', jaque' : ''}`)
  }
  topple(color) { const s = kingOf(this.map, color), p = this.map.get(s); if (!p || reduced()) return; p.im.classList.add('tip'); p.o.go({ r: this.xy(s)[0] > 3 ? -82 : 82 }, TIP); this.toppled = p }
  // Ola: las piezas saltan una tras otra desde una casilla
  wave(s, f = 7) { if (reduced()) return; const [x, y] = this.xy(s || 'e4'); for (const [q, p] of this.map) { const [a, b] = this.xy(q); setTimeout(() => { if (p.e.isConnected && !p.cancel) { p.o.k.z = [260, 13]; p.o.d.z = f; p.o.to.z = 0; wake(p.o) } }, Math.hypot(a - x, b - y) * 48 / opts.speed) } }
  king(c) { return kingOf(this.map, c) }
  // Mate: foco sobre el rey, acercamiento, onda y caída
  mateScene(color) {
    const s = kingOf(this.map, color); if (!s) return; if (reduced()) return; const [x, y] = this.xy(s), X = (x + .5) * 12.5, Y = (y + .5) * 12.5, v = el('spot', this.root); v.style.setProperty('--x', X + '%'); v.style.setProperty('--y', Y + '%')
    this.root.style.transformOrigin = `${X}% ${Y}%`; const z = this.root.animate([{ transform: 'none' }, { transform: 'scale(1.16)', offset: .32, easing: 'linear' }, { transform: 'scale(1.18)', offset: .74, easing: 'cubic-bezier(.5,0,.2,1)' }, { transform: 'none' }], { duration: 1900, easing: 'cubic-bezier(.2,.8,.2,1)' }); z.onfinish = () => { this.root.style.transformOrigin = ''; v.remove() }
    setTimeout(() => { if (!this.root.isConnected) return; const w = this.place(el('shock', this.root), s); w.onanimationend = () => w.remove(); play('capture'); buzz([40, 30, 80]); this.topple(color) }, 620)
  }
  celebrate() { this.fx.confetti([css('--accent'), css('--gold'), css('--bd'), css('--ink')]) }

  mark(a, b, kind = '') { this.last = a ? [a, b, kind] : null; this.ml.querySelectorAll('.lm').forEach(e => e.remove()); if (a) for (const s of new Set([a, b])) if (s) this.place(el('mk lm ' + kind, this.ml), s) }
  extra(list) { this.ex = list; this.ml.querySelectorAll('.ex').forEach(e => e.remove()); for (const [s, k] of list) this.place(el('mk ex ' + k, this.ml), s) }
  check(s, mate) { this.ml.querySelectorAll('.chk').forEach(e => e.remove()); this.chk = s; if (s) { this.place(el('mk chk' + (mate ? ' mate' : ''), this.ml), s); if (!mate) this.shake(s, 5) } }
  badge(s, kind, txt) { this.ml.parentNode.querySelectorAll('.bdg').forEach(e => e.remove()); if (!s) return; const h = el('mk bdg ' + kind, this.root); el('', h).textContent = txt; this.place(h, s); const [x, y] = this.xy(s); h.classList.toggle('er', x === 7); h.classList.toggle('et', y === 0) }
  shake(s, f = 7) { const p = this.map.get(s); if (!p || reduced()) return; p.im.animate([0, -f, f, -f * .6, f * .6, 0].map(x => ({ translate: x + '% 0' })), { duration: 280, easing: 'ease-out' }) }
  // Flechas: g mejor (con ✓), h también buena, r evitar (con ✕), t amenaza rival (discontinua), b castigo, a neutra. El caballo dibuja su L.
  arrows(list) {
    this.arr = list
    this.al.innerHTML = list.map(([a, b, k = 'a'], i) => {
      const [x0, y0] = this.xy(a).map(v => v + .5), [x1, y1] = this.xy(b).map(v => v + .5), dx = x1 - x0, dy = y1 - y0, L = Math.abs(dx * dy) === 2 && Math.abs(dx) + Math.abs(dy) === 3, [mx, my] = L ? (Math.abs(dx) > Math.abs(dy) ? [x1, y0] : [x0, y1]) : [x0, y0], n0 = Math.hypot(...(L ? [mx - x0, my - y0] : [dx, dy])), sx = (L ? mx - x0 : dx) / n0, sy = (L ? my - y0 : dy) / n0, n1 = Math.hypot(x1 - mx, y1 - my), ux = (x1 - mx) / n1, uy = (y1 - my) / n1, hx = x1 - ux * .4, hy = y1 - uy * .4
      const at = L ? [mx - sx * .55, my - sy * .55] : [x0 + dx * (n0 < 1.5 ? .34 : .5), y0 + dy * (n0 < 1.5 ? .34 : .5)], tag = 'gr'.includes(k) ? `<g class="tg" transform="translate(${at[0]} ${at[1]})"><circle r=".17"/><path d="${k === 'g' ? 'M-.075 .005L-.02 .06L.08 -.05' : 'M-.06 -.06L.06 .06M.06 -.06L-.06 .06'}"/></g>` : ''
      return `<g class="ar ${k}" data-u="${a}${b}" style="--i:${i}"><path class="ln" pathLength="1" d="M${x0 + sx * .3} ${y0 + sy * .3}${L ? `L${mx} ${my}` : ''}L${hx} ${hy}"/><path class="hd" d="M${x1 - ux * .08} ${y1 - uy * .08}L${hx - uy * .19} ${hy + ux * .19}L${hx + uy * .19} ${hy - ux * .19}z"/>${tag}</g>`
    }).join('')
  }

  // ---- entrada ----
  setMoves(chess, side) { this.side = side; this.dests = new Map(); if (chess && side) for (const m of quick(chess)) { if (side !== 'both' && m.color !== side) break; const a = this.dests.get(m.from) || []; a.push(m); this.dests.set(m.from, a) } if (this.sel && !this.preSel) this.select(this.sel, true) }
  mine(s) { const p = this.map.get(s); if (!p || !this.side) return false; return this.side === 'both' ? this.dests.has(s) || [...this.dests.keys()].some(k => this.map.get(k)?.id[0] === p.id[0]) : p.id[0] === this.side }
  waiting() { return this.preOn && this.dests.size === 0 }
  targets(s) { return this.waiting() ? reach(this.map.get(s), s).map(to => ({ from: s, to, pre: true, captured: this.map.has(to) })) : this.dests.get(s) || [] }
  // Los destinos se recogen hacia dentro en lugar de apagarse de golpe
  wipe() { const L = [...this.dl.children]; if (!L.length) return; if (reduced()) { this.dl.innerHTML = ''; return } const g = this.gone; g.replaceChildren(...L.map(e => { e.className = e.className.replace(/\b(dot|cap|sel)\b/, 'x$1'); return e })); g.getAnimations().forEach(a => a.cancel()); g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, easing: 'ease-out' }).onfinish = () => g.replaceChildren() }
  // La pieza que vas a capturar se encoge un poco al pasar por encima
  scare(s) { if (s === this.scared) return; const o = this.map.get(this.scared); if (o && !o.cancel) o.o.go({ s: 0 }, SQUASH); this.scared = s; const p = s && this.map.get(s); if (p && !reduced()) p.o.go({ s: .07 }, [420, 24]) }
  select(s, silent) {
    if (this.sel && this.sel !== s) { const o = this.map.get(this.sel); o && !o.cancel && o.home(PICK) }
    this.root.classList.add('picked'); this.onPick?.(s); this.sel = s; this.preSel = this.waiting(); const p = this.map.get(s), T = this.targets(s); this.wipe()
    if (!p) return this.clearSel()
    this.place(el('mk sel', this.dl), s); const seen = new Set(), [x, y] = this.xy(s)
    for (const m of T) { if (seen.has(m.to)) continue; seen.add(m.to); const tn = !m.pre && this.tint?.(m.from + m.to + (m.promotion ? 'q' : '')) || '', d = this.place(el('mk ' + (m.captured ? 'cap' : 'dot') + (m.pre ? ' pre' : '') + (tn && ' t' + tn), this.dl), m.to), [a, b] = this.xy(m.to); el('', d).style.animationDelay = Math.max(Math.abs(a - x), Math.abs(b - y)) * 11 + 'ms' }
    if (!silent) { play('pick'); buzz(5); if (!T.length) { this.shake(s); if (this.chk) this.shake(this.chk, 9) } }
    if (!p.cancel) p.o.go({ z: .55 }, PICK)
  }
  clearSel() { if (this.sel) { const p = this.map.get(this.sel); if (p && !p.cancel) p.home(PICK) } this.sel = null; this.root.classList.remove('picked'); this.wipe(); this.scare(null); this.ring.classList.remove('on'); this.closePromo?.() }
  sqOf(e) { const r = this.rect; return [(e.clientX - r.left) / r.width * 8, (e.clientY - r.top) / r.height * 8] }
  down(e) {
    if (e.button > 0 || this.drag || this.promoOpen) return; this.rect = this.root.getBoundingClientRect(); const [fx, fy] = this.sqOf(e), s = this.at(Math.floor(fx), Math.floor(fy)); if (!s) return
    this.cur.classList.remove('on'); this.cursor = s; if (this.pre) { this.cancelPre(); if (!this.mine(s)) return }
    if (this.onTap?.(s)) return
    if (this.sel && this.sel !== s && this.targets(this.sel).some(m => m.to === s)) return this.commit(this.sel, s)
    if (!this.mine(s)) { if (this.sel) this.clearSel(); return }
    const was = this.sel === s; if (!was) this.select(s); try { this.root.setPointerCapture(e.pointerId) } catch {}
    this.drag = { s, was, id: e.pointerId, x0: e.clientX, y0: e.clientY, on: false, touch: e.pointerType !== 'mouse', over: null, px: fx }
  }
  moveP(e) {
    const d = this.drag; if (!d || e.pointerId !== d.id) return
    if (!d.on) { if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < (d.touch ? 6 : 3)) return; d.on = true; this.root.classList.add('dragging') }
    const [fx, fy] = this.sqOf(e), p = this.map.get(d.s); if (!p) return this.abort()
    const X = fx - .5, Y = fy - .5 - (d.touch ? .55 : 0); p.stop(); const tilt = Math.max(-6, Math.min(6, (fx - d.px) * 18)); d.px = fx
    if (reduced()) p.o.set({ x: fx - .5, y: fy - .5 - (d.touch ? .55 : 0), z: d.touch ? 3 : 1.4 }); else { if (d.lx != null) { p.o.v.x += X - d.lx; p.o.v.y += Y - d.ly } d.lx = X; d.ly = Y; p.o.go({ x: X, y: Y }, FOLLOW).go({ z: d.touch ? 2.6 : 1.1 }, PICK).go({ r: tilt }, [150, 24]) } // va pegada al dedo; el resorte solo absorbe el salto inicial
    const over = this.at(Math.floor(fx), Math.floor(fy)); if (over !== d.over) { d.over = over; const ok = over && this.targets(d.s).some(m => m.to === over); this.ring.classList.toggle('on', !!ok); this.ring.classList.toggle('mal', ok && this.tint?.(d.s + over) === 'r'); this.scare(ok && this.map.has(over) ? over : null); if (ok) { this.place(this.ring, over); play('tick'); buzz(4) } }
  }
  up(e) {
    const d = this.drag; if (!d || e.pointerId !== d.id) return; this.drag = null; this.root.classList.remove('dragging'); this.ring.classList.remove('on'); this.scare(null)
    if (!d.on) { if (d.was) this.clearSel(); return }
    const [fx, fy] = this.sqOf(e), T = this.targets(d.s); let to = this.at(Math.floor(fx), Math.floor(fy))
    // Imán: si cae cerca de una casilla legal, se entiende la intención
    if (!T.some(m => m.to === to) && to !== d.s) { let bd = .72, b = null; for (const m of T) { const [x, y] = this.xy(m.to), q = Math.hypot(x + .5 - fx, y + .5 - fy); if (q < bd) { bd = q; b = m.to } } to = b }
    if (to && T.some(m => m.to === to)) this.commit(d.s, to, true)
    else { this.map.get(d.s)?.home(BACK); if (d.over !== d.s) { play('deny'); this.clearSel() } else this.map.get(d.s)?.o.go({ z: .55 }, PICK) }
  }
  abort() { this.scare(null); const d = this.drag; this.drag = null; this.root.classList.remove('dragging'); this.ring.classList.remove('on'); if (d) this.map.get(d.s)?.home(BACK) }
  async commit(from, to, dragged = false) {
    const m = this.targets(from).filter(m => m.to === to); if (!m.length) return
    if (m[0].pre) { this.pre = [from, to]; this.clearSel(); this.paintPre(); play('tick'); return }
    let promo; if (m[0].promotion) { const p = this.map.get(from); if (dragged) p.home(BACK); promo = await this.askPromo(to, m[0].color); if (!promo) return this.clearSel(); dragged = false }
    this.sel = null; this.root.classList.remove('picked'); this.wipe(); this.scared = null; this.onMove?.({ from, to, promotion: promo }, dragged)
  }
  paintPre() { this.ml.querySelectorAll('.pm').forEach(e => e.remove()); if (this.pre) for (const s of this.pre) this.place(el('mk pm', this.ml), s) }
  cancelPre() { this.pre = null; this.paintPre() }
  takePre() { const p = this.pre; this.cancelPre(); return p && (this.dests.get(p[0]) || []).find(m => m.to === p[1]) }
  askPromo(s, c) {
    return new Promise(ok => {
      const [x, y] = this.xy(s), d = el('promo' + (y > 3 ? ' low' : ''), this.root); d.style.setProperty('--x', x); this.promoOpen = true
      const end = v => { if (!this.promoOpen) return; this.promoOpen = false; this.closePromo = null; d.remove(); ok(v) }; this.closePromo = () => end(null)
      let armed = false; const box = el('', d); // el toque que abrió el menú no puede elegir
      ['q', 'n', 'r', 'b'].forEach((t, i) => { const b = document.createElement('button'); b.className = 'im ' + c + t.toUpperCase(); b.setAttribute('aria-label', NAMES[t]); b.style.animationDelay = i * 28 + 'ms'; b.onclick = e => { e.stopPropagation(); if (armed || !e.detail) end(t) }; box.append(b) })
      d.addEventListener('pointerdown', e => { armed = true; e.stopPropagation() }); d.onclick = e => armed && e.target === d && end(null); box.firstChild.focus({ preventScroll: true })
    })
  }
  key(e) {
    const D = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]
    if (D && !this.promoOpen) { e.preventDefault(); e.stopPropagation(); const [x, y] = this.xy(this.cursor); this.cursor = this.at(Math.max(0, Math.min(7, x + D[0])), Math.max(0, Math.min(7, y + D[1]))); this.place(this.cur, this.cursor).classList.add('on'); const p = this.map.get(this.cursor); this.onSay?.(this.cursor + (p ? ' ' + NAMES[p.id[1].toLowerCase()] + (p.id[0] === 'w' ? ' de blancas' : ' de negras') : ' vacía')) }
    else if ((e.key === 'Enter' || e.key === ' ') && e.target === this.root) { e.preventDefault(); const s = this.cursor; if (this.onTap?.(s)) return; if (this.sel && this.targets(this.sel).some(m => m.to === s)) this.commit(this.sel, s); else if (this.mine(s)) this.sel === s ? this.clearSel() : this.select(s) }
    else if (e.key === 'Escape') { this.clearSel(); this.cancelPre() }
  }
}
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || '#888'
// Jugadas legales sin notación ni FEN: unas diez veces más rápido que moves({ verbose: true })
const alg = q => F[q & 15] + (8 - (q >> 4))
export const quick = c => c._moves({ legal: true }).map(m => ({ color: m.color, piece: m.piece, from: alg(m.from), to: alg(m.to), captured: m.captured, promotion: m.promotion }))
export function kingOf(map, c) { for (const [s, p] of map) if (p.id === c + 'K') return s }
function reach(p, s) {
  if (!p) return []; const x = sqx(s), y = +s[1] - 1, t = p.id[1], w = p.id[0] === 'w', out = [], add = (a, b) => { if (a >= 0 && b >= 0 && a < 8 && b < 8) { out.push(F[a] + (b + 1)); return true } }
  const ray = D => { for (const [a, b] of D) for (let i = 1; add(x + a * i, y + b * i); i++); }, R = [[1, 0], [-1, 0], [0, 1], [0, -1]], B = [[1, 1], [1, -1], [-1, 1], [-1, -1]]
  if (t === 'P') { const d = w ? 1 : -1; add(x, y + d); if (y === (w ? 1 : 6)) add(x, y + 2 * d); add(x - 1, y + d); add(x + 1, y + d) }
  else if (t === 'N') for (const [a, b] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) add(x + a, y + b)
  else if (t === 'K') { for (const [a, b] of [...R, ...B]) add(x + a, y + b); if (x === 4 && y === (w ? 0 : 7)) { add(6, y); add(2, y) } }
  else ray(t === 'R' ? R : t === 'B' ? B : [...R, ...B])
  return out
}
