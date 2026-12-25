/** Banco de ejercicios, elección por nivel y repaso espaciado. */
import type { Theme } from '../coach/motifs';
import { addDays, dayKey } from '../store/days';
import { noteTheme, state, update } from '../store/state';

/** El primer movimiento de `moves` es del rival; después empieza la solución. */
export interface Puzzle { id: string; fen: string; moves: string[]; elo: number; themes: Theme[] }
export type Raw = [string, string, number, string];
export const pid = (fen: string): string => { let h = 5381; for (let i = 0; i < fen.length; i++) h = ((h * 33) ^ fen.charCodeAt(i)) >>> 0; return h.toString(36); };
export const decode = (r: Raw): Puzzle => ({ id: pid(r[0]), fen: r[0], moves: r[1].split(' '), elo: r[2], themes: r[3].split(',') as Theme[] });

let bank: Puzzle[] | null = null;
export async function loadBank(): Promise<Puzzle[]> { return (bank ??= ((await import('../data/puzzles.json')).default as unknown as Raw[]).map(decode)); }

/** Elige un ejercicio cerca del nivel, sin repetir los recientes. */
export function pick(all: Puzzle[], elo: number, theme?: Theme, not: string[] = []): Puzzle | null {
  let c = theme ? all.filter(p => p.themes.includes(theme)) : all;
  const seen = new Set([...state.value.seenP, ...not]), fresh = c.filter(p => !seen.has(p.id));
  if (fresh.length) c = fresh; else c = c.filter(p => !not.includes(p.id));
  if (!c.length) return null;
  const near = c.map(p => ({ p, d: Math.abs(p.elo - elo) })).sort((a, b) => a.d - b.d).slice(0, 12);
  return near[Math.floor(Math.random() * near.length)].p;
}

const GAPS = [1, 3, 7, 16, 35, 80];
/** Registra un intento: ajusta el nivel, el repaso y los temas. */
export function record(p: Puzzle, ok: boolean, o: { rated?: boolean; review?: boolean; theme?: Theme } = {}): number {
  let delta = 0;
  update(s => {
    if (o.rated !== false) {
      const e = 1 / (1 + 10 ** ((p.elo - s.pElo) / 400)), k = s.pCount < 20 ? 48 : 20;
      const n = Math.max(200, Math.round(s.pElo + k * ((ok ? 1 : 0) - e)));
      delta = n - s.pElo; s.pElo = n; s.pCount++;
    }
    s.seenP = [p.id, ...s.seenP.filter(x => x !== p.id)].slice(0, 400);
    const c = s.srs[p.id], day = dayKey();
    if (!ok) s.srs = { ...s.srs, [p.id]: { box: 0, due: addDays(day, 1), miss: (c?.miss ?? 0) + 1 } };
    else if (c && (o.review || c.due <= day)) {
      const box = c.box + 1, srs = { ...s.srs };
      if (box >= GAPS.length) delete srs[p.id]; else srs[p.id] = { ...c, box, due: addDays(day, GAPS[box]) };
      s.srs = srs;
    }
  });
  const main = o.theme ?? p.themes[0];
  if (main) noteTheme(main, ok);
  return delta;
}
export const dueNow = (all: Puzzle[]): Puzzle[] => { const k = dayKey(), s = state.value.srs; return all.filter(p => s[p.id] && s[p.id].due <= k).sort((a, b) => s[a.id].due.localeCompare(s[b.id].due)); };
