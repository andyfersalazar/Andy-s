import { type ComponentChildren, type JSX, render } from 'preact'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { ICONS } from './icons.ts'
import { Board, fenMap, setReduceMotion, still, type Callbacks } from '../board/board.ts'
import { builtin, pieceSet } from '../board/pieces.ts'
import { play, setHaptic, setSound } from '../board/sound.ts'
import { S, type Settings } from '../state/store.ts'

export const Icon = ({ n, c = '' }: { n: string; c?: string }) => <svg class={`i ${n.endsWith('-f') ? 'f' : ''} ${c}`} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[n] ?? '' }} />
export const IconBtn = ({ n, label, onClick, c = '', disabled }: { n: string; label: string; onClick?: (e: MouseEvent) => void; c?: string; disabled?: boolean }) => <button class={`ib ${c}`} aria-label={label} title={label} onClick={onClick} disabled={disabled}><Icon n={n} /></button>
export const Row = ({ icon, ac, title, sub, onClick, end, href, lead }: { icon?: string; ac?: boolean; title: ComponentChildren; sub?: ComponentChildren; onClick?: () => void; end?: ComponentChildren; href?: string; lead?: ComponentChildren }) => {
  const inner = <>{lead}{icon && <Icon n={icon} c={ac ? 'ac' : ''} />}<div class="t"><b>{title}</b>{sub && <span>{sub}</span>}</div>{end ?? ((onClick || href) && <Icon n="chevron-right" />)}</>
  return href ? <a class="row" href={href}>{inner}</a> : onClick ? <button class="row" onClick={onClick}>{inner}</button> : <div class="row">{inner}</div>
}
export const Check = ({ on }: { on: boolean }) => <span class={`ck ${on ? 'on' : ''}`}><Icon n="check" /></span>
export const Bar = ({ v, label }: { v: number; label?: string }) => <div class="bar" role="progressbar" aria-valuenow={Math.round(v * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={label ?? 'Avance'}><i style={{ transform: `scaleX(${Math.max(0, Math.min(1, v))})` }} /></div>
export function Seg<T extends string>({ value, onChange, items, label }: { value: T; onChange: (v: T) => void; items: [T, string][]; label: string }) { return <div class="seg" role="group" aria-label={label}>{items.map(([v, t]) => <button key={v} aria-pressed={v === value} onClick={() => onChange(v)}>{t}</button>)}</div> }
export const Switch = ({ on, title, sub, onChange }: { on: boolean; title: string; sub?: string; onChange: (v: boolean) => void }) => <button class="row" role="switch" aria-checked={on} onClick={() => onChange(!on)}><div class="t"><b>{title}</b>{sub && <span>{sub}</span>}</div><i class="sw" /></button>
/** Dentro de otra página no hay descargas, ni compartir, ni una dirección propia que enviar. */
export const framed = window.top !== window
export const Top = ({ title, back, end }: { title: string; back?: () => void; end?: ComponentChildren }) => <header class="top">{back && <IconBtn n="chevron-left" label="Volver" c="l" onClick={back} />}{back ? <h2>{title}</h2> : <h1>{title}</h1>}{end}</header>

export function Sheet({ onClose, children, label }: { onClose?: () => void; children: ComponentChildren; label: string }) {
  const r = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null, el = r.current!; el.focus()
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose?.()
      if (e.key === 'Tab') { const f = [...el.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input,textarea,select,[tabindex="0"]')]; if (!f.length) return; const a = f[0], b = f[f.length - 1]; if (e.shiftKey && (document.activeElement === a || document.activeElement === el)) { b.focus(); e.preventDefault() } else if (!e.shiftKey && document.activeElement === b) { a.focus(); e.preventDefault() } }
    }
    addEventListener('keydown', k); return () => { removeEventListener('keydown', k); prev?.focus?.() }
  }, [])
  return <><div class="veil" onClick={onClose} /><div class="sheet" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={r}>{children}</div></>
}

let tHost: HTMLDivElement | null = null, tTimer = 0
export function toast(text: string, icon?: string) {
  if (!tHost) { tHost = document.createElement('div'); tHost.setAttribute('role', 'status'); document.body.append(tHost) }
  render(null, tHost); render(<div class="toast">{icon && <Icon n={icon} />}{text}</div>, tHost)
  clearTimeout(tTimer); tTimer = window.setTimeout(() => tHost && render(null, tHost), 3200)
}
/** Anuncia a los lectores de pantalla. */
let live: HTMLElement | null = null
export function announce(t: string) { if (!live) { live = document.createElement('div'); live.className = 'vh'; live.setAttribute('aria-live', 'polite'); document.body.append(live) } live.textContent = t }

const ACC: Record<string, string> = { claro: 'light', oscuro: 'dark' }
const dark = matchMedia('(prefers-color-scheme: dark)')
let curSet = ''
export async function applySettings(s: Settings = S.settings) {
  const d = document.documentElement, t = s.theme === 'auto' ? (dark.matches ? 'dark' : 'light') : ACC[s.theme]
  d.dataset.t = t; d.dataset.a = s.accent; d.dataset.b = s.board; d.classList.toggle('calm', s.reduce)
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'dark' ? '#111716' : '#fbfcfa')
  setSound(s.sound); setHaptic(s.haptic); setReduceMotion(s.reduce)
  if (curSet !== s.pieces) { curSet = s.pieces; setPieces(s.pieces === 'tempo' || s.pieces === 'madera' ? builtin(s.pieces) : await pieceSet(s.pieces)) }
}
dark.addEventListener('change', () => void applySettings())
let css: HTMLStyleElement | null = null, imgs: Record<string, string> = {}
function setPieces(m: Record<string, string>) { imgs = m; css ??= document.head.appendChild(document.createElement('style')); css.textContent = Object.entries(m).map(([k, v]) => `.${k}{background-image:${v}}`).join('') }
export const pieceImg = (code: string) => imgs[code]

/** Tablero estático para vistas previas. */
export function Mini({ fen, flip, label, last }: { fen: string; flip?: boolean; label?: string; last?: string[] }) {
  const r = useRef<HTMLDivElement>(null), b = useRef<Board>()
  useLayoutEffect(() => { b.current = new Board(r.current!, { interactive: false, coords: false, label }); return () => b.current?.destroy() }, [])
  useLayoutEffect(() => { b.current!.flip(!!flip); b.current!.set(fenMap(fen), 0); b.current!.mark({ last: last ?? [] }) }, [fen, flip])
  return <div ref={r} />
}
/** Tablero interactivo: el controlador lo maneja directamente a través de `ready`. */
export function Live({ ready, cb, flip }: { ready: (b: Board) => void; cb: Callbacks; flip?: boolean }) {
  const r = useRef<HTMLDivElement>(null), b = useRef<Board>()
  useLayoutEffect(() => { b.current = new Board(r.current!, { coords: S.settings.coords }); b.current.flip(!!flip); ready(b.current); return () => b.current?.destroy() }, [])
  useLayoutEffect(() => { b.current?.flip(!!flip) }, [flip])
  if (b.current) b.current.cb = cb
  useLayoutEffect(() => { b.current!.cb = cb })
  return <div ref={r} class="bd" />
}
export function usePromo(): [JSX.Element | null, (color: 0 | 1) => Promise<string | null>] {
  const [q, setQ] = useState<{ c: 0 | 1; ok: (s: string | null) => void } | null>(null)
  const end = (v: string | null) => { q?.ok(v); setQ(null) }
  return [q && <Sheet label="Elige pieza para coronar" onClose={() => end(null)}><h2 class="cen" style="margin-bottom:16px">Corona como…</h2><div class="promo">{(['q', 'r', 'b', 'n'] as const).map(k => <button key={k} aria-label={{ q: 'Dama', r: 'Torre', b: 'Alfil', n: 'Caballo' }[k]} style={{ backgroundImage: pieceImg((q.c ? 'b' : 'w') + k) }} onClick={() => end(k)} />)}</div></Sheet>, c => new Promise(ok => setQ({ c, ok }))]
}

/** Tres celebraciones distintas: mate (onda), nivel (cifra que sube, en la vista) y rival vencido (piezas que llueven). */
export function burst(kind: 'win' | 'level') {
  play(kind); if (still()) return
  const c = document.createElement('canvas'); c.className = 'burst'; const dpr = Math.min(2, devicePixelRatio), W = c.width = innerWidth * dpr, H = c.height = innerHeight * dpr; c.style.width = '100%'; c.style.height = '100%'; document.body.append(c)
  const x = c.getContext('2d')!, cs = getComputedStyle(document.documentElement), col = [cs.getPropertyValue('--accent'), cs.getPropertyValue('--sqd'), '#e5b53a', cs.getPropertyValue('--ink')], t0 = performance.now(), D = kind === 'win' ? 1700 : 900
  const ps = Array.from({ length: kind === 'win' ? 46 : 20 }, (_, i) => kind === 'win' ? { x: Math.random() * W, y: -Math.random() * H * .35, vx: (Math.random() - .5) * .12, vy: .35 + Math.random() * .4, r: Math.random() * 6, s: (7 + Math.random() * 8) * dpr, c: col[i % 4] } : { x: W / 2, y: H * .4, vx: Math.cos(i / 20 * 6.283) * .55, vy: Math.sin(i / 20 * 6.283) * .55, r: 0, s: 5 * dpr, c: col[i % 3] })
  const f = (t: number) => {
    const k = (t - t0) / D; if (k >= 1) { c.remove(); return }
    x.clearRect(0, 0, W, H); x.globalAlpha = k > .7 ? (1 - k) / .3 : 1
    for (const p of ps) { const e = (t - t0) * dpr, g = kind === 'win' ? 1 : 1 - k * .55; x.fillStyle = p.c; x.save(); x.translate(p.x + p.vx * e * g, p.y + p.vy * e * g); x.rotate(p.r + k * 5); if (kind === 'win') { x.beginPath(); x.arc(0, -p.s * .55, p.s * .42, 0, 7); x.fill(); x.fillRect(-p.s * .3, -p.s * .3, p.s * .6, p.s); x.fillRect(-p.s * .6, p.s * .6, p.s * 1.2, p.s * .3) } else { x.beginPath(); x.arc(0, 0, p.s * (1 - k), 0, 7); x.fill() } x.restore() }
    requestAnimationFrame(f)
  }
  requestAnimationFrame(f)
}
export async function copyText(t: string) { try { await navigator.clipboard.writeText(t); toast('Copiado', 'check'); return true } catch { return false } }
export const nf = (n: number) => String(Math.round(n))
const MES = 'ene feb mar abr may jun jul ago sept oct nov dic'.split(' ') // Intl tarda decenas de ms la primera vez
export const ago = (t: number) => { const d = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : d < 7 ? `hace ${d} días` : `${new Date(t).getDate()} ${MES[new Date(t).getMonth()]}` }
