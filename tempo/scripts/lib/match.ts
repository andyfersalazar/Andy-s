import { Position, START_FEN, moveToUci, toSan, type Move } from '../../src/core/chess';
import { Searcher } from '../../src/engine/search';
import { plainGift, sfBudget, think, usesStockfish } from '../../src/rivals/mind';
import type { Rival } from '../../src/rivals/rivals';
import type { SF } from './sf';

export type Player = (moves: Move[], pos: Position, seed: number) => Promise<{ move: Move; resign?: boolean; score?: number }>;

export function rivalPlayer(r: Rival, sf: SF, mind = r.mind): Player {
  const s = new Searcher();
  let evals: number[] = [];
  return async (moves, pos, seed) => {
    if (moves.length < 2) evals = [];
    let lines;
    if (usesStockfish(mind) && moves.length >= 4) {
      const b = sfBudget(mind);
      lines = (await sf.go({ fen: START_FEN, moves: moves.map(moveToUci), nodes: b.nodes, multipv: b.multipv })).map(l => ({ move: l.pv[0], score: l.score }));
    }
    const t = think({ start: START_FEN, moves, rival: r, mind, seed, sf: lines, evals, msLimit: 4000 }, s);
    if (!t.book) evals.push(t.score);
    void pos;
    return { move: t.move, resign: t.resign, score: t.score };
  };
}

export interface Stat { moves: number; gifts: number; giftsAny: number }
export interface GameResult { score: number; plies: number; end: string; san: string[]; stats: [Stat, Stat]; list: Move[] }

/** Juega una partida; score es el resultado para `w`. */
export async function playGame(w: Player, b: Player, seed: number, max = 240): Promise<GameResult> {
  const p = new Position(), moves: Move[] = [], san: string[] = [];
  const stats: [Stat, Stat] = [{ moves: 0, gifts: 0, giftsAny: 0 }, { moves: 0, gifts: 0, giftsAny: 0 }];
  for (;;) {
    const o = p.outcome();
    if (o) return { score: o.kind === 'mate' ? (o.winner ? 0 : 1) : 0.5, plies: moves.length, end: o.kind === 'mate' ? 'mate' : o.why, san, stats, list: moves };
    if (moves.length >= max) return { score: 0.5, plies: moves.length, end: 'límite', san, stats, list: moves };
    const c = p.turn, { move, resign } = await (c ? b : w)(moves.slice(), p, seed * 1009 + moves.length);
    if (resign) return { score: c ? 1 : 0, plies: moves.length, end: 'rendición', san, stats, list: moves };
    stats[c].moves++;
    if (plainGift(p, move) >= 1.8) {
      stats[c].giftsAny++;
      // Solo cuenta como regalo si se podía evitar y no hay compensación.
      const alt = Math.min(...p.moves().map(m => plainGift(p, m)));
      const s = new Searcher(p.clone()), l = s.analyse({ depth: 4, margin: 0 }), me = s.analyse({ depth: 4, only: [move] })[0].score;
      if (alt < 1 && l[0].score - me >= 150) stats[c].gifts++;
    }
    san.push(toSan(p, move, 'en'));
    p.make(move); moves.push(move);
  }
}
