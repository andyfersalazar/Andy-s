// Cómo elige jugada cada rival. Lo ejecutan igual la app y los torneos de prueba (tools/match.ts).
import { Position, type Move, from, to, isCapture, typeOf, VALUE, SQUARES, KNIGHT, P, Q } from '../core/chess.ts'
import { parseSan } from '../core/notation.ts'
import { features, logits, softmax, draw, FEATURES, NF, type Cand } from './human.ts'
import { analyse, isMateScore } from './light.ts'
import { policy, type Net } from './maia.ts'
import { WEIGHTS } from './weights.ts'
import type { Rival } from '../content/rivals.ts'

export interface Pick { m: Move; hard: number; ev: number; book?: boolean }
export interface SfLine { uci: string; score: number }
const IX = Object.fromEntries(FEATURES.map((f, i) => [f, i]))

export function book(r: Rival, start: Position, moves: Move[], rnd: () => number): Move | 0 {
  if (moves.length > 14 || rnd() < .06) return 0
  const lines = start.turn === 0 && moves.length % 2 === 0 ? r.white : r.black, p = start.clone(), opts: Move[] = []
  const at = (line: string): Move | 0 => { const q = start.clone(); const s = line.split(' '); if (s.length <= moves.length) return 0; for (let i = 0; i < moves.length; i++) { const m = parseSan(q, s[i]); if (m !== moves[i]) return 0; q.make(m) } return parseSan(q, s[moves.length]) }
  for (const l of lines) { const m = at(l); if (m) opts.push(m) }
  void p
  return opts.length ? opts[Math.floor(rnd() * opts.length)] : 0
}

function weightsFor(r: Rival, hasNet: boolean): Float64Array {
  const base = WEIGHTS[r.band ?? 1500], w = Float64Array.from(hasNet ? base.hy : base.h)
  if (hasNet) w[IX.maia] = r.maia ?? 1
  // Al bajar el peso de Maia, los rasgos visibles recuperan el suyo.
  if (hasNet && (r.maia ?? 1) < .7) { const k = 1 - (r.maia ?? 1) / .8; for (let i = 0; i < NF - 1; i++) w[i] = base.hy[i] + (base.h[i] - base.hy[i]) * k }
  w[IX.mate] = Math.max(w[IX.mate], r.elo < 500 ? 1.6 : r.elo < 1000 ? 3 : 6); w[IX.corona] = Math.max(w[IX.corona], 2.2)
  w[IX.permiteMate] = r.elo < 500 ? -.4 : r.elo < 1000 ? -1.2 : -3
  for (const k in r.mul) w[IX[k]] *= r.mul[k as keyof typeof r.mul]!
  for (const k in r.adj) w[IX[k]] += r.adj[k as keyof typeof r.adj]!
  return w
}

/** Rivales hasta ~1900: lo que ve una persona + Maia + una comprobación corta del motor. */
export function humanPick(r: Rival, hist: Position[], moves: Move[], net: Net | null, rnd = Math.random): Pick {
  const p = hist[hist.length - 1].clone(), bk = book(r, hist[0], moves, rnd)
  if (bk) return { m: bk, hard: 0, ev: 0, book: true }
  const pol = net ? new Map(policy(net, hist.slice(-8)).map(x => [x.m, x.p])) : undefined
  const c = features(p, { prev: moves[moves.length - 1], prevOwn: moves[moves.length - 2], policy: pol, depth: r.depth, })
  const w = weightsFor(r, !!net)
  if (r.blind === 'n') knightBlind(p, c, rnd() < .15)
  if (r.slip && rnd() < r.slip) { // un despiste: olvida una amenaza lejana o de dos jugadas, nunca regala algo a la vista
    w[IX.cuelgaLejos] = 0; w[IX.motor2] = Math.max(w[IX.motor2], -.1); w[IX.permiteMate] = 0
  }
  // Salvo quien no ve de lejos (Nilo), nadie deja su dama donde se la toman sin mirar dos veces.
  const lg = logits(c, w); if (r.blind !== 'far') c.forEach((x, i) => { if (x.f[IX.cuelgaLejos] >= 6) lg[i] -= 3 })
  const T = (r.temp ?? 1) * (r.endgame && p.phase < 9 ? r.endgame : 1), ps = softmax(lg, T)
  // Nadie elige lo que ni siquiera consideraría: se descartan las jugadas remotas.
  const mx = Math.max(...ps), cut = ps.map(v => v < mx * .04 ? 0 : v), s = cut.reduce((a, b) => a + b, 0), i = draw(cut.map(v => v / s), rnd())
  const H = -cut.reduce((a, v) => v ? a + v / s * Math.log(v / s) : a, 0)
  return { m: c[i].m, hard: Math.min(1, H / 2.2), ev: Math.max(...c.map(x => x.ev)) }
}
/** Carmen no ve las horquillas de caballo; de vez en cuando se le escapa hasta el ataque directo. */
function knightBlind(p: Position, c: Cand[], bad: boolean) {
  const us = p.turn
  for (const x of c) {
    p.make(x.m); let fork = false, other = 0
    for (const m of p.pseudo()) {
      if (typeOf(p.b[from(m)]) !== 2) { if (bad && isCapture(m)) other = Math.max(other, p.see(m)); continue }
      if (fork || !p.make(m)) continue
      const s = to(m); let n = 0
      if (!p.attackers(s, us).length) for (const d of KNIGHT) { const t = s + d; if (!(t & 0x88) && p.b[t] && p.b[t] >> 3 === us && typeOf(p.b[t]) >= 4) n++ }
      p.unmake(m); if (n > 1) fork = true
    }
    p.unmake(x.m)
    if (fork) { x.f[IX.motor2] = 0; x.f[IX.motorMucho] = 0; x.f[IX.maia] = Math.max(x.f[IX.maia], -2.2) }
    if (bad && other <= 0 && x.f[IX.cuelgaCerca]) { x.f[IX.cuelgaCerca] = 0; x.f[IX.motor2] = Math.min(x.f[IX.motor2], .5); x.f[IX.motorMucho] = 0 }
  }
}

/** Rivales fuertes: Stockfish con pocos nodos, matizado por lo que jugaría una persona y por su carácter. */
export function enginePick(r: Rival, hist: Position[], lines: SfLine[], pol: Map<Move, number> | null, rnd = Math.random): Pick {
  const p = hist[hist.length - 1].clone(), top = lines[0].score, c = lines.map(l => ({ m: p.find(l.uci) as Move, s: l.score })).filter(x => x.m)
  let cp = r.sf!.cp
  if (r.bias === 'closed' && locked(p) >= 3) cp *= 2.4
  const l = c.map(({ m, s }) => {
    let v = -Math.min(top - s, 900)
    if (r.bias === 'trades' && isCapture(m) && VALUE[typeOf(p.b[to(m)])] >= 300 && Math.abs(VALUE[typeOf(p.b[to(m)])] - VALUE[typeOf(p.b[from(m)])]) < 60) v += typeOf(p.b[to(m)]) === Q ? 45 : 25
    if (r.bias === 'nodraw' && !isMateScore(top)) { p.make(m); if (p.repetitions() > 1) v -= 45; p.unmake(m) }
    if (isMateScore(top) && top > 0 && s < top) v = -900
    return cp ? v / cp + (pol ? r.sf!.maia * Math.log(Math.max(pol.get(m) ?? 0, 1e-3)) : 0) : v * 100
  })
  const ps = softmax(l), i = draw(ps, rnd()), near = lines.filter(x => top - x.score < 40).length
  return { m: c[i].m, hard: Math.min(1, near / 5), ev: top }
}
const locked = (p: Position) => { let n = 0; for (const s of SQUARES) if (p.b[s] === P && !((s + 16) & 0x88) && p.b[s + 16] === (P | 8) && (s & 7) > 1 && (s & 7) < 6) n++; return n }

/** Tiempo para «pensar»: más en posiciones difíciles, menos en apuros de reloj o cuando la respuesta es evidente. */
export function thinkMs(r: Rival, k: Pick, ply: number, left?: number, only = false): number {
  if (only) return 350
  let ms = k.book ? 380 + Math.random() * 350 : (450 + 2300 * k.hard ** 1.5) * r.pace * (.75 + Math.random() * .5)
  if (ply < 6) ms = Math.min(ms, 900)
  if (left !== undefined) ms = Math.min(ms, left * .035)
  return Math.max(260, ms)
}
/** Se rinde solo si lleva varias jugadas perdido y ya no queda nada que buscar. */
export function wantsResign(r: Rival, evs: number[], p: Position): boolean {
  if (!r.resigns || evs.length < 4) return false
  const lim = r.elo > 1900 ? -650 : -850
  return evs.slice(-3).every(e => e < lim) && p.material(p.turn) < p.material((p.turn ^ 1) as 0 | 1) - 4
}
export function acceptsDraw(r: Rival, ev: number, ply: number): boolean { return r.bias !== 'nodraw' && ply > 30 && ev < (r.elo > 1800 ? 15 : -60) }
export { analyse }
