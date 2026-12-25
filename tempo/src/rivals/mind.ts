/**
 * Cómo decide un rival. No hay jugadas al azar: calcula hasta donde ve alguien de
 * su nivel, con sus puntos ciegos, y elige según la probabilidad de que una persona
 * de ese Elo prefiera cada jugada.
 */
import {
  K, N, Position, WHITE, distance, from, fileOf, isCapture, moveToUci, parseSan, rankOf, to, type Move,
} from '../core/chess';
import { Searcher, isMate, see } from '../engine/search';
import { FEATURES, NF, features, ladder, winP } from './features';
import type { Rival } from './rivals';
import { WEIGHTS } from './weights';

const VAL = [0, 1, 3, 3, 5, 9, 0];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export interface SfLine { move: string; score: number }
export interface ThinkInput {
  start: string;
  moves: Move[];
  rival: Rival;
  /** Nivel efectivo (para Eco depende del jugador). */
  mind: number;
  seed: number;
  /** Líneas de Stockfish, si el rival lo usa y está cargado. */
  sf?: SfLine[];
  /** Evaluaciones propias en turnos anteriores, para decidir si se rinde. */
  evals?: number[];
  msLimit?: number;
}
export interface Thought {
  move: Move;
  /** Valoración desde el punto de vista del rival, en centipeones. */
  score: number;
  /** 0 = evidente, 1 = muy difícil. */
  difficulty: number;
  book: boolean;
  resign: boolean;
}

export const usesStockfish = (mind: number): boolean => mind >= 1700;
export const sfBudget = (mind: number): { nodes: number; multipv: number } =>
  mind >= 2900 ? { nodes: 220000, multipv: 2 } : mind >= 2500 ? { nodes: 45000, multipv: 5 } : mind >= 2050 ? { nodes: 6000, multipv: 10 } : { nodes: 3000, multipv: 14 };

function hash(a: number, b: number): number {
  let h = Math.imul(a ^ 0x5bd1e995, 0x9e3779b1) ^ Math.imul(b + 0x7f4a7c15, 0x85ebca6b);
  h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 2 ** 32;
}

/** Regalo a la vista: deja una pieza a merced de una captura cercana, sin compensación. Con `own`, solo mira la pieza que mueve. */
export function plainGift(p: Position, m: Move, own = false): number {
  const got = isCapture(m) ? VAL[p.board[to(m)] & 7] || 1 : 0;
  let worst = 0;
  if (!p.make(m)) return 0;
  if (!p.inCheck()) {
    const buf: number[] = [], n = p.gen(buf, true);
    for (let i = 0; i < n; i++) {
      const c = buf[i], v = VAL[p.board[to(c)] & 7];
      if (v < 3 || distance(from(c), to(c)) > 3 || (own && to(c) !== to(m))) continue;
      const g = see(p, c) / 100;
      if (g > worst && p.make(c)) { p.unmake(); worst = g; }
    }
  }
  p.unmake();
  return Math.max(0, worst - got);
}

/** ¿La pieza `pt`, puesta en `t`, daría jaque directo al rey en `k`? */
function givesCheck(bd: ArrayLike<number>, pt: number, f: number, t: number, k: number): boolean {
  const df = fileOf(k) - fileOf(t), dr = rankOf(k) - rankOf(t), af = Math.abs(df), ar = Math.abs(dr);
  if (pt === N) return af * ar === 2;
  const diag = af === ar, line = !af || !ar;
  if (pt < 3 || pt > 5 || (!diag && !line) || (pt === 3 && !diag) || (pt === 4 && !line)) return false;
  const st = Math.sign(dr) * 16 + Math.sign(df);
  for (let s = t + st; s !== k; s += st) if (s & 0x88 || (bd[s] && s !== f)) return false;
  return true;
}

/** Lo que el rival `us` no ve por su punto débil: 0 si esa jugada no es de las suyas. */
function weakMiss(p: Position, us: number, weak: Rival['weak'], f: number, t: number, cap: boolean): number {
  const pt = p.board[f] & 7, uk = p.kings[us];
  if (weak === 'lejos') return pt >= 3 && pt <= 5 && distance(f, t) >= 4 ? 0.9 : 0;
  if (weak === 'caballos') return pt === N ? (cap ? 0.6 : 0.95) : 0;
  if ((weak === 'jaques' || weak === 'reyAtacado') && uk >= 0 && pt !== K) {
    const chk = givesCheck(p.board, pt, f, t, uk);
    if (weak === 'jaques') return chk ? (cap ? 0.7 : 0.9) : distance(t, uk) <= 2 && !cap ? 0.6 : 0;
    return !cap && (chk || distance(t, uk) <= 2) ? 0.3 : 0;
  }
  return 0;
}

/** Lo que el rival no ve, fijo durante toda la decisión. */
function blindness(p: Position, mind: number, weak: Rival['weak'], seed: number): Searcher['blind'] {
  const base = clamp((1900 - mind) / 1550, 0, 1); // 1 a 350, 0 a 1900
  if (base <= 0 && !['jaques', 'reyAtacado'].includes(weak)) return null;
  const us = p.turn, bd = p.board;
  return (m, mover) => {
    const f = from(m), t = to(m), pt = bd[f] & 7, d = distance(f, t), cap = isCapture(m);
    let miss = 0;
    if (pt >= 3 && pt <= 5 && d >= 4) miss = base * (cap ? 0.35 : 0.5) * (fileOf(f) !== fileOf(t) && rankOf(f) !== rankOf(t) ? 1.25 : 0.8);
    else if (!cap) miss = base * 0.4;
    if (mover !== us) miss = Math.max(miss, weakMiss(p, us, weak, f, t, cap));
    return miss > 0 && hash(seed, (m & 0x3fff) ^ (mover << 20)) < miss;
  };
}

function weightsFor(mind: number, r: Rival): Float64Array {
  const x = clamp((mind - 1400) / 900, -1, 1.05), w = new Float64Array(NF);
  FEATURES.forEach((n, i) => { const [a, b, c] = WEIGHTS[n]; w[i] = a + b * x + c * x * x + (r.bias?.[n] ?? 0); });
  return w;
}

/** Probabilidad de que alguien de ese nivel elija cada jugada (sin libro ni personalidad). */
export function policy(p: Position, mind: number, s = new Searcher(), prev: Move = 0): Map<Move, number> {
  s.pos = p; s.newGame(); s.blind = null;
  const { moves, scores } = ladder(s, mind < 750 ? 2 : mind < 1000 ? 3 : mind < 1500 ? 4 : 5, 900, d => (d <= 3 ? 450 : 220));
  const w = weightsFor(mind, NEUTRAL), z = features(p, moves, scores, prev).map(x => { let a = 0; for (let j = 0; j < NF; j++) a += w[j] * x[j]; return a; });
  const mx = Math.max(...z), e = z.map(v => Math.exp((v - mx) * 1.2)), t = e.reduce((a, b) => a + b, 0);
  return new Map(moves.map((m, i) => [m, e[i] / t]));
}
const NEUTRAL = { bias: {}, weak: 'ninguna' } as unknown as Rival;

export function bookMove(p: Position, r: Rival, start: string, moves: Move[], rnd: number): Move {
  if (moves.length >= r.bookPly || !start.startsWith('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w')) return 0;
  const lines = p.turn === WHITE ? r.white : r.black, opts: Move[] = [];
  for (const l of lines) {
    const q = new Position(start), san = l.split(' ');
    let ok = san.length > moves.length;
    for (let i = 0; ok && i < moves.length; i++) { const m = parseSan(q, san[i]); if (m !== moves[i]) ok = false; else q.make(m); }
    if (ok) { const m = parseSan(q, san[moves.length]); if (m) opts.push(m); }
  }
  return opts.length ? opts[Math.floor(rnd * opts.length)] : 0;
}

/** Dispersión habitual de opciones a cada nivel (medida en partidas reales): a un principiante casi todo le parece dudoso. */
const usual = (mind: number): number => clamp(3.9 - 0.0021 * mind, 1.6, 3.2);

export function think(i: ThinkInput, s = new Searcher()): Thought {
  const p = new Position(i.start);
  for (const m of i.moves) p.make(m);
  const { rival: r, mind } = i;
  let k = 0;
  const rnd = () => hash(i.seed + ++k * 7919, i.moves.length + 1);
  const legal = p.moves();
  if (!legal.length) throw new Error('sin jugadas');
  const bk = bookMove(p, r, i.start, i.moves, rnd());
  if (bk) return { move: bk, score: 0, difficulty: 0.05, book: true, resign: false };
  if (legal.length === 1) return { move: legal[0], score: i.evals?.at(-1) ?? 0, difficulty: 0, book: false, resign: false };

  const endgame = p.phase <= 9;
  // Punto débil en finales: calcula como alguien de bastante menos nivel.
  const eff = endgame && (r.weak === 'finales' || r.weak === 'finalLargo') ? mind - 350 : mind;
  s.pos = p; s.newGame();
  s.blind = blindness(p, eff, r.weak, i.seed + i.moves.length * 31);
  const depth = eff < 450 ? 1 : eff < 750 ? 2 : eff < 1000 ? 3 : eff < 1500 ? 4 : 5;
  const { moves, scores } = ladder(s, depth, i.msLimit ?? 900, d => (d <= 3 ? 450 : 220));
  s.blind = null;
  const prev = i.moves.length >= 2 ? i.moves[i.moves.length - 2] : 0;
  // El punto débil también tapa lo que se ve de un vistazo (pieza atacada, casilla vigilada), no solo el cálculo.
  const seed = i.seed + i.moves.length * 31, us = p.turn, them = us ^ 1;
  const unseen = (a: number, t: number): boolean => { const w = weakMiss(p, us, r.weak, a, t, true); return w > 0 && hash(seed, (a | (t << 7)) ^ (them << 20)) < w; };
  const X = features(p, moves, scores, prev, unseen), w = weightsFor(eff, r);
  const logits = X.map(x => { let z = 0; for (let j = 0; j < NF; j++) z += w[j] * x[j]; return z; });
  let score = Math.max(...scores[scores.length - 1]);

  // Desde 1700 el juicio profundo de Stockfish pesa cada vez más.
  if (i.sf?.length) {
    const by = new Map(i.sf.map(l => [l.move, l.score])), top = Math.max(...i.sf.map(l => l.score)), low = Math.min(...i.sf.map(l => l.score));
    const beta = eff >= 2900 ? 60 : eff >= 2500 ? 9 : clamp((eff - 1700) / 260, 0.25, 5), keep = eff >= 2500 ? 0.15 : clamp((2500 - eff) / 900, 0.2, 1);
    moves.forEach((m, j) => {
      const v = by.get(moveToUci(m)) ?? low - 60;
      logits[j] = logits[j] * keep + beta * (winP(v) - winP(top)) * 10 - clamp((top - v) / 100, 0, 9) * beta * 0.25;
    });
    score = top;
  } else if (eff >= 1700) {
    const ls = s.analyse({ ms: Math.min(1500, (eff - 1500) * 1.2), margin: 90 }), top = ls[0].score, by = new Map(ls.map(l => [l.move, l.score]));
    const beta = clamp((eff - 1700) / 120, 0.4, 9);
    moves.forEach((m, j) => { logits[j] = logits[j] * 0.4 + beta * (winP(by.get(m) ?? top - 400) - winP(top)) * 10; });
    score = top;
  }

  // Rasgos que dependen de la posición concreta.
  moves.forEach((m, j) => {
    const pt = p.board[from(m)] & 7;
    if (eff < 2500) {
      // Una persona no repite posición por gusto cuando va ganando.
      p.make(m);
      if (p.repetitions() > 1) logits[j] -= score > 150 ? 4 : score > -50 ? 1.2 : 0;
      p.unmake();
    }
    if (r.weak === 'enroque' && !endgame && pt === K) logits[j] -= 0.5;
    if (r.weak === 'encerrado' && !endgame && pt === 1 && !isCapture(m)) { const adv = p.turn === WHITE ? rankOf(to(m)) : 7 - rankOf(to(m)); if (adv >= 4) logits[j] -= 1.1; }
    if (r.weak === 'tablas') {
      p.make(m);
      if (p.repetitions() > 1 || p.half > 60) logits[j] -= 9;
      p.unmake();
    }
  });

  const mx = Math.max(...logits);
  // Más nivel, decisiones más firmes. Por debajo de 500 se duda más.
  const sharp = eff < 500 ? 0.72 + clamp((eff - 300) / 200, 0, 1) * 0.35 : eff < 2000 ? 1.15 + (eff - 500) / 4000 : 1.6;
  let pr = logits.map(z => Math.exp((z - mx) * sharp));
  const tot = pr.reduce((a, b) => a + b, 0);
  pr = pr.map(v => v / tot);
  const H = -pr.reduce((a, v) => a + (v > 1e-9 ? v * Math.log(v) : 0), 0);
  // Se descartan las ocurrencias que casi nadie de ese nivel jugaría.
  const cut = Math.max(...pr) * (eff < 1000 ? 0.06 : 0.1);
  let cand = moves.map((m, j) => ({ m, j, p: pr[j] })).filter(c => c.p >= cut);
  // Y no regala piezas a la vista, salvo que las compense lo que él ve.
  if (eff < 2500) {
    const shallow = scores[Math.min(1, scores.length - 1)], bs = Math.max(...shallow);
    // Su punto débil le hace olvidar amenazas, pero no poner una pieza donde se la comen al lado: eso se mira sin puntos ciegos.
    const placed = (m: Move): boolean => {
      if (plainGift(p, m, true) < 1.8) return false;
      p.make(m); s.pos = p; const v = -s.analyse({ depth: 1, margin: 0 })[0].score; p.unmake();
      return v < bs - 120;
    };
    const gift = (c: { m: Move; j: number }): boolean => (plainGift(p, c.m) >= 1.8 && shallow[c.j] < bs - 120) || placed(c.m);
    const ok = cand.filter(c => !gift(c));
    if (ok.length) cand = ok;
    else {
      const safe = moves.map((m, j) => ({ m, j, p: pr[j] })).filter(c => !gift(c)).sort((a, b) => b.p - a.p).slice(0, 3);
      if (safe.length) cand = safe;
    }
  }
  const sum = cand.reduce((a, c) => a + c.p, 0);
  let x = rnd() * sum, pick = cand[0];
  for (const c of cand) { x -= c.p; if (x <= 0) { pick = c; break; } }
  const evals = [...(i.evals ?? []), score];
  const lost = mind >= 1000 && i.moves.length > 24 && evals.length >= 3 && evals.slice(-3).every(v => v < (mind >= 2000 ? -550 : -750) || (isMate(v) && v < 0));
  return { move: pick.m, score, difficulty: clamp((0.55 * H) / usual(mind), 0, 1), book: false, resign: lost };
}

/** ¿Acepta unas tablas? */
export function acceptsDraw(p: Position, r: Rival, lastEval: number): boolean {
  if (r.weak === 'tablas') return lastEval < -150;
  return p.full >= 20 && lastEval < (p.phase <= 8 ? 25 : -20);
}
