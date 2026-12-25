/**
 * ¿Se puede aprovechar el punto débil de cada rival? Compara, en las mismas posiciones, cuántas veces
 * permite un golpe de ese tipo con su punto débil y sin él. Uso: weakness.ts partidas.json rival [n]
 */
import { readFileSync } from 'node:fs';
import { Position, distance, from, isCapture, to, uciToMove, type Move } from '../src/core/chess';
import { Searcher } from '../src/engine/search';
import { think } from '../src/rivals/mind';
import { rivalById } from '../src/rivals/rivals';

const [file, id, n = '150'] = process.argv.slice(2), games = JSON.parse(readFileSync(file, 'utf8')) as { moves: string[] }[], r = rivalById(id), plain = { ...r, weak: 'ninguna' as const };
const mine = new Searcher(), judge = new Searcher(), START = new Position().fen(), t0 = Date.now();
const KIND: Record<string, (p: Position, m: Move) => boolean> = {
  lejos: (p, m) => (p.board[from(m)] & 7) >= 3 && (p.board[from(m)] & 7) <= 5 && distance(from(m), to(m)) >= 4,
  caballos: (p, m) => (p.board[from(m)] & 7) === 2,
  jaques: (p, m) => { const q = p.clone(); q.make(m); return q.inCheck(); },
};
const hits = { con: 0, sin: 0 }; let seen = 0;
for (let i = 0; seen < +n && Date.now() - t0 < 100000; i++) {
  const g = games[(i * 37) % games.length].moves, k = 8 + ((i * 13) % 40); if (g.length <= k) continue;
  const p = new Position(), ms: Move[] = []; for (const u of g.slice(0, k)) { const m = uciToMove(p, u); p.make(m); ms.push(m); }
  judge.pos = p; const base = judge.analyse({ depth: 4, ms: 60, margin: 0 })[0]; if (!base || Math.abs(base.score) > 500 || p.moves().length < 5) continue; seen++;
  for (const [key, who] of [['con', r], ['sin', plain]] as const) {
    const m = think({ start: START, moves: ms, rival: who as any, mind: r.mind, seed: i * 31 + 7, msLimit: 400 }, mine).move, q = p.clone(); q.make(m); if (!q.hasMoves()) continue;
    judge.pos = q; const b = judge.analyse({ depth: 5, ms: 80, margin: 0 })[0], loss = base.score + b.score;
    if (loss >= 180 && KIND[r.weak](q, b.move)) hits[key]++; void isCapture;
  }
}
console.log(JSON.stringify({ rival: r.name, punto: r.weak, posiciones: seen, conPuntoDebil: hits.con, sinPuntoDebil: hits.sin, veces: +(hits.con / Math.max(1, hits.sin)).toFixed(2) }));
