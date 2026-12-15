import { ReactNode, useEffect, useRef, useState } from 'react'
import { type MotionStyle, motion, AnimatePresence, useDragControls, PanInfo } from 'framer-motion'
import { ChevronLeft } from 'lucide-react'
import { nav } from '../lib/nav'
import { haptic } from '../lib/store'
import { LEVELS, Level } from '../data/types'

export const spring = { type: 'spring', stiffness: 520, damping: 40, mass: 0.9 } as const
export const softSpring = { type: 'spring', stiffness: 260, damping: 30 } as const

export function Tap({ children, className = '', onClick, disabled, label, scale = 0.965, style }: { children: ReactNode; className?: string; onClick?: () => void; disabled?: boolean; label?: string; scale?: number; style?: MotionStyle }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      disabled={disabled}
      whileTap={{ scale }}
      transition={spring}
      onClick={() => { haptic('tap'); onClick?.() }}
      style={style}
      className={`text-left outline-none focus-visible:ring-2 focus-visible:ring-volt/60 disabled:opacity-40 ${className}`}
    >
      {children}
    </motion.button>
  )
}

export function Header({ title, subtitle, right, back = true, tint, transparent }: { title?: string; subtitle?: string; right?: ReactNode; back?: boolean; tint?: string; transparent?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const el = ref.current?.closest('.scroll-y') as HTMLElement | null
    if (!el) return
    const on = () => setScrolled(el.scrollTop > 24)
    el.addEventListener('scroll', on, { passive: true })
    return () => el.removeEventListener('scroll', on)
  }, [])
  return (
    <div ref={ref} className={`sticky top-0 z-30 pt-safe transition-colors duration-300 ${scrolled && !transparent ? 'glass border-b hairline' : ''}`}>
      <div className="flex h-12 items-center gap-2 px-3">
        {back && (
          <Tap label="Atrás" onClick={() => nav.goBack()} className="grid h-10 w-10 place-items-center rounded-full bg-line/[0.06] text-fog-50">
            <ChevronLeft size={22} strokeWidth={2.4} />
          </Tap>
        )}
        <div className={`min-w-0 flex-1 transition-all duration-300 ${scrolled ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1'}`}>
          {title && <div className="truncate font-display text-[17px] font-semibold">{title}</div>}
          {subtitle && <div className="truncate text-xs text-fog-400" style={{ color: tint ? deep(tint) : undefined }}>{subtitle}</div>}
        </div>
        {right}
      </div>
    </div>
  )
}

export function LevelPill({ level, className = '' }: { level: Level; className?: string }) {
  const colors = ['', '#22B35E', '#2F9BFF', '#B07CFF', '#FF8B1F', '#EE3B3B']
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${className}`} style={{ background: colors[level] + '1F', color: colors[level] }}>
      <span className="flex gap-[2px]">
        {[1, 2, 3, 4, 5].map((i) => (
          <span key={i} className="h-[9px] w-[3px] rounded-full" style={{ background: i <= level ? colors[level] : colors[level] + '40' }} />
        ))}
      </span>
      {LEVELS[level]}
    </span>
  )
}

export function Ring({ value, size = 64, stroke = 6, color = '#3D5AFE', children }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(13,19,33,0.08)" strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - Math.max(0, Math.min(1, value))) }}
          transition={{ type: 'spring', stiffness: 60, damping: 18 }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}

export function Segmented<T extends string>({ value, options, onChange, id }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; id: string }) {
  return (
    <div className="relative flex rounded-2xl bg-line/[0.05] p-1">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => { haptic('tap'); onChange(o.value) }}
          className={`relative z-10 flex-1 whitespace-nowrap rounded-xl px-3 py-2 text-[13px] font-semibold transition-colors ${value === o.value ? 'text-ink-950' : 'text-fog-300'}`}
        >
          {value === o.value && <motion.span layoutId={`seg-${id}`} transition={spring} className="absolute inset-0 -z-10 rounded-xl bg-fog-50" />}
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Sheet({ open, onClose, children, full }: { open: boolean; onClose: () => void; children: ReactNode; full?: boolean }) {
  const controls = useDragControls()
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50" initial="h" animate="s" exit="h">
          <motion.div
            className="absolute inset-0 bg-fog-50/35"
            variants={{ h: { opacity: 0 }, s: { opacity: 1 } }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
          />
          <motion.div
            className={`absolute inset-x-0 bottom-0 mx-auto flex max-w-[560px] flex-col rounded-t-[32px] border-t border-line/10 bg-ink-850 ${full ? 'top-[max(env(safe-area-inset-top),16px)]' : 'max-h-[92%]'}`}
            variants={{ h: { y: '100%' }, s: { y: 0 } }}
            transition={{ type: 'spring', stiffness: 380, damping: 38 }}
            drag="y"
            dragListener={false}
            dragControls={controls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, i: PanInfo) => { if (i.offset.y > 120 || i.velocity.y > 600) onClose() }}
          >
            <div className="flex justify-center pb-1 pt-3" onPointerDown={(e) => controls.start(e)} style={{ touchAction: 'none' }}>
              <div className="h-1.5 w-10 rounded-full bg-line/20" />
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function Sparkline({ values, target, color = '#3D5AFE', h = 56 }: { values: number[]; target?: number; color?: string; h?: number }) {
  const w = 300
  if (values.length < 2) return <div className="grid place-items-center text-xs text-fog-500" style={{ height: h }}>Haz al menos 2 resoluciones para ver tu curva</div>
  const fin = values.filter(isFinite)
  const lo = Math.min(...fin, target ?? Infinity) * 0.95
  const hi = Math.max(...fin) * 1.03
  const x = (i: number) => (i / (values.length - 1)) * w
  const y = (v: number) => (isFinite(v) ? h - ((v - lo) / (hi - lo || 1)) * (h - 6) - 3 : 3)
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  const gid = `g${Math.round(Math.random() * 1e6)}`
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="w-full" style={{ height: h }}>
      <defs>
        <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.28" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {target && target > lo && target < hi && (
        <line x1="0" x2={w} y1={y(target)} y2={y(target)} stroke="#fff" strokeOpacity="0.35" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" />
      )}
      <path d={`${d} L${w},${h} L0,${h} Z`} fill={`url(#${gid})`} />
      <motion.path d={d} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" initial={{ pathLength: 0 } as any} animate={{ pathLength: 1 } as any} transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }} />
    </svg>
  )
}

export function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="min-w-0">
      <div className="label !text-[10px]">{label}</div>
      <div className={`tnum mt-1 truncate font-display text-[19px] font-semibold ${accent ? 'text-volt' : ''}`}>{value}</div>
    </div>
  )
}

export function Difficulty({ n, color = '#3D5AFE' }: { n: number; color?: string }) {
  return (
    <span className="inline-flex gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className="h-1.5 w-3 rounded-full" style={{ background: i <= n ? color : 'rgba(13,19,33,0.12)' }} />
      ))}
    </span>
  )
}

export const stagger = {
  container: { hidden: {}, show: { transition: { staggerChildren: 0.045, delayChildren: 0.04 } } },
  item: { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 30 } } },
}

/** perceived luminance 0..1 */
export function lum(hex: string) {
  const n = parseInt(hex.slice(1, 7), 16)
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
}
/** a tint darkened enough to be read as text on a light background */
export function deep(hex: string) {
  const L = lum(hex)
  const k = L > 0.72 ? 0.5 : L > 0.55 ? 0.68 : L > 0.45 ? 0.82 : 1
  if (k === 1) return hex
  const n = parseInt(hex.slice(1, 7), 16)
  const f = (c: number) => Math.round(c * k).toString(16).padStart(2, '0')
  return '#' + f((n >> 16) & 255) + f((n >> 8) & 255) + f(n & 255)
}
/** readable text colour on top of a tint */
export const onTint = (hex: string) => (lum(hex) > 0.62 ? '#0D1321' : '#FFFFFF')
