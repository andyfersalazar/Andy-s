// Level design: every world is a 3×3 "box" of 9 levels with a hand-tuned
// difficulty curve (teach → practice → twist → boss). Worlds unlock with stars.

import { VARIANTS, WORLD_ORDER, DAILY_POOL } from '../core/variants.js';
import { makeRng } from '../core/rng.js';

// difficulty per level slot (index 0..8). Slot 8 is the boss.
const CURVE = [0, 0, 1, 1, 1, 2, 2, 2, 3];

export function levelConfig(worldId, idx) {
  const v = VARIANTS[worldId];
  let size = 9;
  if (worldId === 'classic') size = [4, 6, 6][idx] || 9;
  else if (v.small && idx === 0) size = 6;
  return {
    kind: 'level', world: worldId, idx, variant: worldId, size,
    difficulty: CURVE[idx], boss: idx === 8,
    seed: `lvl:${worldId}:${idx}:v1`,
  };
}

export function worldIndex(worldId) { return WORLD_ORDER.indexOf(worldId); }

export function starsRequired(worldId) {
  const w = worldIndex(worldId);
  return w * 6 + Math.floor((w * w) / 5);
}

// Meta digit revealed on the map when a level is completed.
// Each world box shows a valid permutation, together forming a sudoku.
const META = (() => {
  const base = [
    [5, 3, 4, 6, 7, 8, 9, 1, 2], [6, 7, 2, 1, 9, 5, 3, 4, 8], [1, 9, 8, 3, 4, 2, 5, 6, 7],
    [8, 5, 9, 7, 6, 1, 4, 2, 3], [4, 2, 6, 8, 5, 3, 7, 9, 1], [7, 1, 3, 9, 2, 4, 8, 5, 6],
    [9, 6, 1, 5, 3, 7, 2, 8, 4], [2, 8, 7, 4, 1, 9, 6, 3, 5], [3, 4, 5, 2, 8, 6, 1, 7, 9],
  ];
  return base;
})();
export function metaDigit(worldId, idx) {
  const w = worldIndex(worldId) % 9;
  const br = Math.floor(w / 3) * 3, bc = (w % 3) * 3;
  const r = br + Math.floor(idx / 3), c = bc + (idx % 3);
  const g = META[r][c];
  // second board uses a relabelled grid so digits differ
  return worldIndex(worldId) >= 9 ? ((g * 4) % 9) + 1 : g;
}

export function parTime(cfg) {
  const base = { 4: [60, 75, 90, 120], 6: [150, 210, 270, 360], 9: [360, 540, 780, 1080] }[cfg.size] || [600, 600, 900, 1200];
  const f = VARIANTS[cfg.variant]?.features || {};
  const heavy = f.killer || f.sandwich || f.arrow || f.thermo || f.chaos ? 1.3 : 1;
  return Math.round(base[cfg.difficulty] * heavy / 15) * 15;
}

// ---- daily ----
export function dateKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function dailyConfig(key = dateKey()) {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const dayNum = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  const rng = makeRng('daily-order');
  const pool = rng.shuffle(DAILY_POOL.slice());
  const variant = pool[dayNum % pool.length];
  // Mon easy → Sun expert (NYT style)
  const wd = (date.getDay() + 6) % 7; // 0 = monday
  const difficulty = [0, 0, 1, 1, 2, 2, 3][wd];
  return { kind: 'daily', key, variant, size: 9, difficulty, seed: `daily:${key}`, boss: wd === 6 };
}

export function freeConfig(variant, difficulty, size) {
  const seed = `free:${variant}:${Date.now()}:${Math.random()}`;
  return { kind: 'free', variant, size, difficulty, seed, boss: false };
}
