import { V3, M3, add, mul, dot, cross, norm, rot, apply, mmul, transpose, clipPoly, lerp } from './math'
import { PuzzleGeo, MoveSpec, movePerm, solvedState, GREY } from './puzzles'

const LIGHT = norm([-0.35, 0.75, 0.85])

function hexRgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const shadeCache = new Map<string, string>()
function shade(hex: string, k: number, spec = 0): string {
  const q = Math.round(k * 40)
  const qs = Math.round(spec * 20)
  const key = `${hex}${q}|${qs}`
  let v = shadeCache.get(key)
  if (v) return v
  const [r, g, b] = hexRgb(hex)
  const kk = q / 40
  const ss = (qs / 20) * 255
  const f = (c: number) => Math.min(255, Math.round(c * kk + ss))
  v = `rgb(${f(r)},${f(g)},${f(b)})`
  shadeCache.set(key, v)
  return v
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

interface Anim {
  spec: MoveSpec
  start: number
  dur: number
  resolve: () => void
}

export interface ViewOptions {
  yaw?: number
  pitch?: number
  interactive?: boolean
  autoRotate?: boolean
  plastic?: string
  zoom?: number
  fixedSize?: [number, number]
}

export class PuzzleView {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  geo: PuzzleGeo
  state: Int32Array
  colorOf: (stickerId: number) => string
  yaw: number
  pitch: number
  baseYaw: number
  basePitch: number
  zoom: number
  autoRotate: boolean
  plastic: string
  private anim: Anim | null = null
  private raf = 0
  private vy = 0
  private vp = 0
  private dragging = false
  private w = 0
  private h = 0
  private dpr = 1
  private ro: ResizeObserver | null = null
  private capCache = new Map<string, V3[]>()
  private extentCache = new Map<string, [number, number]>()
  private disposed = false
  private fixed: [number, number] | null = null
  private lastT = 0
  private visible = true
  private io: IntersectionObserver | null = null
  onChange?: () => void

  constructor(canvas: HTMLCanvasElement, geo: PuzzleGeo, opts: ViewOptions = {}) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')!
    this.geo = geo
    this.state = solvedState(geo)
    this.colorOf = (id) => geo.palette[geo.color[id]]
    this.baseYaw = this.yaw = opts.yaw ?? -0.62
    this.basePitch = this.pitch = opts.pitch ?? 0.52
    this.zoom = opts.zoom ?? 1
    this.autoRotate = !!opts.autoRotate
    this.plastic = opts.plastic ?? '#121318'
    this.fixed = opts.fixedSize ?? null
    this.resize()
    if (!this.fixed && typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => { this.resize(); this.draw() })
      this.ro.observe(canvas)
    }
    if (!this.fixed && typeof IntersectionObserver !== 'undefined') {
      this.io = new IntersectionObserver((e) => {
        this.visible = e[0]?.isIntersecting ?? true
        if (this.visible) this.kick()
      })
      this.io.observe(canvas)
    }
    if (opts.interactive !== false) this.bindPointer()
    if (!this.fixed) this.kick()
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    this.ro?.disconnect()
    this.io?.disconnect()
  }

  setGeo(geo: PuzzleGeo) {
    this.geo = geo
    this.state = solvedState(geo)
    this.colorOf = (id) => geo.palette[geo.color[id]]
    this.capCache.clear()
    this.extentCache.clear()
    this.anim = null
    this.draw()
  }

  setState(s: Int32Array) {
    this.state = s
    this.draw()
  }

  setMask(fn: ((id: number) => string) | null) {
    const g = this.geo
    this.colorOf = fn ?? ((id) => g.palette[g.color[id]])
    this.draw()
  }

  resetCamera() {
    this.vy = 0; this.vp = 0
    const y0 = this.yaw, p0 = this.pitch
    const t0 = performance.now()
    const step = () => {
      const t = Math.min(1, (performance.now() - t0) / 450)
      const e = ease(t)
      this.yaw = y0 + (this.baseYaw - y0) * e
      this.pitch = p0 + (this.basePitch - p0) * e
      this.draw()
      if (t < 1) requestAnimationFrame(step)
    }
    step()
  }

  /** Animate a move; resolves when finished and the state is committed. */
  animate(spec: MoveSpec, dur: number): Promise<void> {
    if (this.anim) this.finishAnim()
    return new Promise((resolve) => {
      if (dur <= 0) {
        this.commit(spec)
        this.draw()
        resolve()
        return
      }
      this.anim = { spec, start: performance.now(), dur, resolve }
      this.kick()
    })
  }

  private commit(spec: MoveSpec) {
    const dest = movePerm(this.geo, spec)
    const out = new Int32Array(this.state.length)
    for (let i = 0; i < out.length; i++) out[dest[i]] = this.state[i]
    this.state = out
    this.onChange?.()
  }

  private finishAnim() {
    const a = this.anim
    if (!a) return
    this.anim = null
    this.commit(a.spec)
    a.resolve()
  }

  private kick() {
    if (this.disposed) return
    cancelAnimationFrame(this.raf)
    this.lastT = performance.now()
    this.raf = requestAnimationFrame(this.loop)
  }

  private loop = (now: number) => {
    if (this.disposed) return
    const dt = Math.min(64, now - this.lastT)
    this.lastT = now
    let active = false
    if (this.anim) {
      active = true
      if (now - this.anim.start >= this.anim.dur) this.finishAnim()
    }
    if (!this.dragging && (Math.abs(this.vy) > 1e-5 || Math.abs(this.vp) > 1e-5)) {
      this.yaw += this.vy * dt
      this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch + this.vp * dt))
      const k = Math.pow(0.992, dt)
      this.vy *= k; this.vp *= k
      active = true
    }
    if (this.autoRotate && !this.dragging && this.visible) {
      this.yaw += dt * 0.00016
      active = true
    }
    this.draw(now)
    if ((active || this.anim) && this.visible) this.raf = requestAnimationFrame(this.loop)
  }

  private bindPointer() {
    const c = this.canvas
    let lx = 0, ly = 0, lt = 0
    c.style.touchAction = 'none'
    c.addEventListener('pointerdown', (e) => {
      this.dragging = true
      lx = e.clientX; ly = e.clientY; lt = performance.now()
      this.vy = this.vp = 0
      c.setPointerCapture(e.pointerId)
    })
    c.addEventListener('pointermove', (e) => {
      if (!this.dragging) return
      const now = performance.now()
      const dx = e.clientX - lx, dy = e.clientY - ly
      const dt = Math.max(1, now - lt)
      this.yaw += dx * 0.009
      this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch + dy * 0.009))
      this.vy = (dx * 0.009) / dt
      this.vp = (dy * 0.009) / dt
      lx = e.clientX; ly = e.clientY; lt = now
      this.draw()
    })
    const up = () => {
      if (!this.dragging) return
      this.dragging = false
      if (performance.now() - lt > 80) { this.vy = this.vp = 0 }
      this.kick()
    }
    c.addEventListener('pointerup', up)
    c.addEventListener('pointercancel', up)
    c.addEventListener('dblclick', () => this.resetCamera())
  }

  private resize() {
    const r = this.fixed ? { width: this.fixed[0], height: this.fixed[1] } : this.canvas.getBoundingClientRect()
    this.dpr = Math.min(2, window.devicePixelRatio || 1)
    this.w = Math.max(1, r.width)
    this.h = Math.max(1, r.height)
    this.canvas.width = Math.round(this.w * this.dpr)
    this.canvas.height = Math.round(this.h * this.dpr)
  }

  private extent(axis: V3): [number, number] {
    const k = axis.map((v) => v.toFixed(4)).join(',')
    let e = this.extentCache.get(k)
    if (!e) {
      let lo = Infinity, hi = -Infinity
      for (const f of this.geo.body) for (const p of f.poly) { const d = dot(p, axis); lo = Math.min(lo, d); hi = Math.max(hi, d) }
      e = [lo, hi]
      this.extentCache.set(k, e)
    }
    return e
  }

  private cap(axis: V3, off: number): V3[] {
    const k = axis.map((v) => v.toFixed(4)).join(',') + '|' + off.toFixed(4)
    let c = this.capCache.get(k)
    if (!c) {
      const t1 = norm(Math.abs(axis[1]) < 0.9 ? cross(axis, [0, 1, 0]) : cross(axis, [1, 0, 0]))
      const t2 = cross(axis, t1)
      const o = mul(axis, off)
      const S = this.geo.radius * 3
      let poly: V3[] = [
        add(o, add(mul(t1, -S), mul(t2, -S))),
        add(o, add(mul(t1, S), mul(t2, -S))),
        add(o, add(mul(t1, S), mul(t2, S))),
        add(o, add(mul(t1, -S), mul(t2, S))),
      ]
      for (const f of this.geo.body) {
        const d = dot(f.poly[0], f.n)
        poly = clipPoly(poly, mul(f.n, -1), -d)
        if (poly.length < 3) break
      }
      c = poly
      this.capCache.set(k, c)
    }
    return c
  }

  draw(now = performance.now()) {
    if (this.disposed) return
    const ctx = this.ctx
    const { w, h, dpr } = this
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)
    const geo = this.geo
    const V: M3 = mmul(rot([1, 0, 0], this.pitch), rot([0, 1, 0], this.yaw))
    const R = geo.radius
    const D = R * 5.2
    const f = (Math.min(w, h) * 0.43 * this.zoom * (D - R)) / R
    const cx = w / 2, cy = h / 2
    const camWorld = apply(transpose(V), [0, 0, D])

    type Piece = { lo: number; hi: number; M: M3 | null }
    const pieces: Piece[] = []
    let axis: V3 = [0, 1, 0]
    if (this.anim) {
      const a = this.anim
      const t = Math.min(1, (now - a.start) / a.dur)
      const ang = -a.spec.turns * a.spec.base * ease(t)
      axis = a.spec.axis
      const [emin, emax] = this.extent(axis)
      const lo = Math.max(a.spec.lo, emin - 1), hi = Math.min(a.spec.hi, emax + 1)
      const M = rot(axis, ang)
      const below: Piece | null = a.spec.lo > emin + 1e-3 ? { lo: emin - 1, hi: a.spec.lo, M: null } : null
      const mid: Piece = { lo, hi, M }
      const above: Piece | null = a.spec.hi < emax - 1e-3 ? { lo: a.spec.hi, hi: emax + 1, M: null } : null
      const s = dot(camWorld, axis)
      if (s > a.spec.hi) { below && pieces.push(below); pieces.push(mid); above && pieces.push(above) }
      else if (s < a.spec.lo) { above && pieces.push(above); pieces.push(mid); below && pieces.push(below) }
      else { below && pieces.push(below); above && pieces.push(above); pieces.push(mid) }
    } else {
      pieces.push({ lo: -1e9, hi: 1e9, M: null })
    }

    const proj = (p: V3): [number, number, number] => {
      const q = apply(V, p)
      const s = f / (D - q[2])
      return [cx + q[0] * s, cy - q[1] * s, q[2]]
    }
    const facing = (n: V3, p: V3) => {
      const nv = apply(V, n)
      const pv = apply(V, p)
      return nv[0] * -pv[0] + nv[1] * -pv[1] + nv[2] * (D - pv[2]) > 0
    }
    const light = (n: V3) => {
      const nv = apply(V, n)
      const d = Math.max(0, dot(nv, LIGHT))
      // specular (Blinn) with view dir (0,0,1)
      const hv = norm(add(LIGHT, [0, 0, 1]))
      const sp = Math.pow(Math.max(0, dot(nv, hv)), 40)
      return { k: 0.5 + 0.55 * d, s: sp * 0.22 }
    }

    const fillPoly = (pts: [number, number, number][], color: string, r: number) => {
      ctx.beginPath()
      if (r <= 0.2) {
        ctx.moveTo(pts[0][0], pts[0][1])
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1])
      } else {
        const n = pts.length
        const mid = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
        const m0 = mid(pts[n - 1], pts[0])
        ctx.moveTo(m0[0], m0[1])
        const el = pts.map((p, i) => { const q = pts[(i + 1) % n]; return Math.hypot(q[0] - p[0], q[1] - p[1]) })
        for (let i = 0; i < n; i++) {
          const p = pts[i], q = pts[(i + 1) % n]
          const m = mid(p, q)
          // clamp radius to the adjacent edge lengths (avoids artefacts on edge-on stickers)
          // tangent distance of arcTo is r / tan(θ/2): keep it inside both edges
          const pr = pts[(i + n - 1) % n]
          const ax = pr[0] - p[0], ay = pr[1] - p[1], bx = q[0] - p[0], by = q[1] - p[1]
          const la = el[(i + n - 1) % n], lb = el[i]
          const cos = la > 1e-6 && lb > 1e-6 ? Math.max(-1, Math.min(1, (ax * bx + ay * by) / (la * lb))) : 1
          const half = Math.acos(cos) / 2
          const rr = Math.min(r, 0.45 * Math.min(la, lb) * Math.tan(half))
          ctx.arcTo(p[0], p[1], m[0], m[1], Math.max(0, rr))
        }
      }
      ctx.closePath()
      ctx.fillStyle = color
      ctx.fill()
    }

    const slots = geo.slots
    const st = this.state
    const insetK = geo.inset
    const pxPerUnit = f / D
    const unit = geo.kind === 'nxn' ? 1 : geo.radius / 3
    for (const pc of pieces) {
      const M = pc.M
      const tf = (p: V3) => (M ? apply(M, p) : p)
      const inPiece = (p: V3) => {
        const d = dot(p, axis)
        return d >= pc.lo - 1e-4 && d <= pc.hi + 1e-4
      }
      // body (plastic) faces
      for (const bf of geo.body) {
        let poly = bf.poly
        if (this.anim) {
          poly = clipPoly(poly, axis, pc.lo)
          if (poly.length >= 3) poly = clipPoly(poly, mul(axis, -1), -pc.hi)
          if (poly.length < 3) continue
        }
        const n = tf(bf.n)
        const pts = poly.map(tf)
        if (!facing(n, pts[0])) continue
        const L = light(n)
        fillPoly(pts.map(proj), shade(this.plastic, L.k * 1.2), 0)
      }
      // caps
      if (this.anim) {
        const [emin, emax] = this.extent(axis)
        const caps: { off: number; n: V3 }[] = []
        if (pc.lo > emin + 1e-3) caps.push({ off: pc.lo, n: mul(axis, -1) })
        if (pc.hi < emax - 1e-3) caps.push({ off: pc.hi, n: axis })
        for (const cp of caps) {
          const poly = this.cap(axis, cp.off)
          if (poly.length < 3) continue
          const n = tf(cp.n)
          const pts = poly.map(tf)
          if (!facing(n, pts[0])) continue
          fillPoly(pts.map(proj), shade(this.plastic, 0.9), 0)
        }
      }
      // stickers
      for (let i = 0; i < slots.length; i++) {
        const s = slots[i]
        if (this.anim && !inPiece(s.c)) continue
        const n = tf(s.n)
        const c = tf(s.c)
        if (!facing(n, c)) continue
        const pts = s.poly.map((p) => proj(tf(lerp(s.c, p, insetK))))
        const L = light(n)
        const col = this.colorOf(st[i])
        const r = geo.round * unit * pxPerUnit * (1 - (1 - insetK))
        fillPoly(pts, shade(col, L.k, col === GREY ? L.s * 0.3 : L.s), r)
      }
    }
  }
}
