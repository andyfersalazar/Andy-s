// Tablero sin framework: las piezas se mueven con transform y Web Animations, así ninguna animación espera a un render.
import { NAMES } from '../core/notation.ts'

export type PieceMap = Record<string, string> // casilla → 'wn'
export interface Arrow { from: string; to: string; kind: 'good' | 'bad' | 'threat' | 'idea' }
export interface Callbacks {
  dests?: (sq: string) => string[]          // destinos legales desde esa casilla
  canPick?: (sq: string) => boolean
  move?: (from: string, to: string, drag: boolean) => void
  illegal?: (sq: string) => void
  tap?: (sq: string) => boolean             // si devuelve true, el toque queda atendido
  select?: (sq: string | null) => void
}
const NAME: Record<string, number> = { p: 1, n: 2, b: 3, r: 4, q: 5, k: 6 }
const EASE = 'cubic-bezier(.3,.18,.12,1)' // arranca suave y frena largo
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
let userReduce = false
export const setReduceMotion = (v: boolean) => { userReduce = v }
export const still = () => reduce.matches || userReduce

export function fenMap(fen: string): PieceMap {
  const o: PieceMap = {}; let r = 8, f = 0
  for (const c of fen.split(' ')[0]) { if (c === '/') { r--; f = 0 } else if (c >= '1' && c <= '8') f += +c; else { o['abcdefgh'[f++] + r] = (c < 'a' ? 'w' : 'b') + c.toLowerCase() } }
  return o
}

interface Item { el: HTMLDivElement; sq: string; code: string; x: number; y: number; an?: Animation }

export class Board {
  root: HTMLDivElement
  private layer: HTMLDivElement; private marks: HTMLDivElement; private svg: SVGSVGElement; private btns: Record<string, HTMLButtonElement> = {}
  private items = new Map<string, Item>()
  private map: PieceMap = {}
  flipped = false
  cb: Callbacks = {}
  selected: string | null = null
  private last: string[] = []; private check: string | null = null; private pre: string[] = []; private hint: string[] = []; private badSq: string[] = []
  private drag: { it: Item; id: number; x0: number; y0: number; on: boolean; size: number; box: DOMRect; over: string | null; was: boolean } | null = null
  private focusSq = 'e2'
  private arrows: Arrow[] = []

  constructor(host: HTMLElement, opts: { interactive?: boolean; coords?: boolean; label?: string } = {}) {
    const r = this.root = document.createElement('div')
    r.className = 'board' + (opts.interactive === false ? ' static' : '')
    this.marks = r.appendChild(Object.assign(document.createElement('div'), { className: 'marks' }))
    this.layer = r.appendChild(Object.assign(document.createElement('div'), { className: 'pieces' }))
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); this.svg.setAttribute('viewBox', '0 0 8 8'); this.svg.setAttribute('class', 'arrows'); this.svg.setAttribute('aria-hidden', 'true'); r.append(this.svg)
    if (opts.coords !== false) r.dataset.coords = ''
    if (opts.interactive === false) { r.setAttribute('role', 'img'); r.setAttribute('aria-label', opts.label ?? 'Tablero de ajedrez') } else {
      r.setAttribute('role', 'group'); r.setAttribute('aria-label', opts.label ?? 'Tablero de ajedrez. Usa las flechas para moverte y Entrar para elegir.')
      const g = document.createElement('div'); g.className = 'sqs'; r.append(g)
      for (let i = 0; i < 64; i++) { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; g.append(b) }
      r.addEventListener('pointerdown', this.down); r.addEventListener('pointermove', this.moveP); r.addEventListener('pointerup', this.up); r.addEventListener('pointercancel', this.cancel)
      r.addEventListener('keydown', this.key); r.addEventListener('contextmenu', e => e.preventDefault())
      g.addEventListener('click', e => { if ((e as MouseEvent).detail === 0) this.act(this.sqOf(e.target as HTMLElement)) }) // lector de pantalla
    }
    this.labels(); this.coords(); host.append(r)
  }
  private coords() {
    this.root.querySelectorAll('.co').forEach(e => e.remove())
    if (!('coords' in this.root.dataset)) return
    for (let i = 0; i < 8; i++) {
      const f = document.createElement('i'), n = document.createElement('i'); f.className = 'co f' + (i % 2 ? '' : ' o'); n.className = 'co r' + (i % 2 ? ' o' : '')
      f.textContent = 'abcdefgh'[this.flipped ? 7 - i : i]; n.textContent = String(this.flipped ? i + 1 : 8 - i)
      f.style.left = i * 12.5 + '%'; n.style.top = i * 12.5 + '%'; f.setAttribute('aria-hidden', 'true'); n.setAttribute('aria-hidden', 'true'); this.root.insertBefore(f, this.layer); this.root.insertBefore(n, this.layer)
    }
  }
  private xy(sq: string): [number, number] { const f = sq.charCodeAt(0) - 97, r = +sq[1] - 1; return this.flipped ? [7 - f, r] : [f, 7 - r] }
  private at(x: number, y: number) { return x < 0 || y < 0 || x > 7 || y > 7 ? null : this.flipped ? 'abcdefgh'[7 - x] + (y + 1) : 'abcdefgh'[x] + (8 - y) }
  private sqOf(t: HTMLElement) { return t.dataset.s ?? null }
  private labels() {
    const bs = this.root.querySelectorAll<HTMLButtonElement>('.sqs button'); this.btns = {}
    bs.forEach((b, i) => {
      const s = this.at(i % 8, i >> 3)!, p = this.map[s]; b.dataset.s = s; this.btns[s] = b
      const l = s + (p ? `, ${NAMES[NAME[p[1]]]} ${NAME[p[1]] > 3 && NAME[p[1]] < 6 ? (p[0] === 'w' ? 'blanca' : 'negra') : p[0] === 'w' ? 'blanco' : 'negro'}` : ', vacía')
      if (b.getAttribute('aria-label') !== l) b.setAttribute('aria-label', l)
      b.tabIndex = s === this.focusSq ? 0 : -1
    })
  }
  flip(v: boolean) {
    if (this.flipped === v) return
    this.flipped = v; this.items.forEach(it => { [it.x, it.y] = this.xy(it.sq); it.an?.cancel(); this.place(it) }); this.labels(); this.coords(); this.paint(); this.setArrows(this.arrows)
  }
  private place(it: Item) { it.el.style.transform = `translate(${it.x * 100}%,${it.y * 100}%)` }
  private make(sq: string, code: string): Item {
    const el = document.createElement('div'); el.className = 'pc ' + code
    const [x, y] = this.xy(sq), it = { el, sq, code, x, y }; this.place(it); this.layer.append(el); return it
  }
  /** Mueve desde donde se vea la pieza ahora mismo; interrumpe la animación anterior sin saltos. */
  private glide(it: Item, sq: string, ms: number) {
    const s = this.root.clientWidth / 8 || 1, cur = new DOMMatrix(getComputedStyle(it.el).transform)
    it.sq = sq;[it.x, it.y] = this.xy(sq); it.an?.cancel(); this.place(it)
    if (!ms || still()) return
    const dx = cur.e / s, dy = cur.f / s, d = Math.hypot(dx - it.x, dy - it.y)
    if (d < .02) return
    it.el.style.zIndex = '3'
    const an = it.an = it.el.animate([{ transform: `translate(${dx * 100}%,${dy * 100}%)` }, { transform: `translate(${it.x * 100}%,${it.y * 100}%)` }], { duration: ms + Math.min(d, 6) * 14, easing: EASE })
    an.onfinish = () => { it.el.style.zIndex = ''; if (it.an === an) it.an = undefined }
  }
  /** Cambia la posición emparejando cada pieza con la más cercana de su tipo. */
  set(map: PieceMap, ms = 190) {
    this.fallen?.cancel(); this.fallen = undefined
    const free = new Map<string, Item>(this.items), next = new Map<string, Item>(), todo: string[] = []
    for (const s in map) { const it = free.get(s); if (it && it.code === map[s]) { next.set(s, it); free.delete(s) } else todo.push(s) }
    for (const s of todo) {
      let best: Item | null = null, bd = 99
      for (const it of free.values()) if (it.code === map[s]) { const d = Math.hypot(it.sq.charCodeAt(0) - s.charCodeAt(0), +it.sq[1] - +s[1]); if (d < bd) { bd = d; best = it } }
      if (best) { free.delete(best.sq); this.glide(best, s, ms); next.set(s, best) }
      else { const it = this.make(s, map[s]); next.set(s, it); if (ms && !still()) it.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140 }) }
    }
    for (const it of free.values()) {
      const over = next.get(it.sq)
      if (ms && !still() && over) { it.el.style.zIndex = '1'; it.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms * .8, easing: 'ease-in', fill: 'forwards' }).onfinish = () => it.el.remove() } else it.el.remove()
    }
    this.items = next; this.map = { ...map }; this.labels()
  }
  get position() { return this.map }

  private down = (e: PointerEvent) => {
    if (e.button > 0 || this.drag) return
    const box = this.root.getBoundingClientRect(), size = box.width / 8, sq = this.at(Math.floor((e.clientX - box.left) / size), Math.floor((e.clientY - box.top) / size))
    if (!sq) return
    this.focusSq = sq
    if (this.cb.tap?.(sq)) return
    const it = this.items.get(sq)
    if (this.selected && this.selected !== sq && this.cb.dests?.(this.selected).includes(sq)) { const f = this.selected; this.select(null); this.cb.move?.(f, sq, false); return }
    if (it && this.cb.canPick?.(sq)) {
      const was = this.selected === sq; this.select(sq)
      this.drag = { it, id: e.pointerId, x0: e.clientX, y0: e.clientY, on: false, size, box, over: null, was }
      try { this.root.setPointerCapture(e.pointerId) } catch { /* puntero ya suelto */ }
    } else if (this.selected) { this.cb.illegal?.(this.selected); this.select(null) }
  }
  private moveP = (e: PointerEvent) => {
    const d = this.drag; if (!d || e.pointerId !== d.id) return
    if (!d.on) { if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 5) return; d.on = true; d.it.an?.cancel(); d.it.el.classList.add('drag') }
    const touch = e.pointerType === 'touch', x = e.clientX - d.box.left - d.size / 2, y = e.clientY - d.box.top - d.size / 2 - (touch ? d.size * .55 : 0)
    d.it.el.style.transform = `translate(${x}px,${y}px) scale(${touch ? 1.45 : 1.12})`
    const o = this.at(Math.floor((e.clientX - d.box.left) / d.size), Math.floor((e.clientY - d.box.top) / d.size))
    if (o !== d.over) { d.over = o; this.paint() }
  }
  private up = (e: PointerEvent) => {
    const d = this.drag; if (!d || e.pointerId !== d.id) return
    this.drag = null; d.it.el.classList.remove('drag')
    if (!d.on) { if (d.was) this.select(null); return }
    const t = d.over
    if (t && t !== d.it.sq && this.cb.dests?.(d.it.sq).includes(t)) { const f = d.it.sq; this.select(null); this.cb.move?.(f, t, true); if (this.items.get(f) === d.it) this.glide(d.it, f, 160); else this.glide(d.it, t, 90) }
    else { this.glide(d.it, d.it.sq, 160); if (t && t !== d.it.sq) { this.cb.illegal?.(d.it.sq); this.select(null) } else this.paint() }
  }
  private cancel = (e: PointerEvent) => { const d = this.drag; if (d && e.pointerId === d.id) { this.drag = null; d.it.el.classList.remove('drag'); this.glide(d.it, d.it.sq, 160); this.paint() } }
  private act(sq: string | null) {
    if (!sq || this.cb.tap?.(sq)) return
    if (this.selected && this.selected !== sq && this.cb.dests?.(this.selected).includes(sq)) { const f = this.selected; this.select(null); this.cb.move?.(f, sq, false) }
    else if (this.selected !== sq && this.items.has(sq) && this.cb.canPick?.(sq)) this.select(sq)
    else if (this.selected) { if (this.selected !== sq) this.cb.illegal?.(this.selected); this.select(null) }
  }
  private key = (e: KeyboardEvent) => {
    const D: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
    if (e.key in D) { const [x, y] = this.xy(this.focusSq), n = this.at(x + D[e.key][0], y + D[e.key][1]); if (n) { this.btns[this.focusSq].tabIndex = -1; this.focusSq = n; this.btns[n].tabIndex = 0; this.btns[n].focus() } e.preventDefault() }
    else if (e.key === 'Enter' || e.key === ' ') { this.act(this.focusSq); e.preventDefault() }
    else if (e.key === 'Escape') this.select(null)
  }
  select(sq: string | null) { this.selected = sq; this.cb.select?.(sq); this.paint() }

  mark(o: { last?: string[]; check?: string | null; pre?: string[]; hint?: string[]; bad?: string[] }) {
    if (o.last) this.last = o.last; if (o.check !== undefined) this.check = o.check; if (o.pre) this.pre = o.pre; if (o.hint) this.hint = o.hint; if (o.bad) this.badSq = o.bad
    this.paint()
  }
  private paint() {
    const out: string[] = [], add = (s: string, c: string) => { const [x, y] = this.xy(s); out.push(`<i class="${c}" style="left:${x * 12.5}%;top:${y * 12.5}%"></i>`) }
    for (const s of this.last) add(s, 'last')
    for (const s of this.pre) add(s, 'pre')
    for (const s of this.hint) add(s, 'hint')
    for (const s of this.badSq) add(s, 'bad')
    if (this.check) add(this.check, 'chk')
    if (this.selected) { add(this.selected, 'sel'); for (const d of this.cb.dests?.(this.selected) ?? []) add(d, this.map[d] ? 'cap' : 'dot') }
    if (this.drag?.over) add(this.drag.over, 'over')
    this.marks.innerHTML = out.join('')
  }
  setArrows(a: Arrow[]) {
    this.arrows = a
    this.svg.innerHTML = a.map(({ from, to, kind }) => {
      const [x1, y1] = this.xy(from).map(v => v + .5), [x2, y2] = this.xy(to).map(v => v + .5), L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L
      if (!L) return ''
      const bx = x2 - ux * .36, by = y2 - uy * .36, px = -uy * .23, py = ux * .23
      return `<g class="ar ${kind}"><path d="M${x1 + ux * .28} ${y1 + uy * .28}L${bx} ${by}"/><path class="h" d="M${x2 - ux * .06} ${y2 - uy * .06}L${bx + px} ${by + py}L${bx - px} ${by - py}z"/></g>`
    }).join('')
  }
  shake(sq: string) { const it = this.items.get(sq); if (it && !still()) it.el.animate([0, -5, 4, -2, 0].map(d => ({ transform: `translate(calc(${it.x * 100}% + ${d}px),${it.y * 100}%)` })), { duration: 220 }) }
  /** El rey vencido cae: respuesta breve al mate. */
  private fallen?: Animation
  /** El rey vencido cae en su sitio; se levanta en cuanto cambia la posición. */
  topple(sq: string) {
    const it = this.items.get(sq); if (!it || still()) return
    const t = `translate(${it.x * 100}%,${it.y * 100}%)`, side = it.x > 5 ? -78 : 78
    this.fallen = it.el.animate([{ transform: t + ' rotate(0deg)' }, { transform: `translate(${(it.x - Math.sign(side) * .24) * 100}%,${it.y * 100}%) rotate(${side}deg)` }], { duration: 420, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards', delay: 160 })
  }
  ring(sq: string, kind = '') { const [x, y] = this.xy(sq), e = document.createElement('i'); e.className = 'ring ' + kind; e.style.left = x * 12.5 + '%'; e.style.top = y * 12.5 + '%'; this.root.append(e); setTimeout(() => e.remove(), 620) }
  focus() { this.btns[this.focusSq]?.focus() }
  destroy() { this.root.remove() }
}
