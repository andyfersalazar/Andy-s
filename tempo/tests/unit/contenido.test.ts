import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { Position } from '../../src/core/chess.ts'
import { Game } from '../../src/core/game.ts'
import { search } from '../../src/content/search.ts'
import { issues, toFen, possibleCastling } from '../../src/content/posicion.ts'
import { decode, encode } from '../../src/state/friend.ts'
import { THEME_KEYS } from '../../src/content/themes.ts'
import { RIVALS } from '../../src/content/rivals.ts'
import { hanging } from '../../src/engine/human.ts'
import { analyse } from '../../src/engine/light.ts'
import { fault, threat } from '../../src/coach/explain.ts'
test('buscador: ignora tildes, mayúsculas y plurales', () => {
  const t = (q: string) => search(q).map(x => x.title).join('|')
  for (const [a, b] of [['HORQUILLAS', 'horquilla'], ['siciliána', 'Siciliana'], ['torres', 'torre'], ['peones', 'peón'], ['alfiles', 'alfil']]) { assert.ok(t(a).length, a); assert.equal(search(a)[0].title, search(b)[0].title, a + ' = ' + b) }
  assert.equal(search('zzzz').length, 0)
})
test('ejercicios: todos legales, con temas y sin repetidos', () => {
  const dir = new URL('../../public/data/', import.meta.url), ids = new Set<string>(); let n = 0
  for (const f of readdirSync(dir).filter(f => f.startsWith('pz-'))) for (const [id, fen, mv, r, bits] of JSON.parse(readFileSync(new URL(f, dir), 'utf8'))) {
    const p = new Position(fen); for (const u of mv.split(' ')) { const m = p.find(u); assert.ok(m, `${id}: ${u}`); p.make(m as number) }
    assert.ok(mv.split(' ').length % 2 === 0, id); assert.ok(r > 0 && THEME_KEYS.some((_, i) => Math.floor(bits / 2 ** i) % 2), id); assert.ok(!ids.has(id), 'repetido ' + id); ids.add(id); n++
  }
  assert.ok(n > 7000, String(n))
})
test('editor: avisa de posiciones imposibles', () => {
  const K = { e1: 'wk', e8: 'bk' }
  assert.equal(issues(K, 0).length, 0); assert.match(issues({ e1: 'wk' }, 0)[0].text, /Falta el rey negro/); assert.match(issues({ ...K, a8: 'wp' }, 0)[0].text, /peón no puede estar en a8/)
  assert.match(issues({ ...K, e5: 'wr' }, 0)[0].text, /está en jaque y no le toca/); assert.equal(issues({ ...K, e5: 'wr' }, 1).length, 0); assert.match(issues({ e1: 'wk', e2: 'bk' }, 0)[0].text, /jaque/)
  assert.match(issues({ ...K, ...Object.fromEntries('abcdefgh'.split('').map(f => [f + '2', 'wp'])), a3: 'wp' }, 0)[0].text, /9 peones/)
  assert.equal(toFen({ ...K, h1: 'wr' }, 0, possibleCastling({ ...K, h1: 'wr' })), '4k3/8/8/8/8/8/8/4K2R w K - 0 1')
})
test('partida por mensaje: el enlace conserva la partida', () => {
  const g = new Game(); for (const u of 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 e1g1'.split(' ')) g.push(g.pos.find(u) as number)
  const c = encode('ab12', g), d = decode('https://x.org/#p-' + c)!; assert.equal(d.id, 'ab12'); assert.deepEqual(d.g.ucis(), g.ucis()); assert.equal(decode('ab12zz'), null); assert.ok(c.length < 20)
})
test('rivales: diez, ordenados y con todo lo que se muestra', () => {
  assert.equal(RIVALS.length, 10); RIVALS.forEach((r, i) => { assert.ok(!i || r.elo > RIVALS[i - 1].elo); for (const k of ['style', 'weak', 'tip', 'hello', 'win', 'lose'] as const) assert.ok(r[k], r.id + k); for (const l of [...r.white, ...r.black]) Game.fromSans(l) })
})
test('motor ligero: ve mates y piezas sueltas', () => {
  const r = analyse(new Position('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1'), { depth: 4, ms: 500 })[0]; assert.ok(r.score > 20000)
  assert.equal(hanging(new Position('4k3/8/8/3r4/8/8/3Q4/4K3 b - - 0 1')).near >= 0, true)
})
test('entrenador: explica con palabras correctas', () => {
  const p = new Position('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3'), t = threat(p, 1); assert.match(t!.text, /Amenaza mate: dama toma en f7/)
  const q = new Position('4k3/8/8/8/3q4/8/8/R3K3 w - - 0 1'), m = q.find('a1a7') as number, a = q.clone(); a.make(m); const re = a.find('d4a7') as number
  assert.match(fault(q, m, { m: q.find('a1b1') as number, score: 0, mate: null, pv: [] }, { m: re, score: 1400, mate: null, pv: [re] }, 0).text, /captura tu torre/)
  const e = new Position('rnb1kb1r/1pp2p1p/p2p1qpn/4N3/4P3/2PB1NPP/PP1P1P2/R1BQ1RK1 w kq - 0 11'), n = e.find('d1a4') as number, f = e.clone(); f.make(n)
  const pv: number[] = []; const q2 = f.clone(); for (const u of ['c7c6', 'e5c4', 'f6f3']) { const x = q2.find(u) as number; pv.push(x); q2.make(x) }
  assert.match(fault(e, n, { m: e.find('e5c4') as number, score: 100, mate: null, pv: [] }, { m: pv[0], score: 250, mate: null, pv }, 0).text, /pierdes .*: cae tu caballo de f3/, 'dice qué pieza cae, no «tapa el jaque»')
})
