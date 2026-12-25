// Una sola serie, un solo tono: línea de 2 px, línea de base neutra, puntos con anillo y lectura al tocar.
import { useEffect, useRef, useState } from 'preact/hooks'
export interface Pt { y: number; label: string }
export function LineChart({ pts, min, max, base, dots = [], onPick, height = 120, label, sel }: { pts: Pt[]; min: number; max: number; base?: number; dots?: number[]; onPick?: (i: number) => void; height?: number; label: string; sel?: number }) {
  const r = useRef<HTMLDivElement>(null), [w, setW] = useState(320), [h, setH] = useState<number | null>(null)
  useEffect(() => { const o = new ResizeObserver(e => setW(e[0].contentRect.width)); o.observe(r.current!); return () => o.disconnect() }, [])
  const px = 8, X = (i: number) => px + (pts.length < 2 ? .5 : i / (pts.length - 1)) * (w - 2 * px), Y = (v: number) => 8 + (1 - (v - min) / (max - min || 1)) * (height - 16), b = base === undefined ? height - 1 : Y(base)
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(p.y).toFixed(1)}`).join(''), at = (e: PointerEvent) => { const x = e.clientX - r.current!.getBoundingClientRect().left; return Math.max(0, Math.min(pts.length - 1, Math.round((x - px) / (w - 2 * px) * (pts.length - 1)))) }
  const cur = h ?? sel ?? null, p = cur === null ? null : pts[cur]
  return <div ref={r} style="position:relative;touch-action:pan-y" onPointerMove={e => setH(at(e))} onPointerLeave={() => setH(null)} onPointerDown={e => setH(at(e))} onClick={e => onPick?.(at(e as unknown as PointerEvent))}>
    <svg width={w} height={height} role="img" aria-label={label} style="display:block;overflow:visible">
      <path d={`${line}L${X(pts.length - 1)} ${b}L${X(0)} ${b}z`} fill="var(--accent)" opacity=".13" /><line x1={px} x2={w - px} y1={b} y2={b} stroke="var(--line)" stroke-width="1.500" />
      <path d={line} fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
      {dots.map(i => <circle key={i} cx={X(i)} cy={Y(pts[i].y)} r="5" fill="var(--bad)" stroke="var(--bg)" stroke-width="2" />)}
      {p && cur !== null && <><line x1={X(cur)} x2={X(cur)} y1="2" y2={height} stroke="var(--mute)" stroke-width="1" /><circle cx={X(cur)} cy={Y(p.y)} r="5" fill="var(--accent)" stroke="var(--bg)" stroke-width="2" /></>}
    </svg>
    {p && cur !== null && h !== null && <div style={{ position: 'absolute', bottom: '100%', left: Math.max(0, Math.min(w - 150, X(cur) - 75)) + 'px', width: '150px', textAlign: 'center', pointerEvents: 'none' }}><span class="xs b" style="background:var(--ink);color:var(--bg);padding:4px 9px;border-radius:8px;display:inline-block">{p.label}</span></div>}
  </div>
}
