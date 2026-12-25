// Worker del motor ligero: jugadas de los rivales, red Maia y análisis de reserva mientras Stockfish no está listo.
import { Game } from '../core/game.ts'
import { START, uci, type Position } from '../core/chess.ts'
import { analyse, isMateScore, mateIn } from './light.ts'
import { loadNet, policy, type Net } from './maia.ts'
import { humanPick, enginePick, book } from './rival.ts'
import type { Rival } from '../content/rivals.ts'

const nets = new Map<number, Promise<Net | null>>()
let base = './'
const net = (l?: number) => {
  if (!l) return Promise.resolve(null)
  let n = nets.get(l)
  if (!n) { n = fetch(`${base}nets/maia-${l}.bin`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(loadNet).catch(() => { nets.delete(l); return null }); nets.set(l, n) }
  return n
}
function history(start: string, moves: string[]) { const g = new Game(start), h: Position[] = [g.pos.clone()], ms = [...moves]; for (const u of ms) { const m = g.pos.find(u); if (!m) break; g.push(m); h.push(g.pos.clone()) } return { g, h } }

const api: Record<string, (a: any) => Promise<unknown> | unknown> = {
  init: a => { base = a.base; if (a.net) void net(a.net) },
  async pick({ rival, start, moves }: { rival: Rival; start: string; moves: string[] }) {
    const { g, h } = history(start, moves), n = await net(rival.net), k = humanPick(rival, h, g.moves, n)
    return { ...k, uci: uci(k.m), only: g.pos.legal().length === 1 }
  },
  async pickSf({ rival, start, moves, lines }: any) {
    const { g, h } = history(start, moves), bk = book(rival, h[0], g.moves, Math.random)
    if (bk) return { uci: uci(bk), hard: 0, ev: 0, book: true }
    let ls = lines
    if (!ls?.length) ls = analyse(g.pos.clone(), { ms: 700, multi: rival.sf.cp ? 6 : 1 }).map(l => ({ uci: uci(l.m), score: l.score }))
    const n = rival.sf.maia ? await net(rival.net) : null, k = enginePick(rival, h, ls, n ? new Map(policy(n, h.slice(-8)).map(x => [x.m, x.p])) : null)
    return { ...k, uci: uci(k.m), only: g.pos.legal().length === 1 }
  },
  book({ rival, start, moves }: any) { const { g, h } = history(start, moves), b = book(rival, h[0], g.moves, Math.random); return b ? uci(b) : null },
  analyse({ start, moves, ms, multi, depth }: any) {
    const { g } = history(start ?? START, moves ?? [])
    return analyse(g.pos.clone(), { ms: ms ?? 400, multi: multi ?? 1, depth }).slice(0, multi ?? 1).map(l => ({ uci: uci(l.m), score: l.score, mate: isMateScore(l.score) ? mateIn(l.score) : null, pv: l.pv.map(uci), depth: l.depth }))
  },
  async policy({ start, moves, level }: any) { const { h } = history(start ?? START, moves ?? []), n = await net(level ?? 1500); return n ? policy(n, h.slice(-8)).slice(0, 6).map(x => ({ uci: uci(x.m), p: x.p })) : [] },
}
let chain: Promise<unknown> = Promise.resolve()
onmessage = e => { const { id, fn, a } = e.data; chain = chain.then(async () => { try { postMessage({ id, r: await api[fn](a) }) } catch (x) { postMessage({ id, e: String(x) }) } }) }
