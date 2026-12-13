import { PuzzleView } from '../engine/view'
import { getGeo, applyAlg, solvedState, SimKind, invertAlg, GREY } from '../engine/puzzles'

const cache = new Map<string, string>()
let canvas: HTMLCanvasElement | null = null

export interface SnapOpts { sim: SimKind; size?: number; alg?: string; w?: number; h?: number; yaw?: number; pitch?: number; mask?: 'oll' | 'top' | 'none'; zoom?: number }

export function maskFn(geo: ReturnType<typeof getGeo>, base: Int32Array, mask?: string) {
  if (!mask || mask === 'none') return null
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
  v.setState(st)
  const url = canvas.toDataURL('image/png')
  v.dispose()
  cache.set(key, url)
  return url
}

export { invertAlg }
