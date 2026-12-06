import { Chess } from 'chess.js'
import type { Marker, Position } from '../board/Board'
import type { Goal } from '../data/types'
import { dangerSquares } from './minigame'
import { toPosition } from './chessx'

/** Static board snapshot for a goal (used by sheets and cards). */
export function goalPreview(g: Goal): { position: Position; markers: Marker[]; orientation: 'w' | 'b' } {
  if (g.type === 'stars') {
    const position: Position = { [g.hero.sq]: g.hero.piece }
    for (const e of g.enemies ?? []) position[e.sq] = e.piece
    const markers: Marker[] = [...g.stars.map(sq => ({ sq, kind: 'star' as const })), ...[...dangerSquares(g.enemies)].map(sq => ({ sq, kind: 'danger' as const }))]
    return { position, markers, orientation: 'w' }
  }
  let c: Chess
  if (g.type === 'replay') {
    const full = new Chess(); full.loadPgn(g.pgn)
    c = new Chess(full.history({ verbose: true })[g.fromPly].before)
  } else c = new Chess(g.fen)
  return { position: toPosition(c), markers: [], orientation: c.turn() }
}
