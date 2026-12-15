/**
 * Flat notation diagram for a cube move: the front face as a grid, the turning layer highlighted
 * and an arrow showing the direction. Works for R L U D F B, wide (Rw, r, 3Rw), inner slices (2R, 3R),
 * M E S and x y z.
 */
export function MoveIcon({ tok, size = 44, accent = '#3D5AFE' }: { tok: string; size?: number; accent?: string }) {
  const m = /^(\d*)([URFDLBurfdlbMESxyz])(w?)(\d*)('?)$/.exec(tok)
  if (!m) return null
  const [, pre, f, w, amt, prime] = m
  const up = f.toUpperCase()
  const half = amt === '2'
  const ccw = !!prime
  const n = pre ? 4 : 3
  // which columns/rows (indices on an n-grid, 0 = left/top) move
  let layers: number[] = []
  let kind: 'col' | 'row' | 'face' = 'col'
  const wide = f !== up || !!w
  const k = pre ? parseInt(pre, 10) : wide ? 2 : 1
  const fromEdge = (count: number, inner: boolean) => (inner ? [count - 1] : Array.from({ length: count }, (_, i) => i))
  const pick = (count: number) => fromEdge(Math.min(count, n), !!pre && !w)
  if (up === 'R') { kind = 'col'; layers = pick(k).map((i) => n - 1 - i) }
  else if (up === 'L') { kind = 'col'; layers = pick(k) }
  else if (up === 'U') { kind = 'row'; layers = pick(k) }
  else if (up === 'D') { kind = 'row'; layers = pick(k).map((i) => n - 1 - i) }
  else if (f === 'M') { kind = 'col'; layers = [1] }
  else if (f === 'E') { kind = 'row'; layers = [1] }
  else if (f === 'x') { kind = 'col'; layers = [0, 1, 2] }
  else if (f === 'y') { kind = 'row'; layers = [0, 1, 2] }
  else kind = 'face'

  // direction: unit vector on screen (y down)
  let dir: [number, number] = [0, 0]
  let cw = true
  if (up === 'R' || f === 'x') dir = [0, -1]
  else if (up === 'L' || f === 'M') dir = [0, 1]
  else if (up === 'U' || f === 'y') dir = [-1, 0]
  else if (up === 'D' || f === 'E') dir = [1, 0]
  else if (up === 'F' || f === 'S' || f === 'z') cw = true
  else if (up === 'B') cw = false
  if (ccw) { dir = [-dir[0], -dir[1]]; cw = !cw }

  const S = 100, pad = 10, cell = (S - pad * 2) / n
  const tiles = []
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      const on = kind === 'face' ? (up === 'B' ? false : f === 'S' ? r === 1 || c === 1 : true) : kind === 'col' ? layers.includes(c) : layers.includes(r)
      tiles.push(<rect key={`${r}-${c}`} x={pad + c * cell + 2} y={pad + r * cell + 2} width={cell - 4} height={cell - 4} rx={cell * 0.18} fill={on ? accent : '#DCE1EA'} opacity={on ? (f === 'S' && !(r === 1 && c === 1) ? 0.55 : 1) : 1} />)
    }

  let arrow: JSX.Element
  const stroke = '#0D1321'
  if (kind === 'face') {
    // curved arrow around the centre
    const r0 = 30, a0 = cw ? -150 : -30, a1 = cw ? 60 : -240
    const P = (a: number) => [50 + r0 * Math.cos((a * Math.PI) / 180), 50 + r0 * Math.sin((a * Math.PI) / 180)]
    const [x0, y0] = P(a0), [x1, y1] = P(a1)
    const tang = ((a1 + (cw ? 90 : -90)) * Math.PI) / 180
    const hx = x1 + Math.cos(tang) * 9, hy = y1 + Math.sin(tang) * 9
    const nx = Math.cos(tang + Math.PI / 2) * 7, ny = Math.sin(tang + Math.PI / 2) * 7
    arrow = (
      <g>
        <path d={`M${x0} ${y0} A${r0} ${r0} 0 1 ${cw ? 1 : 0} ${x1} ${y1}`} fill="none" stroke="#fff" strokeWidth="11" strokeLinecap="round" />
        <path d={`M${x0} ${y0} A${r0} ${r0} 0 1 ${cw ? 1 : 0} ${x1} ${y1}`} fill="none" stroke={stroke} strokeWidth="6" strokeLinecap="round" strokeDasharray={up === 'B' ? '2 9' : undefined} />
        <polygon points={`${hx},${hy} ${x1 + nx},${y1 + ny} ${x1 - nx},${y1 - ny}`} fill={stroke} stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      </g>
    )
  } else {
    const ls = layers.map((i) => pad + i * cell + cell / 2)
    const mid = ls.reduce((a, b) => a + b, 0) / ls.length
    const len = 30
    const cx = kind === 'col' ? mid : 50, cy = kind === 'row' ? mid : 50
    const x0 = cx - dir[0] * len, y0 = cy - dir[1] * len, x1 = cx + dir[0] * len, y1 = cy + dir[1] * len
    const hx = x1 + dir[0] * 11, hy = y1 + dir[1] * 11
    const nx = -dir[1] * 9, ny = dir[0] * 9
    arrow = (
      <g>
        <line x1={x0} y1={y0} x2={x1} y2={y1} stroke="#fff" strokeWidth="11" strokeLinecap="round" />
        <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={stroke} strokeWidth="6" strokeLinecap="round" />
        <polygon points={`${hx},${hy} ${x1 + nx},${y1 + ny} ${x1 - nx},${y1 - ny}`} fill={stroke} stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      </g>
    )
  }
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="shrink-0" aria-hidden>
      <rect x="3" y="3" width="94" height="94" rx="18" fill="#fff" stroke="#D5DAE3" strokeWidth="2" strokeDasharray={up === 'B' ? '5 5' : undefined} />
      {tiles}
      {arrow}
      {half && (
        <g>
          <circle cx="82" cy="82" r="13" fill={accent} stroke="#fff" strokeWidth="3" />
          <text x="82" y="87.5" textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff" fontFamily="Inter Variable, system-ui">2</text>
        </g>
      )}
    </svg>
  )
}
