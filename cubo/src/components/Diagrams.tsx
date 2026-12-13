import { memo } from 'react'
import { getGeo, applyAlg, solvedState, invertAlg, GREY } from '../engine/puzzles'
import type { Alg } from '../data/types'
import { maskFn } from '../lib/snapshot'

/** Top-down last-layer diagram (visualcube style) for NxN algorithms with prep z2. */
export const LLDiagram = memo(function LLDiagram({ alg, n = 3, size = 84 }: { alg: Alg; n?: number; size?: number }) {
  const geo = getGeo('nxn', n)
  let base = solvedState(geo)
  if (alg.prep) base = applyAlg(geo, base, alg.prep)
  const st = applyAlg(geo, base, alg.setup ?? invertAlg(alg.moves))
  const mf = maskFn(geo, base, alg.mask)
  const col = (i: number) => (mf ? mf(st[i]) : geo.palette[geo.color[st[i]]])
  const h = n / 2
  // map slot -> 2D cell: top face cells and the first ring of side stickers
  const cell = 100 / (n + 1.1)
  const off = (100 - cell * n) / 2
  const items: JSX.Element[] = []
  geo.slots.forEach((s, i) => {
    const [x, y, z] = s.c
    if (s.n[1] > 0.9) {
      const cx = off + (x + h - 0.5) * cell, cy = off + (z + h - 0.5) * cell
      items.push(<rect key={i} x={cx + 1.2} y={cy + 1.2} width={cell - 2.4} height={cell - 2.4} rx={cell * 0.16} fill={col(i)} />)
    } else if (y > h - 1 + 0.01) {
      const t = cell * 0.28
      let rx = 0, ry = 0, w = 0, hh = 0
      if (s.n[2] > 0.9) { rx = off + (x + h - 0.5) * cell + 1.6; ry = off + n * cell + 1.4; w = cell - 3.2; hh = t }
      else if (s.n[2] < -0.9) { rx = off + (x + h - 0.5) * cell + 1.6; ry = off - t - 1.4; w = cell - 3.2; hh = t }
      else if (s.n[0] > 0.9) { rx = off + n * cell + 1.4; ry = off + (z + h - 0.5) * cell + 1.6; w = t; hh = cell - 3.2 }
      else { rx = off - t - 1.4; ry = off + (z + h - 0.5) * cell + 1.6; w = t; hh = cell - 3.2 }
      items.push(<rect key={i} x={rx} y={ry} width={w} height={hh} rx={t * 0.35} fill={col(i)} />)
    }
  })
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="shrink-0">
      <rect x={off - 0.5} y={off - 0.5} width={cell * n + 1} height={cell * n + 1} rx={cell * 0.22} fill="#0B0C10" />
      {items}
    </svg>
  )
})

const FD: Record<string, string> = { w: '#F4F4F0', y: '#FFD60A', r: '#EE3B3B', g: '#22B35E', b: '#2F6BFF', o: '#FF8B1F', '.': '#2A2F3A', i: '#FFD60A', x: '#FF8B1F', o2: '#2F6BFF', a: '#22B35E', c: '#F4F4F0' }

export function FaceDiagram({ n, cells, caption, legend }: { n: number; cells: string; caption?: string; legend?: boolean }) {
  const size = 100 / n
  const typeMap: Record<string, string> = { i: '#FFD60A', x: '#FF8B1F', o: '#2F6BFF', a: '#22B35E', b: '#8BE38F', c: '#F4F4F0' }
  const isTypes = /[ixoabc]/.test(cells) && !/[wyrg]/.test(cells)
  return (
    <figure className="card overflow-hidden p-4">
      <svg viewBox="-2 -2 104 104" className="mx-auto block w-full max-w-[220px]">
        <rect x="-2" y="-2" width="104" height="104" rx="8" fill="#0B0C10" />
        {cells.split('').map((ch, k) => {
          const r = Math.floor(k / n), c = k % n
          const fill = isTypes ? typeMap[ch] ?? '#2A2F3A' : FD[ch] ?? '#2A2F3A'
          return <rect key={k} x={c * size + 1.4} y={r * size + 1.4} width={size - 2.8} height={size - 2.8} rx={size * 0.18} fill={fill} opacity={ch === '.' ? 0.6 : 1} />
        })}
      </svg>
      {caption && <figcaption className="mt-3 text-center text-[13px] leading-snug text-fog-300">{caption}</figcaption>}
      {legend && isTypes && (
        <div className="mt-3 flex flex-wrap justify-center gap-x-3 gap-y-1.5 text-[11px] text-fog-300">
          {[['i', 'Centro interior'], ['x', 'Centro esquina'], ['o', 'Oblicuo'], ['a', 'Ala interior'], ['b', 'Ala exterior'], ['c', 'Esquina']].map(([k, l]) => (
            <span key={k} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: typeMap[k] }} />{l}</span>
          ))}
        </div>
      )}
    </figure>
  )
}
export { GREY }
