// Modelo humano: qué ve una persona de cada nivel. Cada jugada legal recibe rasgos visibles a simple vista
// (capturas, piezas atacadas, recapturas, desarrollo, enroque…) más la evaluación del motor a poca profundidad.
// Los pesos se ajustaron con partidas reales de Lichess (tools/fit-human.ts); no hay jugadas al azar.
import { Position, type Move, type Color, from, to, promo, isCapture, isCastle, typeOf, VALUE, P, N, B, R, Q, K, SQUARES, fileOf, rankOf } from '../core/chess.ts'
import { analyse, isMateScore } from './light.ts'

export const FEATURES = ['gana', 'pierdeAlTomar', 'cuelgaCerca', 'cuelgaLejos', 'salva', 'recaptura', 'jaque', 'mate', 'permiteMate', 'enroque', 'desarrolla', 'centro', 'reyPronto', 'damaPronto', 'repitePieza', 'retrocede', 'flanco', 'amenaza', 'corona', 'motor2', 'motorMucho', 'casilla', 'peonPasado', 'vuelve', 'distancia', 'maia'] as const
export type Feature = typeof FEATURES[number]
export const NF = FEATURES.length
const I = Object.fromEntries(FEATURES.map((f, i) => [f, i])) as Record<Feature, number>
export const dist = (a: number, b: number) => Math.max(Math.abs(fileOf(a) - fileOf(b)), Math.abs(rankOf(a) - rankOf(b)))

export interface Hang { near: number; far: number; sq: number; by: number }
/** Lo que el bando que mueve puede ganar capturando ya. «Lejos»: solo lo ve un alfil, torre o dama a 4 casillas o más. */
export function hanging(p: Position): Hang {
  const h: Hang = { near: 0, far: 0, sq: -1, by: -1 }
  for (const m of p.pseudo(true)) {
    if (!isCapture(m)) continue
    const v = p.see(m); if (v <= 0) continue
    const far = dist(from(m), to(m)) >= 4, best = Math.max(h.near, h.far)
    if (v <= (far ? h.far : h.near)) continue
    if (!p.make(m)) continue
    p.unmake(m)
    if (far) h.far = v; else h.near = v
    if (v > best) { h.sq = to(m); h.by = from(m) }
  }
  return h
}
export function mateInOne(p: Position): Move | 0 {
  const k = p.kings[p.turn ^ 1]; if (k < 0) return 0
  for (const m of p.pseudo()) { if (!p.make(m)) continue; const x = p.inCheck() && !p.hasLegal(); p.unmake(m); if (x) return m }
  return 0
}

const clip = (x: number, a: number) => x > a ? a : x < -a ? -a : x

export interface Ctx { prev?: Move; prevOwn?: Move; policy?: Map<Move, number>; depth?: number }
export interface Cand { m: Move; f: Float32Array; ev: number }

export function features(p: Position, ctx: Ctx = {}): Cand[] {
  const us = p.turn, ms = p.legal()
  if (!ms.length) return []
  const lines = analyse(p, { depth: ctx.depth ?? 2, multi: 99, ms: 250 }), ev = new Map(lines.map(l => [l.m, l.score])), top = lines[0].score
  const pst0 = us ? -p.mg : p.mg, open = p.phase > 16
  p.makeNull(); const risk = p.attacked(p.kings[us], (us ^ 1) as Color) ? { near: 0, far: 0, sq: -1, by: -1 } : hanging(p); p.unmakeNull()
  const lastTo = ctx.prev && isCapture(ctx.prev) ? to(ctx.prev) : -1
  return ms.map(m => {
    const f = new Float32Array(NF), a = from(m), b = to(m), k = typeOf(p.b[a])
    const fr = us ? 7 - rankOf(a) : rankOf(a), tr = us ? 7 - rankOf(b) : rankOf(b)
    if (isCapture(m)) { const s = p.see(m) / 100; f[I.gana] = clip(Math.max(0, s), 9); f[I.pierdeAlTomar] = clip(Math.max(0, -s), 9); if (b === lastTo) f[I.recaptura] = 1 }
    if (promo(m) === Q) f[I.corona] = 1
    if (isCastle(m)) f[I.enroque] = 1
    if (open && (k === N || k === B) && fr === 0 && tr > 0) f[I.desarrolla] = 1
    if (open && k === P && (fileOf(b) === 3 || fileOf(b) === 4) && tr >= 3) f[I.centro] = 1
    if (open && k === K && !isCastle(m)) f[I.reyPronto] = 1
    if (open && k === Q && p.phase >= 22) f[I.damaPronto] = 1
    if (ctx.prevOwn && to(ctx.prevOwn) === a) { f[I.repitePieza] = 1; if (from(ctx.prevOwn) === b) f[I.vuelve] = 1 }
    if (tr < fr) f[I.retrocede] = 1
    if (open && k === P && (fileOf(b) < 2 || fileOf(b) > 5)) f[I.flanco] = 1
    if (k !== N) f[I.distancia] = Math.max(0, dist(a, b) - 3) / 4
    if (k === P && !open) { let pass = true; const o = P | ((us ^ 1) << 3); for (const s of SQUARES) if (p.b[s] === o && Math.abs(fileOf(s) - fileOf(b)) <= 1 && (us ? rankOf(s) < rankOf(b) : rankOf(s) > rankOf(b))) pass = false; if (pass) f[I.peonPasado] = tr / 6 }
    p.make(m)
    const chk = p.inCheck()
    if (chk) { f[I.jaque] = 1; if (!p.hasLegal()) f[I.mate] = 1 }
    const h = hanging(p)
    f[I.cuelgaCerca] = clip(h.near / 100, 9); f[I.cuelgaLejos] = h.far > h.near ? clip((h.far - h.near) / 100, 9) : 0
    f[I.salva] = clip(Math.max(0, Math.max(risk.near, risk.far) - Math.max(h.near, h.far)) / 100, 9)
    if (!f[I.mate] && mateInOne(p)) f[I.permiteMate] = 1
    if (!chk) { p.makeNull(); f[I.amenaza] = clip(hanging(p).near / 100, 9); p.unmakeNull() }
    f[I.casilla] = clip(((us ? -p.mg : p.mg) - pst0 - (isCapture(m) ? VALUE[typeOf(p.b[b])] * 0 : 0)) / 50, 3)
    if (isCapture(m) || promo(m)) f[I.casilla] = 0
    p.unmake(m)
    const e = ev.get(m) ?? top, loss = isMateScore(top) && !isMateScore(e) ? 900 : Math.max(0, top - e)
    f[I.motor2] = Math.min(loss, 300) / 100; f[I.motorMucho] = Math.min(Math.max(0, loss - 300), 900) / 100
    if (ctx.policy) f[I.maia] = Math.log(Math.max(ctx.policy.get(m) ?? 0, 1e-5))
    return { m, f, ev: e }
  })
}

export function logits(c: Cand[], w: ArrayLike<number>): number[] {
  return c.map(({ f }) => { let s = 0; for (let i = 0; i < NF; i++) s += f[i] * w[i]; return s })
}
export function softmax(l: number[], t = 1): number[] {
  const mx = Math.max(...l), e = l.map(v => Math.exp((v - mx) / t)), s = e.reduce((a, b) => a + b, 0)
  return e.map(v => v / s)
}
export function draw(ps: number[], r = Math.random()): number { for (let i = 0; i < ps.length; i++) { r -= ps[i]; if (r <= 0) return i } return ps.length - 1 }
export { R }
