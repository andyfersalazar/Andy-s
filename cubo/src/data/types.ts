import type { SimKind } from '../engine/puzzles'

export type Level = 1 | 2 | 3 | 4 | 5
export const LEVELS: Record<Level, string> = {
  1: 'Principiante',
  2: 'Intermedio',
  3: 'Avanzado',
  4: 'Experto',
  5: 'Élite',
}

export interface Alg {
  name: string
  moves: string
  /** applied silently before the case setup (orientation), e.g. "z2" */
  prep?: string
  /** case setup; defaults to inverse of moves */
  setup?: string
  mask?: 'oll' | 'top' | 'none'
  note?: string
  alts?: string[]
}

export interface Step {
  id: string
  title: string
  summary: string
  body: string[]
  tips?: string[]
  algs?: Alg[]
  /** optional face diagram for big-cube steps */
  diagram?: { n: number; cells: string; caption?: string }
}

export interface Method {
  id: string
  name: string
  aka?: string
  level: Level
  tagline: string
  algs: string
  typical: string
  description: string
  pros: string[]
  cons: string[]
  steps: Step[]
}

export interface Goal {
  id: string
  title: string
  kind: 'first' | 'time' | 'discipline'
  level: Level
  /** target result in seconds (for time goals) */
  target?: number
  format: 'Ao5' | 'Mo3' | 'Bo3' | 'Bo1'
  methodId: string
  /** step ids from the method to learn for this goal */
  learn: string[]
  focus: string[]
  summary: string
}

export interface PuzzleInfo {
  id: string
  name: string
  short: string
  family: 'wca' | 'wca-next' | 'mod' | 'other'
  badge?: string
  sim?: { kind: SimKind; size?: number }
  tint: string
  icon: 'cube' | 'pyraminx' | 'skewb' | 'megaminx' | 'sq1' | 'clock' | 'fto' | 'mirror' | 'axis' | 'ghost' | 'windmill' | 'fisher' | 'gear' | 'ivy' | 'dino' | 'cuboid' | 'kilominx' | 'morphix'
  size?: number
  pieces: string
  states: string
  events: { name: string; format: string }[]
  difficulty: 1 | 2 | 3 | 4 | 5
  blurb: string
  about: string[]
  facts: { label: string; value: string }[]
  methods: Method[]
  goals: Goal[]
  related?: string
}
