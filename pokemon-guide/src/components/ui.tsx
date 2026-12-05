import { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'preact/hooks'
import type { ComponentChildren } from 'preact'
import { money, currency, ccySuffix } from '../lib/currency'
import { pct, tierOf, priceUsd } from '../lib/pricing'
import type { Card } from '../lib/api'
import { go, back } from '../lib/router'
import { toasts } from '../lib/store'
import { Icon } from './Icon'

/** Monto en la moneda activa. `usd` está en dólares (o en `from`). */
export function Money({ usd, from, compact, code }: { usd: number | null | undefined; from?: string; compact?: boolean; code?: boolean }) {
  const suf = code !== false ? ccySuffix(currency.value) : ''
  return (
    <span class="num nowrap">
      {money(usd, { from, compact })}
      {suf && usd != null && code ? <small class="faint" style="font-size:.72em;font-weight:500;margin-left:3px">{suf}</small> : null}
    </span>
  )
}

export function Delta({ v, chip }: { v: number | undefined; chip?: boolean }) {
  if (v == null || !isFinite(v)) return <span class={chip ? 'chip' : 'faint'}>—</span>
  const cls = v > 0.0005 ? 'up' : v < -0.0005 ? 'down' : ''
  return <span class={`${chip ? 'chip ' : ''}${cls} num nowrap`}>{v > 0.0005 ? '▲' : v < -0.0005 ? '▼' : '•'} {pct(Math.abs(v)).replace('+', '')}</span>
}

export function Rarity({ r }: { r?: string }) {
  if (!r) return null
  const t = tierOf(r)
  return <span class="rar" style={{ '--c': t?.color }}><i />{t?.short && !['C', 'U', 'R'].includes(t.short) ? `${t.short} · ` : ''}{r}</span>
}

/** Imagen de carta con placeholder, fade-in y reintento con la otra resolución. */
export function CardImage({ src, alt, large, eager, fallback }: { src: string; alt: string; large?: boolean; eager?: boolean; fallback?: string }) {
  const [ok, setOk] = useState(false)
  const [err, setErr] = useState(false)
  const [cur, setCur] = useState(src)
  const prev = useRef(src)
  const img = useRef<HTMLImageElement>(null)
  useEffect(() => {
    if (prev.current !== src) { prev.current = src; setCur(src); setOk(false); setErr(false) }
  }, [src])
  // Imagen ya en caché: puede completarse antes de que se adjunte onLoad.
  useLayoutEffect(() => { if (img.current?.complete && img.current.naturalWidth) setOk(true) }, [cur])
  return (
    <div class={`cimg${ok ? '' : ' shimmer'}`}>
      {cur && !err ? (
        <img
          ref={img}
          src={cur}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          fetchpriority={eager ? 'high' : 'auto'}
          width={large ? 734 : 245}
          height={large ? 1024 : 342}
          class={ok ? 'ok' : ''}
          onLoad={() => setOk(true)}
          onError={() => (fallback && cur !== fallback ? setCur(fallback) : setErr(true))}
        />
      ) : null}
      {err || !cur ? <div class="ph">{alt}</div> : null}
    </div>
  )
}

export function CardTile({ c, i = 0, price }: { c: Card; i?: number; price?: number }) {
  const p = price ?? priceUsd(c)
  return (
    <button class="tile" style={{ '--i': i }} onClick={() => go(`carta/${c.id}`)} aria-label={`${c.name}, ${c.setName}`}>
      <CardImage src={c.img} alt={c.name} fallback={c.imgLarge} />
      <div class="meta">
        <div class="nm">{c.name}</div>
        <div class="st">{c.setName} · #{c.number}</div>
        <div class="pr">
          <b>{p ? <Money usd={p} /> : <span class="faint" style="font-weight:500">Sin precio</span>}</b>
        </div>
      </div>
    </button>
  )
}

export function TileSkeleton({ n = 6 }: { n?: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} aria-hidden="true">
          <div class="cimg shimmer" />
          <div class="shimmer sk-line" style="width:80%" />
          <div class="shimmer sk-line" style="width:50%" />
        </div>
      ))}
    </>
  )
}

/** Control segmentado con indicador deslizante. */
export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: Array<[T, string]>; onChange: (v: T) => void; label?: string }) {
  const i = Math.max(0, options.findIndex((o) => o[0] === value))
  return (
    <div class="seg" role="tablist" aria-label={label}>
      <span class="ind" style={{ width: `calc((100% - 8px) / ${options.length})`, transform: `translateX(${i * 100}%)` }} />
      {options.map(([k, l]) => (
        <button key={k} role="tab" aria-selected={k === value} class={k === value ? 'on' : ''} onClick={() => onChange(k)}>{l}</button>
      ))}
    </div>
  )
}

export function Score({ v, max = 5 }: { v: number; max?: number }) {
  return <span class="score" aria-label={`${v} de ${max}`}>{Array.from({ length: max }, (_, i) => <i key={i} class={i < v ? 'on' : ''} />)}</span>
}

export function Notice({ children, icon = 'info' }: { children: ComponentChildren; icon?: string }) {
  return <div class="notice"><Icon n={icon} s={16} /><div>{children}</div></div>
}

export function Header({ title, backTo }: { title: string; backTo?: string }) {
  return (
    <div class="top" data-top>
      <button class="icon-btn" onClick={() => back(backTo)} aria-label="Atrás"><Icon n="back" s={20} /></button>
      <h1>{title}</h1>
      <span class="sp" />
    </div>
  )
}

/** Hoja inferior con arrastre para cerrar. */
export function Sheet({ children, title, onClose, full, actions }: { children: ComponentChildren; title?: string; onClose: () => void; full?: boolean; actions?: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null)
  const [closing, setClosing] = useState(false)
  const close = useCallback(() => { setClosing(true); setTimeout(onClose, 260) }, [onClose])
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && close()
    addEventListener('keydown', k)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { removeEventListener('keydown', k); document.body.style.overflow = prev }
  }, [close])
  const drag = useRef<{ y: number; t: number; dy: number } | null>(null)
  const down = (e: PointerEvent) => {
    drag.current = { y: e.clientY, t: performance.now(), dy: 0 }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    ref.current?.classList.add('drag')
  }
  const move = (e: PointerEvent) => {
    const d = drag.current
    if (!d || !ref.current) return
    d.dy = Math.max(0, e.clientY - d.y)
    ref.current.style.transform = `translateY(${d.dy}px)`
  }
  const up = () => {
    const d = drag.current
    const el = ref.current
    drag.current = null
    if (!d || !el) return
    el.classList.remove('drag')
    const v = d.dy / Math.max(1, performance.now() - d.t)
    if (d.dy > 120 || v > 0.6) { el.style.transition = 'transform .26s cubic-bezier(.2,.8,.2,1)'; el.style.transform = 'translateY(100%)'; setTimeout(onClose, 240); setClosing(true) }
    else { el.style.transition = 'transform .4s cubic-bezier(.32,.72,0,1)'; el.style.transform = ''; setTimeout(() => el && (el.style.transition = ''), 400) }
  }
  return (
    <>
      <div class={`scrim${closing ? ' out' : ''}`} onClick={close} />
      <div ref={ref} class={`sheet${full ? ' full' : ''}${closing && !ref.current?.style.transform ? ' out' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} style="touch-action:none">
          <div class="grab"><i /></div>
          {title || actions ? (
            <div class="s-head">
              <h3>{title}</h3>
              {actions}
              <button class="icon-btn" onPointerDown={(e) => e.stopPropagation()} onClick={close} aria-label="Cerrar"><Icon n="close" s={18} /></button>
            </div>
          ) : null}
        </div>
        <div class="body">{children}</div>
      </div>
    </>
  )
}

export function Toasts() {
  return (
    <div class="toasts" aria-live="polite">
      {toasts.value.map((t) => (
        <div class="toast" key={t.id}>
          {t.text}
          {t.action ? <button onClick={() => { t.action!.run(); toasts.value = toasts.value.filter((x) => x.id !== t.id) }}>{t.action.label}</button> : null}
        </div>
      ))}
    </div>
  )
}

/** Carga asíncrona con estado, cancelación de resultados obsoletos y recarga. */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [s, set] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: true })
  const [n, setN] = useState(0)
  useEffect(() => {
    let live = true
    set((p) => ({ data: p.data, loading: true }))
    fn().then(
      (data) => live && set({ data, loading: false }),
      (e) => live && set({ error: String(e?.message || e), loading: false }),
    )
    return () => { live = false }
  }, [...deps, n])
  return { ...s, reload: () => setN((x) => x + 1) }
}

/** Número que cuenta hasta su valor (solo transform del texto, sin layout). */
export function CountUp({ value, render }: { value: number; render: (v: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const from = useRef(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const a = from.current, b = value
    from.current = b
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || a === b) { el.textContent = render(b); return }
    const t0 = performance.now(), D = 900
    let raf = 0
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / D)
      const e = 1 - Math.pow(1 - k, 4)
      el.textContent = render(a + (b - a) * e)
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, render])
  return <span ref={ref} class="num">{render(value)}</span>
}

export function ErrorState({ msg, retry }: { msg?: string; retry?: () => void }) {
  return (
    <div class="empty">
      <b>No pudimos cargar los datos</b>
      <div style="margin-bottom:14px">Revisa tu conexión. Las fuentes de precios pueden estar saturadas momentáneamente.{msg ? <div class="faint" style="font-size:12px;margin-top:4px">{msg}</div> : null}</div>
      {retry ? <button class="btn sm ghost" onClick={retry}><Icon n="refresh" s={16} />Reintentar</button> : null}
    </div>
  )
}
