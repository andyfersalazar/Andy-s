/**
 * Rasgos con los que una persona mira una jugada. Los pesos (por Elo) se
 * ajustan contra Maia3 en scripts/research/fit.ts.
 */
import {
  B, K, MG_VAL, Move, N, P, PST_EG, PST_MG, Position, Q, R, WHITE, distance, fileOf, from, isCapture, isCastle, promo, rankOf, to, type Color,
} from '../core/chess';
import { Searcher, see, type Line } from '../engine/search';

export const DEPTHS = [1, 2, 3, 4, 5];
export const FEATURES = [
  // Lo que ve al calcular: distancia a la mejor en probabilidad de ganar, por profundidad.
  'w1', 'w2', 'w3', 'w4', 'w5', 'm1', 'm3',
  'captura', 'valorCaptura', 'cambioIgual', 'recaptura', 'capturaMalaVista', 'jaque', 'enroque', 'desarrolla', 'peonCentro', 'peonBanda', 'peon',
  'rey', 'damaPronto', 'torrePronto', 'retrocede', 'salvaPieza', 'mismaPieza', 'lejos', 'ataca', 'corona', 'reyFinal', 'peonPasado',
  'tablaMedio', 'tablaFinal', 'regalo', 'dejaColgada', 'haciaRey',
] as const;
export type Feature = (typeof FEATURES)[number];
export const NF = FEATURES.length;

const V = [0, 1, 3, 3, 5, 9, 0];
export const winP = (cp: number): number => 1 / (1 + Math.exp(-Math.max(-2500, Math.min(2500, cp)) / 260));

/** Pérdida neta (en peones) de la pieza peor situada de `c` si mueve el rival. */
export function hanging(p: Position, c: Color): { loss: number; sq: number; by: number } {
  const them = (c ^ 1) as Color;
  let worst = { loss: 0, sq: -1, by: -1 };
  const flip = p.turn !== them;
  if (flip) p.makeNull();
  for (let i = 0; i < p.count[c]; i++) {
    const s = p.list[c * 32 + i], t = p.board[s] & 7;
    if (t === K) continue;
    for (const a of p.attackers(s, them)) {
      const v = see(p, a | (s << 7) | (1 << 17)) / 100;
      if (v > worst.loss) worst = { loss: v, sq: s, by: a };
    }
  }
  if (flip) p.unmakeNull();
  return worst;
}

/** Puntuaciones por profundidad para cada jugada (mismo orden que `moves`). */
export function ladder(s: Searcher, maxDepth: number, ms?: number, margin: number | ((d: number) => number) = 450): { moves: Move[]; scores: number[][]; lines: Line[] } {
  const moves = s.pos.moves(), idx = new Map(moves.map((m, i) => [m, i]));
  const scores: number[][] = [];
  const lines = s.analyse({ depth: maxDepth, margin, ms, onDepth: (_d, ls) => {
    const row = new Array(moves.length).fill(-2000);
    for (const l of ls) row[idx.get(l.move)!] = l.score;
    scores.push(row);
  } });
  if (!scores.length) scores.push(moves.map(m => lines.find(l => l.move === m)?.score ?? 0));
  while (scores.length < maxDepth) scores.push(scores[scores.length - 1]);
  return { moves, scores, lines };
}

/** Matriz de rasgos [jugada][rasgo]. `prev` es la última jugada propia; `unseen`, las capturas rivales que no advierte. */
export function features(p: Position, moves: Move[], scores: number[][], prev: Move, unseen: ((a: number, s: number) => boolean) | null = null): Float64Array[] {
  const us = p.turn, them = (us ^ 1) as Color, bd = p.board;
  const last = p.lastMove(), lastTo = last ? to(last) : -1, lastCap = p.lastCaptured();
  const open = p.phase >= 18 && p.full <= 14, end = p.phase <= 10;
  const best = scores.map(r => Math.max(...r));
  const wb = best.map(winP);
  const ownBack = us === WHITE ? 0 : 7, dir = us === WHITE ? 1 : -1;
  const ek = p.kings[them];
  const attackedNow = new Map<number, number>();
  p.makeNull();
  for (let i = 0; i < p.count[us]; i++) {
    const s = p.list[us * 32 + i];
    if ((bd[s] & 7) === K) continue;
    let w = 0;
    for (const a of p.attackers(s, them)) if (!unseen?.(a, s)) w = Math.max(w, see(p, a | (s << 7) | (1 << 17)) / 100);
    if (w > 0) attackedNow.set(s, w);
  }
  p.unmakeNull();
  return moves.map((m, i) => {
    const x = new Float64Array(NF), f = from(m), t = to(m), pt = bd[f] & 7, cap = isCapture(m), pr = promo(m);
    for (let d = 0; d < 5; d++) x[d] = (winP(scores[Math.min(d, scores.length - 1)][i]) - wb[Math.min(d, wb.length - 1)]) * 10;
    x[5] = -Math.min(9, (best[0] - scores[0][i]) / 100);
    const d3 = Math.min(2, scores.length - 1);
    x[6] = -Math.min(9, (best[d3] - scores[d3][i]) / 100);
    let k = 7;
    const cv = cap ? V[bd[t] & 7] || 1 : 0, sv = cap ? see(p, m) / 100 : 0;
    x[k++] = cap ? 1 : 0;
    x[k++] = cap && sv > 0 ? Math.min(9, sv) : 0;
    x[k++] = cap && Math.abs(sv) < 0.6 && cv >= 3 ? 1 : 0;
    x[k++] = cap && lastCap && t === lastTo ? 1 : 0;
    x[k++] = cap && sv < -0.6 ? 1 : 0;
    p.make(m);
    const chk = p.inCheck();
    const back = hangingAfter(p, t, unseen);
    x[k++] = chk ? 1 : 0;
    x[k++] = isCastle(m) ? 1 : 0;
    x[k++] = open && (pt === N || pt === B) && rankOf(f) === ownBack && rankOf(t) !== ownBack ? 1 : 0;
    const cf = fileOf(t);
    x[k++] = pt === P && open && !cap && (cf === 3 || cf === 4) ? 1 : 0;
    x[k++] = pt === P && !end && !cap && (cf === 0 || cf === 7) ? 1 : 0;
    x[k++] = pt === P ? 1 : 0;
    x[k++] = pt === K && !end && !isCastle(m) ? 1 : 0;
    x[k++] = pt === Q && open && p.full <= 8 ? 1 : 0;
    x[k++] = pt === R && open ? 1 : 0;
    x[k++] = pt !== P && pt !== K && (rankOf(t) - rankOf(f)) * dir < 0 ? 1 : 0;
    x[k++] = attackedNow.has(f) ? Math.min(5, attackedNow.get(f)!) : 0;
    x[k++] = prev && to(prev) === f ? 1 : 0;
    x[k++] = pt !== P && distance(f, t) >= 4 ? 1 : 0;
    // Amenaza a una pieza de más valor o sin defensa.
    let thr = 0;
    if (back.loss < 1) for (let j = 0; j < p.count[them]; j++) {
      const s = p.list[them * 32 + j], q = bd[s] & 7;
      if (q === K || !p.canAttack(t, s)) continue;
      const mv = pr || pt, val = V[q] > V[mv] ? V[q] - V[mv] : p.attackers(s, them).length ? 0 : V[q];
      if (val > thr) thr = val;
    }
    x[k++] = Math.min(5, thr);
    x[k++] = pr === Q ? 1 : pr ? -3 : 0;
    x[k++] = pt === K && end ? 1 : 0;
    x[k++] = pt === P && end && rankOf(t) * dir + (us ? 7 : 0) >= 4 ? 1 : 0;
    const pc = bd[t], a = ((us ? pt | 8 : pt) << 7) | f, b = (pc << 7) | t, sg = us ? -1 : 1;
    x[k++] = pr || end ? 0 : (sg * (PST_MG[b] - PST_MG[a])) / 40;
    x[k++] = pr || !end ? 0 : (sg * (PST_EG[b] - PST_EG[a])) / 40;
    x[k++] = Math.min(9, Math.max(0, back.loss - (cap ? V[p.lastCaptured() & 7] : 0)));
    let left = 0;
    for (const [s, w] of attackedNow) if (s !== f && s !== t && bd[s] && w > left && p.attackers(s, them).length) left = w;
    x[k++] = Math.max(0, Math.min(9, left - cv));
    x[k++] = ek >= 0 && pt !== P && pt !== K ? distance(f, ek) - distance(t, ek) : 0;
    p.unmake();
    return x;
  });
}

function hangingAfter(p: Position, t: number, unseen: ((a: number, s: number) => boolean) | null): { loss: number } {
  let loss = 0;
  if ((p.board[t] & 7) === K) return { loss };
  for (const a of p.attackers(t, p.turn)) { if (unseen?.(a, t)) continue; const v = see(p, a | (t << 7) | (1 << 17)) / 100; if (v > loss) loss = v; }
  return { loss };
}
export { MG_VAL };
