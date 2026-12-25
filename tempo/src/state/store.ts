// Estado único de la app. Se guarda en localStorage al momento y se copia a IndexedDB (con copias diarias) para poder recuperarlo.
import { useEffect, useState } from 'preact/hooks'

export interface Settings {
  theme: 'claro' | 'oscuro' | 'auto'; pieces: 'tempo' | 'madera' | 'clasico' | 'icono'; board: string; accent: string
  sound: boolean; haptic: boolean; voice: boolean; notation: 'palabras' | 'notacion' | 'ambas'; coach: 'flechas' | 'preguntas'
  autoQueen: boolean; reduce: boolean; coords: boolean
}
export interface GameRec {
  id: string; at: number; rival: string; relo: number; color: 0 | 1; mode: 'coach' | 'rated' | 'dos' | 'amigo' | 'pos'; moves: string[]; fen?: string
  res: 1 | 0 | .5; why: string; clock?: number; elo?: number; delta?: number; review?: { acc: [number, number]; keys: { ply: number; theme: string; loss: number }[] }
}
export interface Live { rival: string; color: 0 | 1; mode: GameRec['mode']; moves: string[]; fen?: string; time?: { w: number; b: number; inc: number; base: number }; at: number; helps: number; goal?: string; key?: string; need?: number }
export interface Srs { id: string; due: number; step: number }
export interface SavedPos { id: string; fen: string; goal: string; name: string; at: number; sol?: string[]; solved?: boolean }
export interface State {
  v: 1; made: number; intro: boolean; elo: number; peak: number; eloLog: [number, number][]; games: number; pz: number; pzN: number; rush: number
  settings: Settings; live: Live | null; beaten: Record<string, number>
  themes: Record<string, [number, number]> // tema → [aciertos ponderados, intentos ponderados]; los recientes pesan más
  weak: Record<string, number>             // fallos en partidas reales, por tema
  srs: Srs[]; seen: string[]; done: Record<string, number>; days: Record<string, number>; shield: number; streak: number; best: number; lastDay: string
  daily: Record<string, 'ok' | 'ko'>; ach: Record<string, number>; saved: SavedPos[]; friends: { code: string; at: number; me: 0 | 1 }[]; week: string; tips: Record<string, number>
  dq?: { d: string; ref: string }; plan?: { d: string; n: number }; level?: number; placed?: boolean; played?: string
}
export const defaults = (): State => ({
  v: 1, made: Date.now(), intro: false, elo: 800, peak: 800, eloLog: [], games: 0, pz: 900, pzN: 0, rush: 0,
  settings: { theme: 'claro', pieces: 'tempo', board: 'niebla', accent: 'tinta', sound: true, haptic: true, voice: false, notation: 'palabras', coach: 'flechas', autoQueen: false, reduce: false, coords: true },
  live: null, beaten: {}, themes: {}, weak: {}, srs: [], seen: [], done: {}, days: {}, shield: 1, streak: 0, best: 0, lastDay: '', daily: {}, ach: {}, saved: [], friends: [], week: '', tips: {},
})
const KEY = 'tempo1'
let mem = false
export function valid(o: unknown): o is State { const s = o as State; return !!s && s.v === 1 && typeof s.elo === 'number' && Array.isArray(s.srs) && !!s.settings && typeof s.days === 'object' }
function merge(o: State): State { const d = defaults(); return { ...d, ...o, settings: { ...d.settings, ...o.settings } } }
function read(): State | null { try { const t = localStorage.getItem(KEY); if (!t) return null; const o = JSON.parse(t); return valid(o) ? merge(o) : null } catch { return null } }
export let damaged = false
try { damaged = !!localStorage.getItem(KEY) && !read() } catch { mem = true }
export let S: State = read() ?? defaults()

const subs = new Set<() => void>()
let timer = 0
const flush = () => { timer = 0; if (mem) return; try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { /* sin espacio: queda la copia de IndexedDB */ } if (!late) late = window.setTimeout(copy, 4000) }
let late = 0 // la copia de seguridad va con calma: como mucho una cada cuatro segundos
const copy = () => { clearTimeout(late); late = 0; void import('./backup.ts').then(m => m.mirror(S)) }
export function set(f: (s: State) => void) { f(S); S = { ...S }; subs.forEach(x => x()); if (!timer) timer = window.setTimeout(flush, 250) }
export function replace(o: State) { S = merge(o); subs.forEach(x => x()); flush() }
addEventListener('visibilitychange', () => { if (document.hidden && late) copy() })
addEventListener('pagehide', () => { if (timer) { clearTimeout(timer); timer = 0; if (!mem) try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { /* nada */ } } })
export function useS(): State { const [, r] = useState(0); useEffect(() => { const f = () => r(n => n + 1); subs.add(f); return () => { subs.delete(f) } }, []); return S }
export const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const addDays = (k: string, n: number) => { const [y, m, d] = k.split('-').map(Number); return dayKey(new Date(y, m - 1, d + n, 12)) }
export const dayNumber = (k = dayKey()) => { const [y, m, d] = k.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5) }
