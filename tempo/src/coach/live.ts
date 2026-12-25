// Entrenador en vivo: junta motor, amenazas y lo que tentaría a una persona, y decide qué decir. No conoce la interfaz.
import { Position, type Move, type Color, uci, from, to, sqName, typeOf } from '../core/chess.ts'
import { say, cap, un } from '../core/notation.ts'
import { lines, policyOf, type Line } from '../engine/client.ts'
import { winP } from '../engine/uci.ts'
import { motifs, threat, plan, fault, intent, type L, type Fault, type Threat, type Voice } from './explain.ts'
import { S } from '../state/store.ts'
import type { Arrow } from '../board/board.ts'

export const voice: Voice = (m, p) => say(p, m, S.settings.notation)
export const toL = (p: Position, l: Line): L => {
  const q = p.clone(), pv: Move[] = []
  for (const u of l.pv.slice(0, 10)) { const m = q.find(u); if (!m) break; pv.push(m); q.make(m) }
  return { m: pv[0] ?? 0, score: l.score, mate: l.mate, pv }
}
export interface Advice { best: L; all: L[]; threat: Threat | null; bad: { m: Move; why: string } | null; intent: string; plan: string; why: string; wp: number; ms: number; ask: [string, string, string]; arrows: Arrow[] }
const arrow = (m: Move, kind: Arrow['kind']): Arrow => ({ from: sqName(from(m)), to: sqName(to(m)), kind })

/** Mate que el rival prepara: qué haría si le tocara mover otra vez. */
async function looming(p0: Position): Promise<Threat | null> {
  if (p0.inCheck() || p0.full < 5) return null
  const p = p0.clone(); p.makeNull(); if (p.inCheck()) return null
  const l = (await lines({ start: p.fen(), moves: [], ms: 60, multi: 1 }))[0], m = l && l.mate !== null && l.mate > 1 && l.mate <= 3 ? p.find(l.uci) : 0
  return m ? { m, text: `Prepara mate en ${l.mate}, empezando por ${voice(m, p)}.`, key: 'mateIn' + l.mate, w: 95 } : null
}
/** Consejo para la posición actual. `prev` es la jugada del rival que llevó aquí. */
export async function advise(start: string, moves: string[], p: Position, prevPos: Position | null, prev: Move | 0, me: Color, budget = 420): Promise<Advice | null> {
  const t0 = performance.now(), raw = await lines({ start, moves, ms: budget, multi: 3 })
  if (!raw.length) return null
  const all = raw.map(l => toL(p, l)).filter(l => l.m), wp = winP(all[0].score)
  const pol = await Promise.race([policyOf(start, moves, S.elo > 1500 ? 1500 : 1100), new Promise<[]>(ok => setTimeout(ok, 220, []))]), nat = (l: L) => pol.find(x => x.uci === uci(l.m))?.p ?? 0
  // Entre jugadas igual de buenas, enseña la más natural.
  const best = all[0].mate ? all[0] : all.filter(l => winP(l.score) > wp - .022).sort((a, b) => nat(b) - nat(a))[0]
  const th = (await looming(p)) ?? threat(p, me, voice), ms = motifs(p, best.m, me, { mate: best.mate, pv: best.pv, prev: prev || undefined, score: best.score })
  // Jugada tentadora: la que haría alguien de tu nivel y que pierde bastante.
  let bad: Advice['bad'] = null
  if (moves.length > 5 && performance.now() - t0 < budget + 200) {
    const cand = pol.filter(c => c.p > .1 && !all.some(a => uci(a.m) === c.uci && winP(a.score) > wp - .12)).slice(0, 2)
    if (cand.length) {
      const r = await lines({ start, moves, ms: 110, multi: 1, only: [cand[0].uci] }), l = r[0]
      if (l && l.uci === cand[0].uci && winP(l.score) < wp - .14) {
        const m = p.find(cand[0].uci); if (m) { const q = p.clone(); q.make(m); const a = toL(q, { ...l, uci: l.pv[1], pv: l.pv.slice(1), score: -l.score, mate: l.mate === null ? null : -l.mate }); const f = a.m ? fault(p, m, best, a, me, voice) : null; if (f && !f.soft) bad = { m, why: f.text } } // solo se avisa si hay un porqué concreto
     
      }
    }
  }
  const why = ms.length ? cap(ms[0].text) + (ms[1] && (ms[1].w > 28 || ms[1].key === 'check') && ms[0].w < 60 && !ms[1].text.startsWith('cambia') ? `${ms[0].text.includes(',') ? ',' : ''} y ${ms[1].text}` : '') + '.' : 'Mejora tu posición sin crear debilidades.'
  const k = ms[0]?.key, pc = typeOf(p.b[from(best.m)])
  const q1 = p.inCheck() ? 'Estás en jaque. ¿Conviene mover el rey, tapar o capturar?' : th && th.w > 25 ? '¿Qué quiere hacer tu rival en la próxima jugada?' : best.mate && best.mate > 0 ? '¿Tienes algún jaque que el rival no pueda parar?' : ['fork', 'pin', 'skewer', 'discoveredAttack', 'hangingPiece', 'trappedPiece'].includes(k ?? '') ? 'Hay algo que ganar. ¿Qué pieza rival está peor defendida?' : p.phase > 18 ? '¿Qué pieza tuya aún no ha entrado en juego?' : '¿Cuál es tu pieza peor colocada?'
  return {
    best, all, threat: th, bad, wp, ms: performance.now() - t0, intent: prevPos && prev ? intent(prevPos, prev, me) : '', plan: plan(p, best, me), why,
    ask: [q1, `Fíjate en ${un(pc).replace('un ', 'el ').replace('una ', 'la ')} de ${sqName(from(best.m))}.`, `${cap(voice(best.m, p))}. ${why}`],
    arrows: [arrow(best.m, 'good'), ...(bad ? [arrow(bad.m, 'bad')] : []), ...(th ? [arrow(th.m, 'threat')] : [])],
  }
}

export interface Verdict { drop: number; wp: number; after: L | null; fault: Fault | null }
/** Juzga la jugada que se acaba de hacer comparándola con el consejo anterior. */
export async function judge(start: string, movesAfter: string[], before: Position, m: Move, adv: Advice, me: Color, ms = 260): Promise<Verdict> {
  const p = before.clone(); p.make(m)
  if (!p.hasLegal()) return { drop: p.inCheck() ? 0 : Math.max(0, adv.wp - .5), wp: p.inCheck() ? 1 : .5, after: null, fault: p.inCheck() || adv.wp < .65 ? null : { text: 'Es ahogado: el rival no tiene jugadas y la partida acaba en tablas. Con ventaja, déjale siempre una casilla.', theme: 'queenEndgame' } }
  if (uci(m) === uci(adv.best.m)) return { drop: 0, wp: adv.wp, after: null, fault: null }
  const r = await lines({ start, moves: movesAfter, ms, multi: 1 }); if (!r.length) return { drop: 0, wp: adv.wp, after: null, fault: null }
  const a = toL(p, r[0]), wp = 1 - winP(a.score), drop = adv.wp - wp
  const f = drop >= .1 || (a.mate !== null && a.mate > 0) ? fault(before, m, adv.best, a, me, voice) : null, serious = drop >= (f?.soft ? .2 : .12) || (a.mate !== null && a.mate > 0 && a.mate <= 3 && adv.wp > .08)
  return { drop, wp, after: a, fault: serious ? f : null }
}

let utt: SpeechSynthesisUtterance | null = null
export function speak(t: string) {
  if (!S.settings.voice || !('speechSynthesis' in window)) return
  speechSynthesis.cancel(); utt = new SpeechSynthesisUtterance(t.replace(/\b([a-h])([1-8])\b/g, '$1 $2')); utt.lang = 'es-ES'; utt.rate = 1.02
  const v = speechSynthesis.getVoices().find(v => v.lang.startsWith('es')); if (v) utt.voice = v
  speechSynthesis.speak(utt)
}
export const hush = () => { if ('speechSynthesis' in window) speechSynthesis.cancel() }
