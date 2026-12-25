// Torneo entre dos rivales. Uso: node tools/match.ts <idA> <idB> <partidas> <semilla> [segundos máx.]
import { readFileSync } from 'node:fs'
import { Position, isCapture } from '../src/core/chess.ts'
import { Game } from '../src/core/game.ts'
import { loadNet, policy, type Net } from '../src/engine/maia.ts'
import { humanPick, enginePick, wantsResign } from '../src/engine/rival.ts'
import { hanging } from '../src/engine/human.ts'
import { analyse } from '../src/engine/light.ts'
import { rivalById, echoFor, type Rival } from '../src/content/rivals.ts'
import { stockfish } from './sf-node.ts'
import type { Uci } from '../src/engine/uci.ts'
const [a, b, n, seed0, maxS] = process.argv.slice(2)
let s = (+seed0 + 1) * 7919
const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296 }
const nets: Record<number, Net> = {}
const net = (l: number) => nets[l] ??= (() => { const f = readFileSync(new URL(`../public/nets/maia-${l}.bin`, import.meta.url)); return loadNet(f.buffer.slice(f.byteOffset, f.byteOffset + f.length) as ArrayBuffer) })()
let sf: Uci | null = null
// «sf1500» = Stockfish limitado a ese Elo, para anclar la escala.
const get = (id: string): Rival | { sfElo: number; id: string } => id.startsWith('sf') ? { sfElo: +id.slice(2), id } : id.startsWith('eco') ? echoFor(+id.slice(3)) : rivalById(id)!
const A = get(a), B = get(b), st: Record<string, { moves: number; near: number; any: number }> = { [a]: { moves: 0, near: 0, any: 0 }, [b]: { moves: 0, near: 0, any: 0 } }
/** Pieza regalada: tras su jugada pierde una pieza (≥ 2,5 peones netos) pudiendo evitarlo. */
function gift(before: Position, m: number) {
  const gain = isCapture(m) ? Math.max(0, before.see(m)) : 0, after = (x: number) => { before.make(x); const h = hanging(before); before.unmake(x); return h }
  const h = after(m); if (Math.max(h.near, h.far) - gain < 250) return 0
  const best = Math.min(...before.legal().map(x => { const y = after(x); return Math.max(y.near, y.far) - (isCapture(x) ? Math.max(0, before.see(x)) : 0) }))
  if (best > Math.max(h.near, h.far) - gain - 200) return 0
  return h.near - gain >= 250 ? 2 : 1
}
let w = 0, d = 0, l = 0, plies = 0; const t0 = Date.now()
for (let g = 0; g < +n; g++) {
  if (maxS && Date.now() - t0 > +maxS * 1000) break
  const G = new Game(), H = [G.pos.clone()], aw = g % 2 === 0, ev: number[][] = [[], []]
  let res: number | null = null
  while (res === null) {
    const side = G.pos.turn, isA = (side === 0) === aw, R = isA ? A : B, id = isA ? a : b
    let m: number, e = 0
    if ('sfElo' in R) { sf ??= stockfish(16); const r = await sf.go(G.pos.fen(), { ms: 60, elo: R.sfElo }); m = G.pos.find(r.best) }
    else if (R.sf) {
      sf ??= stockfish(16)
      const bk = G.ply < 12 ? (await import('../src/engine/rival.ts')).book(R, H[0], G.moves, rnd) : 0
      if (bk) m = bk; else { const r = await sf.go(G.start, { nodes: Math.min(R.sf.nodes, 120000), multi: R.sf.cp ? 8 : 1, moves: G.ucis() }); const k = enginePick(R, H, r.lines.map(x => ({ uci: x.pv[0], score: x.score })), R.sf.maia && R.net ? new Map(policy(net(R.net), H.slice(-8)).map(x => [x.m, x.p])) : null, rnd); m = k.m; e = k.ev }
    } else { const k = humanPick(R, H, G.moves, R.net ? net(R.net) : null, rnd); m = k.m; e = k.ev }
    const q = st[id]; q.moves++; const f = gift(G.pos.clone(), m); if (f) { q.any++; if (f === 2) q.near++ }
    ev[side].push(e)
    G.push(m); H.push(G.pos.clone()); if (H.length > 12) H.splice(1, H.length - 10)
    const o = G.outcome()
    if (o) res = o.winner === null ? .5 : (o.winner === 0) === aw ? 1 : 0
    else if (G.pos.repetitions() >= 3 || G.pos.half >= 100) res = .5
    else if (!('sfElo' in R) && wantsResign(R, ev[side], G.pos.clone())) res = isA ? 0 : 1
    else if (G.ply >= 260) { const v = analyse(G.pos.clone(), { depth: 6, ms: 500 })[0].score * (G.pos.turn ? -1 : 1) * (aw ? 1 : -1); res = v > 400 ? 1 : v < -400 ? 0 : .5 }
  }
  plies += G.ply; if (res === 1) w++; else if (res === 0) l++; else d++
  if (process.env.PGN && g < 2) console.log(G.pgn({ White: aw ? a : b, Black: aw ? b : a }))
}
const N = w + d + l, sc = (w + d / 2) / N
console.log(JSON.stringify({ a, b, n: N, w, d, l, score: +sc.toFixed(3), elo: Math.round(-400 * Math.log10(1 / Math.min(.99, Math.max(.01, sc)) - 1)), plies: Math.round(plies / N), regala: Object.fromEntries(Object.entries(st).map(([k, v]) => [k, `${(v.near / v.moves * 100).toFixed(2)}% a la vista, ${(v.any / v.moves * 100).toFixed(2)}% total (${v.moves})`])), s: Math.round((Date.now() - t0) / 1000) }))
sf?.kill()
