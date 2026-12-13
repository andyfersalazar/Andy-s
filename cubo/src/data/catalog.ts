import type { PuzzleInfo } from './types'
import { P333 } from './p333'
import { P222, P444_INFO, P555_INFO, P666_INFO, P777_INFO } from './pbig'
import { PYRAMINX, SKEWB_INFO, MEGAMINX, SQ1, CLOCK, FTO } from './pother'
import { MODS } from './pmods'
import type { Step } from './types'
import { lblSteps, bigFull } from './guides'
import { STEPS_222, STEPS_PYRA, STEPS_SKEWB, STEPS_MINX, STEPS_CLOCK, STEPS_SQ1 } from './guidesOther'

export const PUZZLES: PuzzleInfo[] = [
  P333, P222, P444_INFO, P555_INFO, P666_INFO, P777_INFO,
  PYRAMINX, SKEWB_INFO, MEGAMINX, SQ1, CLOCK, FTO,
  ...MODS,
]

/** Swap in the detailed beginner guides and keep every goal pointing at real steps. */
function useGuide(pid: string, mid: string, steps: Step[], pre?: string) {
  const p = PUZZLES.find((x) => x.id === pid)
  const m = p?.methods.find((x) => x.id === mid)
  if (!p || !m) return
  m.steps = steps
  const ids = new Set(steps.map((x) => x.id))
  for (const g of p.goals) {
    if (g.methodId !== mid) continue
    if (g.kind === 'first') { g.learn = steps.map((x) => x.id); continue }
    const out: string[] = []
    for (const id of g.learn) {
      if (ids.has(id)) out.push(id)
      else if (pre && id === `${pre}-c`) out.push(`${pre}-c1`, `${pre}-c5`)
      else if (pre && id === `${pre}-par`) out.push(`${pre}-poll`, `${pre}-ppll`)
    }
    g.learn = [...new Set(out.filter((x) => ids.has(x)))]
    if (!g.learn.length) g.learn = steps.slice(0, 3).map((x) => x.id)
  }
}
useGuide('333', 'lbl', lblSteps(3, 'lbl'))
useGuide('222', 'lbl2', STEPS_222)
useGuide('444', 'red4', bigFull(4, 'r4'), 'r4')
useGuide('555', 'red5', bigFull(5, 'r5'), 'r5')
useGuide('666', 'red6', bigFull(6, 'r6'), 'r6')
useGuide('777', 'red7', bigFull(7, 'r7'), 'r7')
useGuide('pyram', 'lbl-p', STEPS_PYRA)
useGuide('skewb', 'sarah-b', STEPS_SKEWB)
useGuide('minx', 'minx-b', STEPS_MINX)
useGuide('clock', 'clock-b', STEPS_CLOCK)
useGuide('sq1', 'vdb', STEPS_SQ1)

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
