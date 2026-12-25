/** Todo lo que se puede practicar, con un buscador que ignora tildes, mayúsculas y plurales. */
import type { IconName } from '../ui/kit';
import { THEME_NAMES, type Theme } from '../coach/motifs';
import { LESSONS } from '../data/lessons';
import { OPENINGS } from '../data/openings';
import { ENDGAMES } from '../data/endgames';
import { MASTERS } from '../data/masters';
import { RIVALS } from '../rivals/rivals';

export type Kind = 'ejercicios' | 'lecciones' | 'aperturas' | 'finales' | 'maestras' | 'rivales';
export interface Entry { id: string; kind: Kind; title: string; sub: string; to: string; icon: IconName; tags: string }
export const KINDS: [Kind, string][] = [['ejercicios', 'Ejercicios'], ['lecciones', 'Lecciones'], ['aperturas', 'Aperturas'], ['finales', 'Finales'], ['maestras', 'Partidas maestras'], ['rivales', 'Rivales']];

const THEMES: [Theme, string][] = [
  ['colgada', 'Captura lo que nadie defiende'], ['mate1', 'Termina la partida ahora'], ['horquilla', 'Una pieza ataca a dos'], ['clavada', 'La pieza que no puede moverse'], ['mate2', 'Jaque, respuesta y mate'],
  ['doble', 'Dos amenazas en una jugada'], ['descubierta', 'Aparta una pieza y ataca con otra'], ['enfilada', 'Ataca a la primera y gana la segunda'], ['defensor', 'Quita lo que sostiene la posición'],
  ['atrapada', 'Deja una pieza sin salida'], ['pasillo', 'El rey encerrado en su fila'], ['sacrificio', 'Entrega para ganar más'], ['promocion', 'Lleva un peón hasta el final'], ['ataque', 'Remata a un rey expuesto'], ['mate3', 'Calcula tres jugadas'], ['final', 'Precisión con pocas piezas'],
];

export const CATALOG: Entry[] = [
  { id: 'mezcla', kind: 'ejercicios', title: 'Ejercicios para ti', sub: 'Mezcla de temas a tu nivel', to: 'ejercicios-mezcla', icon: 'target-arrow', tags: 'tactica problema puzle nivel' },
  { id: 'rapido', kind: 'ejercicios', title: 'Contrarreloj', sub: 'Tres minutos, tres vidas', to: 'ejercicios-rapido', icon: 'bolt', tags: 'rapido tiempo reloj racha' },
  { id: 'repaso', kind: 'ejercicios', title: 'Repaso', sub: 'Los que fallaste, en su momento', to: 'ejercicios-repaso', icon: 'repeat', tags: 'repetir fallos errores memoria' },
  { id: 'nivel', kind: 'ejercicios', title: 'Prueba de nivel', sub: 'Diez ejercicios para ajustar tu nivel', to: 'ejercicios-nivel', icon: 'chart-line', tags: 'test examen elo medir' },
  { id: 'editor', kind: 'ejercicios', title: 'Editor de posiciones', sub: 'Copia un ejercicio y resuélvelo', to: 'editor', icon: 'pencil', tags: 'crear revista problema tablero fen colocar' },
  ...THEMES.map(([t, s]): Entry => ({ id: 'tema-' + t, kind: 'ejercicios', title: THEME_NAMES[t], sub: s, to: 'ejercicios-tema-' + t, icon: 'puzzle', tags: 'tactica ' + ({ horquilla: 'tenedor doble', mate1: 'jaque mate una uno', mate2: 'jaque mate dos', mate3: 'jaque mate tres', colgada: 'suelta regalada indefensa', promocion: 'coronar peon', pasillo: 'ultima fila mate', enfilada: 'rayos x' } as Record<string, string>)[t] })),
  ...LESSONS.map((l): Entry => ({ id: 'leccion-' + l.id, kind: 'lecciones', title: l.title, sub: l.idea, to: 'leccion-' + l.id, icon: 'school', tags: l.tags })),
  ...OPENINGS.map((o): Entry => ({ id: 'apertura-' + o.id, kind: 'aperturas', title: o.name, sub: `Con ${o.side ? 'negras' : 'blancas'}. ${o.level}`, to: 'apertura-' + o.id, icon: 'book', tags: o.tags + (o.side ? ' negras defensa' : ' blancas') })),
  ...ENDGAMES.map((e): Entry => ({ id: 'final-' + e.id, kind: 'finales', title: e.title, sub: e.idea, to: 'final-' + e.id, icon: 'flag', tags: e.tags })),
  ...MASTERS.map((m): Entry => ({ id: 'maestra-' + m.id, kind: 'maestras', title: m.title, sub: `${m.white.split(' ').at(-1)} contra ${m.black.split(' ').at(-1)}, ${m.where}`, to: 'maestra-' + m.id, icon: 'crown', tags: m.tags + ' ' + m.white + ' ' + m.black })),
  ...RIVALS.map((r): Entry => ({ id: 'rival-' + r.id, kind: 'rivales', title: r.name, sub: `${r.style}, ${r.elo} de Elo`, to: 'rival-' + r.id, icon: 'users', tags: 'jugar partida' })),
];

/** «Clavadas» → «clavada»; «peónes» → «peon»; «Finales» → «final». */
export function norm(s: string): string { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
/** Raíz común de singular y plural: mate/mates, peón/peones, torre/torres. */
export function stem(w: string): string {
  let x = w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w;
  if (x.length > 3 && x.endsWith('e')) x = x.slice(0, -1);
  return x;
}
const words = (s: string): string[] => norm(s).split(/[^a-z0-9]+/).filter(Boolean).map(stem);
const STOP = new Set(['de', 'la', 'el', 'lo', 'en', 'un', 'una', 'con', 'y', 'a', 'del', 'al', 'los', 'las', 'para', 'por']);
const index = CATALOG.map(e => ({ e, t: words(e.title), g: words(e.tags + ' ' + (KINDS.find(k => k[0] === e.kind)![1])), s: words(e.sub) }));

export function search(q: string): Entry[] {
  const all = words(q), ws = all.filter(w => !STOP.has(w)), qs = ws.length ? ws : all;
  if (!qs.length) return [];
  const near = (w: string, x: string) => x === w ? 3 : x.startsWith(w) ? 2 : x.length > 3 && w.startsWith(x) ? 1.5 : w.length >= 5 && typo(w, x) ? 1 : 0;
  return index.map(({ e, t, g, s }) => {
    let sum = 0;
    for (const w of qs) {
      const v = Math.max(...t.map(x => near(w, x) * 3), ...g.map(x => near(w, x) * 1.6), ...s.map(x => near(w, x)), 0);
      if (!v) return { e, sum: 0 };
      sum += v;
    }
    return { e, sum: sum - t.length * 0.05 };
  }).filter(x => x.sum > 0).sort((a, b) => b.sum - a.sum).map(x => x.e);
}
/** Una letra de diferencia: cambiada, de más, de menos o intercambiada con la vecina. */
function typo(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}
