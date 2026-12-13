export interface Solve { id: string; t: number; p: 0 | 2 | -1; s: string; d: number }

export const value = (x: Solve) => (x.p === -1 ? Infinity : x.t + (x.p === 2 ? 2000 : 0))

/** WCA-style trimmed average of the last n (drops 5% each side, min 1). */
export function avgOf(solves: Solve[], n: number): number | null {
  if (solves.length < n) return null
  const v = solves.slice(-n).map(value).sort((a, b) => a - b)
  const trim = n <= 5 ? 1 : Math.ceil(n * 0.05)
  const mid = v.slice(trim, n - trim)
  if (mid.some((x) => !isFinite(x))) return Infinity
  return mid.reduce((a, b) => a + b, 0) / mid.length
}
export function meanOf(solves: Solve[], n: number): number | null {
  if (solves.length < n) return null
  const v = solves.slice(-n).map(value)
  if (v.some((x) => !isFinite(x))) return Infinity
  return v.reduce((a, b) => a + b, 0) / n
}
export function best(solves: Solve[]): number | null {
  let b = Infinity
  for (const s of solves) b = Math.min(b, value(s))
  return solves.length ? b : null
}
export function bestAvg(solves: Solve[], n: number): number | null {
  if (solves.length < n) return null
  let b = Infinity
  for (let i = n; i <= solves.length; i++) {
    const a = n === 3 ? meanOf(solves.slice(0, i), 3) : avgOf(solves.slice(0, i), n)
    if (a !== null) b = Math.min(b, a)
  }
  return b
}
/** Main metric for a goal format */
export function formatMetric(solves: Solve[], format: string): number | null {
  if (format === 'Mo3') return meanOf(solves, 3)
  if (format === 'Ao5') return avgOf(solves, 5)
  return best(solves)
}
export const fmtMs = (ms: number | null) => (ms === null ? null : ms)
