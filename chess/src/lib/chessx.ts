import { Chess, type Move, type Square } from 'chess.js'
import type { Position } from '../board/Board'
import type { PieceChar } from '../data/types'
import { haptic, sfx } from './sound'

/** chess.js helpers shared by game & puzzle screens. */

export function toPosition(c: Chess): Position {
  const out: Position = {}
  for (const row of c.board()) for (const p of row) if (p) out[p.square] = (p.color === 'w' ? p.type.toUpperCase() : p.type) as PieceChar
  return out
}

export function fenToPosition(fen: string): Position {
  return toPosition(new Chess(fen))
}

export const legalTargets = (c: Chess) => (sq: string) =>
  c.moves({ square: sq as Square, verbose: true }).map(m => m.to)

export const isPromotion = (c: Chess) => (from: string, to: string) =>
  c.moves({ square: from as Square, verbose: true }).some(m => m.to === to && !!m.promotion)

export function kingInCheck(c: Chess): string | null {
  if (!c.inCheck()) return null
  for (const row of c.board()) for (const p of row) if (p && p.type === 'k' && p.color === c.turn()) return p.square
  return null
}

const VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
export function materialFor(c: Chess, color: 'w' | 'b') {
  let s = 0
  for (const row of c.board()) for (const p of row) if (p) s += (p.color === color ? 1 : -1) * VAL[p.type]
  return s
}

/** Pieces captured by each side, sorted by value, plus the material lead. */
export function captured(c: Chess) {
  const start: Record<string, number> = { p: 8, n: 2, b: 2, r: 2, q: 1 }
  const have = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 } as Record<string, number>, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } as Record<string, number> }
  for (const row of c.board()) for (const p of row) if (p && p.type !== 'k') have[p.color][p.type]++
  const lost = (col: 'w' | 'b') => {
    const out: string[] = []
    for (const t of ['q', 'r', 'b', 'n', 'p']) for (let i = 0; i < Math.max(0, start[t] - have[col][t]); i++) out.push(t)
    return out
  }
  const mat = materialFor(c, 'w')
  // pieces white captured are black's lost pieces
  return { byWhite: lost('b'), byBlack: lost('w'), lead: mat }
}

export function playMoveSound(m: Move, c: Chess) {
  if (c.isCheckmate()) { sfx.capture(); setTimeout(() => sfx.check(), 80); haptic([20, 40, 30]); return }
  if (c.inCheck()) { sfx.check(); haptic([12, 30, 12]); if (m.captured) sfx.capture(); return }
  if (m.promotion) { sfx.promote(); haptic(20); return }
  if (m.flags.includes('k') || m.flags.includes('q')) { sfx.castle(); haptic(8); return }
  if (m.captured) { sfx.capture(); haptic(14); return }
  sfx.move(); haptic(5)
}

const FIG: Record<string, string> = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘' }
/** SAN with figurines (rendered in a text font, never emoji). */
export const figurine = (san: string) => san.replace(/[KQRBN]/g, ch => FIG[ch] + '︎')

export function gameEndReason(c: Chess): { result: 'w' | 'b' | 'draw'; reason: string } | null {
  if (c.isCheckmate()) return { result: c.turn() === 'w' ? 'b' : 'w', reason: 'por jaque mate' }
  if (c.isStalemate()) return { result: 'draw', reason: 'por rey ahogado' }
  if (c.isThreefoldRepetition()) return { result: 'draw', reason: 'por triple repetición' }
  if (c.isInsufficientMaterial()) return { result: 'draw', reason: 'por material insuficiente' }
  if (c.isDraw()) return { result: 'draw', reason: 'por la regla de 50 movimientos' }
  return null
}

export function uciToMove(uci: string) {
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined }
}
