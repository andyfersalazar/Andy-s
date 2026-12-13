const rnd = (n: number) => Math.floor(Math.random() * n)
const pick = <T,>(a: T[]) => a[rnd(a.length)]
const SUF = ['', "'", '2']

function nxn(n: number, len: number, faces = ['R', 'L', 'U', 'D', 'F', 'B']): string {
  const axis: Record<string, number> = { R: 0, L: 0, U: 1, D: 1, F: 2, B: 2 }
  const maxDepth = Math.floor(n / 2)
  const out: string[] = []
  let lastAxis = -1
  const used = new Set<string>()
  while (out.length < len) {
    const f = pick(faces)
    const d = n <= 3 ? 1 : 1 + rnd(maxDepth)
    const key = f + d
    if (axis[f] === lastAxis && used.has(key)) continue
    if (axis[f] !== lastAxis) { used.clear(); lastAxis = axis[f] }
    used.add(key)
    const name = d === 1 ? f : d === 2 ? `${f}w` : `${d}${f}w`
    out.push(name + pick(SUF))
  }
  return out.join(' ')
}

function pyraminx(): string {
  const out: string[] = []
  let last = ''
  while (out.length < 10) {
    const f = pick(['U', 'L', 'R', 'B'])
    if (f === last) continue
    last = f
    out.push(f + pick(['', "'"]))
  }
  for (const t of ['u', 'l', 'r', 'b']) { const k = rnd(3); if (k) out.push(t + (k === 2 ? "'" : '')) }
  return out.join(' ')
}

function skewb(): string {
  const out: string[] = []
  let last = ''
  while (out.length < 10) {
    const f = pick(['R', 'U', 'L', 'B'])
    if (f === last) continue
    last = f
    out.push(f + pick(['', "'"]))
  }
  return out.join(' ')
}

function megaminx(): string {
  const lines: string[] = []
  for (let l = 0; l < 7; l++) {
    const parts: string[] = []
    for (let i = 0; i < 10; i++) parts.push((i % 2 ? 'D' : 'R') + pick(['++', '--']))
    parts.push(pick(['U', "U'"]))
    lines.push(parts.join(' '))
  }
  return lines.join('\n')
}

function clock(): string {
  const v = () => { const k = rnd(12) - 5; return `${Math.abs(k)}${k < 0 ? '-' : '+'}` }
  const a = ['UR', 'DR', 'DL', 'UL', 'U', 'R', 'D', 'L', 'ALL'].map((p) => p + v())
  const b = ['U', 'R', 'D', 'L', 'ALL'].map((p) => p + v())
  const pins = ['UR', 'DR', 'DL', 'UL'].filter(() => rnd(2))
  return [...a, 'y2', ...b, ...pins].join(' ')
}

function sq1(): string {
  // 12 slots per layer, value = piece id; corners take 2 slots
  let top = [1, 1, 2, 3, 3, 4, 5, 5, 6, 7, 7, 8]
  let bot = [9, 9, 10, 11, 11, 12, 13, 13, 14, 15, 15, 16]
  const rotL = (l: number[], k: number) => l.map((_, i) => l[(((i - k) % 12) + 12) % 12])
  const ok = (l: number[]) => l[11] !== l[0] && l[5] !== l[6]
  const out: string[] = []
  let guard = 0
  while (out.length < 12 && guard++ < 5000) {
    const a = rnd(12) - 5, b = rnd(12) - 5
    if (a === 0 && b === 0) continue
    const t = rotL(top, a), d = rotL(bot, b)
    if (!ok(t) || !ok(d)) continue
    const nt = t.slice(), nd = d.slice()
    for (let i = 6; i < 12; i++) { nt[i] = d[17 - i]; nd[i] = t[17 - i] }
    top = nt; bot = nd
    out.push(`(${a},${b}) /`)
  }
  return out.join(' ')
}

function fto(): string {
  const faces = ['U', 'F', 'R', 'L', 'B', 'D', 'BR', 'BL']
  const out: string[] = []
  let last = ''
  while (out.length < 25) {
    const f = pick(faces)
    if (f === last) continue
    last = f
    out.push(f + pick(['', "'"]))
  }
  return out.join(' ')
}

export function scramble(puzzleId: string): string {
  switch (puzzleId) {
    case '222': return nxn(2, 11, ['R', 'U', 'F'])
    case '333': return nxn(3, 21)
    case '444': return nxn(4, 40)
    case '555': return nxn(5, 60)
    case '666': return nxn(6, 80)
    case '777': return nxn(7, 100)
    case 'pyram': return pyraminx()
    case 'skewb': return skewb()
    case 'minx': return megaminx()
    case 'clock': return clock()
    case 'sq1': return sq1()
    case 'fto': return fto()
    case 'kilominx': return megaminx()
    case 'ivy': case 'dino': case 'redi': return skewb()
    case 'floppy': return Array.from({ length: 8 }, () => pick(['R2', 'L2', 'F2', 'B2'])).join(' ')
    case 'domino': return nxn(3, 15, ['U', 'D']).split(' ').map((m, i) => (i % 2 ? pick(['R2', 'L2', 'F2', 'B2']) : m)).join(' ')
    default: return nxn(3, 21)
  }
}
