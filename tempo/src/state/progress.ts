// Reglas de progreso: Elo, temas, repaso espaciado, racha con protección, logros y plan diario.
import { S, set, dayKey, addDays, type State, type GameRec } from './store.ts'
import { THEMES } from '../content/themes.ts'

export const expected = (a: number, b: number) => 1 / (1 + 10 ** ((b - a) / 400))
export function eloAfter(elo: number, rival: number, res: number, n: number) { const k = n < 10 ? 60 : n < 30 ? 36 : 24; return Math.max(100, Math.round(elo + k * (res - expected(elo, rival)))) }

/** Anota actividad del día y mantiene la racha. Un día perdido gasta la protección, que se recupera cada 5 días seguidos. */
export function active(pts = 1) {
  set(s => {
    const t = dayKey()
    if (!s.days[t]) {
      const y = addDays(t, -1), y2 = addDays(t, -2)
      if (s.lastDay === y) s.streak++
      else if (s.lastDay === y2 && s.shield > 0 && s.streak > 1) { s.shield--; s.streak++; s.days[y] = -1 }
      else s.streak = 1
      s.lastDay = t; s.best = Math.max(s.best, s.streak)
      if (s.streak % 5 === 0 && s.shield < 2) s.shield++
    }
    s.days[t] = Math.max(0, s.days[t] ?? 0) + pts
  }); check()
}
/** Racha visible hoy: sigue viva si aún se puede continuar. */
export function streakNow(s = S): number { const t = dayKey(); return s.lastDay === t || s.lastDay === addDays(t, -1) || (s.lastDay === addDays(t, -2) && s.shield > 0 && s.streak > 1) ? s.streak : 0 }

export function themeResult(themes: string[], ok: boolean, rating: number) {
  set(s => {
    for (const t of themes) { const [a, n] = s.themes[t] ?? [0, 0]; s.themes[t] = [a * .92 + (ok ? 1 : 0), n * .92 + 1]; if (ok && s.weak[t]) s.weak[t] = Math.max(0, s.weak[t] - .34) }
    const k = s.pzN < 20 ? 48 : 20; s.pz = Math.max(300, Math.round(s.pz + k * ((ok ? 1 : 0) - expected(s.pz, rating)))); s.pzN++
  })
}
export const STEPS = [1, 3, 7, 16, 35, 80]
export function srsAdd(id: string) { set(s => { const x = s.srs.find(c => c.id === id); const due = Date.now() + 864e5; if (x) { x.step = 0; x.due = due } else s.srs.push({ id, due, step: 0 }) }) }
export function srsDone(id: string, ok: boolean) { set(s => { const i = s.srs.findIndex(c => c.id === id); if (i < 0) return; const x = s.srs[i]; if (!ok) { x.step = 0; x.due = Date.now() + 864e5; return } x.step++; if (x.step >= STEPS.length) s.srs.splice(i, 1); else x.due = Date.now() + STEPS[x.step] * 864e5 }) }
export const due = (s = S) => { const end = new Date(); end.setHours(23, 59, 59); return s.srs.filter(c => c.due <= +end) }

/** Temas flojos: primero los fallos en partidas, luego los porcentajes bajos en ejercicios. */
export function weakest(s = S, n = 3): { theme: string; score: number; games: number; pct: number | null }[] {
  return Object.keys(THEMES).filter(t => THEMES[t].train).map(t => {
    const g = s.weak[t] ?? 0, [a, m] = s.themes[t] ?? [0, 0], pct = m >= 3 ? a / m : null
    return { theme: t, games: g, pct, score: g * 1.4 + (pct === null ? 0 : Math.max(0, .75 - pct) * Math.min(m, 10)) }
  }).filter(x => x.score > .3).sort((a, b) => b.score - a.score).slice(0, n)
}

export interface Ach { id: string; name: string; how: string; icon: string; test: (s: State) => boolean }
export const ACHS: Ach[] = [
  { id: 'primera', name: 'Primera partida', how: 'Termina una partida', icon: 'chess', test: s => s.games >= 1 },
  { id: 'reto', name: 'Buen comienzo', how: 'Resuelve un reto diario', icon: 'sun', test: s => Object.values(s.daily).includes('ok') },
  { id: 'racha3', name: 'Tres días seguidos', how: 'Mantén una racha de 3 días', icon: 'flame', test: s => s.best >= 3 },
  { id: 'racha7', name: 'Una semana entera', how: 'Mantén una racha de 7 días', icon: 'flame', test: s => s.best >= 7 },
  { id: 'racha30', name: 'Un mes de ajedrez', how: 'Mantén una racha de 30 días', icon: 'flame', test: s => s.best >= 30 },
  { id: 'ej50', name: '50 ejercicios', how: 'Resuelve 50 ejercicios', icon: 'puzzle', test: s => s.pzN >= 50 },
  { id: 'ej500', name: '500 ejercicios', how: 'Resuelve 500 ejercicios', icon: 'puzzle', test: s => s.pzN >= 500 },
  { id: 'corrige', name: 'Aprendo de mis errores', how: 'Corrige un momento clave en una revisión', icon: 'bulb', test: s => !!s.done['corrige'] },
  { id: 'ciclo', name: 'Ciclo completo', how: 'Partida, revisión y ejercicios de tu error', icon: 'refresh', test: s => !!s.done['ciclo'] },
  { id: 'vence1', name: 'Primer rival vencido', how: 'Gana una partida puntuada', icon: 'trophy', test: s => Object.keys(s.beaten).length >= 1 },
  { id: 'vence5', name: 'Media escalera', how: 'Vence a cinco rivales', icon: 'trophy', test: s => Object.keys(s.beaten).length >= 5 },
  { id: 'vence10', name: 'En la cima', how: 'Vence a los diez rivales', icon: 'crown', test: s => Object.keys(s.beaten).filter(k => k !== 'eco').length >= 10 },
  { id: 'elo1200', name: '1200 de Elo', how: 'Llega a 1200', icon: 'chart-line', test: s => s.games > 0 && s.peak >= 1200 },
  { id: 'elo1600', name: '1600 de Elo', how: 'Llega a 1600', icon: 'chart-line', test: s => s.games > 0 && s.peak >= 1600 },
  { id: 'elo2000', name: '2000 de Elo', how: 'Llega a 2000', icon: 'chart-line', test: s => s.games > 0 && s.peak >= 2000 },
  { id: 'rush20', name: 'Vista rápida', how: 'Resuelve 20 en contrarreloj', icon: 'bolt', test: s => s.rush >= 20 },
]
export const onAch = { f: null as null | ((a: Ach) => void) }
export function check() { for (const a of ACHS) if (!S.ach[a.id] && a.test(S)) { set(s => { s.ach[a.id] = Date.now() }); onAch.f?.(a) } }

export interface Result { delta: number; before: number; after: number; firstWin: boolean; record: boolean }
export function finishGame(g: GameRec): Result {
  const before = S.elo, rated = g.mode === 'rated'
  const after = rated ? eloAfter(before, g.relo, g.res, S.games) : before, firstWin = g.res === 1 && rated && !S.beaten[g.rival], record = rated && after > before && after > S.peak && S.games >= 5
  g.elo = after; g.delta = after - before
  set(s => {
    if (g.mode !== 'dos' && g.mode !== 'amigo') s.live = null
    s.games++; s.played = dayKey(); if (rated) { s.elo = after; s.peak = s.games === 1 ? after : Math.max(s.peak, after); s.eloLog.push([g.at, after]); if (s.eloLog.length > 400) s.eloLog.splice(0, 100); if (g.res === 1) s.beaten[g.rival] = (s.beaten[g.rival] ?? 0) + 1 }
  })
  void import('./backup.ts').then(m => m.saveGame(g)); active(3)
  return { delta: after - before, before, after, firstWin, record }
}
export function weekSummary(s = S) {
  const t = dayKey(), days = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6)), start = Date.now() - 7 * 864e5, log = s.eloLog.filter(e => e[0] >= start), prev = s.eloLog.filter(e => e[0] < start).pop()
  return { days: days.map(d => ({ d, v: s.days[d] ?? 0 })), active: days.filter(d => (s.days[d] ?? 0) > 0).length, games: log.length, elo: log.length ? log[log.length - 1][1] - (prev?.[1] ?? log[0][1]) : 0 }
}
