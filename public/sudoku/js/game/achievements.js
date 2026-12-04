// Achievement catalogue. Each has a progress function (0..goal) evaluated
// against the profile plus the context of the last finished game.

import { WORLD_ORDER, DAILY_POOL } from '../core/variants.js';
import { totalStars, worldCompleted, playerLevel } from './store.js';

const solvedVariants = (s) => Object.keys(s.stats.byVariant).filter((k) => s.stats.byVariant[k] > 0).length;
const worldsDone = () => WORLD_ORDER.filter((w) => worldCompleted(w) >= 9).length;

import { ALL_LESSONS } from '../academy/lessons.js';

const lessonsDone = (s) => Object.keys(s.academy || {}).length;

export const ACHIEVEMENTS = [
  { id: 'student', name: 'Alumno aplicado', desc: 'Completa tu primera lección de la Academia.', icon: 'cap', goal: 1, reward: 30, p: lessonsDone },
  { id: 'scholar', name: 'Erudito', desc: 'Completa 12 lecciones de la Academia.', icon: 'cap', goal: 12, reward: 150, p: lessonsDone },
  { id: 'graduate', name: 'Cinturón negro', desc: 'Completa toda la Academia.', icon: 'cap', goal: ALL_LESSONS.length, reward: 500, p: lessonsDone },
  { id: 'first', name: 'Primer paso', desc: 'Resuelve tu primer sudoku.', icon: 'check', goal: 1, reward: 25, p: (s) => s.stats.solved },
  { id: 'solve10', name: 'Calentando', desc: 'Resuelve 10 sudokus.', icon: 'target', goal: 10, reward: 60, p: (s) => s.stats.solved },
  { id: 'solve50', name: 'Adicto a la cuadrícula', desc: 'Resuelve 50 sudokus.', icon: 'target', goal: 50, reward: 200, p: (s) => s.stats.solved },
  { id: 'solve150', name: 'Máquina lógica', desc: 'Resuelve 150 sudokus.', icon: 'target', goal: 150, reward: 500, p: (s) => s.stats.solved },
  { id: 'perfect1', name: 'Perfeccionista', desc: 'Consigue 3 estrellas en un nivel.', icon: 'star', goal: 1, reward: 40, p: (s) => s.stats.perfect },
  { id: 'perfect25', name: 'Brillo absoluto', desc: 'Consigue 3 estrellas 25 veces.', icon: 'star', goal: 25, reward: 250, p: (s) => s.stats.perfect },
  { id: 'stars50', name: 'Constelación', desc: 'Reúne 50 estrellas en el mapa.', icon: 'star', goal: 50, reward: 150, p: () => totalStars() },
  { id: 'stars200', name: 'Galaxia', desc: 'Reúne 200 estrellas en el mapa.', icon: 'star', goal: 200, reward: 600, p: () => totalStars() },
  { id: 'world1', name: 'Caja completa', desc: 'Completa los 9 niveles de un mundo.', icon: 'map', goal: 1, reward: 100, p: () => worldsDone() },
  { id: 'boardI', name: 'Tablero resuelto', desc: 'Completa los 9 mundos del Tablero I.', icon: 'map', goal: 9, reward: 800, p: () => worldsDone() },
  { id: 'allworlds', name: 'Odisea completa', desc: 'Completa los 18 mundos.', icon: 'crown', goal: 18, reward: 2500, p: () => worldsDone() },
  { id: 'boss1', name: 'Matajefes', desc: 'Derrota a un nivel jefe.', icon: 'crown', goal: 1, reward: 80, p: (s) => s.stats.bossWins },
  { id: 'boss9', name: 'Rey de reyes', desc: 'Derrota a 9 niveles jefe.', icon: 'crown', goal: 9, reward: 600, p: (s) => s.stats.bossWins },
  { id: 'explorer', name: 'Explorador', desc: 'Resuelve 5 variantes distintas.', icon: 'dice', goal: 5, reward: 120, p: (s) => solvedVariants(s) },
  { id: 'collector', name: 'Políglota del sudoku', desc: 'Resuelve las 14 variantes del reto diario.', icon: 'dice', goal: DAILY_POOL.length, reward: 700, p: (s) => DAILY_POOL.filter((v) => s.stats.byVariant[v] > 0).length },
  { id: 'streak3', name: 'En racha', desc: 'Mantén una racha diaria de 3 días.', icon: 'flame', goal: 3, reward: 60, p: (s) => s.bestStreak },
  { id: 'streak7', name: 'Semana de fuego', desc: 'Racha diaria de 7 días.', icon: 'flame', goal: 7, reward: 200, p: (s) => s.bestStreak },
  { id: 'streak30', name: 'Inquebrantable', desc: 'Racha diaria de 30 días.', icon: 'flame', goal: 30, reward: 1000, p: (s) => s.bestStreak },
  { id: 'combo5', name: 'Combo letal', desc: 'Alcanza un multiplicador x5.', icon: 'bolt', goal: 5, reward: 100, p: (s) => s.stats.maxCombo },
  { id: 'flawless5', name: 'Mano firme', desc: 'Resuelve 5 sudokus seguidos sin errores.', icon: 'heart', goal: 5, reward: 150, p: (s) => s.stats.bestFlawlessRun },
  { id: 'speed', name: 'Velocista', desc: 'Resuelve un 9×9 en menos de 4 minutos.', icon: 'clock', goal: 1, reward: 150, p: (s, ctx) => (s.achievements.speed ? 1 : ctx && ctx.size === 9 && ctx.time < 240 ? 1 : 0) },
  { id: 'nohints', name: 'Sin ayuda', desc: 'Resuelve un nivel Experto sin pistas ni errores.', icon: 'bulb', goal: 1, reward: 200, p: (s, ctx) => (s.achievements.nohints ? 1 : ctx && ctx.difficulty === 3 && !ctx.hints && !ctx.mistakes ? 1 : 0) },
  { id: 'night', name: 'Búho nocturno', desc: 'Resuelve un sudoku entre la 1 y las 5 de la mañana.', icon: 'clock', goal: 1, reward: 50, p: (s, ctx) => (s.achievements.night ? 1 : ctx && new Date().getHours() >= 1 && new Date().getHours() < 5 ? 1 : 0) },
  { id: 'killerboss', name: 'Asesino de jaulas', desc: 'Derrota al jefe del mundo Killer.', icon: 'crown', goal: 1, reward: 250, p: (s) => (s.progress.killer?.[8] ? 1 : 0) },
  { id: 'level10', name: 'Veterano', desc: 'Alcanza el nivel de jugador 10.', icon: 'user', goal: 10, reward: 300, p: () => playerLevel().lvl },
  { id: 'rich', name: 'Tesorero', desc: 'Ten 1.000 monedas a la vez.', icon: 'coin', goal: 1000, reward: 100, p: (s) => s.coins },
  { id: 'stylist', name: 'Estilista', desc: 'Compra un tema visual.', icon: 'palette', goal: 1, reward: 50, p: (s) => s.themesOwned.length - 1 },
];

// Returns list of newly unlocked achievements (and marks them).
export function checkAchievements(s, ctx) {
  const out = [];
  for (const a of ACHIEVEMENTS) {
    if (s.achievements[a.id]) continue;
    if (a.p(s, ctx) >= a.goal) { s.achievements[a.id] = Date.now(); s.coins += a.reward; out.push(a); }
  }
  return out;
}
