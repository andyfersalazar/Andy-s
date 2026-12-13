import { memo, useEffect, useState } from 'react'
import type { PuzzleInfo } from '../data/types'
import { snapshot } from '../lib/snapshot'
import { cam } from '../lib/cam'

type P = [number, number]
const C = { w: '#F4F4F0', r: '#EE3B3B', g: '#22B35E', y: '#FFD60A', o: '#FF8B1F', b: '#2F6BFF', p: '#8E44D6', s: '#C9CED8', k: '#121318' }

// isometric frame of a unit cube, viewBox 0..100
const S = 34
const ctr: P = [50, 52]
const iso = (x: number, y: number, z: number): P => [ctr[0] + (x - z) * S * 0.866, ctr[1] + (x + z) * S * 0.5 - y * S]
type Face = (s: number, t: number) => P
const FACES: { f: Face; shade: number }[] = [
  { f: (s, t) => iso(-1 + 2 * s, 1, -1 + 2 * t), shade: 1 }, // top
  { f: (s, t) => iso(-1 + 2 * s, 1 - 2 * t, 1), shade: 0.82 }, // front-left (z=+1)
  { f: (s, t) => iso(1, 1 - 2 * t, 1 - 2 * s), shade: 0.66 }, // right (x=+1)
]

const pts = (a: P[]) => a.map((p) => p.map((v) => v.toFixed(2)).join(',')).join(' ')

function shadeHex(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16)
  const f = (c: number) => Math.round(c * k).toString(16).padStart(2, '0')
  return `#${f((n >> 16) & 255)}${f((n >> 8) & 255)}${f(n & 255)}`
}

function Cells({ face, shade, cuts, colors, inset = 0.07 }: { face: Face; shade: number; cuts: [number[], number[]]; colors: (i: number, j: number) => string; inset?: number }) {
  const [xs, ys] = cuts
  const out = []
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < ys.length - 1; j++) {
      const a = xs[i] + inset * 0.5, b = xs[i + 1] - inset * 0.5, c = ys[j] + inset * 0.5, d = ys[j + 1] - inset * 0.5
      out.push(<polygon key={`${i}-${j}`} points={pts([face(a, c), face(b, c), face(b, d), face(a, d)])} fill={shadeHex(colors(i, j), shade)} />)
    }
  return <>{out}</>
}

const even = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n)

function IsoCube({ cuts, colors, body = C.k }: { cuts: [number[], number[]]; colors: string[]; body?: string }) {
  return (
    <g>
      {FACES.map(({ f, shade }, k) => (
        <g key={k}>
          <polygon points={pts([f(0, 0), f(1, 0), f(1, 1), f(0, 1)])} fill={shadeHex(body, shade * 1.4)} stroke={shadeHex(body, shade * 1.4)} strokeWidth="2.2" strokeLinejoin="round" />
          <Cells face={f} shade={shade} cuts={cuts} colors={() => colors[k]} />
        </g>
      ))}
    </g>
  )
}

function FacePatterns({ draw, body = C.k, colors }: { draw: (f: Face, k: number, col: string, shade: number) => JSX.Element; body?: string; colors: string[] }) {
  return (
    <g>
      {FACES.map(({ f, shade }, k) => (
        <g key={k}>
          <polygon points={pts([f(0, 0), f(1, 0), f(1, 1), f(0, 1)])} fill={shadeHex(body, shade * 1.4)} stroke={shadeHex(body, shade * 1.4)} strokeWidth="2.2" strokeLinejoin="round" />
          {draw(f, k, shadeHex(colors[k], shade), shade)}
        </g>
      ))}
    </g>
  )
}

function Glyph({ icon }: { icon: PuzzleInfo['icon'] }) {
  switch (icon) {
    case 'mirror': {
      const c: [number[], number[]] = [[0, 0.22, 0.62, 1], [0, 0.36, 0.7, 1]]
      return <IsoCube cuts={c} colors={['#E9ECF1', '#C3C9D3', '#9AA2B0']} body="#2A2F3A" />
    }
    case 'ghost': {
      const c: [number[], number[]] = [[0, 0.18, 0.55, 1], [0, 0.42, 0.8, 1]]
      return <IsoCube cuts={c} colors={['#D7DBE2', '#B3B9C5', '#8C93A1']} body="#1D212A" />
    }
    case 'axis':
    case 'windmill':
    case 'fisher':
      return (
        <FacePatterns
          colors={icon === 'axis' ? [C.w, C.g, C.r] : icon === 'fisher' ? [C.y, C.b, C.o] : [C.w, C.o, C.b]}
          draw={(f, k, col) => {
            const rot = icon === 'fisher' ? 0.5 : icon === 'axis' ? 0.33 : k === 0 ? 0.4 : 0.2
            const polys: P[][] = [
              [f(0.04, 0.04), f(0.96 - rot, 0.04), f(0.04, 0.96 - rot)],
              [f(0.96 - rot + 0.06, 0.04), f(0.96, 0.04), f(0.96, rot + 0.0), f(rot - 0.06 + 0.04, 0.96), f(0.04, 0.96), f(0.04, 0.96 - rot + 0.06)],
              [f(0.96, rot + 0.06), f(0.96, 0.96), f(rot + 0.04, 0.96)],
            ]
            return <>{polys.map((p, i) => <polygon key={i} points={pts(p)} fill={col} opacity={i === 1 ? 0.92 : 1} strokeLinejoin="round" />)}</>
          }}
        />
      )
    case 'gear':
      return (
        <FacePatterns
          colors={[C.w, C.r, C.b]}
          draw={(f, _k, col) => (
            <>
              {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b], i) => (
                <polygon key={i} points={pts([f(a * 0.62 + 0.04, b * 0.62 + 0.04), f(a * 0.62 + 0.34, b * 0.62 + 0.04), f(a * 0.62 + 0.34, b * 0.62 + 0.34), f(a * 0.62 + 0.04, b * 0.62 + 0.34)])} fill={col} />
              ))}
              <polygon points={pts([f(0.4, 0.4), f(0.6, 0.4), f(0.6, 0.6), f(0.4, 0.6)])} fill={col} />
              <polygon points={pts([f(0.43, 0.06), f(0.57, 0.06), f(0.57, 0.34), f(0.43, 0.34)])} fill={col} opacity={0.75} />
              <polygon points={pts([f(0.06, 0.43), f(0.34, 0.43), f(0.34, 0.57), f(0.06, 0.57)])} fill={col} opacity={0.75} />
            </>
          )}
        />
      )
    case 'ivy':
      return (
        <FacePatterns
          colors={[C.g, C.y, C.r]}
          draw={(f, _k, col) => {
            const leaf: P[] = []
            for (let i = 0; i <= 12; i++) { const t = i / 12; leaf.push(f(0.08 + t * 0.84, 0.92 - t * 0.84 + Math.sin(t * Math.PI) * -0.32)) }
            for (let i = 12; i >= 0; i--) { const t = i / 12; leaf.push(f(0.08 + t * 0.84, 0.92 - t * 0.84 + Math.sin(t * Math.PI) * 0.32)) }
            return (
              <>
                <polygon points={pts([f(0.04, 0.04), f(0.5, 0.04), f(0.04, 0.5)])} fill={shadeHex(col.length === 7 ? col : '#ffffff', 0.85)} />
                <polygon points={pts([f(0.96, 0.96), f(0.5, 0.96), f(0.96, 0.5)])} fill={shadeHex(col.length === 7 ? col : '#ffffff', 0.85)} />
                <polygon points={pts(leaf)} fill={col} />
              </>
            )
          }}
        />
      )
    case 'dino':
      return (
        <FacePatterns
          colors={[C.w, C.b, C.r]}
          draw={(f, k, col) => {
            const m: P = f(0.5, 0.5)
            const tri = [[f(0.07, 0.04), f(0.93, 0.04)], [f(0.96, 0.07), f(0.96, 0.93)], [f(0.93, 0.96), f(0.07, 0.96)], [f(0.04, 0.93), f(0.04, 0.07)]]
            const alt = [col, shadeHex([C.y, C.g, C.o][k], 0.9), col, shadeHex([C.y, C.g, C.o][k], 0.9)]
            return <>{tri.map((t, i) => <polygon key={i} points={pts([t[0], t[1], m])} fill={alt[i]} />)}</>
          }}
        />
      )
    case 'cuboid':
      return (
        <g transform="translate(0,10) scale(1,0.8)">
          <IsoCube cuts={[even(3), even(3)]} colors={[C.w, C.g, C.r]} />
        </g>
      )
    case 'sq1':
      return (
        <FacePatterns
          colors={[C.y, C.o, C.b]}
          draw={(f, k, col) => {
            if (k === 0) {
              const ang = [0, 30, 90, 120, 180, 210, 270, 300].map((a) => (a * Math.PI) / 180)
              const ray = (a: number): P => { const dx = Math.cos(a), dy = Math.sin(a); const s = 0.46 / Math.max(Math.abs(dx), Math.abs(dy)); return f(0.5 + dx * s, 0.5 + dy * s) }
              return <>{ang.map((a, i) => { const b = ang[(i + 1) % ang.length] + (i === ang.length - 1 ? Math.PI * 2 : 0); const mid = (a + b) / 2; return <polygon key={i} points={pts([f(0.5, 0.5), ray(a + 0.06), ray(mid), ray(b - 0.06)])} fill={i % 2 ? col : shadeHex(C.y, 0.85)} /> })}</>
            }
            return (
              <>
                <polygon points={pts([f(0.04, 0.04), f(0.3, 0.04), f(0.3, 0.3), f(0.04, 0.3)])} fill={col} />
                <polygon points={pts([f(0.34, 0.04), f(0.66, 0.04), f(0.66, 0.3), f(0.34, 0.3)])} fill={col} />
                <polygon points={pts([f(0.7, 0.04), f(0.96, 0.04), f(0.96, 0.3), f(0.7, 0.3)])} fill={col} />
                <polygon points={pts([f(0.04, 0.36), f(0.55, 0.36), f(0.55, 0.64), f(0.04, 0.64)])} fill={shadeHex(col.slice(0, 7), 0.8)} />
                <polygon points={pts([f(0.6, 0.36), f(0.96, 0.36), f(0.96, 0.64), f(0.6, 0.64)])} fill={shadeHex(col.slice(0, 7), 0.8)} />
                <polygon points={pts([f(0.04, 0.7), f(0.3, 0.7), f(0.3, 0.96), f(0.04, 0.96)])} fill={col} />
                <polygon points={pts([f(0.34, 0.7), f(0.66, 0.7), f(0.66, 0.96), f(0.34, 0.96)])} fill={col} />
                <polygon points={pts([f(0.7, 0.7), f(0.96, 0.7), f(0.96, 0.96), f(0.7, 0.96)])} fill={col} />
              </>
            )
          }}
        />
      )
    case 'clock': {
      const dials = []
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) {
          const cx = 26 + j * 24, cy = 26 + i * 24
          const a = ((i * 3 + j) * 47) % 360
          dials.push(
            <g key={`${i}${j}`}>
              <circle cx={cx} cy={cy} r={9.5} fill="#F4F4F0" />
              <line x1={cx} y1={cy} x2={cx + 7 * Math.sin((a * Math.PI) / 180)} y2={cy - 7 * Math.cos((a * Math.PI) / 180)} stroke="#EE3B3B" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx={cx} cy={cy} r={1.6} fill="#121318" />
            </g>,
          )
        }
      return (
        <g>
          <circle cx="50" cy="50" r="46" fill="#1F4FD1" />
          <circle cx="50" cy="50" r="46" fill="url(#clk)" />
          {dials}
          {[[38, 38], [62, 38], [38, 62], [62, 62]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2.6} fill={i % 3 ? '#FFD60A' : '#0B0C10'} />)}
        </g>
      )
    }
    case 'fto': {
      const T: P = [50, 6], B: P = [50, 94], L: P = [8, 50], R: P = [92, 50], M: P = [50, 50]
      const sub = (a: P, b: P, c: P, col: string, sh: number) => {
        const out = []
        const P2 = (i: number, j: number): P => [a[0] + ((b[0] - a[0]) * i) / 3 + ((c[0] - a[0]) * j) / 3, a[1] + ((b[1] - a[1]) * i) / 3 + ((c[1] - a[1]) * j) / 3]
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 3 - i; j++) {
            const tri = [P2(i, j), P2(i + 1, j), P2(i, j + 1)]
            const cc = tri.reduce((s, p) => [s[0] + p[0] / 3, s[1] + p[1] / 3] as P, [0, 0] as P)
            out.push(<polygon key={`a${i}${j}`} points={pts(tri.map((p) => [cc[0] + (p[0] - cc[0]) * 0.8, cc[1] + (p[1] - cc[1]) * 0.8] as P))} fill={shadeHex(col, sh)} />)
            if (i + j < 2) {
              const t2 = [P2(i + 1, j), P2(i + 1, j + 1), P2(i, j + 1)]
              const c2 = t2.reduce((s, p) => [s[0] + p[0] / 3, s[1] + p[1] / 3] as P, [0, 0] as P)
              out.push(<polygon key={`b${i}${j}`} points={pts(t2.map((p) => [c2[0] + (p[0] - c2[0]) * 0.8, c2[1] + (p[1] - c2[1]) * 0.8] as P))} fill={shadeHex(col, sh)} />)
            }
          }
        return out
      }
      return (
        <g>
          <polygon points={pts([T, R, B, L])} fill="#15171d" stroke="#15171d" strokeWidth="3" strokeLinejoin="round" />
          {sub(T, L, M, C.w, 1)}
          {sub(T, M, R, C.g, 0.85)}
          {sub(B, M, L, C.r, 0.8)}
          {sub(B, R, M, C.b, 0.7)}
        </g>
      )
    }
    case 'kilominx': {
      const pent = (r: number, rot = -90): P[] => Array.from({ length: 5 }, (_, i) => [50 + r * Math.cos(((rot + i * 72) * Math.PI) / 180), 52 + r * Math.sin(((rot + i * 72) * Math.PI) / 180)])
      const o = pent(44), inn = pent(20, 90)
      const cols = [C.w, C.p, C.y, C.g, C.r]
      return (
        <g>
          <polygon points={pts(o)} fill="#15171d" stroke="#15171d" strokeWidth="4" strokeLinejoin="round" />
          {o.map((p, i) => {
            const a = o[(i + 4) % 5], b = o[(i + 1) % 5]
            const m1: P = [(p[0] + a[0]) / 2, (p[1] + a[1]) / 2], m2: P = [(p[0] + b[0]) / 2, (p[1] + b[1]) / 2]
            const c: P = [p[0] * 0.38 + 50 * 0.62, p[1] * 0.38 + 52 * 0.62]
            const sh = (q: P): P => [q[0] + (c[0] - q[0]) * 0.07, q[1] + (c[1] - q[1]) * 0.07]
            return <polygon key={i} points={pts([sh(p), sh(m2), c, sh(m1)])} fill={cols[i]} />
          })}
          <polygon points={pts(inn)} fill="#15171d" opacity={0} />
        </g>
      )
    }
    case 'morphix': {
      const T: P = [50, 8], L: P = [10, 84], R: P = [90, 84], M: P = [56, 62]
      return (
        <g>
          <polygon points={pts([T, L, R])} fill="#15171d" stroke="#15171d" strokeWidth="4" strokeLinejoin="round" />
          <polygon points={pts([[50, 16], [16, 80], [53, 60]])} fill={C.r} />
          <polygon points={pts([[52, 16], [86, 80], [58, 60]])} fill={shadeHex(C.y, 0.8)} />
          <polygon points={pts([[20, 82], [84, 82], [56, 66]])} fill={shadeHex(C.g, 0.7)} />
          <path d="M33 47 Q 50 58 66 46" stroke="#15171d" strokeWidth="3" fill="none" />
          <path d="M38 70 Q 54 64 70 72" stroke="#15171d" strokeWidth="3" fill="none" />
          <circle cx={M[0]} cy={M[1]} r={0} />
        </g>
      )
    }
    default:
      return <IsoCube cuts={[even(3), even(3)]} colors={[C.w, C.g, C.r]} />
  }
}

function SimImg({ p, size }: { p: PuzzleInfo; size: number }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    const id = requestIdleCallbackSafe(() =>
      setUrl(
        snapshot({
          sim: p.sim!.kind,
          size: p.sim!.size,
          w: size,
          h: size,
          ...cam(p.sim!.kind),
          zoom: p.sim!.kind === 'pyraminx' ? 1.12 : 1,
        }),
      ),
    )
    return () => cancelIdle(id)
  }, [p, size])
  return url ? <img src={url} alt={p.name} width={size} height={size} className="h-full w-full object-contain" draggable={false} /> : <div className="h-full w-full" />
}

const requestIdleCallbackSafe = (fn: () => void) => ((window as any).requestIdleCallback ? (window as any).requestIdleCallback(fn, { timeout: 300 }) : window.setTimeout(fn, 16))
const cancelIdle = (id: number) => ((window as any).cancelIdleCallback ? (window as any).cancelIdleCallback(id) : clearTimeout(id))

export const PuzzleArt = memo(function PuzzleArt({ p, size = 96, className = '' }: { p: PuzzleInfo; size?: number; className?: string }) {
  return (
    <div className={`relative ${className}`} style={{ width: size, height: size }}>
      {p.sim ? (
        <SimImg p={p} size={size} />
      ) : (
        <svg viewBox="0 0 100 100" width={size} height={size}>
          <defs>
            <radialGradient id="clk" cx="35%" cy="30%" r="80%">
              <stop offset="0" stopColor="#fff" stopOpacity=".18" />
              <stop offset="1" stopColor="#000" stopOpacity=".25" />
            </radialGradient>
          </defs>
          <Glyph icon={p.icon} />
        </svg>
      )}
    </div>
  )
})
