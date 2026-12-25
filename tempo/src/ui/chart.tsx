/** Gráfica de una sola serie: línea fina, sombra suave y lectura con el dedo, el ratón o el teclado. */
import { useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';

export interface Dot { i: number; kind: 'ok' | 'bad'; label: string; go?: () => void }
interface Props { ys: number[]; tip: (i: number) => string; label: string; h?: number; lo?: number; hi?: number; ref0?: number; ticks?: [number, string][]; dots?: Dot[]; end?: boolean; on?: number }

export function Chart({ ys, tip, label, h = 120, lo, hi, ref0, ticks, dots, end, on }: Props): JSX.Element {
  const box = useRef<HTMLDivElement>(null), [at, setAt] = useState<number | null>(null);
  const a = lo ?? Math.min(...ys), b = hi ?? Math.max(...ys), k = b - a || 1, n = Math.max(1, ys.length - 1);
  const X = (i: number) => (i / n) * 100, Y = (v: number) => 100 - ((v - a) / k) * 100, pts = ys.map((y, i) => `${X(i).toFixed(2)},${Y(y).toFixed(2)}`).join(' ');
  const pickAt = (x: number) => { const r = box.current!.getBoundingClientRect(); setAt(Math.max(0, Math.min(ys.length - 1, Math.round(((x - r.left) / r.width) * n)))); };
  const cur = at ?? on ?? null;
  return (
    <div class="chart" style={{ height: h + 'px' }}>
      <div ref={box} class="plot" role="img" aria-label={label} tabIndex={0}
        onPointerDown={e => pickAt(e.clientX)} onPointerMove={e => { if (e.pointerType === 'mouse' || e.buttons) pickAt(e.clientX); }} onPointerLeave={() => setAt(null)} onPointerUp={e => { if (e.pointerType !== 'mouse') setTimeout(() => setAt(null), 1600); }} onBlur={() => setAt(null)}
        onKeyDown={e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); setAt(Math.max(0, Math.min(ys.length - 1, (at ?? (d > 0 ? -1 : ys.length)) + d))); } }}>
        {ticks?.map(([v, t]) => <span key={t} class="tick" style={{ top: Y(v) + '%' }}><em>{t}</em></span>)}
        {ref0 !== undefined && <span class="tick mid" style={{ top: Y(ref0) + '%' }} />}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polygon points={`0,${ref0 !== undefined ? Y(ref0) : 100} ${pts} 100,${ref0 !== undefined ? Y(ref0) : 100}`} />
          <polyline points={pts} vector-effect="non-scaling-stroke" />
        </svg>
        {end && ys.length > 0 && <i class="pt" style={{ left: '100%', top: Y(ys.at(-1)!) + '%' }} />}
        {cur !== null && <><i class="cross" style={{ left: X(cur) + '%' }} /><i class="pt" style={{ left: X(cur) + '%', top: Y(ys[cur]) + '%' }} /></>}
        {at !== null && <span class="tip" style={{ left: `clamp(56px,${X(at)}%,calc(100% - 56px))` }}>{tip(at)}</span>}
      </div>
      {dots?.map(d => <button key={d.i} class={'dot ' + d.kind} style={{ left: X(d.i) + '%', top: Y(ys[d.i]) + '%' }} aria-label={d.label} onClick={d.go}><i /></button>)}
    </div>
  );
}
