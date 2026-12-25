import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Position, from, to } from '../../src/core/chess';
import { Searcher, see } from '../../src/engine/search';
import { think } from '../../src/rivals/mind';
import { rivalById } from '../../src/rivals/rivals';

/** Cuántas veces de `n` deja en pie la amenaza `golpe` (origen y destino) tras su respuesta. */
function ignora(id: string, fen: string, golpe: [number, number], weak: boolean, n = 40): number {
  const r = rivalById(id), s = new Searcher(); let c = 0;
  for (let seed = 1; seed <= n; seed++) {
    const p = new Position(fen);
    p.make(think({ start: fen, moves: [], rival: weak ? r : { ...r, weak: 'ninguna' }, mind: r.mind, seed: seed * 101, msLimit: 5000 }, s).move);
    const m = p.moves().find(x => from(x) === golpe[0] && to(x) === golpe[1]);
    if (m && see(p, m) >= 0) c++;
  }
  return c;
}

test('Tomás deja pasar una horquilla de caballo mucho más a menudo por su punto débil', () => {
  // El caballo de b5 amenaza tomar en c7 con jaque y ganar la torre. En la primera, además, la dama está atacada.
  const golpe: [number, number] = [0x41, 0x62], fens = ['r1b1kbnr/pppp1ppp/2n5/1N2p3/4P2q/3P2P1/PPP2P1P/R1BQKBNR b KQkq - 0 5', 'r1b1kbnr/pppp1ppp/2n5/1N2p3/4P2q/2PP4/PP3PPP/R1BQKBNR b KQkq - 0 5'];
  for (const fen of fens) {
    const con = ignora('tomas', fen, golpe, true), sin = ignora('tomas', fen, golpe, false);
    assert.ok(con >= 8 && con >= sin * 1.5, `con punto débil ${con} de 40, sin él ${sin}: ${fen}`);
  }
});
