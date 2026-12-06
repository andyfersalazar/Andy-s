import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { PieceChar } from '../data/types'
import { PieceSvg } from './Pieces'
import { haptic, sfx } from '../lib/sound'

export type Position = Record<string, PieceChar>
export interface Marker { sq: string; kind: 'star' | 'danger' | 'hint' | 'goal' }
export interface Arrow { from: string; to: string; color?: string }

export interface BoardProps {
  position: Position
  orientation?: 'w' | 'b'
  /** which colour the user may move; null = view only */
  movable?: 'w' | 'b' | null
  legalFor?: (from: string) => string[]
  onMove?: (from: string, to: string, promotion?: 'q' | 'r' | 'b' | 'n') => void
  needsPromotion?: (from: string, to: string) => boolean
  lastMove?: [string, string] | null
  check?: string | null
  markers?: Marker[]
  arrows?: Arrow[]
  theme?: string
  coords?: boolean
  showLegal?: boolean
  /** bump to shake the piece on `shake.sq` */
  shake?: { sq: string; n: number } | null
  /** brief square tint: good / bad feedback */
  flash?: { sq: string; tone: 'good' | 'bad'; n: number } | null
}

const FILES = 'abcdefgh'
const sqXY = (sq: string): [number, number] => [sq.charCodeAt(0) - 97, sq.charCodeAt(1) - 49]

interface Tracked { id: number; p: PieceChar; sq: string; born?: boolean }
interface Ghost { id: number; p: PieceChar; sq: string }
interface Burst { id: number; sq: string; dark: boolean }

let uid = 1

/** Keeps stable ids for pieces across positions so moves animate as slides. */
function reconcile(prev: Tracked[], next: Position, last?: [string, string] | null) {
  const entries = Object.entries(next) as [string, PieceChar][]
  const out: Tracked[] = []
  const pool = [...prev]
  const pending: [string, PieceChar][] = []
  // 1. unchanged squares
  for (const [sq, p] of entries) {
    const i = pool.findIndex(t => t.sq === sq && t.p === p)
    if (i >= 0) { out.push({ ...pool[i], born: false }); pool.splice(i, 1) } else pending.push([sq, p])
  }
  // 2. promotion: pawn from last.from becomes the new piece on last.to
  if (last) {
    const pi = pending.findIndex(([sq]) => sq === last[1])
    const oi = pool.findIndex(t => t.sq === last[0] && t.p.toLowerCase() === 'p')
    if (pi >= 0 && oi >= 0) {
      const [sq, p] = pending[pi]
      const samecolor = (p === p.toUpperCase()) === (pool[oi].p === 'P')
      if (samecolor && p.toLowerCase() !== 'p') { out.push({ id: pool[oi].id, p, sq }); pool.splice(oi, 1); pending.splice(pi, 1) }
    }
  }
  // 3. moved pieces: nearest same-kind piece
  for (const [sq, p] of pending) {
    const [x, y] = sqXY(sq)
    let best = -1, bd = 1e9
    pool.forEach((t, i) => {
      if (t.p !== p) return
      const [tx, ty] = sqXY(t.sq)
      const d = Math.abs(tx - x) + Math.abs(ty - y) + (last && t.sq === last[0] && sq === last[1] ? -100 : 0)
      if (d < bd) { bd = d; best = i }
    })
    if (best >= 0) { out.push({ id: pool[best].id, p, sq }); pool.splice(best, 1) } else out.push({ id: uid++, p, sq, born: true })
  }
  return { pieces: out, removed: pool }
}

export function Board(props: BoardProps) {
  const {
    position, orientation = 'w', movable = null, legalFor, onMove, needsPromotion,
    lastMove, check, markers = [], arrows = [], theme = 'esmeralda', coords = true, showLegal = true, shake, flash,
  } = props

  const boardRef = useRef<HTMLDivElement>(null)
  const pieceEls = useRef(new Map<number, HTMLDivElement>())
  const trackedRef = useRef<Tracked[]>([])
  const [tracked, setTracked] = useState<Tracked[]>(() => {
    const t = reconcile([], position).pieces
    trackedRef.current = t
    return t
  })
  const [ghosts, setGhosts] = useState<Ghost[]>([])
  const [bursts, setBursts] = useState<Burst[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [targets, setTargets] = useState<string[]>([])
  const [hover, setHover] = useState<string | null>(null)
  const [promo, setPromo] = useState<{ from: string; to: string; color: 'w' | 'b' } | null>(null)
  const instantId = useRef<number | null>(null)
  const drag = useRef<{ id: number; from: string; x0: number; y0: number; active: boolean; pointer: number } | null>(null)
  const [draggingId, setDraggingId] = useState<number | null>(null)

  const flip = orientation === 'b'
  const toView = useCallback((sq: string): [number, number] => {
    const [f, r] = sqXY(sq)
    return flip ? [7 - f, r] : [f, 7 - r]
  }, [flip])

  // Reconcile on position change
  useLayoutEffect(() => {
    const { pieces, removed } = reconcile(trackedRef.current, position, lastMove)
    trackedRef.current = pieces
    setTracked(pieces)
    if (removed.length) {
      const gs = removed.map(r => ({ id: r.id, p: r.p, sq: r.sq }))
      setGhosts(g => [...g, ...gs])
      setBursts(b => [...b, ...gs.map(g => ({ id: uid++, sq: g.sq, dark: g.p === g.p.toLowerCase() }))])
      const ids = new Set(gs.map(g => g.id))
      setTimeout(() => setGhosts(g => g.filter(x => !ids.has(x.id))), 420)
    }
    setSelected(null); setTargets([])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position])

  useEffect(() => {
    if (!bursts.length) return
    const t = setTimeout(() => setBursts([]), 700)
    return () => clearTimeout(t)
  }, [bursts])

  // Clear the "instant" flag after the frame that used it
  useEffect(() => {
    if (instantId.current == null) return
    const id = requestAnimationFrame(() => { instantId.current = null })
    return () => cancelAnimationFrame(id)
  })

  const colorOf = (p: PieceChar) => (p === p.toUpperCase() ? 'w' : 'b')
  const canMove = (sq: string) => {
    const p = position[sq]
    return !!p && !!movable && colorOf(p) === movable
  }

  const squareAt = (clientX: number, clientY: number): string | null => {
    const el = boardRef.current; if (!el) return null
    const r = el.getBoundingClientRect()
    const vx = Math.floor(((clientX - r.left) / r.width) * 8)
    const vy = Math.floor(((clientY - r.top) / r.height) * 8)
    if (vx < 0 || vx > 7 || vy < 0 || vy > 7) return null
    const f = flip ? 7 - vx : vx
    const rk = flip ? vy : 7 - vy
    return FILES[f] + (rk + 1)
  }

  const select = (sq: string) => {
    setSelected(sq)
    setTargets(legalFor ? legalFor(sq) : [])
    sfx.select()
  }

  const commit = (from: string, to: string, instant: boolean) => {
    const p = position[from]
    if (needsPromotion?.(from, to)) {
      promoFrom.current = from
      setPromo({ from, to, color: colorOf(p) })
      if (instant) snapBack()
      return
    }
    const t = trackedRef.current.find(x => x.sq === from)
    if (instant && t) instantId.current = t.id
    setSelected(null); setTargets([])
    onMove?.(from, to)
    // If the parent rejected the move, the piece is still on `from`: put it back.
    if (t) requestAnimationFrame(() => {
      const now = trackedRef.current.find(x => x.id === t.id)
      if (now && now.sq === from) restore(t.id, from)
    })
  }

  /** Put a piece element back on its square (after a cancelled drag). */
  const restore = (id: number, sq: string) => {
    const el = pieceEls.current.get(id)
    if (!el) return
    const [vx, vy] = toView(sq)
    el.style.transition = ''
    el.style.transform = `translate(${vx * 100}%, ${vy * 100}%)`
  }
  const snapBack = () => {
    const t = trackedRef.current.find(x => x.sq === promoFrom.current)
    if (t) restore(t.id, t.sq)
  }
  const promoFrom = useRef<string | null>(null)

  const onPointerDown = (e: React.PointerEvent) => {
    if (promo) return
    if (e.button !== 0 && e.pointerType === 'mouse') return
    const sq = squareAt(e.clientX, e.clientY)
    if (!sq) return
    if (selected && targets.includes(sq)) { commit(selected, sq, false); return }
    if (canMove(sq)) {
      if (selected !== sq) select(sq)
      const t = tracked.find(x => x.sq === sq)
      if (t) {
        drag.current = { id: t.id, from: sq, x0: e.clientX, y0: e.clientY, active: false, pointer: e.pointerId }
        ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
      }
      return
    }
    if (selected) {
      // tapped an illegal square: tiny feedback, then deselect
      if (position[selected] && sq !== selected) { sfx.illegal(); haptic(12) }
      setSelected(null); setTargets([])
    }
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d || d.pointer !== e.pointerId) return
    const dx = e.clientX - d.x0, dy = e.clientY - d.y0
    if (!d.active && Math.hypot(dx, dy) < 5) return
    if (!d.active) { d.active = true; setDraggingId(d.id); haptic(6) }
    const el = pieceEls.current.get(d.id)
    const bd = boardRef.current
    if (el && bd) {
      const r = bd.getBoundingClientRect()
      const s = r.width / 8
      const lift = e.pointerType === 'touch' ? s * 0.55 : 0
      const x = e.clientX - r.left - s / 2
      const y = e.clientY - r.top - s / 2 - lift
      el.style.transition = 'none'
      el.style.transform = `translate(${x}px, ${y}px) scale(1.18)`
    }
    const over = squareAt(e.clientX, e.clientY - (e.pointerType === 'touch' ? (boardRef.current?.clientWidth ?? 0) / 16 * 1.1 : 0))
    setHover(over)
  }

  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d || d.pointer !== e.pointerId) return
    drag.current = null
    setDraggingId(null)
    setHover(null)
    if (!d.active) return // it was a tap: selection already handled
    const lift = e.pointerType === 'touch' ? (boardRef.current?.clientWidth ?? 0) / 16 * 1.1 : 0
    const to = squareAt(e.clientX, e.clientY - lift)
    const el = pieceEls.current.get(d.id)
    if (to && to !== d.from && targets.includes(to)) {
      if (el && boardRef.current) {
        // land exactly on the target square, no slide
        const [vx, vy] = toView(to)
        el.style.transition = 'transform 90ms ease-out'
        el.style.transform = `translate(${vx * 100}%, ${vy * 100}%)`
      }
      commit(d.from, to, true)
    } else {
      if (to && to !== d.from) { sfx.illegal(); haptic([10, 30, 10]) }
      restore(d.id, d.from)
    }
  }

  const choosePromo = (pc: 'q' | 'r' | 'b' | 'n') => {
    if (!promo) return
    const { from, to } = promo
    setPromo(null); setSelected(null); setTargets([])
    onMove?.(from, to, pc)
  }

  // Shake feedback
  const [shakeId, setShakeId] = useState<number | null>(null)
  useEffect(() => {
    if (!shake) return
    const t = trackedRef.current.find(x => x.sq === shake.sq)
    if (!t) return
    setShakeId(null)
    const r = requestAnimationFrame(() => setShakeId(t.id))
    const tm = setTimeout(() => setShakeId(null), 500)
    return () => { cancelAnimationFrame(r); clearTimeout(tm) }
  }, [shake?.n]) // eslint-disable-line react-hooks/exhaustive-deps

  // Marker collection animation
  const prevMarkers = useRef<Marker[]>(markers)
  const [collected, setCollected] = useState<{ sq: string; key: number }[]>([])
  useEffect(() => {
    const gone = prevMarkers.current.filter(m => m.kind === 'star' && !markers.some(n => n.sq === m.sq && n.kind === 'star'))
    prevMarkers.current = markers
    if (gone.length) {
      const items = gone.map(g => ({ sq: g.sq, key: uid++ }))
      setCollected(c => [...c, ...items])
      setTimeout(() => setCollected(c => c.filter(x => !items.includes(x))), 900)
    }
  }, [markers])

  const squares = useMemo(() => {
    const arr: { sq: string; vx: number; vy: number; dark: boolean }[] = []
    for (let vy = 0; vy < 8; vy++) for (let vx = 0; vx < 8; vx++) {
      const f = flip ? 7 - vx : vx
      const r = flip ? vy : 7 - vy
      arr.push({ sq: FILES[f] + (r + 1), vx, vy, dark: (f + r) % 2 === 0 })
    }
    return arr
  }, [flip])

  const markerMap = useMemo(() => {
    const m = new Map<string, Marker['kind'][]>()
    for (const mk of markers) m.set(mk.sq, [...(m.get(mk.sq) ?? []), mk.kind])
    return m
  }, [markers])

  return (
    <div className={`board theme-${theme}`} data-flip={flip || undefined}>
      <div
        ref={boardRef}
        className="board-grid"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onContextMenu={e => e.preventDefault()}
        role="grid"
        aria-label="Tablero de ajedrez"
      >
        {squares.map(({ sq, vx, vy, dark }) => {
          const isLast = lastMove && (lastMove[0] === sq || lastMove[1] === sq)
          const isSel = selected === sq
          const isTarget = showLegal && targets.includes(sq)
          const occupied = !!position[sq]
          const mk = markerMap.get(sq)
          return (
            <div
              key={sq}
              className={`sq ${dark ? 'd' : 'l'}${isLast ? ' last' : ''}${isSel ? ' sel' : ''}${hover === sq && draggingId != null ? ' hover' : ''}${check === sq ? ' check' : ''}${mk?.includes('danger') ? ' danger' : ''}${mk?.includes('goal') ? ' goal' : ''}${mk?.includes('hint') ? ' hint' : ''}`}
              style={{ gridColumn: vx + 1, gridRow: vy + 1 }}
            >
              {flash && flash.sq === sq && <span key={flash.n} className={`flash ${flash.tone}`} />}
              {coords && vx === 0 && <span className="co rank">{sq[1]}</span>}
              {coords && vy === 7 && <span className="co file">{sq[0]}</span>}
              {isTarget && (occupied ? <span className="cap-ring" /> : <span className="dot" style={{ animationDelay: `${Math.min(targets.indexOf(sq), 8) * 14}ms` }} />)}
              {mk?.includes('star') && <StarMarker />}
            </div>
          )
        })}

        {collected.map(c => {
          const [vx, vy] = toView(c.sq)
          return (
            <div key={c.key} className="collect" style={{ left: `${vx * 12.5}%`, top: `${vy * 12.5}%` }}>
              <StarMarker />
              {Array.from({ length: 8 }).map((_, i) => <i key={i} style={{ ['--a' as string]: `${i * 45}deg` }} />)}
            </div>
          )
        })}

        {ghosts.map(g => {
          const [vx, vy] = toView(g.sq)
          return (
            <div key={'g' + g.id} className="piece ghost" style={{ transform: `translate(${vx * 100}%, ${vy * 100}%)` }}>
              <PieceSvg piece={g.p} />
            </div>
          )
        })}

        {bursts.map(b => {
          const [vx, vy] = toView(b.sq)
          return (
            <div key={b.id} className={`burst${b.dark ? ' dark' : ''}`} style={{ left: `${vx * 12.5}%`, top: `${vy * 12.5}%` }}>
              {Array.from({ length: 10 }).map((_, i) => (
                <i key={i} style={{ ['--a' as string]: `${i * 36 + (i % 2) * 14}deg`, ['--d' as string]: `${70 + (i % 3) * 25}%` }} />
              ))}
            </div>
          )
        })}

        {tracked.map(t => {
          const [vx, vy] = toView(t.sq)
          const instant = instantId.current === t.id
          return (
            <div
              key={t.id}
              ref={el => { if (el) pieceEls.current.set(t.id, el); else pieceEls.current.delete(t.id) }}
              className={`piece${t.born ? ' born' : ''}${draggingId === t.id ? ' dragging' : ''}${shakeId === t.id ? ' shake' : ''}${selected === t.sq ? ' lifted' : ''}`}
              style={{ transform: `translate(${vx * 100}%, ${vy * 100}%)`, transition: instant ? 'none' : undefined }}
            >
              <PieceSvg piece={t.p} />
            </div>
          )
        })}

        {arrows.length > 0 && (
          <svg className="arrows" viewBox="0 0 8 8" aria-hidden="true">
            {arrows.map((a, i) => {
              const [x1, y1] = toView(a.from), [x2, y2] = toView(a.to)
              const sx = x1 + 0.5, sy = y1 + 0.5, ex = x2 + 0.5, ey = y2 + 0.5
              const len = Math.hypot(ex - sx, ey - sy)
              const ux = (ex - sx) / len, uy = (ey - sy) / len
              const hx = ex - ux * 0.34, hy = ey - uy * 0.34
              const c = a.color ?? 'var(--arrow)'
              return (
                <g key={i} className="arrow" style={{ ['--len' as string]: len }}>
                  <line x1={sx} y1={sy} x2={hx} y2={hy} stroke={c} strokeWidth={0.18} strokeLinecap="round" />
                  <polygon
                    points={`${ex},${ey} ${hx - uy * 0.24},${hy + ux * 0.24} ${hx + uy * 0.24},${hy - ux * 0.24}`}
                    fill={c}
                  />
                </g>
              )
            })}
          </svg>
        )}

        {promo && (
          <div className="promo-backdrop" onPointerDown={e => { e.stopPropagation(); setPromo(null); sfx.tap() }}>
            <div
              className="promo"
              style={{ left: `${toView(promo.to)[0] * 12.5}%`, [toView(promo.to)[1] === 0 ? 'top' : 'bottom']: 0 }}
              onPointerDown={e => e.stopPropagation()}
            >
              {(['q', 'n', 'r', 'b'] as const).map((pc, i) => (
                <button key={pc} className="promo-opt" style={{ animationDelay: `${i * 40}ms` }} onClick={() => { choosePromo(pc); haptic(10) }} aria-label={pc}>
                  <PieceSvg piece={(promo.color === 'w' ? pc.toUpperCase() : pc) as PieceChar} />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function StarMarker() {
  return (
    <svg className="star-marker" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.6l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 16.8l-5.8 3.3 1.4-6.4-4.9-4.4 6.5-.7z" />
    </svg>
  )
}
