import type { SimKind } from '../engine/puzzles'
import type { Mask } from '../lib/snapshot'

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
  mask?: Mask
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
  /** what the puzzle looks like when the step is done */
  goal?: string
  /** 3D picture of the goal: alg applied to the solved puzzle, with a piece mask */
  goalView?: { alg?: string; mask?: Mask }
  /** how to hold the puzzle */
  hold?: string[]
  /** numbered sub-steps, each optionally with its own 3D demo */
  parts?: Part[]
  mistakes?: string[]
  /** "how do I know I'm done" checklist */
  check?: string[]
  /** link to another guide (e.g. the full 3x3 guide) */
  link?: { id: string; method: string; step?: string; label: string }
}

export interface Part {
  title: string
  text?: string[]
  /** numbered actions */
  do?: string[]
  demo?: Alg
  /** what you should see afterwards */
  see?: string
  warn?: string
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
