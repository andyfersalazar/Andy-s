import { V3, add, sub, mul, dot, cross, norm, centroid, rot, apply, lerp, len } from './math'

export interface Slot { poly: V3[]; n: V3; c: V3 }
export interface BodyFace { poly: V3[]; n: V3 }
export interface MoveSpec {
  axis: V3
  lo: number
  hi: number
  /** signed number of base steps (clockwise positive) */
  turns: number
  base: number
}
export type SimKind = 'nxn' | 'pyraminx' | 'skewb' | 'megaminx'

export interface PuzzleGeo {
  kind: SimKind
  key: string
  slots: Slot[]
  /** color index of the sticker that starts in each slot */
  color: number[]
  palette: string[]
  body: BodyFace[]
  radius: number
  inset: number
  round: number
  parse(tok: string): MoveSpec | null
  /** human readable piece group for masking: slot -> layer tag */
  tag?: (slotIndex: number) => string
}

const EPS = 1e-4
const INF = 1e9

// ---------------------------------------------------------------- palettes
export const CUBE_COLORS = ['#F4F4F0', '#EE3B3B', '#22B35E', '#FFD60A', '#FF8B1F', '#2F6BFF']
export const GREY = '#7A8294'
export const COLOR_NAMES = ['blanco', 'rojo', 'verde', 'amarillo', 'naranja', 'azul']

// ---------------------------------------------------------------- NxN
const FACE_AXES: Record<string, V3> = {
  U: [0, 1, 0], D: [0, -1, 0], R: [1, 0, 0], L: [-1, 0, 0], F: [0, 0, 1], B: [0, 0, -1],
}

function cubeBody(h: number): BodyFace[] {
  const faces: BodyFace[] = []
  for (const k of ['U', 'R', 'F', 'D', 'L', 'B']) {
    const n = FACE_AXES[k]
    // two tangent vectors
    const t1: V3 = Math.abs(n[1]) > 0.5 ? [1, 0, 0] : [0, 1, 0]
    const t2 = cross(n, t1)
    const c = mul(n, h)
    faces.push({
      n,
      poly: [
        add(c, add(mul(t1, -h), mul(t2, -h))),
        add(c, add(mul(t1, h), mul(t2, -h))),
        add(c, add(mul(t1, h), mul(t2, h))),
        add(c, add(mul(t1, -h), mul(t2, h))),
      ],
    })
  }
  return faces
}

export function makeNxN(N: number): PuzzleGeo {
  const h = N / 2
  const slots: Slot[] = []
  const color: number[] = []
  const order = ['U', 'R', 'F', 'D', 'L', 'B']
  // tangent frames chosen so that row 0 is the "top" of each face in a standard net
  const frames: Record<string, [V3, V3]> = {
    U: [[1, 0, 0], [0, 0, 1]],
    D: [[1, 0, 0], [0, 0, -1]],
    F: [[1, 0, 0], [0, -1, 0]],
    B: [[-1, 0, 0], [0, -1, 0]],
    R: [[0, 0, -1], [0, -1, 0]],
    L: [[0, 0, 1], [0, -1, 0]],
  }
  order.forEach((k, fi) => {
    const n = FACE_AXES[k]
    const [ex, ey] = frames[k]
    const o = mul(n, h)
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++) {
        const x0 = -h + c, y0 = -h + r
        const p = (x: number, y: number): V3 => add(o, add(mul(ex, x), mul(ey, y)))
        const poly = [p(x0, y0), p(x0 + 1, y0), p(x0 + 1, y0 + 1), p(x0, y0 + 1)]
        slots.push({ poly, n, c: centroid(poly) })
        color.push(fi)
      }
  })

  const parse = (tok: string): MoveSpec | null => {
    const m = /^(\d*)([URFDLBurfdlbMESxyz])(w?)(\d*)('?)$/.exec(tok)
    if (!m) return null
    const [, pre, f, w, amt, prime] = m
    let turns = amt ? parseInt(amt, 10) : 1
    if (prime) turns = -turns
    if (turns === 0) return null
    if (f === 'x' || f === 'y' || f === 'z') {
      const axis = FACE_AXES[f === 'x' ? 'R' : f === 'y' ? 'U' : 'F']
      return { axis, lo: -INF, hi: INF, turns, base: Math.PI / 2 }
    }
    if (f === 'M' || f === 'E' || f === 'S') {
      const axis = FACE_AXES[f === 'M' ? 'L' : f === 'E' ? 'D' : 'F']
      if (N % 2 === 0) return null
      return { axis, lo: -0.5, hi: 0.5, turns, base: Math.PI / 2 }
    }
    const up = f.toUpperCase()
    const axis = FACE_AXES[up]
    let from = 1, to = 1
    if (f !== up) { to = 2 }
    else if (w) { to = pre ? parseInt(pre, 10) : 2 }
    else if (pre) { from = to = parseInt(pre, 10) }
    if (to > N || from < 1) return null
    return { axis, lo: h - to, hi: h - (from - 1), turns, base: Math.PI / 2 }
  }

  return {
    kind: 'nxn',
    key: `nxn${N}`,
    slots,
    color,
    palette: CUBE_COLORS,
    body: cubeBody(h),
    radius: h * Math.sqrt(3),
    inset: N <= 3 ? 0.84 : N <= 5 ? 0.82 : 0.8,
    round: 0.22,
    parse,
    tag: (i) => {
      const s = slots[i]
      return Math.abs(s.c[1] - h) < 0.6 ? 'top' : 'other'
    },
  }
}

// ---------------------------------------------------------------- generic helpers
function subdivTri(A: V3, B: V3, C: V3, k: number): V3[][] {
  const P = (i: number, j: number): V3 => add(A, add(mul(sub(B, A), i / k), mul(sub(C, A), j / k)))
  const out: V3[][] = []
  for (let i = 0; i < k; i++)
    for (let j = 0; j < k - i; j++) {
      out.push([P(i, j), P(i + 1, j), P(i, j + 1)])
      if (i + j < k - 1) out.push([P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)])
    }
  return out
}

function outward(poly: V3[]): V3 {
  const n = norm(cross(sub(poly[1], poly[0]), sub(poly[2], poly[0])))
  return dot(n, centroid(poly)) < 0 ? mul(n, -1) : n
}

// ---------------------------------------------------------------- Pyraminx
export function makePyraminx(): PuzzleGeo {
  const r = Math.sqrt(8) / 3
  const s60 = Math.sin(Math.PI / 3), c60 = 0.5
  const U: V3 = [0, 1, 0]
  const L: V3 = [-r * s60, -1 / 3, r * c60]
  const R: V3 = [r * s60, -1 / 3, r * c60]
  const B: V3 = [0, -1 / 3, -r]
  const faces: [V3, V3, V3][] = [
    [U, L, R], // F green
    [U, B, L], // L red
    [U, R, B], // R blue
    [L, B, R], // D yellow
  ]
  const palette = ['#22B35E', '#EE3B3B', '#2F6BFF', '#FFD60A']
  const slots: Slot[] = []
  const color: number[] = []
  const body: BodyFace[] = []
  faces.forEach((f, fi) => {
    const n = outward(f)
    body.push({ poly: [...f], n })
    for (const t of subdivTri(f[0], f[1], f[2], 3)) {
      slots.push({ poly: t, n, c: centroid(t) })
      color.push(fi)
    }
  })
  const axes: Record<string, V3> = { U, L, R, B }
  const parse = (tok: string): MoveSpec | null => {
    const m = /^([ULRBulrb])(2?)('?)$/.exec(tok)
    if (!m) return null
    const up = m[1].toUpperCase()
    let turns = m[2] ? 2 : 1
    if (m[3]) turns = -turns
    const tip = m[1] !== up
    return { axis: norm(axes[up]), lo: tip ? 5 / 9 : 1 / 9, hi: INF, turns, base: (2 * Math.PI) / 3 }
  }
  return { kind: 'pyraminx', key: 'pyram', slots, color, palette, body, radius: 1, inset: 0.78, round: 0.18, parse }
}

// ---------------------------------------------------------------- Skewb
export function makeSkewb(): PuzzleGeo {
  const slots: Slot[] = []
  const color: number[] = []
  const order = ['U', 'R', 'F', 'D', 'L', 'B']
  const body = cubeBody(1)
  order.forEach((_k, fi) => {
    const f = body[fi]
    const P = f.poly
    const mids = P.map((p, i) => lerp(p, P[(i + 1) % 4], 0.5))
    const diamond = mids
    slots.push({ poly: diamond, n: f.n, c: centroid(diamond) })
    color.push(fi)
    for (let i = 0; i < 4; i++) {
      const tri = [P[i], mids[i], mids[(i + 3) % 4]]
      slots.push({ poly: tri, n: f.n, c: centroid(tri) })
      color.push(fi)
    }
  })
  // WCA fixed-corner notation
  const axes: Record<string, V3> = {
    R: norm([1, -1, -1]), // DRB
    U: norm([-1, 1, -1]), // ULB
    L: norm([-1, -1, 1]), // DLF
    B: norm([-1, -1, -1]), // DLB
  }
  const parse = (tok: string): MoveSpec | null => {
    const m = /^([RULB])('?)$/.exec(tok)
    if (!m) {
      const r = /^([xyz])(2?)('?)$/.exec(tok)
      if (!r) return null
      let t = r[2] ? 2 : 1
      if (r[3]) t = -t
      return { axis: FACE_AXES[r[1] === 'x' ? 'R' : r[1] === 'y' ? 'U' : 'F'], lo: -INF, hi: INF, turns: t, base: Math.PI / 2 }
    }
    return { axis: axes[m[1]], lo: 0, hi: INF, turns: m[2] ? -1 : 1, base: (2 * Math.PI) / 3 }
  }
  return { kind: 'skewb', key: 'skewb', slots, color, palette: CUBE_COLORS, body, radius: Math.sqrt(3), inset: 0.8, round: 0.14, parse }
}

// ---------------------------------------------------------------- Megaminx
export const MINX_COLORS = [
  '#F4F4F0', // U white
  '#1E8C4E', // F dark green
  '#EE3B3B', // R red
  '#2F4FD8', // BR dark blue
  '#FFD60A', // BL yellow
  '#8E44D6', // L purple
  '#8A8F99', // D grey
  '#8FE36B', // B light green
  '#FF8BC2', // DBL pink
  '#5BC8F5', // DBR light blue
  '#EFD9A7', // DL cream
  '#FF8B1F', // DR orange
]
export const MINX_FACES = ['U', 'F', 'R', 'BR', 'BL', 'L', 'D', 'B', 'DBL', 'DBR', 'DL', 'DR']

export function makeMegaminx(): PuzzleGeo {
  const phi = (1 + Math.sqrt(5)) / 2
  const verts: V3[] = []
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) verts.push([a, b, c])
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    verts.push([0, a / phi, b * phi])
    verts.push([a / phi, b * phi, 0])
    verts.push([a * phi, 0, b / phi])
  }
  const normals: V3[] = []
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    normals.push(norm([0, a * phi, b]))
    normals.push(norm([b, 0, a * phi]))
    normals.push(norm([a * phi, b, 0]))
  }
  // orient: first normal (0,1,phi)?? choose normal closest to y-up after rotation
  const up = normals.find((n) => n[1] > 0 && n[2] > 0 && Math.abs(n[0]) < 1e-9)!
  // rotate 'up' to +y around x axis
  const ang = Math.atan2(up[2], up[1])
  const Rx = rot([1, 0, 0], -ang)
  let V = verts.map((v) => apply(Rx, v))
  let Ns = normals.map((n) => apply(Rx, n))
  // choose a ring neighbour to face front (+z)
  const uN: V3 = [0, 1, 0]
  const ring = Ns.filter((n) => Math.abs(dot(n, uN) - 1 / Math.sqrt(5)) < 1e-6)
  const front = ring.reduce((a, b) => (b[2] > a[2] ? b : a))
  const yaw = Math.atan2(front[0], front[2])
  const Ry = rot([0, 1, 0], -yaw)
  V = V.map((v) => apply(Ry, v))
  Ns = Ns.map((n) => apply(Ry, n))
  // name faces
  const az = (n: V3) => (Math.atan2(n[0], n[2]) * 180) / Math.PI
  const named: Record<string, V3> = {}
  for (const n of Ns) {
    const y = n[1]
    const a = az(n)
    const near = (t: number) => Math.abs(((a - t + 540) % 360) - 180) < 5
    if (y > 0.99) named.U = n
    else if (y < -0.99) named.D = n
    else if (y > 0) {
      if (near(0)) named.F = n
      else if (near(72)) named.R = n
      else if (near(144)) named.BR = n
      else if (near(-144)) named.BL = n
      else if (near(-72)) named.L = n
    } else {
      if (near(180)) named.B = n
      else if (near(36)) named.DR = n
      else if (near(-36)) named.DL = n
      else if (near(108)) named.DBR = n
      else if (near(-108)) named.DBL = n
    }
  }
  const inr = dot(named.U, V.reduce((a, b) => (dot(b, named.U) > dot(a, named.U) ? b : a)))
  const R0 = len(V[0])
  const body: BodyFace[] = []
  const slots: Slot[] = []
  const color: number[] = []
  // cut parameter: inward offset of cut lines as fraction of apothem
  const T = 0.5
  let cutD = 0
  MINX_FACES.forEach((name, fi) => {
    const n = named[name]
    const fv = V.filter((v) => Math.abs(dot(v, n) - inr) < 1e-6)
    const c = mul(n, inr)
    const e1 = norm(sub(fv[0], c))
    const e2 = cross(n, e1)
    fv.sort((a, b) => Math.atan2(dot(sub(a, c), e2), dot(sub(a, c), e1)) - Math.atan2(dot(sub(b, c), e2), dot(sub(b, c), e1)))
    body.push({ poly: fv, n })
    // offset lines: L_i parallel to edge i (fv[i] -> fv[i+1]), shifted toward center by t
    const apo = len(sub(lerp(fv[0], fv[1], 0.5), c))
    const t = apo * T
    const lines = fv.map((p, i) => {
      const q = fv[(i + 1) % 5]
      const dir = norm(sub(q, p))
      const inward = norm(sub(c, lerp(p, q, 0.5)))
      return { p: add(p, mul(inward, t)), dir }
    })
    // intersection of two lines in plane
    const isect = (a: { p: V3; dir: V3 }, b: { p: V3; dir: V3 }): V3 => {
      // a.p + s a.dir = b.p + u b.dir
      const w = sub(b.p, a.p)
      const cr = cross(a.dir, b.dir)
      const s = dot(cross(w, b.dir), cr) / dot(cr, cr)
      return add(a.p, mul(a.dir, s))
    }
    const edgeLine = (i: number) => ({ p: fv[i], dir: norm(sub(fv[(i + 1) % 5], fv[i])) })
    const inner = lines.map((_, i) => isect(lines[(i + 4) % 5], lines[i])) // vertex near fv[i]
    // corner i at fv[i]
    for (let i = 0; i < 5; i++) {
      const prev = (i + 4) % 5
      const a = isect(lines[prev], edgeLine(i)) // on edge i (fv[i]->fv[i+1])
      const b = isect(lines[i], edgeLine(prev)) // on edge prev
      const corner = [fv[i], a, inner[i], b]
      slots.push({ poly: corner, n, c: centroid(corner) }); color.push(fi)
      const next = (i + 1) % 5
      const a2 = isect(lines[next], edgeLine(i))
      const edge = [a, a2, inner[next], inner[i]]
      slots.push({ poly: edge, n, c: centroid(edge) }); color.push(fi)
      if (fi === 0 && i === 0) cutD = 0 // placeholder, computed below
    }
    slots.push({ poly: inner, n, c: centroid(inner) }); color.push(fi)
  })
  // cut depth: for face U, the line offset on a neighbour face; compute via any neighbour edge sticker inner vertex
  {
    const nU = named.U
    // pick the F face's edge sticker adjacent to U: it has a vertex with max dot to U among F's inner pentagon
    const fIdx = MINX_FACES.indexOf('F')
    const fSlots = slots.slice(fIdx * 11, fIdx * 11 + 11)
    const innerPent = fSlots[10].poly
    cutD = Math.max(...innerPent.map((p) => dot(p, nU)))
    // the cut passes through the inner pentagon vertices nearest to U
  }
  const parse = (tok: string): MoveSpec | null => {
    let m = /^([RD])(\+\+|--)$/.exec(tok)
    if (m) {
      const fixed = m[1] === 'R' ? named.L : named.U
      const axis = mul(fixed, -1)
      return { axis, lo: -cutD, hi: INF, turns: m[2] === '++' ? 2 : -2, base: (2 * Math.PI) / 5 }
    }
    m = /^y(\d?)('?)$/.exec(tok)
    if (m) {
      let t = m[1] ? parseInt(m[1], 10) : 1
      if (m[2]) t = -t
      return { axis: named.U, lo: -INF, hi: INF, turns: t, base: (2 * Math.PI) / 5 }
    }
    m = /^(DBL|DBR|BR|BL|DL|DR|U|F|R|L|D|B)(\d?)('?)$/.exec(tok)
    if (!m) return null
    let t = m[2] ? parseInt(m[2], 10) : 1
    if (m[3]) t = -t
    return { axis: named[m[1]], lo: cutD, hi: INF, turns: t, base: (2 * Math.PI) / 5 }
  }
  return { kind: 'megaminx', key: 'minx', slots, color, palette: MINX_COLORS, body, radius: R0 * 0.9, inset: 0.8, round: 0.12, parse }
}

// ---------------------------------------------------------------- moves & state
const permCache = new WeakMap<PuzzleGeo, Map<string, Int32Array>>()

export function inMove(spec: MoveSpec, p: V3) {
  const d = dot(p, spec.axis)
  return d >= spec.lo - EPS && d <= spec.hi + EPS
}

/** dest[i] = slot where the sticker currently in slot i ends up */
export function movePerm(geo: PuzzleGeo, spec: MoveSpec): Int32Array {
  let cache = permCache.get(geo)
  if (!cache) { cache = new Map(); permCache.set(geo, cache) }
  const key = spec.axis.map((v) => v.toFixed(4)).join(',') + `|${spec.lo.toFixed(4)}|${spec.hi.toFixed(4)}|${spec.turns}`
  const hit = cache.get(key)
  if (hit) return hit
  const M = rot(spec.axis, -spec.turns * spec.base)
  const slots = geo.slots
  const dest = new Int32Array(slots.length)
  // spatial hash on centroid
  const grid = new Map<string, number[]>()
  const q = (v: number) => Math.round(v * 20)
  const hk = (p: V3) => `${q(p[0])},${q(p[1])},${q(p[2])}`
  slots.forEach((s, i) => {
    const kk = hk(s.c)
    const arr = grid.get(kk)
    if (arr) arr.push(i)
    else grid.set(kk, [i])
  })
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i]
    if (!inMove(spec, s.c)) { dest[i] = i; continue }
    const c2 = apply(M, s.c)
    const n2 = apply(M, s.n)
    let best = -1, bd = 1e9
    const cx = q(c2[0]), cy = q(c2[1]), cz = q(c2[2])
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
      const arr = grid.get(`${cx + dx},${cy + dy},${cz + dz}`)
      if (!arr) continue
      for (const j of arr) {
        if (dot(slots[j].n, n2) < 0.99) continue
        const dd = len(sub(slots[j].c, c2))
        if (dd < bd) { bd = dd; best = j }
      }
    }
    if (best < 0 || bd > 1e-3) throw new Error(`perm failed for ${geo.key}`)
    dest[i] = best
  }
  cache.set(key, dest)
  return dest
}

export function tokenize(alg: string): string[] {
  return alg
    .replace(/[()\[\],]/g, ' ')
    .replace(/’/g, "'")
    .split(/\s+/)
    .filter(Boolean)
}

export function invertToken(t: string): string {
  if (t.endsWith('++')) return t.slice(0, -2) + '--'
  if (t.endsWith('--')) return t.slice(0, -2) + '++'
  if (t.endsWith("'")) return t.slice(0, -1)
  return t + "'"
}
export const invertAlg = (alg: string) => tokenize(alg).reverse().map(invertToken).join(' ')

/** state[i] = id of sticker currently in slot i */
export const solvedState = (geo: PuzzleGeo): Int32Array => Int32Array.from(geo.slots.map((_, i) => i))

export function applyMove(geo: PuzzleGeo, state: Int32Array, spec: MoveSpec): Int32Array {
  const dest = movePerm(geo, spec)
  const out = new Int32Array(state.length)
  for (let i = 0; i < state.length; i++) out[dest[i]] = state[i]
  return out
}

export function applyAlg(geo: PuzzleGeo, state: Int32Array, alg: string): Int32Array {
  let s = state
  for (const t of tokenize(alg)) {
    const spec = geo.parse(t)
    if (!spec) throw new Error(`Movimiento inválido "${t}" para ${geo.key}`)
    s = applyMove(geo, s, spec)
  }
  return s
}

export const colorsOf = (geo: PuzzleGeo, state: Int32Array) => Array.from(state, (id) => geo.color[id])

const geoCache = new Map<string, PuzzleGeo>()
export function getGeo(sim: SimKind, size = 3): PuzzleGeo {
  const key = sim === 'nxn' ? `nxn${size}` : sim
  let g = geoCache.get(key)
  if (!g) {
    g = sim === 'nxn' ? makeNxN(size) : sim === 'pyraminx' ? makePyraminx() : sim === 'skewb' ? makeSkewb() : makeMegaminx()
    geoCache.set(key, g)
  }
  return g
}

export const sameColors = (geo: PuzzleGeo, a: Int32Array, b: Int32Array) => {
  for (let i = 0; i < a.length; i++) if (geo.color[a[i]] !== geo.color[b[i]]) return false
  return true
}
