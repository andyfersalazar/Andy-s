/**
 * Partida por mensaje: toda la partida viaja en un código corto (minúsculas y números).
 * Formato: versión «t1» + id (4) + jugadas (2 por jugada, índice en la lista de legales) + control (2).
 * No hace falta servidor; al añadir partidas en línea bastará con enviar el mismo código por la red.
 */
import { Position, START_FEN, type Move } from '../core/chess';

const b36 = (n: number): string => n.toString(36).padStart(2, '0');
const sum = (s: string): string => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 1296; return b36(h); };
const legal = (p: Position): Move[] => p.moves().sort((a, b) => a - b);

export function encode(id: string, moves: Move[]): string {
  const p = new Position(START_FEN);
  let s = 't1' + id;
  for (const m of moves) { s += b36(legal(p).indexOf(m)); p.make(m); }
  return s + sum(s);
}
export function decode(text: string): { id: string; moves: Move[] } | null {
  // Acepta el código suelto, un enlace o el mensaje entero.
  const c = [...text.toLowerCase().matchAll(/t1[0-9a-z]{6,}/g)].map(x => x[0]);
  for (const s of c.reverse()) {
    const body = s.slice(0, -2);
    if (body.length < 6 || sum(body) !== s.slice(-2) || (body.length - 6) % 2) continue;
    const p = new Position(START_FEN), moves: Move[] = [];
    let ok = true;
    for (let i = 6; i < body.length; i += 2) { const m = legal(p)[parseInt(body.slice(i, i + 2), 36)]; if (!m) { ok = false; break; } moves.push(m); p.make(m); }
    if (ok) return { id: body.slice(2, 6), moves };
  }
  return null;
}
export const newId = (): string => Math.floor(Math.random() * 36 ** 4).toString(36).padStart(4, '0');

/** Une lo recibido con lo guardado: avanza, es antiguo o no coincide. */
export function merge(mine: Move[], got: Move[]): 'nuevo' | 'igual' | 'antiguo' | 'distinto' {
  const n = Math.min(mine.length, got.length);
  for (let i = 0; i < n; i++) if (mine[i] !== got[i]) return 'distinto';
  return got.length > mine.length ? 'nuevo' : got.length === mine.length ? 'igual' : 'antiguo';
}
