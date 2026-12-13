import { PuzzleView } from '../engine/view'
import { getGeo, applyAlg, solvedState, SimKind, invertAlg, GREY } from '../engine/puzzles'

const cache = new Map<string, string>()
let canvas: HTMLCanvasElement | null = null

/** Piece filter: t = piece types to show (c centre, e edge/wing, k corner), col = colour letters (w r g y o b): only pieces containing one of them; cen = always show centre pieces */
export interface MaskRule { t?: string; col?: string; not?: string; cen?: boolean }
/** a piece is shown in colour if it matches ANY rule */
export type Mask = 'oll' | 'top' | 'none' | MaskRule | MaskRule[]

export interface SnapOpts { sim: SimKind; size?: number; alg?: string; w?: number; h?: number; yaw?: number; pitch?: number; mask?: Mask; zoom?: number }

const COL = 'wrgyob'
const pieceCache = new WeakMap<object, { type: string[]; cols: number[][] }>()
/** NxN only: piece type and colours for each sticker id (solved slot index) */
function pieces(geo: ReturnType<typeof getGeo>) {
  let hit = pieceCache.get(geo)
  if (hit) return hit
  const groups = new Map<string, number[]>()
  const keys = geo.slots.map((s) => {
    const k = [0, 1, 2].map((i) => Math.round((s.c[i] - s.n[i] * 0.5) * 2)).join(',')
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k)!.push(geo.slots.indexOf(s))
    return k
  })
  const type = keys.map((k) => { const g = groups.get(k)!.length; return g >= 3 ? 'k' : g === 2 ? 'e' : 'c' })
  const cols = keys.map((k) => groups.get(k)!.map((i) => geo.color[i]))
  hit = { type, cols }
  pieceCache.set(geo, hit)
  return hit
}

export function maskFn(geo: ReturnType<typeof getGeo>, base: Int32Array, mask?: Mask) {
  if (!mask || mask === 'none') return null
  if (typeof mask === 'object') {
    if (geo.kind !== 'nxn') return null
    const P = pieces(geo)
    const rules = (Array.isArray(mask) ? mask : [mask]).map((r) => ({
      r,
      want: r.col ? [...r.col].map((ch) => COL.indexOf(ch)) : null,
      ban: r.not ? [...r.not].map((ch) => COL.indexOf(ch)) : null,
    }))
    return (id: number) => {
      const ty = P.type[id]
      const show = rules.some(({ r, want, ban }) =>
        (r.cen && ty === 'c') ||
        ((!r.t || r.t.includes(ty)) && (!want || P.cols[id].some((c) => want.includes(c))) && (!ban || !P.cols[id].some((c) => ban.includes(c)))))
      return show ? geo.palette[geo.color[id]] : GREY
    }
  }
  // stickers that sit on the top layer in "base" state: keep yellow (top colour) else grey
  const topColor = geo.color[base[geo.slots.findIndex((s) => s.n[1] > 0.9)]]
  const topIds = new Set<number>()
  geo.slots.forEach((_, i) => { if (geo.tag?.(i) === 'top') topIds.add(base[i]) })
  return (id: number) => {
    const c = geo.color[id]
    if (topIds.has(id) && c !== topColor && mask === 'oll') return GREY
    return geo.palette[c]
  }
}

export function snapshot(o: SnapOpts): string {
  const key = JSON.stringify(o)
  const hit = cache.get(key)
  if (hit) return hit
  const w = o.w ?? 220, h = o.h ?? 220
  if (!canvas) canvas = document.createElement('canvas')
  const geo = getGeo(o.sim, o.size ?? 3)
  const v = new PuzzleView(canvas, geo, { fixedSize: [w, h], interactive: false, yaw: o.yaw, pitch: o.pitch, zoom: o.zoom })
  let st = solvedState(geo)
  if (o.alg) st = applyAlg(geo, st, o.alg)
  v.setMask(maskFn(geo, solvedState(geo), o.mask))
  v.setState(st)
  const url = canvas.toDataURL('image/png')
  v.dispose()
  cache.set(key, url)
  return url
}

export { invertAlg }
