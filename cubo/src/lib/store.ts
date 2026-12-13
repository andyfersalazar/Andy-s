import { useSyncExternalStore } from 'react'
import type { Solve } from './stats'

export interface Settings { inspection: boolean; haptics: boolean; hideWhileTiming: boolean }
export interface AppState {
  v: 1
  onboarded: boolean
  plan: { puzzleId: string; goalId: string } | null
  learned: Record<string, number>
  solves: Record<string, Solve[]>
  settings: Settings
  timerPuzzle: string
  streak: { last: string; count: number }
}

const KEY = 'giro.v1'
const initial: AppState = {
  v: 1,
  onboarded: false,
  plan: null,
  learned: {},
  solves: {},
  settings: { inspection: true, haptics: true, hideWhileTiming: true },
  timerPuzzle: '333',
  streak: { last: '', count: 0 },
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return initial
    const s = JSON.parse(raw)
    return { ...initial, ...s, settings: { ...initial.settings, ...(s.settings || {}) } }
  } catch {
    return initial
  }
}

let state: AppState = typeof window !== 'undefined' ? load() : initial
const subs = new Set<() => void>()
let saveT: number | undefined

export function getState() { return state }
export function setState(fn: (s: AppState) => AppState) {
  state = fn(state)
  subs.forEach((f) => f())
  clearTimeout(saveT)
  saveT = window.setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* quota */ }
  }, 120)
}
export function useStore<T>(sel: (s: AppState) => T): T {
  return useSyncExternalStore(
    (cb) => { subs.add(cb); return () => subs.delete(cb) },
    () => sel(state),
  )
}

const today = () => new Date().toISOString().slice(0, 10)
function bumpStreak(s: AppState): AppState {
  const t = today()
  if (s.streak.last === t) return s
  const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10)
  return { ...s, streak: { last: t, count: s.streak.last === y ? s.streak.count + 1 : 1 } }
}

export const actions = {
  finishOnboarding(puzzleId: string, goalId: string) {
    setState((s) => ({ ...s, onboarded: true, plan: { puzzleId, goalId }, timerPuzzle: puzzleId }))
  },
  setPlan(puzzleId: string, goalId: string) {
    setState((s) => ({ ...s, plan: { puzzleId, goalId }, timerPuzzle: puzzleId }))
  },
  toggleLearned(puzzleId: string, stepId: string) {
    const k = `${puzzleId}:${stepId}`
    setState((s) => {
      const learned = { ...s.learned }
      if (learned[k]) delete learned[k]
      else learned[k] = Date.now()
      return bumpStreak({ ...s, learned })
    })
  },
  addSolve(puzzleId: string, solve: Solve) {
    setState((s) => bumpStreak({ ...s, solves: { ...s.solves, [puzzleId]: [...(s.solves[puzzleId] || []), solve].slice(-1000) } }))
  },
  updateSolve(puzzleId: string, id: string, p: 0 | 2 | -1) {
    setState((s) => ({ ...s, solves: { ...s.solves, [puzzleId]: (s.solves[puzzleId] || []).map((x) => (x.id === id ? { ...x, p } : x)) } }))
  },
  deleteSolve(puzzleId: string, id: string) {
    setState((s) => ({ ...s, solves: { ...s.solves, [puzzleId]: (s.solves[puzzleId] || []).filter((x) => x.id !== id) } }))
  },
  clearSession(puzzleId: string) {
    setState((s) => ({ ...s, solves: { ...s.solves, [puzzleId]: [] } }))
  },
  setTimerPuzzle(id: string) { setState((s) => ({ ...s, timerPuzzle: id })) },
  setSetting<K extends keyof Settings>(k: K, v: Settings[K]) {
    setState((s) => ({ ...s, settings: { ...s.settings, [k]: v } }))
  },
  reset() { setState(() => ({ ...initial })) },
}

export const isLearned = (s: AppState, p: string, step: string) => !!s.learned[`${p}:${step}`]

export function haptic(kind: 'tap' | 'success' | 'warn' = 'tap') {
  if (!state.settings.haptics || typeof navigator === 'undefined' || !navigator.vibrate) return
  navigator.vibrate(kind === 'tap' ? 8 : kind === 'success' ? [12, 40, 18] : [30, 30, 30])
}
