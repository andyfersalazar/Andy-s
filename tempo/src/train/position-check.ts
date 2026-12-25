/** Avisos del editor: qué hace imposible (o rara) una posición, en palabras. */
import { ALL_SQUARES, K, P, Position, distance, parseSq, rankOf, sqName, type Color, type Piece, type Square } from '../core/chess';

export type Placement = Map<Square, Piece>;
export interface Check { ok: boolean; errors: string[]; warnings: string[] }

export function toFen(b: Placement, turn: Color): string {
  let s = '';
  for (let r = 7; r >= 0; r--) {
    let e = 0;
    for (let f = 0; f < 8; f++) { const p = b.get(r * 16 + f); if (!p) { e++; continue; } if (e) { s += e; e = 0; } const l = '.pnbrqk'[p & 7]; s += p & 8 ? l : l.toUpperCase(); }
    if (e) s += e;
    if (r) s += '/';
  }
  // El enroque se permite si rey y torre siguen en casa.
  const at = (q: string) => b.get(parseSq(q)), c = (at('e1') === 6 ? (at('h1') === 4 ? 'K' : '') + (at('a1') === 4 ? 'Q' : '') : '') + (at('e8') === 14 ? (at('h8') === 12 ? 'k' : '') + (at('a8') === 12 ? 'q' : '') : '');
  return `${s} ${turn ? 'b' : 'w'} ${c || '-'} - 0 1`;
}
export function fromFen(fen: string): { board: Placement; turn: Color } | null {
  const [b, t] = fen.trim().split(/\s+/), rows = (b ?? '').split('/');
  if (rows.length !== 8) return null;
  const m: Placement = new Map();
  for (let i = 0; i < 8; i++) {
    let f = 0;
    for (const ch of rows[i]) { if (/[1-8]/.test(ch)) { f += +ch; continue; } const k = '.pnbrqk'.indexOf(ch.toLowerCase()); if (k < 1 || f > 7) return null; m.set((7 - i) * 16 + f, k | (ch === ch.toLowerCase() ? 8 : 0)); f++; }
    if (f !== 8) return null;
  }
  return { board: m, turn: t === 'b' ? 1 : 0 };
}

export function check(b: Placement, turn: Color): Check {
  const errors: string[] = [], warnings: string[] = [], name = ['blancas', 'negras'], n = (c: Color, t: number) => [...b.values()].filter(p => p === (t | (c << 3))).length;
  const king = (c: Color): Square => ALL_SQUARES.find(s => b.get(s) === (K | (c << 3))) ?? -1;
  for (const c of [0, 1] as Color[]) {
    const k = n(c, K), pawns = n(c, P), all = [...b.values()].filter(p => p >> 3 === c).length;
    if (!k) errors.push(`Falta el rey de las ${name[c]}.`);
    if (k > 1) errors.push(`Hay ${k} reyes de las ${name[c]}. Solo puede haber uno.`);
    if (pawns > 8) errors.push(`Las ${name[c]} tienen ${pawns} peones y el máximo es 8.`);
    if (all > 16) errors.push(`Las ${name[c]} tienen ${all} piezas y el máximo es 16.`);
    // Cada pieza de más respecto a la salida exige un peón coronado.
    const extra = Math.max(0, n(c, 2) - 2) + Math.max(0, n(c, 3) - 2) + Math.max(0, n(c, 4) - 2) + Math.max(0, n(c, 5) - 1);
    if (pawns <= 8 && extra > 8 - pawns) errors.push(`Las ${name[c]} tienen demasiadas piezas: para coronar ${extra} harían falta más peones.`);
  }
  const bad = [...b].filter(([s, p]) => (p & 7) === P && (rankOf(s) === 0 || rankOf(s) === 7)).map(([s]) => sqName(s));
  if (bad.length) errors.push(`Un peón no puede estar en ${bad.join(' ni en ')}: ahí ya habría coronado.`);
  const w = king(0), k = king(1);
  if (w >= 0 && k >= 0 && !errors.length) {
    if (distance(w, k) <= 1) errors.push('Los reyes no pueden estar en casillas vecinas.');
    else {
      const p = new Position(toFen(b, turn));
      if (p.inCheck((turn ^ 1) as Color)) errors.push(`Mueven las ${name[turn]}, pero el rey de las ${name[turn ^ 1]} ya está en jaque. Cambia el turno o mueve una pieza.`);
      else {
        const a = p.attackers(p.kings[turn], (turn ^ 1) as Color);
        if (a.length > 2) errors.push('Tres piezas no pueden dar jaque a la vez.');
        else if (!p.hasMoves()) warnings.push(p.inCheck() ? `Ya es jaque mate a las ${name[turn]}.` : `Las ${name[turn]} están ahogadas: es tablas.`);
        else if (p.outcome()) warnings.push('No queda material para dar mate: es tablas.');
      }
    }
  }
  return { ok: !errors.length, errors, warnings };
}
