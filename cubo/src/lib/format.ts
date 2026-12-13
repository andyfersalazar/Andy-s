export function fmtTime(ms: number | null, penalty: 0 | 2 | -1 = 0): string {
  if (penalty === -1) return 'DNF'
  if (ms === null || !isFinite(ms)) return '—'
  const t = ms + (penalty === 2 ? 2000 : 0)
  const cs = Math.floor(t / 10)
  const s = Math.floor(cs / 100)
  const m = Math.floor(s / 60)
  const h = Math.floor(m / 60)
  const c = String(cs % 100).padStart(2, '0')
  if (h) return `${h}:${String(m % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}.${c}`
  if (m) return `${m}:${String(s % 60).padStart(2, '0')}.${c}${penalty === 2 ? '+' : ''}`
  return `${s}.${c}${penalty === 2 ? '+' : ''}`
}

export function fmtTarget(sec: number): string {
  if (sec >= 60) {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return s ? `${m}:${String(s).padStart(2, '0')}` : `${m}:00`
  }
  return `${sec}s`
}
