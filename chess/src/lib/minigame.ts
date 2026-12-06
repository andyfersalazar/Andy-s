import type { PieceChar } from '../data/types'

/** Star-collection mini-game rules: one hero piece, static enemy "guards". */

const FILES = 'abcdefgh'
export const toXY = (sq: string): [number, number] => [sq.charCodeAt(0) - 97, sq.charCodeAt(1) - 49]
export const toSq = (x: number, y: number) => FILES[x] + (y + 1)
const inside = (x: number, y: number) => x >= 0 && x < 8 && y >= 0 && y < 8

const KN = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]
const KG = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]]
const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]]

export interface Mini { hero: { piece: PieceChar; sq: string }; enemies?: { piece: PieceChar; sq: string }[] }

/** Squares attacked by the (black) enemy pieces. The hero does not block lines. */
export function dangerSquares(enemies: Mini['enemies'] = []): Set<string> {
  const occ = new Set(enemies.map(e => e.sq))
  const out = new Set<string>()
  for (const e of enemies) {
    const [x, y] = toXY(e.sq)
    const t = e.piece.toLowerCase()
    const ray = (dirs: number[][]) => {
      for (const [dx, dy] of dirs) {
        let nx = x + dx, ny = y + dy
        while (inside(nx, ny)) { const s = toSq(nx, ny); out.add(s); if (occ.has(s)) break; nx += dx; ny += dy }
      }
    }
    const step = (dirs: number[][]) => { for (const [dx, dy] of dirs) if (inside(x + dx, y + dy)) out.add(toSq(x + dx, y + dy)) }
    if (t === 'p') step([[1, -1], [-1, -1]])
    else if (t === 'n') step(KN)
    else if (t === 'k') step(KG)
    else if (t === 'b') ray(DIAG)
    else if (t === 'r') ray(ORTH)
    else if (t === 'q') ray([...DIAG, ...ORTH])
  }
  for (const s of occ) out.delete(s)
  return out
}

/** All destination squares for the hero (danger squares included — stepping there loses). */
export function heroMoves(piece: PieceChar, from: string, enemies: Mini['enemies'] = []): string[] {
  const occ = new Set(enemies.map(e => e.sq))
  const [x, y] = toXY(from)
  const t = piece.toLowerCase()
  const out: string[] = []
  const ray = (dirs: number[][]) => {
    for (const [dx, dy] of dirs) {
      let nx = x + dx, ny = y + dy
      while (inside(nx, ny)) { const s = toSq(nx, ny); if (occ.has(s)) break; out.push(s); nx += dx; ny += dy }
    }
  }
  const step = (dirs: number[][]) => {
    for (const [dx, dy] of dirs) { const nx = x + dx, ny = y + dy; if (inside(nx, ny) && !occ.has(toSq(nx, ny))) out.push(toSq(nx, ny)) }
  }
  if (t === 'p') {
    if (y < 7 && !occ.has(toSq(x, y + 1))) {
      out.push(toSq(x, y + 1))
      if (y === 1 && !occ.has(toSq(x, y + 2))) out.push(toSq(x, y + 2))
    }
  } else if (t === 'n') step(KN)
  else if (t === 'k') step(KG)
  else if (t === 'b') ray(DIAG)
  else if (t === 'r') ray(ORTH)
  else if (t === 'q') ray([...DIAG, ...ORTH])
  return out
}

/** Minimum number of moves to collect every star without stepping on danger. -1 if impossible. */
export function solvePar(mini: Mini, stars: string[]): number {
  const danger = dangerSquares(mini.enemies)
  const idx = new Map(stars.map((s, i) => [s, i]))
  const full = (1 << stars.length) - 1
  const startMask = idx.has(mini.hero.sq) ? 1 << idx.get(mini.hero.sq)! : 0
  const seen = new Set<string>([mini.hero.sq + ':' + startMask])
  let frontier: [string, number][] = [[mini.hero.sq, startMask]]
  for (let d = 1; d <= 64 && frontier.length; d++) {
    const next: [string, number][] = []
    for (const [sq, mask] of frontier) {
      for (const to of heroMoves(mini.hero.piece, sq, mini.enemies)) {
        if (danger.has(to)) continue
        const m = idx.has(to) ? mask | (1 << idx.get(to)!) : mask
        if (m === full) return d
        const k = to + ':' + m
        if (!seen.has(k)) { seen.add(k); next.push([to, m]) }
      }
    }
    frontier = next
  }
  return -1
}

/** First move of an optimal route from the current state (for hints). */
export function nextOptimal(mini: Mini, stars: string[]): string | null {
  if (!stars.length) return null
  const danger = dangerSquares(mini.enemies)
  const idx = new Map(stars.map((s, i) => [s, i]))
  const full = (1 << stars.length) - 1
  type Node = { sq: string; mask: number; first: string | null }
  const seen = new Set<string>([mini.hero.sq + ':0'])
  let frontier: Node[] = [{ sq: mini.hero.sq, mask: 0, first: null }]
  for (let d = 1; d <= 64 && frontier.length; d++) {
    const next: Node[] = []
    for (const n of frontier) {
      for (const to of heroMoves(mini.hero.piece, n.sq, mini.enemies)) {
        if (danger.has(to)) continue
        const m = idx.has(to) ? n.mask | (1 << idx.get(to)!) : n.mask
        const first = n.first ?? to
        if (m === full) return first
        const k = to + ':' + m
        if (!seen.has(k)) { seen.add(k); next.push({ sq: to, mask: m, first }) }
      }
    }
    frontier = next
  }
  return null
}
