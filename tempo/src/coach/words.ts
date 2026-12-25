/** Del tablero a las palabras: «caballo toma en f7». */
import { P, Position, isCapture, isCastle, fileOf, from, promo, sqName, to, type Move, type Piece, type Square } from '../core/chess';

export const NAMES = ['', 'peón', 'caballo', 'alfil', 'torre', 'dama', 'rey'];
const FEM = [false, false, false, false, true, true, false];
export const nameOf = (p: Piece): string => NAMES[p & 7];
export const isFem = (p: Piece): boolean => FEM[p & 7];
export const el = (p: Piece): string => (isFem(p) ? 'la ' : 'el ') + nameOf(p);
export const del = (p: Piece): string => (isFem(p) ? 'de la ' : 'del ') + nameOf(p);
export const un = (p: Piece): string => (isFem(p) ? 'una ' : 'un ') + nameOf(p);
export const tu = (p: Piece): string => 'tu ' + nameOf(p);
export const suelto = (p: Piece): string => (isFem(p) ? 'suelta' : 'suelto');
export const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
export const list = (a: string[]): string => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]);

/** Nombre hablado de una jugada. `pos` es la posición antes de jugarla. */
export function moveWords(pos: Position, m: Move, full = false): string {
  const p = pos.board[from(m)], t = sqName(to(m));
  let s: string;
  if (isCastle(m)) s = fileOf(to(m)) === 6 ? 'enroque corto' : 'enroque largo';
  else {
    const twin = (p & 7) !== P && pos.moves().some(x => x !== m && to(x) === to(m) && pos.board[from(x)] === p && from(x) !== from(m));
    s = nameOf(p) + (twin || full ? ` de ${sqName(from(m))}` : '') + (isCapture(m) ? (full && pos.board[to(m)] ? ` toma ${nameOf(pos.board[to(m)])} en ${t}` : ` toma en ${t}`) : ` a ${t}`);
    if (promo(m)) s += ` y corona ${nameOf(promo(m))}`;
  }
  if (pos.make(m)) {
    if (pos.inCheck()) s += pos.hasMoves() ? ', jaque' : ', jaque mate';
    pos.unmake();
  }
  return s;
}

/** Descripción de una casilla para lectores de pantalla. */
export function squareWords(p: Piece, s: Square): string {
  return p ? `${sqName(s)}, ${nameOf(p)} ${p & 8 ? (isFem(p) ? 'negra' : 'negro') : isFem(p) ? 'blanca' : 'blanco'}` : sqName(s);
}

/** Peones en palabras: 0,3 → «casi igual»; útil para no abrumar con decimales. */
export function balanceWords(cp: number): string {
  const a = Math.abs(cp), who = cp > 0 ? 'Tienes' : 'Tu rival tiene';
  if (a > 29000) return cp > 0 ? 'Tienes mate forzado' : 'Tu rival tiene mate forzado';
  if (a < 60) return 'La posición está igualada';
  if (a < 150) return `${who} una ligera ventaja`;
  if (a < 350) return `${who} una ventaja clara`;
  return `${who} una ventaja decisiva`;
}

/** Coste de un error: «una pieza», «unos dos peones»… `loss` en centipeones. */
export function costWords(loss: number): string {
  if (loss > 5000) return 'la partida';
  if (loss >= 800) return 'una dama';
  if (loss >= 430) return 'una torre';
  if (loss >= 250) return 'una pieza';
  if (loss >= 160) return 'unos dos peones';
  if (loss >= 80) return 'un peón';
  return 'menos de un peón';
}

/** La misma valoración, contada en pasado: «tenías una ventaja clara». */
export const balancePast = (cp: number): string => balanceWords(cp).replace('Tienes', 'tenías').replace('Tu rival tiene', 'tu rival tenía').replace('La posición está', 'la posición estaba');
