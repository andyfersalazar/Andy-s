// Persistent player profile: progress, economy, stats, settings.

import { WORLD_ORDER } from '../core/variants.js';
import { starsRequired } from './levels.js';

const KEY = 'sudoku-odisea:v1';

const DEFAULT = () => ({
  v: 1,
  created: Date.now(),
  coins: 150,
  hints: 3,
  xp: 0,
  progress: {}, // world -> idx -> {stars, time, score}
  daily: {}, // dateKey -> {stars, time, score}
  streak: 0,
  bestStreak: 0,
  lastDaily: null,
  streakRewards: {},
  stats: {
    solved: 0, perfect: 0, mistakes: 0, hintsUsed: 0, timePlayed: 0, maxCombo: 0,
    flawlessRun: 0, bestFlawlessRun: 0, byVariant: {}, bestTimes: {}, bossWins: 0, totalScore: 0,
  },
  achievements: {},
  settings: { sound: true, haptics: true, highlight: true, autoClean: true, hideDone: true, timer: true, relax: false, theme: 'noche' },
  themesOwned: ['noche'],
  seenRules: {},
  academy: {}, // lessonId -> completion timestamp
  tutorialDone: false,
  current: null,
});

let state = load();
const listeners = new Set();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      const d = DEFAULT();
      return { ...d, ...s, stats: { ...d.stats, ...s.stats }, settings: { ...d.settings, ...s.settings } };
    }
  } catch (e) { /* storage unavailable */ }
  return DEFAULT();
}

let saveTimer = null;
export function save(immediate = false) {
  clearTimeout(saveTimer);
  const doSave = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } };
  if (immediate) doSave(); else saveTimer = setTimeout(doSave, 250);
}

export const store = {
  get s() { return state; },
  update(fn) { fn(state); save(); listeners.forEach((l) => l(state)); },
  on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  reset() { state = DEFAULT(); save(true); listeners.forEach((l) => l(state)); },
};

// ---- derived helpers ----
export function levelRecord(world, idx) { return state.progress[world]?.[idx] || null; }

export function worldStars(world) {
  const p = state.progress[world] || {};
  return Object.values(p).reduce((s, r) => s + (r.stars || 0), 0);
}
export function worldCompleted(world) {
  const p = state.progress[world] || {};
  return Object.keys(p).length;
}
export function totalStars() {
  return WORLD_ORDER.reduce((s, w) => s + worldStars(w), 0);
}
export function unlockAll() { return /[?&]unlock=1/.test(location.search); }
export function worldUnlocked(world) {
  return unlockAll() || totalStars() >= starsRequired(world);
}
export function levelUnlocked(world, idx) {
  if (!worldUnlocked(world)) return false;
  if (unlockAll() || idx === 0) return true;
  return !!levelRecord(world, idx - 1);
}
export function nextLevelIdx(world) {
  for (let i = 0; i < 9; i++) if (!levelRecord(world, i)) return i;
  return -1;
}

// ---- player level ----
export function xpForLevel(lvl) { return Math.round(120 * Math.pow(lvl, 1.55)); }
export function playerLevel(xp = state.xp) {
  let lvl = 1;
  while (xp >= xpForLevel(lvl)) { xp -= xpForLevel(lvl); lvl++; }
  return { lvl, into: xp, need: xpForLevel(lvl) };
}
const TITLES = [
  [1, 'Novato'], [3, 'Aprendiz'], [6, 'Calculista'], [10, 'Estratega'], [15, 'Analista'],
  [20, 'Maestro'], [28, 'Gran Maestro'], [36, 'Leyenda'], [50, 'Oráculo'],
];
export function playerTitle(lvl = playerLevel().lvl) {
  let t = TITLES[0][1];
  for (const [l, name] of TITLES) if (lvl >= l) t = name;
  return t;
}

// ---- themes ----
export const THEMES = [
  { id: 'noche', name: 'Noche', price: 0, sw: ['#0f1530', '#5b8cff', '#ffc83d'] },
  { id: 'papel', name: 'Papel', price: 250, sw: ['#f4efe4', '#2b4a8b', '#d9480f'] },
  { id: 'oceano', name: 'Océano', price: 400, sw: ['#062a33', '#2dd4bf', '#ffd166'] },
  { id: 'bosque', name: 'Bosque', price: 400, sw: ['#0f2417', '#7bd389', '#f4d35e'] },
  { id: 'neon', name: 'Neón', price: 700, sw: ['#07040f', '#ff2bd6', '#2bf3ff'] },
  { id: 'atardecer', name: 'Atardecer', price: 900, sw: ['#2a0f2e', '#ff8a5b', '#ffd36e'] },
];
