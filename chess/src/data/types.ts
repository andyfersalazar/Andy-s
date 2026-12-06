export type PieceChar = 'P' | 'N' | 'B' | 'R' | 'Q' | 'K' | 'p' | 'n' | 'b' | 'r' | 'q' | 'k'

/** Goal-driven puzzle definitions. The side to move in `fen` is always the player. */
export type Goal =
  | { type: 'stars'; hero: { piece: PieceChar; sq: string }; enemies?: { piece: PieceChar; sq: string }[]; stars: string[] }
  | { type: 'mate'; fen: string; n: number }
  | { type: 'tactic'; fen: string; key: string; gain: number; n: number }
  | { type: 'promote'; fen: string }
  | { type: 'win'; fen: string; maxMoves: number; bot?: string }
  | { type: 'replay'; pgn: string; fromPly: number; master: string }

export interface Challenge {
  id: string
  title: string
  brief: string
  /** short teaching tip shown in the intro sheet */
  tip: string
  goal: Goal
  boss?: boolean
}

export interface Region {
  id: string
  name: string
  blurb: string
  hue: number
  scenery: 'garden' | 'forest' | 'towers' | 'peaks' | 'citadel'
  challenges: Challenge[]
}

export interface Chapter {
  id: string
  era: string
  year: string
  place: string
  title: string
  scene: 'india' | 'persia' | 'andalus' | 'valencia' | 'paris' | 'philidor' | 'london' | 'opera' | 'newyork' | 'deepblue' | 'today'
  pages: { heading: string; text: string }[]
  relic: { name: string; desc: string }
  challenge: Challenge
  /** optional interactive interlude before the challenge */
  interlude?: 'grains'
}

export interface Bot {
  id: string
  name: string
  elo: number
  title: string
  bio: string
  piece: 'p' | 'n' | 'b' | 'r' | 'q' | 'k'
  hue: number
  skill: { depth: number; timeMs: number; noise: number; blunder: number; variety: number }
  lines: { hello: string[]; win: string[]; lose: string[]; capture: string[]; check: string[]; blunder: string[] }
}
