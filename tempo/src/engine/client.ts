/** Puerta única a los motores desde la interfaz. */
import { signal } from '@preact/signals';
import { Position, START_FEN, moveToUci, uciToMove, type Move } from '../core/chess';
import type { Advice, Judgement, Scored } from '../coach/advise';
import type { ThinkInput, Thought } from '../rivals/mind';
import type { Line } from './search';

let w: Worker | null = null, seq = 0;
const wait = new Map<number, { res: (v: any) => void; rej: (e: Error) => void }>();

function light(): Worker {
  if (w) return w;
  w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module', name: 'motor-ligero' });
  w.onmessage = e => {
    const p = wait.get(e.data.id);
    if (!p) return;
    wait.delete(e.data.id);
    if (e.data.err) p.rej(new Error(e.data.err)); else p.res(e.data.ok);
  };
  w.onerror = e => { for (const p of wait.values()) p.rej(new Error(e.message)); wait.clear(); w = null; };
  return w;
}
export const warmUp = (): void => { light(); };

function call<T>(op: string, args: unknown): Promise<T> {
  return new Promise((res, rej) => { const id = ++seq; wait.set(id, { res, rej }); light().postMessage({ id, op, args }); });
}

// ---------- Stockfish ----------
export interface PvLine { score: number; pv: string[]; depth: number }
export const sfState = signal<'apagado' | 'cargando' | 'listo' | 'error'>('apagado');
let sf: Worker | null = null, loading: Promise<boolean> | null = null;
let buf: PvLine[] = [], finish: ((l: PvLine[]) => void) | null = null, chain: Promise<unknown> = Promise.resolve(), multi = 1;

/** Carga el motor potente (1,8 MB) una sola vez; después queda guardado sin conexión. */
export function loadStockfish(): Promise<boolean> {
  if (loading) return loading;
  sfState.value = 'cargando';
  loading = new Promise<boolean>(res => {
    const fail = () => { sfState.value = 'error'; sf = null; loading = null; res(false); };
    try {
      sf = new Worker(new URL('motor/stockfish-19-lite-single.js', document.baseURI), { name: 'stockfish' });
      sf.onerror = fail;
      const t = setTimeout(fail, 60000);
      sf.onmessage = e => {
        const l = String(e.data);
        if (l === 'readyok' && sfState.value !== 'listo') { clearTimeout(t); sfState.value = 'listo'; res(true); return; }
        const m = /^info depth (\d+) .*?multipv (\d+) score (cp|mate) (-?\d+)\b(?! (?:lower|upper)bound).* pv (.+)$/.exec(l);
        if (m) { const v = +m[4]; buf[+m[2] - 1] = { depth: +m[1], score: m[3] === 'cp' ? v : v > 0 ? 30001 - 2 * v : -30000 - 2 * v, pv: m[5].split(' ') }; }
        else if (l.startsWith('bestmove') && finish) { const f = finish; finish = null; f(buf.filter(Boolean)); }
      };
      sf.postMessage('uci');
      sf.postMessage('isready');
    } catch { fail(); }
  });
  return loading;
}

export interface GoOpts { start?: string; moves?: Move[]; nodes?: number; depth?: number; ms?: number; multipv?: number }
export function stockfish(o: GoOpts): Promise<PvLine[]> {
  const run = async (): Promise<PvLine[]> => {
    if (!sf || sfState.value !== 'listo') return [];
    const mv = o.multipv ?? 1;
    if (mv !== multi) { multi = mv; sf.postMessage(`setoption name MultiPV value ${mv}`); }
    buf = [];
    const ms = o.moves?.length ? ' moves ' + o.moves.map(moveToUci).join(' ') : '';
    sf.postMessage(`position fen ${o.start ?? START_FEN}${ms}`);
    return new Promise(res => {
      finish = res;
      sf!.postMessage('go' + (o.depth ? ' depth ' + o.depth : '') + (o.nodes ? ' nodes ' + o.nodes : '') + (o.ms ? ' movetime ' + o.ms : ''));
    });
  };
  const p = chain.then(run, run);
  chain = p;
  return p;
}
export const stopStockfish = (): void => { sf?.postMessage('stop'); };
export const strong = (): boolean => sfState.value === 'listo';

// ---------- Operaciones de alto nivel ----------
export const think = (i: ThinkInput): Promise<Thought> => call('think', i);

export async function advise(start: string, moves: Move[]): Promise<Advice | null> {
  const lines = strong() ? await stockfish({ start, moves, ms: 280, multipv: 5 }) : [];
  return call('advise', { start, moves, sf: lines, ms: 320 });
}
export async function judge(start: string, moves: Move[], move: Move, known?: Scored[]): Promise<Judgement> {
  const seen = known?.some(k => k.move === move && k.pv.length > 2);
  const sfAfter = strong() && !seen ? await stockfish({ start, moves: [...moves, move], ms: 220 }) : undefined;
  return call('judge', { start, moves, move, known, sfAfter, ms: 200 });
}
/** Valora una jugada con análisis ya hechos de la posición anterior y la siguiente (para la revisión). */
export const judgeWith = (start: string, moves: Move[], move: Move, known: Evaled[], after: Evaled[]): Promise<Judgement> =>
  call('judge', { start, moves, move, known, sfAfter: after.length ? after.map(l => ({ score: l.score, pv: l.pv.map(moveToUci) })) : undefined, ms: 120 });
export interface Evaled { move: Move; score: number; pv: Move[] }
/** Mejores jugadas con el motor más fuerte disponible. */
export async function bestLines(start: string, moves: Move[], o: { ms?: number; nodes?: number; multipv?: number } = {}): Promise<Evaled[]> {
  if (strong()) {
    const l = await stockfish({ start, moves, ms: o.nodes ? undefined : o.ms ?? 300, nodes: o.nodes, multipv: o.multipv ?? 1 });
    const p = new Position(start);
    for (const m of moves) p.make(m);
    return l.map(x => {
      const q = p.clone(), pv: Move[] = [];
      for (const u of x.pv.slice(0, 12)) { const m = uciToMove(q, u); if (!m) break; pv.push(m); q.make(m); }
      return { move: pv[0], score: x.score, pv };
    }).filter(x => x.move);
  }
  const l = await call<Line[]>('lines', { start, moves, ms: o.ms ?? 300, margin: (o.multipv ?? 1) > 1 ? 200 : 0, top: o.multipv ?? 1 });
  return l.map(x => ({ move: x.move, score: x.score, pv: x.pv }));
}
