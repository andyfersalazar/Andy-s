export type V3 = [number, number, number]
export type M3 = [number, number, number, number, number, number, number, number, number]

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s]
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2])
export const norm = (a: V3): V3 => mul(a, 1 / len(a))
export const lerp = (a: V3, b: V3, t: number): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]
export const centroid = (pts: V3[]): V3 => {
  let x = 0, y = 0, z = 0
  for (const p of pts) { x += p[0]; y += p[1]; z += p[2] }
  return [x / pts.length, y / pts.length, z / pts.length]
}

/** Rotation matrix (row-major) for angle (rad) around unit axis — right-hand rule. */
export function rot(axis: V3, ang: number): M3 {
  const [x, y, z] = axis
  const c = Math.cos(ang), s = Math.sin(ang), t = 1 - c
  return [
    t * x * x + c, t * x * y - s * z, t * x * z + s * y,
    t * x * y + s * z, t * y * y + c, t * y * z - s * x,
    t * x * z - s * y, t * y * z + s * x, t * z * z + c,
  ]
}
export const apply = (m: M3, v: V3): V3 => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
]
export const mmul = (a: M3, b: M3): M3 => {
  const r = new Array(9).fill(0) as M3
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++)
      r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]
  return r
}
export const transpose = (m: M3): M3 => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]

/** Clip a convex planar polygon to the half-space dot(p, n) >= d. */
export function clipPoly(poly: V3[], n: V3, d: number): V3[] {
  const out: V3[] = []
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length]
    const da = dot(a, n) - d, db = dot(b, n) - d
    if (da >= 0) out.push(a)
    if ((da >= 0) !== (db >= 0)) out.push(lerp(a, b, da / (da - db)))
  }
  return out
}
