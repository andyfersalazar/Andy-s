/**
 * ¿Se puede aprovechar el punto débil de cada rival? Busca posiciones donde ya hay una amenaza de ese
 * tipo (un golpe que gana 1,8 peones o más si no hace nada) y cuenta cuántas veces no la para,
 * con su punto débil y sin él. Uso: weakness.ts partidas.json rival [n]
 */
import { readFileSync } from 'node:fs';
import { Position, distance, from, to, uciToMove, type Move } from '../src/core/chess';
import { Searcher } from '../src/engine/search';
import { think } from '../src/rivals/mind';
import { rivalById } from '../src/rivals/rivals';

const [file, id, n = '120'] = process.argv.slice(2), games = JSON.parse(readFileSync(file, 'utf8')) as { moves: string[] }[], r = rivalById(id), plain = { ...r, weak: 'ninguna' as const };
const mine = new Searcher(), judge = new Searcher(), START = new Position().fen(), t0 = Date.now();
const KIND: Record<string, (p: Position, m: Move) => boolean> = {
  lejos: (p, m) => (p.board[from(m)] & 7) >= 3 && (p.board[from(m)] & 7) <= 5 && distance(from(m), to(m)) >= 4,
  caballos: (p, m) => (p.board[from(m)] & 7) === 2,
  jaques: (p, m) => { const q = p.clone(); q.make(m); return q.inCheck(); },
};
const hits = { con: 0, sin: 0 }; let seen = 0;
for (let i = 0; seen < +n && i < games.length * 3 && Date.now() - t0 < 100000; i++) {
  const g = games[(i * 37) % games.length].moves;
  for (let k = 8 + ((i * 13) % 9); k < g.length - 6; k += 7) {
    const p = new Position(), ms: Move[] = []; for (const u of g.slice(0, k)) { const m = uciToMove(p, u); p.make(m); ms.push(m); }
    if (p.inCheck() || p.moves().length < 5) continue;
    judge.pos = p; const base = judge.analyse({ depth: 4, ms: 60, margin: 0 })[0]; if (!base || Math.abs(base.score) > 400) continue;
    // Amenaza: qué haría el jugador si el rival pasara el turno.
    const z = p.clone(); z.makeNull(); if (!z.moves().length) continue;
    judge.pos = z; const th = judge.analyse({ depth: 4, ms: 60, margin: 0 })[0]; if (!th || base.score + th.score < 180 || !KIND[r.weak](z, th.move)) continue;
    seen++;
    for (const [key, who] of [['con', r], ['sin', plain]] as const) {
      const m = think({ start: START, moves: ms, rival: who as any, mind: r.mind, seed: i * 31 + k, msLimit: 400 }, mine).move, q = p.clone(); q.make(m); if (!q.hasMoves()) continue;
      judge.pos = q; const b = judge.analyse({ depth: 5, ms: 80, margin: 0 })[0];
      if (base.score + b.score >= 180 && KIND[r.weak](q, b.move)) hits[key]++;
    }
    break;
  }
}
const pct = (x: number) => Math.round((x / seen) * 100);
console.log(JSON.stringify({ rival: r.name, punto: r.weak, posiciones: seen, conPuntoDebil: pct(hits.con), sinPuntoDebil: pct(hits.sin) }));
