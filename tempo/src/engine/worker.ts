/// <reference lib="webworker" />
/** Trabajador ligero: rivales, entrenador y análisis rápido fuera del hilo principal. */
import { Position, type Move } from '../core/chess';
import { advise, judge } from '../coach/advise';
import { think } from '../rivals/mind';
import { Searcher } from './search';

const s = new Searcher();
const ops: Record<string, (a: any) => unknown> = {
  think: a => think(a, s),
  advise: a => advise(s, a.start, a.moves, a.sf, a.ms),
  judge: a => judge(s, a.start, a.moves, a.move, a.known, a.sfAfter, a.ms),
  lines: a => {
    const p = new Position(a.start);
    for (const m of a.moves as Move[]) p.make(m);
    s.pos = p; s.blind = null;
    return s.analyse({ ms: a.ms, depth: a.depth, nodes: a.nodes, margin: a.margin ?? 0, only: a.only }).slice(0, a.top ?? 5);
  },
};
self.onmessage = (e: MessageEvent) => {
  const { id, op, args } = e.data;
  try { self.postMessage({ id, ok: ops[op](args) }); } catch (err) { self.postMessage({ id, err: String(err) }); }
};
