import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, type MotionStyle, type PanInfo } from 'framer-motion'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Award, Book, Castle, Crown, Flame, Gem, Medal, Mountain, Puzzle, Scroll, Shield, Sparkles, Star, Swords, Target, Timer, TrendingUp, Zap,
  Wheat, Stamp, BookOpen, Feather, Coffee, Music, Ticket, Cpu, Hourglass, Landmark,
} from 'lucide-react'
import { PieceSvg } from '../board/Pieces'
import type { PieceChar } from '../data/types'
import { haptic, sfx } from '../lib/sound'

export const ICONS: Record<string, typeof Star> = {
  swords: Swords, shield: Shield, castle: Castle, puzzle: Puzzle, sparkles: Sparkles, star: Star, flame: Flame, zap: Zap,
  scroll: Scroll, book: Book, trending: TrendingUp, medal: Medal, crown: Crown, gem: Gem, target: Target, timer: Timer,
  mountain: Mountain, award: Award,
}

export const RELIC_ICONS = [Wheat, Stamp, BookOpen, Feather, Coffee, Music, Castle, Ticket, Hourglass, Cpu, Landmark]

export const spring = { type: 'spring', stiffness: 520, damping: 34, mass: 0.8 } as const
export const softSpring = { type: 'spring', stiffness: 260, damping: 26 } as const

/** Button with physical press, haptics and a soft tick. */
export function Press({ children, onClick, className = '', disabled, sound = true, ariaLabel, style, type = 'button' }: {
  children: ReactNode; onClick?: () => void; className?: string; disabled?: boolean; sound?: boolean; ariaLabel?: string; style?: React.CSSProperties; type?: 'button' | 'submit'
}) {
  return (
    <motion.button
      type={type}
      className={className}
      style={style as MotionStyle}
      disabled={disabled}
      aria-label={ariaLabel}
      whileTap={disabled ? undefined : { scale: 0.95, y: 1 }}
      transition={spring}
      onClick={() => { if (disabled) return; if (sound) sfx.tap(); haptic(6); onClick?.() }}
    >
      {children}
    </motion.button>
  )
}

/** Bottom sheet: drag down to dismiss, spring physics, blurred backdrop. */
export function Sheet({ open, onClose, children, className = '' }: { open: boolean; onClose: () => void; children: ReactNode; className?: string }) {
  const onDragEnd = (_: unknown, info: PanInfo) => { if (info.offset.y > 110 || info.velocity.y > 600) onClose() }
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="sheet-layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="sheet-backdrop" onClick={onClose} />
          <motion.div
            className={`sheet ${className}`}
            role="dialog"
            aria-modal="true"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.7 }}
            onDragEnd={onDragEnd}
          >
            <div className="sheet-grip" />
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Animated number that rolls to its target. */
export function CountUp({ value, from, duration = 1.1, prefix = '', className }: { value: number; from?: number; duration?: number; prefix?: string; className?: string }) {
  const [shown, setShown] = useState(from ?? value)
  const raf = useRef(0)
  useEffect(() => {
    const start = performance.now()
    const a = from ?? shown
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / (duration * 1000))
      const e = 1 - Math.pow(1 - k, 4)
      setShown(Math.round(a + (value - a) * e))
      if (k < 1) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  return <span className={className}>{prefix}{shown.toLocaleString('es-ES')}</span>
}

export function Avatar({ hue, piece = 'k', size = 44, ring, className = '' }: { hue: number; piece?: string; size?: number; ring?: string; className?: string }) {
  return (
    <div
      className={`avatar ${className}`}
      style={{
        width: size, height: size,
        background: `radial-gradient(120% 120% at 30% 20%, hsl(${hue} 85% 68%), hsl(${hue} 70% 38%) 60%, hsl(${hue} 70% 22%))`,
        boxShadow: ring ? `0 0 0 2px var(--bg), 0 0 0 4px ${ring}` : undefined,
      }}
    >
      <PieceSvg piece={piece.toUpperCase() as PieceChar} className="avatar-piece" />
    </div>
  )
}

export function Ring({ pct, size = 48, stroke = 5, color = 'var(--gold)', children }: { pct: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--track)" strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - Math.max(0, Math.min(1, pct))) }}
          transition={{ duration: 1, ease: [0.2, 0.8, 0.2, 1] }}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="ring-in">{children}</div>
    </div>
  )
}

export function Stars({ n, size = 18, animate = false, className = '' }: { n: number; size?: number; animate?: boolean; className?: string }) {
  useEffect(() => {
    if (!animate) return
    const ts = [0, 1, 2].filter(i => i < n).map(i => setTimeout(() => { sfx.star(i); haptic(15) }, 380 + i * 280))
    return () => ts.forEach(clearTimeout)
  }, [animate, n])
  return (
    <div className={`stars ${className}`}>
      {[0, 1, 2].map(i => (
        <motion.span
          key={i}
          className={i < n ? 'on' : ''}
          initial={animate ? { scale: 0, rotate: -40 } : false}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ ...spring, delay: animate ? 0.35 + i * 0.28 : 0 }}
        >
          <Star size={size} strokeWidth={2.2} />
        </motion.span>
      ))}
    </div>
  )
}

export function Progress({ value, max, color = 'var(--emerald)', height = 8 }: { value: number; max: number; color?: string; height?: number }) {
  return (
    <div className="bar" style={{ height }}>
      <motion.div className="bar-fill" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${Math.min(100, (value / max) * 100)}%` }} transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }} />
    </div>
  )
}

/** Canvas confetti burst. */
export function Confetti({ fire, colors = ['#ffc24b', '#35d07f', '#5aa7ff', '#ff6b8b', '#ffffff'] }: { fire: number; colors?: string[] }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!fire) return
    const cv = ref.current; if (!cv) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = cv.clientWidth, H = cv.clientHeight
    cv.width = W * dpr; cv.height = H * dpr
    const g = cv.getContext('2d')!
    g.scale(dpr, dpr)
    const parts = Array.from({ length: 140 }, (_, i) => ({
      x: W / 2 + (Math.random() - 0.5) * 60, y: H * 0.35,
      vx: (Math.random() - 0.5) * 13, vy: -Math.random() * 15 - 5,
      r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.4,
      w: 6 + Math.random() * 6, h: 8 + Math.random() * 8,
      c: colors[i % colors.length], life: 0,
    }))
    let raf = 0
    const tick = () => {
      g.clearRect(0, 0, W, H)
      let alive = 0
      for (const p of parts) {
        p.vy += 0.38; p.vx *= 0.985; p.vy *= 0.985
        p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life++
        if (p.y < H + 20) alive++
        g.save(); g.translate(p.x, p.y); g.rotate(p.r)
        g.globalAlpha = Math.max(0, 1 - p.life / 170)
        g.fillStyle = p.c
        g.fillRect(-p.w / 2, -p.h / 2 * Math.abs(Math.cos(p.life / 6)), p.w, p.h * Math.abs(Math.cos(p.life / 6)) + 1)
        g.restore()
      }
      if (alive && parts[0].life < 200) raf = requestAnimationFrame(tick)
      else g.clearRect(0, 0, W, H)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fire])
  return <canvas ref={ref} className="confetti" aria-hidden="true" />
}

/** Card that tilts subtly toward the finger — a tactile microinteraction. */
export function TiltCard({ children, className = '', onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  const x = useMotionValue(0), y = useMotionValue(0)
  const rx = useSpring(useTransform(y, [-0.5, 0.5], [5, -5]), softSpring)
  const ry = useSpring(useTransform(x, [-0.5, 0.5], [-6, 6]), softSpring)
  return (
    <motion.div
      className={className}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 800 }}
      onPointerMove={e => {
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
        x.set((e.clientX - r.left) / r.width - 0.5); y.set((e.clientY - r.top) / r.height - 0.5)
      }}
      onPointerLeave={() => { x.set(0); y.set(0) }}
      whileTap={{ scale: 0.98 }}
      onClick={() => { if (onClick) { sfx.tap(); haptic(6); onClick() } }}
    >
      {children}
    </motion.div>
  )
}

export function GemChip({ n, className = '' }: { n: number; className?: string }) {
  return (
    <span className={`chip gem ${className}`}>
      <Gem size={14} strokeWidth={2.4} />
      <CountUp value={n} duration={0.6} />
    </span>
  )
}
