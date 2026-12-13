import type { PuzzleInfo } from './types'
import { P333 } from './p333'
import { P222, P444_INFO, P555_INFO, P666_INFO, P777_INFO } from './pbig'
import { PYRAMINX, SKEWB_INFO, MEGAMINX, SQ1, CLOCK, FTO } from './pother'
import { MODS } from './pmods'

export const PUZZLES: PuzzleInfo[] = [
  P333, P222, P444_INFO, P555_INFO, P666_INFO, P777_INFO,
  PYRAMINX, SKEWB_INFO, MEGAMINX, SQ1, CLOCK, FTO,
  ...MODS,
]

const byId = new Map(PUZZLES.map((p) => [p.id, p]))
export const getPuzzle = (id: string) => byId.get(id) ?? P333

export const FAMILY_LABEL: Record<PuzzleInfo['family'], string> = {
  wca: 'Oficial WCA',
  'wca-next': 'WCA 2027',
  mod: 'Shape mod',
  other: 'Otros',
}

export function findGoal(p: PuzzleInfo, goalId: string) {
  return p.goals.find((g) => g.id === goalId) ?? p.goals[0]
}
export function findMethod(p: PuzzleInfo, id: string) {
  return p.methods.find((m) => m.id === id) ?? p.methods[0]
}
export function goalSteps(p: PuzzleInfo, goalId: string) {
  const g = findGoal(p, goalId)
  const m = findMethod(p, g.methodId)
  const steps = g.learn.map((id) => m.steps.find((s) => s.id === id)).filter(Boolean) as typeof m.steps
  return { goal: g, method: m, steps }
}
