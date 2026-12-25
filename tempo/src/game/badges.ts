/** Logros: celebran hábitos y aprendizaje, no tiempo de pantalla. */
import type { IconName } from '../ui/kit';
import { RIVALS } from '../rivals/rivals';
import { state, update, type State } from '../store/state';
import { dayKey } from '../store/days';

export interface Badge { id: string; name: string; how: string; icon: IconName; ok: (s: State) => boolean }
const wins = (s: State) => Object.values(s.rivals).reduce((a, r) => a + r[0], 0);
const solved = (s: State) => Object.values(s.days).reduce((a, d) => a + d.solved, 0);
export const BADGES: Badge[] = [
  { id: 'primera', name: 'Primera partida', how: 'Termina una partida', icon: 'chess', ok: s => Object.values(s.rivals).some(r => r[0] + r[1] + r[2] > 0) },
  { id: 'victoria', name: 'Primera victoria', how: 'Gana a un rival', icon: 'trophy', ok: s => wins(s) > 0 },
  { id: 'reto', name: 'Reto cumplido', how: 'Resuelve un reto diario', icon: 'sun', ok: s => s.daily.ok },
  { id: 'racha3', name: 'Tres días', how: 'Practica tres días seguidos', icon: 'flame', ok: s => s.streak.best >= 3 },
  { id: 'racha7', name: 'Una semana', how: 'Practica siete días seguidos', icon: 'calendar', ok: s => s.streak.best >= 7 },
  { id: 'racha30', name: 'Un mes', how: 'Practica treinta días seguidos', icon: 'award', ok: s => s.streak.best >= 30 },
  { id: 'cien', name: 'Cien aciertos', how: 'Resuelve cien ejercicios', icon: 'puzzle', ok: s => solved(s) >= 100 },
  { id: 'mil', name: 'Mil aciertos', how: 'Resuelve mil ejercicios', icon: 'star', ok: s => solved(s) >= 1000 },
  { id: 'rapido', name: 'Mente rápida', how: 'Suma 15 en contrarreloj', icon: 'bolt', ok: s => s.rush >= 15 },
  { id: 'lecciones', name: 'Buen alumno', how: 'Completa diez lecciones', icon: 'school', ok: s => Object.keys(s.path).filter(k => k.startsWith('leccion-')).length >= 10 },
  { id: 'aperturas', name: 'Repertorio', how: 'Aprende cinco aperturas', icon: 'book', ok: s => Object.keys(s.openings).length >= 5 },
  { id: 'maestra', name: 'Ojo de maestro', how: 'Acierta el 70 % en una partida maestra', icon: 'eye', ok: s => Object.values(s.masters).some(v => v >= 70) },
  { id: 'cinco', name: 'Cinco rivales', how: 'Vence a cinco rivales distintos', icon: 'users', ok: s => RIVALS.filter(r => s.rivals[r.id]?.[0]).length >= 5 },
  { id: 'todos', name: 'Todos vencidos', how: 'Vence a los diez rivales', icon: 'crown', ok: s => RIVALS.every(r => s.rivals[r.id]?.[0]) },
  { id: 'elo1000', name: 'Mil de Elo', how: 'Alcanza 1000 de Elo', icon: 'chart-line', ok: s => s.eloGames > 0 && s.peak >= 1000 },
];
/** Concede los logros nuevos y los devuelve para celebrarlos. */
export function grant(): Badge[] {
  const s = state.value, got = BADGES.filter(b => !s.badges[b.id] && b.ok(s));
  if (got.length) update(x => { x.badges = { ...x.badges, ...Object.fromEntries(got.map(b => [b.id, dayKey()])) }; });
  return got;
}
