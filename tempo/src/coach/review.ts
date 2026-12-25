// Revisión: evalúa cada posición, elige hasta cinco momentos clave y cuenta la historia de la partida.
import { Position, START, type Move, type Color } from '../core/chess.ts'
import { Game } from '../core/game.ts'
import { winP } from '../engine/uci.ts'
import { lines, type Line } from '../engine/client.ts'
import { fault, motifs, type Fault } from './explain.ts'
import { toL, voice } from './live.ts'
import { cap } from '../core/notation.ts'
import type { GameRec } from '../state/store.ts'

export interface Moment { ply: number; move: number; m: Move; fen: string; best: Move; before: number; after: number; loss: number; text: string; theme: string; good: boolean; reply?: Move; alt: string; soft: boolean }
export interface Report { wp: number[]; acc: [number, number]; moments: Moment[]; story: string[]; main: string | null }
export const state = (w: number) => w > .88 ? 'ganada' : w > .64 ? 'mejor' : w >= .36 ? 'igualada' : w > .12 ? 'peor' : 'perdida'
const accOf = (l: number) => Math.max(0, Math.min(100, 103.1668 * Math.exp(-.04354 * l * 100) - 3.1669))

export async function review(g: GameRec, me: Color, onProgress: (v: number) => void, dead: () => boolean, nodes = 26000): Promise<Report | null> {
  const G = new Game(g.fen ?? START, g.moves), N = G.ply, res: (Line[] | null)[] = [], fens = G.fens, col = (i: number) => new Position(fens[i]).turn
  for (let i = 0; i <= N; i++) {
    const p = new Position(fens[i]); if (dead()) return null
    res.push(p.hasLegal() ? await lines({ start: fens[i], nodes, ms: 160, multi: 1 }) : null); onProgress((i + 1) / (N + 1))
  }
  const wp = res.map((r, i) => { const p = new Position(fens[i]); if (!r || !r.length) return p.inCheck() ? (p.turn === me ? 0 : 1) : .5; const w = winP(r[0].score); return p.turn === me ? w : 1 - w })
  const loss = G.moves.map((_, i) => Math.max(0, (col(i) === me ? 1 : -1) * (wp[i] - wp[i + 1])))
  const mean = (c: Color) => { const a = loss.filter((_, i) => col(i) === c).map(accOf); return a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0 }
  // Errores propios: los que más costaron, separados entre sí.
  const cand = loss.map((l, i) => ({ i, l })).filter(x => col(x.i) === me && x.l >= .09 && res[x.i]?.length).sort((a, b) => b.l * weight(wp[b.i]) - a.l * weight(wp[a.i])), pick: { i: number; l: number }[] = []
  for (const c of cand) if (pick.length < 4 && !pick.some(p => Math.abs(p.i - c.i) < 3)) pick.push(c)
  // Y un acierto: una jugada propia que aprovechó un error o ganó algo de verdad.
  let star = -1, sw = 0
  for (let i = 1; i < N; i++) if (col(i) === me && loss[i] < .02 && res[i]?.[0]?.uci === g.moves[i]) { const p = new Position(fens[i]), x = motifs(p, G.moves[i], me, { mate: res[i]![0].mate })[0], v = (x?.w ?? 0) + loss[i - 1] * 60; if (x && x.w >= 65 && x.key !== 'mateIn1' && v > sw) { sw = v; star = i } }
  const mk = (i: number, good: boolean): Moment => {
    const p = new Position(fens[i]), m = G.moves[i], best = toL(p, res[i]![0]), q = p.clone(); q.make(m)
    const after = res[i + 1]?.length ? toL(q, res[i + 1]![0]) : { m: 0, score: 0, mate: null, pv: [] }
    const f: Fault = good ? { text: cap(motifs(p, m, me, { mate: best.mate })[0].text) + '.', theme: motifs(p, m, me)[0].key } : fault(p, m, best, after, me, voice), b = motifs(p, best.m, me, { mate: best.mate, pv: best.pv, prev: G.moves[i - 1] })[0]
    return { ply: i, move: p.full, m, fen: fens[i], best: best.m, before: wp[i], after: wp[i + 1], loss: loss[i], text: f.text, theme: f.theme, good, reply: f.reply, soft: !!f.soft, alt: b ? `${cap(voice(best.m, p))}: ${b.text}.` : `${cap(voice(best.m, p))}.` }
  }
  const moments = [...pick.map(x => mk(x.i, false)), ...(star >= 0 ? [mk(star, true)] : [])].sort((a, b) => a.ply - b.ply), worst = pick[0] ? moments.find(m => m.ply === pick[0].i)! : null
  return { wp, acc: [mean(me), mean((me ^ 1) as Color)], moments, story: tell(g, wp, N, worst, loss, col, me, G), main: (moments.filter(m => !m.good && !m.soft).sort((a, b) => b.loss - a.loss)[0] ?? worst)?.theme ?? null }
}
const weight = (before: number) => before < .1 ? .35 : before > .97 ? .7 : 1

function tell(g: GameRec, wp: number[], N: number, worst: Moment | null, loss: number[], col: (i: number) => Color, me: Color, G: Game): string[] {
  const out: string[] = [], k = Math.min(18, Math.floor(N / 2)), o = wp[k], num = (i: number) => new Position(G.fens[i]).full
  out.push(o > .62 ? 'Saliste mejor de la apertura.' : o < .38 ? 'La apertura te dejó con problemas.' : 'La apertura fue igualada.')
  if (worst && worst.loss > .12) out.push(`La partida giró en la jugada ${worst.move}: con ${voice(worst.m, new Position(worst.fen))} pasaste de una posición ${state(worst.before)} a una ${state(worst.after)}.`)
  let bi = -1; for (let i = k; i < N; i++) if (col(i) !== me && loss[i] > .18 && (bi < 0 || loss[i] > loss[bi])) bi = i
  if (bi >= 0) { const took = wp[Math.min(N, bi + 2)] > .6; out.push(`En la jugada ${num(bi)} tu rival te dio una oportunidad${took ? ' y la aprovechaste' : ', pero se escapó'}.`) }
  const mx = Math.max(...wp.slice(k)), mn = Math.min(...wp.slice(k))
  out.push(g.res === 1 ? (mn < .2 ? 'Remontaste una posición perdida: gran mérito.' : 'Supiste convertir la ventaja en victoria.') : g.res === 0 ? (mx > .85 ? 'Llegaste a tenerla ganada: rematar será tu próximo objetivo.' : g.why === 'mate' ? 'Tu rey no encontró salida.' : 'El rival no dejó escapar su ventaja.') : mx > .85 ? 'Tuviste la victoria cerca, pero acabó en tablas.' : 'Las tablas son un resultado justo.')
  return out
}
/** ¿Es buena esta jugada? Acepta cualquiera que conserve casi toda la ventaja, no solo la primera del motor. */
export async function goodEnough(fen: string, m: Move, bestWp: number, before: number): Promise<{ ok: boolean; wp: number; best: boolean }> {
  const p = new Position(fen); p.make(m); if (!p.hasLegal()) { const w = p.inCheck() ? 1 : .5; return { ok: w >= bestWp - .05, wp: w, best: w === 1 } }
  const r = await lines({ start: p.fen(), nodes: 60000, ms: 400, multi: 1 }), w = r.length ? 1 - winP(r[0].score) : 0
  return { ok: bestWp - w <= Math.max(.05, before * .35), wp: w, best: false }
}
