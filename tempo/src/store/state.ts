/** Todo el progreso del jugador. Vive en este dispositivo (localStorage + copia en IndexedDB). */
import { signal } from '@preact/signals';
import type { Theme } from '../coach/motifs';
import { addDays, dayDiff, dayKey } from './days';

/** Relación aproximada entre la dificultad de un ejercicio en Lichess y el Elo de quien lo resuelve jugando (algo más bajo). */
export const PUZZLE_TO_ELO = 0.85;
export interface DayLog { games: number; wins: number; puzzles: number; solved: number; lessons: number; ms: number; elo?: number }
export interface Settings {
  theme: 'claro' | 'oscuro' | 'auto'; accent: string; board: string; pieces: 'tempo' | 'linea' | 'bloque' | 'clasico';
  sound: boolean; haptics: boolean; voice: boolean; notation: boolean; coach: 'flechas' | 'preguntas'; coords: boolean; autoQueen: boolean;
}
export interface SavedGame {
  start: string; moves: number[]; mode: 'rival' | 'local' | 'final' | 'posicion'; rival?: string; mind?: number; color: 0 | 1; coach: boolean;
  clock: { base: number; inc: number } | null; left?: [number, number]; at: number; rivalElo?: number; endId?: string; rule?: 'gana' | 'corona' | 'tablas';
}
export interface CustomPos { id: string; fen: string; goal: string; name: string; at: number; best?: string; solved?: boolean }
export interface FriendGame { id: string; moves: number[]; me: 0 | 1; name: string; at: number; done?: string }
export interface SrsCard { box: number; due: string; miss: number }

export interface State {
  v: 1;
  created: string;
  intro: boolean;
  elo: number; eloGames: number; peak: number; eloLog: [string, number][];
  pElo: number; pCount: number;
  settings: Settings;
  current: SavedGame | null;
  streak: { count: number; best: number; last: string; shields: number; used: string[] };
  days: Record<string, DayLog>;
  weak: Partial<Record<Theme, { miss: number; ok: number }>>;
  srs: Record<string, SrsCard>;
  path: Record<string, string>;
  rivals: Record<string, [number, number, number]>;
  badges: Record<string, string>;
  daily: { day: string; done: boolean; ok: boolean };
  openings: Record<string, number>;
  masters: Record<string, number>;
  custom: CustomPos[];
  friends: FriendGame[];
  seenP: string[];
  rush: number;
  lastErrors: Theme[];
  plan: { day: string; done: string[] };
  backupAt?: string;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'claro', accent: 'petroleo', board: 'pizarra', pieces: 'tempo', sound: true, haptics: true, voice: false, notation: false, coach: 'flechas', coords: true, autoQueen: false,
};
export const fresh = (): State => ({
  v: 1, created: dayKey(), intro: false, elo: 600, eloGames: 0, peak: 600, eloLog: [], pElo: 700, pCount: 0, settings: { ...DEFAULT_SETTINGS }, current: null,
  streak: { count: 0, best: 0, last: '', shields: 1, used: [] }, days: {}, weak: {}, srs: {}, path: {}, rivals: {}, badges: {}, daily: { day: '', done: false, ok: false },
  openings: {}, masters: {}, custom: [], friends: [], seenP: [], rush: 0, lastErrors: [], plan: { day: '', done: [] },
});

export const KEY = 'tempo:v1';

/** Completa campos que falten para que copias antiguas sigan sirviendo. */
export function hydrate(raw: unknown): State | null {
  if (!raw || typeof raw !== 'object' || (raw as State).v !== 1) return null;
  const f = fresh(), r = raw as State, n = (v: unknown, d: number) => (typeof v === 'number' && isFinite(v) ? v : d);
  return {
    ...f, ...r, settings: { ...f.settings, ...r.settings }, streak: { ...f.streak, ...r.streak }, daily: { ...f.daily, ...r.daily },
    elo: n(r.elo, f.elo), pElo: n(r.pElo, f.pElo), peak: n(r.peak, f.peak),
  };
}

function read(): State {
  try { const s = hydrate(JSON.parse(localStorage.getItem(KEY) ?? 'null')); if (s) return s; } catch { /* sin almacenamiento */ }
  return fresh();
}

export const state = signal<State>(read());
export const recovered = signal(false);
let timer = 0, dirtySnapshot = false;

export function save(now = false): void {
  clearTimeout(timer);
  const w = () => {
    try { localStorage.setItem(KEY, JSON.stringify(state.value)); } catch { /* lleno o bloqueado */ }
    dirtySnapshot = true;
  };
  if (now) w(); else timer = window.setTimeout(w, 60);
}

/** Cambia el estado y lo guarda. */
export function update(fn: (s: State) => void): void {
  const s = { ...state.value };
  fn(s);
  state.value = s;
  save();
}
export const setting = <K extends keyof Settings>(k: K, v: Settings[K]): void => update(s => { s.settings = { ...s.settings, [k]: v }; });

export const today = (s = state.value): DayLog => s.days[dayKey()] ?? { games: 0, wins: 0, puzzles: 0, solved: 0, lessons: 0, ms: 0 };

/** Suma actividad de hoy y mantiene la racha (con protección para un día perdido). */
export function logDay(add: Partial<DayLog>): void {
  update(s => {
    const k = dayKey(), d = { ...today(s) };
    for (const [n, v] of Object.entries(add)) (d as any)[n] = ((d as any)[n] ?? 0) + (v as number);
    d.elo = s.elo;
    s.days = { ...s.days, [k]: d };
    s.streak = bumpStreak(s.streak, k);
  });
}

export function bumpStreak(st: State['streak'], k: string): State['streak'] {
  if (st.last === k) return st;
  const n = { ...st, used: [...st.used] };
  const gap = st.last ? dayDiff(st.last, k) : 0;
  if (!st.last) n.count = 1;
  else if (gap === 1) n.count++;
  else if (gap > 1 && gap - 1 <= n.shields) { for (let i = 1; i < gap; i++) n.used.push(addDays(st.last, i)); n.shields -= gap - 1; n.count++; }
  else n.count = 1;
  if (n.count > 0 && n.count % 7 === 0) n.shields = Math.min(2, n.shields + 1);
  n.best = Math.max(n.best, n.count);
  n.last = k;
  return n;
}
/** Racha visible hoy: sigue viva si aún se puede salvar. */
export function liveStreak(st: State['streak'], k = dayKey()): { count: number; doneToday: boolean; protectedNow: boolean } {
  if (!st.last) return { count: 0, doneToday: false, protectedNow: false };
  const gap = dayDiff(st.last, k);
  if (gap <= 1) return { count: st.count, doneToday: gap === 0, protectedNow: false };
  if (gap - 1 <= st.shields) return { count: st.count, doneToday: false, protectedNow: true };
  return { count: 0, doneToday: false, protectedNow: false };
}

/** Actualiza el Elo con la fórmula clásica; las primeras partidas pesan más. */
export function newElo(elo: number, games: number, rival: number, score: number): number {
  const e = 1 / (1 + 10 ** ((rival - elo) / 400)), k = games < 10 ? 60 : games < 25 ? 36 : 22;
  return Math.max(100, Math.round(elo + k * (score - e)));
}

/** Marca un punto del plan de hoy como hecho. */
export const planDone = (id: string): void => update(s => { const k = dayKey(); s.plan = s.plan.day === k ? { day: k, done: [...new Set([...s.plan.done, id])] } : { day: k, done: [id] }; });
export const isPlanDone = (id: string, s = state.value): boolean => s.plan.day === dayKey() && s.plan.done.includes(id);
/** Completa un paso del camino. */
export const passStep = (id: string): void => update(s => { if (!s.path[id]) s.path = { ...s.path, [id]: dayKey() }; });

export function noteTheme(t: Theme, ok: boolean): void {
  update(s => {
    const c = s.weak[t] ?? { miss: 0, ok: 0 };
    s.weak = { ...s.weak, [t]: ok ? { ...c, ok: c.ok + 1 } : { ...c, miss: c.miss + 1 } };
    if (!ok) s.lastErrors = [t, ...s.lastErrors.filter(x => x !== t)].slice(0, 5);
  });
}
/** Temas que más se fallan, con los recientes por delante. */
export function weakThemes(s = state.value): Theme[] {
  return (Object.entries(s.weak) as [Theme, { miss: number; ok: number }][])
    .map(([t, v]) => ({ t, w: v.miss * 1.0 - v.ok * 0.45 + (s.lastErrors.includes(t) ? 1.5 - s.lastErrors.indexOf(t) * 0.25 : 0) }))
    .filter(x => x.w > 0.4).sort((a, b) => b.w - a.w).map(x => x.t);
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => save(true));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { save(true); if (dirtySnapshot) { dirtySnapshot = false; void import('./archive').then(a => a.snapshot(state.value)); } } });
  // Otra pestaña guardó: se adopta su versión para no pisarla.
  window.addEventListener('storage', e => { if (e.key === KEY && e.newValue) { try { const s = hydrate(JSON.parse(e.newValue)); if (s) state.value = s; } catch { /* ignora */ } } });
}
