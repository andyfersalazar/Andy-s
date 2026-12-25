// Comprueba si una posición puede darse en una partida y lo explica en palabras.
import { Position, sqName } from '../core/chess.ts'
import type { PieceMap } from '../board/board.ts'
export function toFen(m: PieceMap, turn: 0 | 1, castling = '-'): string {
  let s = ''
  for (let r = 8; r >= 1; r--) { let n = 0; for (const f of 'abcdefgh') { const p = m[f + r]; if (!p) n++; else { if (n) s += n; n = 0; s += p[0] === 'w' ? p[1].toUpperCase() : p[1] } } if (n) s += n; if (r > 1) s += '/' }
  return `${s} ${turn ? 'b' : 'w'} ${castling || '-'} - 0 1`
}
/** Enroques que la colocación permite. */
export function possibleCastling(m: PieceMap): string { return (m.e1 === 'wk' ? (m.h1 === 'wr' ? 'K' : '') + (m.a1 === 'wr' ? 'Q' : '') : '') + (m.e8 === 'bk' ? (m.h8 === 'br' ? 'k' : '') + (m.a8 === 'br' ? 'q' : '') : '') }
export interface Issue { text: string; fatal: boolean; sq?: string }
export function issues(m: PieceMap, turn: 0 | 1): Issue[] {
  const out: Issue[] = [], n: Record<string, number> = {}, side = { w: 'blanco', b: 'negro' }
  for (const s in m) { n[m[s]] = (n[m[s]] ?? 0) + 1; n[m[s][0]] = (n[m[s][0]] ?? 0) + 1; if (m[s][1] === 'p' && (s[1] === '1' || s[1] === '8')) out.push({ text: `Un peón no puede estar en ${s}.`, fatal: true, sq: s }) }
  for (const c of ['w', 'b'] as const) {
    const k = n[c + 'k'] ?? 0; if (!k) out.push({ text: `Falta el rey ${side[c]}.`, fatal: true }); else if (k > 1) out.push({ text: `Hay ${k} reyes ${side[c]}s.`, fatal: true })
    const p = n[c + 'p'] ?? 0; if (p > 8) out.push({ text: `Hay ${p} peones ${side[c]}s; el máximo es 8.`, fatal: true }); else if ((n[c] ?? 0) > 16) out.push({ text: `Hay ${n[c]} piezas de un bando; el máximo es 16.`, fatal: true })
    else { const extra = Math.max(0, (n[c + 'q'] ?? 0) - 1) + Math.max(0, (n[c + 'r'] ?? 0) - 2) + Math.max(0, (n[c + 'b'] ?? 0) - 2) + Math.max(0, (n[c + 'n'] ?? 0) - 2); if (extra > 8 - p) out.push({ text: `Sobran piezas ${side[c]}s: no hay tantos peones coronados.`, fatal: true }) }
  }
  if (out.length) return out
  const p = new Position(toFen(m, turn)), them = p.kings[turn ^ 1]
  if (p.attacked(them, turn)) return [{ text: `El rey ${turn ? 'blanco' : 'negro'} está en jaque y no le toca mover. ¿Es el turno contrario?`, fatal: true, sq: sqName(them) }]
  if (p.inCheck() && p.attackers(p.kings[turn], (turn ^ 1) as 0 | 1).length > 2) return [{ text: 'Hay más de dos piezas dando jaque a la vez: es imposible.', fatal: true, sq: sqName(p.kings[turn]) }]
  if (!p.hasLegal()) return [{ text: p.inCheck() ? 'Ya es jaque mate: no hay nada que resolver.' : 'No quedan jugadas legales: es ahogado.', fatal: true }]
  return []
}
