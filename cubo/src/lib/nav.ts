import { useSyncExternalStore } from 'react'
import type { Alg } from '../data/types'

export type Tab = 'home' | 'explore' | 'timer' | 'progress'
export type Route =
  | { name: 'puzzle'; id: string }
  | { name: 'goal'; id: string; goal: string }
  | { name: 'method'; id: string; method: string }
  | { name: 'step'; id: string; method: string; step: string }
  | { name: 'notation'; focus?: string }
  | { name: 'settings' }

export interface PlayerReq { puzzleId: string; alg: Alg; list?: Alg[] }
interface NavState { tab: Tab; stacks: Record<Tab, Route[]>; dir: 1 | -1 | 0; player: PlayerReq | null }

let st: NavState = { tab: 'home', stacks: { home: [], explore: [], timer: [], progress: [] }, dir: 1, player: null }
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())
const set = (n: Partial<NavState>) => { st = { ...st, ...n }; emit() }

export function useNav() {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb) }, () => st)
}

let ignorePop = 0
export const nav = {
  push(r: Route) {
    const s = st.stacks[st.tab]
    set({ stacks: { ...st.stacks, [st.tab]: [...s, r] }, dir: 1 })
    history.pushState({ d: s.length + 1 }, '')
  },
  back() {
    if (st.player) { set({ player: null }); return true }
    const s = st.stacks[st.tab]
    if (!s.length) return false
    set({ stacks: { ...st.stacks, [st.tab]: s.slice(0, -1) }, dir: -1 })
    return true
  },
  /** UI back button: go through history so the browser stack stays in sync */
  goBack() {
    ignorePop++
    if (!nav.back()) ignorePop--
    else history.back()
  },
  tab(t: Tab) {
    if (t === st.tab) {
      if (st.stacks[t].length) set({ stacks: { ...st.stacks, [t]: [] }, dir: -1 })
      window.dispatchEvent(new CustomEvent('tab-reselect', { detail: t }))
      return
    }
    set({ tab: t, dir: 0 })
  },
  openTab(t: Tab, r?: Route) {
    set({ tab: t, stacks: { ...st.stacks, [t]: r ? [r] : [] }, dir: r ? 1 : 0 })
    if (r) history.pushState({ d: 1 }, '')
  },
  player(p: PlayerReq | null) {
    if (p && !st.player) history.pushState({ p: 1 }, '')
    if (!p && st.player) { ignorePop++; history.back() }
    set({ player: p })
  },
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    if (ignorePop > 0) { ignorePop--; return }
    nav.back()
  })
}
