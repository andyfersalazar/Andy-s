import type { SimKind } from '../engine/puzzles'
export function cam(sim: SimKind): { yaw: number; pitch: number } {
  if (sim === 'pyraminx') return { yaw: -0.82, pitch: 0.22 }
  if (sim === 'megaminx') return { yaw: -0.3, pitch: 0.62 }
  return { yaw: -0.62, pitch: 0.5 }
}
