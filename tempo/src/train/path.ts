/** El camino guiado y el siguiente paso de cada día. */
import type { Theme } from '../coach/motifs';
import { dayKey } from '../store/days';
import { isPlanDone, weakThemes, type State } from '../store/state';

export interface Step { id: string; title: string; to: string; kind: 'leccion' | 'tema' | 'final' | 'apertura' | 'maestra' | 'rival' }
export interface Stage { name: string; goal: string; elo: number; steps: Step[] }
const L = (id: string, title: string): Step => ({ id: 'leccion-' + id, title, to: 'leccion-' + id, kind: 'leccion' });
const T = (t: Theme, title: string): Step => ({ id: 'tema-' + t, title, to: 'ejercicios-tema-' + t, kind: 'tema' });
const F = (id: string, title: string): Step => ({ id: 'final-' + id, title, to: 'final-' + id, kind: 'final' });
const A = (id: string, title: string): Step => ({ id: 'apertura-' + id, title, to: 'apertura-' + id, kind: 'apertura' });
const M = (id: string, title: string): Step => ({ id: 'maestra-' + id, title, to: 'maestra-' + id, kind: 'maestra' });
const V = (id: string, name: string): Step => ({ id: 'rival-' + id, title: 'Vence a ' + name, to: 'rival-' + id, kind: 'rival' });

export const STAGES: Stage[] = [
  { name: 'Primeros pasos', goal: 'Mover todas las piezas', elo: 0, steps: [L('peon', 'El peón'), L('torre', 'La torre'), L('alfil', 'El alfil'), L('dama', 'La dama y el rey'), L('caballo', 'El caballo'), L('jaque', 'Jaque y jaque mate'), L('especiales', 'Enroque, coronación y al paso'), V('nico', 'Nico')] },
  { name: 'Nada regalado', goal: 'Cuidar y ganar piezas', elo: 450, steps: [L('valor', 'Cuánto vale cada pieza'), L('defender', 'Atacar y defender'), T('colgada', 'Caza piezas sueltas'), L('cambios', 'Contar los cambios'), L('apertura', 'Empezar bien la partida'), V('carmen', 'Carmen')] },
  { name: 'Rematar', goal: 'Dar mate sin dudar', elo: 650, steps: [T('mate1', 'Mates en una'), L('pasillo', 'El mate del pasillo'), F('dama', 'Mate con la dama'), F('torre', 'Mate con la torre'), L('pastor', 'Frenar el mate del pastor'), V('tomas', 'Tomás')] },
  { name: 'Golpes tácticos', goal: 'Ver dos amenazas a la vez', elo: 850, steps: [L('horquilla', 'La horquilla'), T('horquilla', 'Practica horquillas'), L('clavada', 'La clavada'), T('clavada', 'Practica clavadas'), L('descubierta', 'Ataque a la descubierta'), A('italiana', 'Apertura Italiana'), V('lucia', 'Lucía')] },
  { name: 'Finales que ganan', goal: 'Convertir la ventaja', elo: 1100, steps: [L('oposicion', 'La oposición'), F('peon', 'Coronar un peón'), L('cuadrado', 'La regla del cuadrado'), T('mate2', 'Mates en dos'), A('dama', 'Gambito de Dama'), V('bruno', 'Bruno')] },
  { name: 'Jugar con plan', goal: 'Saber qué hacer sin táctica', elo: 1350, steps: [L('columnas', 'Columnas abiertas'), L('puesto', 'Un puesto para el caballo'), L('debiles', 'Peones débiles'), T('defensor', 'Elimina al defensor'), M('opera', 'La partida de la Ópera'), V('ines', 'Inés')] },
  { name: 'Nivel de club', goal: 'Calcular y defender mejor', elo: 1600, steps: [F('lucena', 'La posición de Lucena'), F('philidor', 'La defensa de Philidor'), T('sacrificio', 'Sacrificios que funcionan'), A('caro', 'Caro-Kann'), M('siempreviva', 'La Siempreviva'), V('mateo', 'Mateo')] },
  { name: 'Maestría', goal: 'Competir con los mejores', elo: 1900, steps: [T('mate3', 'Mates en tres'), L('candidatas', 'Pensar jugadas candidatas'), M('siglo', 'La partida del siglo'), V('valeria', 'Valeria'), V('aurelio', 'Aurelio'), V('sombra', 'Sombra')] },
];
export const stageFor = (s: State): number => {
  // La etapa sigue al jugador: se empieza según el nivel elegido y se avanza al completar.
  const base = Math.min(s.elo, s.eloLog.length ? Math.max(...s.eloLog.slice(-20).map(x => x[1])) : s.elo);
  let i = 0;
  while (i < STAGES.length - 1 && STAGES[i + 1].elo <= base - 100) i++;
  while (i < STAGES.length - 1 && STAGES[i].steps.every(x => s.path[x.id])) i++;
  // Si dejó una etapa a medias, se queda en ella hasta terminarla.
  for (let j = 0; j < i; j++) { const d = STAGES[j].steps.filter(x => s.path[x.id]).length; if (d > 0 && d < STAGES[j].steps.length) return j; }
  return i;
};
export const pathStep = (s: State): Step | null => { const st = STAGES[stageFor(s)]; return st.steps.find(x => !s.path[x.id]) ?? null; };

const SHORT: Partial<Record<Theme, string>> = { colgada: 'piezas sin defensa', horquilla: 'horquillas', clavada: 'clavadas', enfilada: 'enfiladas', descubierta: 'ataques a la descubierta', doble: 'ataques dobles', atrapada: 'piezas atrapadas', defensor: 'eliminar al defensor', pasillo: 'mates del pasillo', mate1: 'mates en una', mate2: 'mates en dos', mate3: 'mates en tres', promocion: 'coronaciones', ataque: 'ataques al rey', final: 'finales', defensa: 'defensa', sacrificio: 'sacrificios' };
export const themeShort = (t: Theme): string => SHORT[t] ?? t;
export const dueCount = (s: State): number => { const k = dayKey(); return Object.values(s.srs).filter(c => c.due <= k).length; };

export interface Next { title: string; why: string; to: string; id: string }
/** Plan de hoy: primero lo que falla, luego el repaso y el camino. */
export function dayPlan(s: State): Next[] {
  const out: Next[] = [], due = dueCount(s), w = weakThemes(s)[0];
  if (w) { const n = s.weak[w]!.miss; out.push({ id: 'plan-tema', title: `Practica ${themeShort(w)}`, why: n > 1 ? `Se te han escapado ${n} veces` : 'Falló en tu última partida', to: 'ejercicios-tema-' + w }); }
  if (due >= 3) out.push({ id: 'plan-repaso', title: `Repasa ${Math.min(due, 10)} ejercicios`, why: 'Los fallaste y toca recordarlos', to: 'ejercicios-repaso' });
  const p = pathStep(s);
  if (p) out.push({ id: p.id, title: p.title, why: `Etapa ${stageFor(s) + 1}: ${STAGES[stageFor(s)].name}`, to: p.to });
  return out;
}
export const nextStep = (s: State): Next | null => dayPlan(s).find(x => !isPlanDone(x.id, s)) ?? null;
