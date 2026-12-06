import { useSyncExternalStore } from 'react'
import { ALL_CHALLENGES, REGIONS } from '../data/challenges'
import { CHAPTERS } from '../data/story'
import { BOTS } from '../data/bots'
import { setHapticsEnabled, setSoundEnabled } from '../lib/sound'

// ---------------------------------------------------------------------------
// Model
// ---------------------------------------------------------------------------

export type BoardTheme = 'esmeralda' | 'nogal' | 'oceano' | 'grafito' | 'coral'

export interface Settings {
  sound: boolean
  haptics: boolean
  board: BoardTheme
  coords: boolean
  legal: boolean
  evalBar: boolean
}

export interface Mission { id: MissionId; progress: number; claimed: boolean }
type MissionId = 'win' | 'play' | 'puzzles' | 'stars' | 'checks' | 'captures' | 'story' | 'daily'

export interface Profile {
  v: 2
  name: string
  onboarded: boolean
  avatarHue: number
  elo: number
  peakElo: number
  eloHistory: number[]
  xp: number
  gems: number
  streak: { count: number; last: string; best: number }
  stars: Record<string, number>
  story: Record<string, boolean>
  botsBeaten: Record<string, boolean>
  stats: { games: number; wins: number; losses: number; draws: number; puzzles: number; promotions: number; checks: number; captures: number; fastestWin: number; upsets: number }
  achievements: Record<string, number>
  missions: { date: string; items: Mission[] }
  daily: string
  settings: Settings
}

const KEY = 'gambito.profile.v2'

export const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const yesterday = () => {
  const d = new Date(); d.setDate(d.getDate() - 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function fresh(): Profile {
  return {
    v: 2, name: '', onboarded: false, avatarHue: 145,
    elo: 600, peakElo: 600, eloHistory: [600], xp: 0, gems: 25,
    streak: { count: 0, last: '', best: 0 },
    stars: {}, story: {}, botsBeaten: {},
    stats: { games: 0, wins: 0, losses: 0, draws: 0, puzzles: 0, promotions: 0, checks: 0, captures: 0, fastestWin: 0, upsets: 0 },
    achievements: {},
    missions: { date: '', items: [] },
    daily: '',
    settings: { sound: true, haptics: true, board: 'esmeralda', coords: true, legal: true, evalBar: false },
  }
}

function load(): Profile {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const p = JSON.parse(raw) as Profile
      const f = fresh()
      return { ...f, ...p, stats: { ...f.stats, ...p.stats }, settings: { ...f.settings, ...p.settings }, streak: { ...f.streak, ...p.streak } }
    }
  } catch { /* storage unavailable: play without persistence */ }
  return fresh()
}

// ---------------------------------------------------------------------------
// Missions & achievements
// ---------------------------------------------------------------------------

export const MISSIONS: Record<MissionId, { label: string; target: number; gems: number; xp: number }> = {
  win: { label: 'Gana una partida', target: 1, gems: 15, xp: 40 },
  play: { label: 'Juega 2 partidas', target: 2, gems: 10, xp: 30 },
  puzzles: { label: 'Supera 3 retos', target: 3, gems: 12, xp: 35 },
  stars: { label: 'Consigue 6 estrellas', target: 6, gems: 12, xp: 35 },
  checks: { label: 'Da 5 jaques', target: 5, gems: 8, xp: 25 },
  captures: { label: 'Captura 12 piezas', target: 12, gems: 8, xp: 25 },
  story: { label: 'Completa un capítulo de historia', target: 1, gems: 15, xp: 40 },
  daily: { label: 'Resuelve el reto del día', target: 1, gems: 10, xp: 30 },
}

function hashStr(s: string) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }

function rollMissions(date: string): Mission[] {
  const pool: MissionId[] = ['win', 'play', 'puzzles', 'stars', 'checks', 'captures', 'story']
  let h = hashStr(date)
  const picked: MissionId[] = ['daily']
  while (picked.length < 3) {
    const id = pool[h % pool.length]
    h = Math.imul(h ^ (h >>> 13), 2654435761) >>> 0
    if (!picked.includes(id)) picked.push(id)
  }
  return picked.map(id => ({ id, progress: 0, claimed: false }))
}

export interface Achievement { id: string; name: string; desc: string; icon: string; test: (p: Profile) => boolean }

const totalStars = (p: Profile) => Object.values(p.stars).reduce((a, b) => a + b, 0)

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_win', name: 'Primera victoria', desc: 'Gana tu primera partida.', icon: 'swords', test: p => p.stats.wins >= 1 },
  { id: 'wins10', name: 'Veterano', desc: 'Gana 10 partidas.', icon: 'shield', test: p => p.stats.wins >= 10 },
  { id: 'wins50', name: 'Conquistador', desc: 'Gana 50 partidas.', icon: 'castle', test: p => p.stats.wins >= 50 },
  { id: 'puzzles10', name: 'Solucionador', desc: 'Supera 10 retos.', icon: 'puzzle', test: p => p.stats.puzzles >= 10 },
  { id: 'stars30', name: 'Constelación', desc: 'Reúne 30 estrellas.', icon: 'sparkles', test: p => totalStars(p) >= 30 },
  { id: 'stars_all', name: 'Firmamento', desc: 'Consigue todas las estrellas del mapa.', icon: 'star', test: p => ALL_CHALLENGES.every(c => (p.stars[c.id] ?? 0) >= 3) },
  { id: 'streak3', name: 'En racha', desc: 'Juega 3 días seguidos.', icon: 'flame', test: p => p.streak.best >= 3 },
  { id: 'streak7', name: 'Imparable', desc: 'Juega 7 días seguidos.', icon: 'zap', test: p => p.streak.best >= 7 },
  { id: 'story3', name: 'Cronista', desc: 'Completa 3 capítulos de historia.', icon: 'scroll', test: p => Object.keys(p.story).length >= 3 },
  { id: 'story_all', name: 'Historiador', desc: 'Completa toda la crónica.', icon: 'book', test: p => CHAPTERS.every(c => p.story[c.id]) },
  { id: 'elo1000', name: 'Cuatro cifras', desc: 'Alcanza 1000 de ELO.', icon: 'trending', test: p => p.peakElo >= 1000 },
  { id: 'elo1500', name: 'Experto', desc: 'Alcanza 1500 de ELO.', icon: 'medal', test: p => p.peakElo >= 1500 },
  { id: 'elo2000', name: 'Maestro', desc: 'Alcanza 2000 de ELO.', icon: 'crown', test: p => p.peakElo >= 2000 },
  { id: 'promo', name: 'Coronación', desc: 'Corona un peón en una partida.', icon: 'gem', test: p => p.stats.promotions >= 1 },
  { id: 'upset', name: 'David y Goliat', desc: 'Vence a un rival con 300 puntos más que tú.', icon: 'target', test: p => p.stats.upsets >= 1 },
  { id: 'blitz', name: 'Relámpago', desc: 'Gana una partida en menos de 25 jugadas.', icon: 'timer', test: p => p.stats.fastestWin > 0 && p.stats.fastestWin <= 49 },
  { id: 'omega', name: 'La cima', desc: 'Derrota a Omega.', icon: 'mountain', test: p => !!p.botsBeaten.omega },
]

// ---------------------------------------------------------------------------
// Levels
// ---------------------------------------------------------------------------

export const levelThreshold = (lvl: number) => 50 * lvl * (lvl - 1)
export function levelInfo(xp: number) {
  let lvl = 1
  while (xp >= levelThreshold(lvl + 1)) lvl++
  const lo = levelThreshold(lvl), hi = levelThreshold(lvl + 1)
  return { level: lvl, into: xp - lo, span: hi - lo, pct: (xp - lo) / (hi - lo) }
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

let state: Profile = load()
const listeners = new Set<() => void>()

function persist() { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* ignore */ } }
function emit() { persist(); for (const l of listeners) l() }

function applySettings() { setSoundEnabled(state.settings.sound); setHapticsEnabled(state.settings.haptics) }
applySettings()

export function getProfile() { return state }
export function useProfile(): Profile {
  return useSyncExternalStore(cb => { listeners.add(cb); return () => listeners.delete(cb) }, () => state)
}

// Notifications the UI animates (toasts, level-up, achievements)
export type Notice =
  | { kind: 'achievement'; a: Achievement }
  | { kind: 'level'; level: number }
  | { kind: 'mission'; label: string }
  | { kind: 'info'; text: string; icon?: string }
type NoticeListener = (n: Notice) => void
const noticeListeners = new Set<NoticeListener>()
export function onNotice(l: NoticeListener) { noticeListeners.add(l); return () => { noticeListeners.delete(l) } }
export function notify(n: Notice) { for (const l of noticeListeners) l(n) }

function update(fn: (p: Profile) => Profile, silent = false) {
  const before = state
  let next = fn(structuredClone(state))
  next = ensureMissions(next)
  // achievements
  const unlocked: Achievement[] = []
  for (const a of ACHIEVEMENTS) if (!next.achievements[a.id] && a.test(next)) { next.achievements[a.id] = Date.now(); unlocked.push(a) }
  state = next
  emit()
  if (silent) return
  const l0 = levelInfo(before.xp).level, l1 = levelInfo(next.xp).level
  if (l1 > l0) notify({ kind: 'level', level: l1 })
  for (const a of unlocked) notify({ kind: 'achievement', a })
  for (const m of next.missions.items) {
    const prev = before.missions.items.find(x => x.id === m.id)
    const t = MISSIONS[m.id].target
    if (prev && before.missions.date === next.missions.date && prev.progress < t && m.progress >= t) notify({ kind: 'mission', label: MISSIONS[m.id].label })
  }
}

function ensureMissions(p: Profile): Profile {
  const d = today()
  if (p.missions.date !== d) p.missions = { date: d, items: rollMissions(d) }
  return p
}

function touchStreak(p: Profile) {
  const d = today()
  if (p.streak.last === d) return
  p.streak.count = p.streak.last === yesterday() ? p.streak.count + 1 : 1
  p.streak.last = d
  p.streak.best = Math.max(p.streak.best, p.streak.count)
}

function bumpMission(p: Profile, id: MissionId, by = 1) {
  const m = p.missions.items.find(x => x.id === id)
  if (m) m.progress = Math.min(MISSIONS[id].target, m.progress + by)
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

export const actions = {
  onboard(name: string, elo: number, hue: number) {
    update(p => ({ ...p, name: name.trim() || 'Jugador', elo, peakElo: elo, eloHistory: [elo], avatarHue: hue, onboarded: true }), true)
  },
  setSettings(s: Partial<Settings>) {
    update(p => ({ ...p, settings: { ...p.settings, ...s } }), true)
    applySettings()
  },
  setAvatar(hue: number) { update(p => ({ ...p, avatarHue: hue }), true) },
  rename(name: string) { update(p => ({ ...p, name: name.trim() || p.name }), true) },
  spendGems(n: number): boolean {
    if (state.gems < n) return false
    update(p => ({ ...p, gems: p.gems - n }), true)
    return true
  },
  addReward(xp: number, gems: number) { update(p => ({ ...p, xp: p.xp + xp, gems: p.gems + gems })) },
  claimMission(id: MissionId) {
    const m = state.missions.items.find(x => x.id === id)
    if (!m || m.claimed || m.progress < MISSIONS[id].target) return
    update(p => {
      const mm = p.missions.items.find(x => x.id === id)!
      mm.claimed = true
      p.gems += MISSIONS[id].gems
      p.xp += MISSIONS[id].xp
      return p
    })
  },
  /** A move by the player (any mode). */
  playerMove(info: { check?: boolean; capture?: boolean; promotion?: boolean; inGame?: boolean }) {
    if (!info.check && !info.capture && !(info.promotion && info.inGame)) return
    update(p => {
      if (info.check) { p.stats.checks++; bumpMission(p, 'checks') }
      if (info.capture) { p.stats.captures++; bumpMission(p, 'captures') }
      if (info.promotion && info.inGame) p.stats.promotions++
      return p
    })
  },
  /** Finished a rated game against a bot. Returns rating change + rewards. */
  gameOver(botId: string, result: 'win' | 'loss' | 'draw', plies: number, rated = true) {
    const bot = BOTS.find(b => b.id === botId)!
    const me = state.elo
    const exp = 1 / (1 + Math.pow(10, (bot.elo - me) / 400))
    const score = result === 'win' ? 1 : result === 'draw' ? 0.5 : 0
    const K = state.stats.games < 10 ? 40 : 24
    const delta = rated ? Math.round(K * (score - exp)) : 0
    const firstBeat = result === 'win' && !state.botsBeaten[botId]
    const xp = result === 'win' ? 60 + Math.round(Math.max(0, bot.elo - me) / 10) + (firstBeat ? 100 : 0) : result === 'draw' ? 30 : 15
    const gems = result === 'win' ? (firstBeat ? 25 : 8) : result === 'draw' ? 4 : 2
    update(p => {
      touchStreak(p)
      p.stats.games++
      bumpMission(p, 'play')
      if (result === 'win') {
        p.stats.wins++
        bumpMission(p, 'win')
        p.botsBeaten[botId] = true
        if (bot.elo - me >= 300) p.stats.upsets++
        if (!p.stats.fastestWin || plies < p.stats.fastestWin) p.stats.fastestWin = plies
      } else if (result === 'loss') p.stats.losses++
      else p.stats.draws++
      p.elo = Math.max(100, p.elo + delta)
      p.peakElo = Math.max(p.peakElo, p.elo)
      p.eloHistory = [...p.eloHistory, p.elo].slice(-40)
      p.xp += xp
      p.gems += gems
      return p
    })
    return { delta, xp, gems, firstBeat, before: me, after: state.elo }
  },
  /** Finished a challenge (map, story, or daily). */
  challengeDone(id: string, stars: number, opts: { story?: string; daily?: boolean } = {}) {
    const prev = state.stars[id] ?? 0
    const gained = Math.max(0, stars - prev)
    const firstTime = prev === 0
    const xp = 15 + gained * 15 + (opts.story && !state.story[opts.story] ? 100 : 0) + (opts.daily && state.daily !== today() ? 30 : 0)
    const gems = gained * 3 + (opts.story && !state.story[opts.story] ? 20 : 0)
    update(p => {
      touchStreak(p)
      p.stars[id] = Math.max(prev, stars)
      if (firstTime) { p.stats.puzzles++; bumpMission(p, 'puzzles') }
      bumpMission(p, 'stars', gained)
      if (opts.story && !p.story[opts.story]) { p.story[opts.story] = true; bumpMission(p, 'story') }
      if (opts.daily && p.daily !== today()) { p.daily = today(); bumpMission(p, 'daily') }
      p.xp += xp
      p.gems += gems
      return p
    })
    return { xp, gems, gained, firstTime }
  },
  reset() {
    try { localStorage.removeItem(KEY) } catch { /* ignore */ }
    state = fresh()
    emit()
  },
}

// Daily missions are rolled on load too
state = ensureMissions(state)

// ---------------------------------------------------------------------------
// Derived helpers
// ---------------------------------------------------------------------------

export const isChallengeUnlocked = (p: Profile, id: string) => {
  const flat = ALL_CHALLENGES
  const i = flat.findIndex(c => c.id === id)
  return i <= 0 || (p.stars[flat[i - 1].id] ?? 0) > 0
}
export const isChapterUnlocked = (p: Profile, idx: number) => idx === 0 || !!p.story[CHAPTERS[idx - 1].id]
export const isBotUnlocked = (p: Profile, idx: number) => idx === 0 || !!p.botsBeaten[BOTS[idx - 1].id] || BOTS[idx].elo <= p.elo + 150
/** Best next opponent: the strongest unlocked bot not far above the player. */
export const recommendedBot = (p: Profile) => {
  const open = BOTS.filter((_, i) => isBotUnlocked(p, i))
  return [...open].reverse().find(b => b.elo <= p.elo + 200 && !p.botsBeaten[b.id]) ?? open[open.length - 1]
}
export const regionStars = (p: Profile, regionId: string) => {
  const r = REGIONS.find(x => x.id === regionId)!
  return { got: r.challenges.reduce((a, c) => a + (p.stars[c.id] ?? 0), 0), max: r.challenges.length * 3 }
}
export { totalStars }

/** Streak as the user should see it right now (broken streaks show 0). */
export function liveStreak(p: Profile) {
  const t = today(), y = yesterday()
  if (p.streak.last === t) return { count: p.streak.count, end: 6, todayDone: true }
  if (p.streak.last === y) return { count: p.streak.count, end: 5, todayDone: false }
  return { count: 0, end: -1, todayDone: false }
}

/** Deterministic "challenge of the day" from the tactic & mate pool. */
export function dailyChallenge() {
  const pool = ALL_CHALLENGES.filter(c => c.goal.type === 'mate' || c.goal.type === 'tactic')
  return pool[hashStr(today()) % pool.length]
}
