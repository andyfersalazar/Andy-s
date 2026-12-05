import { signal, effect, computed } from '@preact/signals'
import { load, save } from './storage'
import type { Card } from './api'

// Instantánea mínima para que el portafolio funcione sin conexión.
export type Snap = { id: string; name: string; number: string; setName: string; rarity?: string; img: string; price?: number }
export type Holding = { uid: string; card: Snap; qty: number; cost: number /* USD por unidad */; date: string; cond: string; note?: string }

export const snap = (c: Card, price?: number): Snap => ({ id: c.id, name: c.name, number: c.number, setName: c.setName, rarity: c.rarity, img: c.img, price })

export const watch = signal<Snap[]>(load('watch', []))
export const holdings = signal<Holding[]>(load('holdings', []))
effect(() => save('watch', watch.value))
effect(() => save('holdings', holdings.value))

export const isWatched = (id: string) => watch.value.some((w) => w.id === id)
export function toggleWatch(s: Snap) {
  const on = isWatched(s.id)
  watch.value = on ? watch.value.filter((w) => w.id !== s.id) : [s, ...watch.value]
  toast(on ? 'Quitada de seguimiento' : 'Agregada a seguimiento')
  haptic()
}
export function addHolding(h: Omit<Holding, 'uid'>) {
  holdings.value = [{ ...h, uid: Math.random().toString(36).slice(2, 10) }, ...holdings.value]
  toast('Agregada al portafolio')
  haptic()
}
export function removeHolding(uid: string) {
  const prev = holdings.value
  holdings.value = prev.filter((h) => h.uid !== uid)
  toast('Posición eliminada', { label: 'Deshacer', run: () => (holdings.value = prev) })
}
/** Actualiza precios en caché de las instantáneas tras consultar la API. */
export function updateSnapPrices(prices: Map<string, number>) {
  if (!prices.size) return
  const upd = <T extends { card?: Snap } | Snap>(arr: T[], get: (x: T) => Snap, set: (x: T, s: Snap) => T) =>
    arr.map((x) => { const s = get(x); const p = prices.get(s.id); return p && p !== s.price ? set(x, { ...s, price: p }) : x })
  holdings.value = upd(holdings.value, (h) => h.card, (h, s) => ({ ...h, card: s }))
  watch.value = upd(watch.value, (w) => w, (_w, s) => s)
}

export const portfolioTotals = computed(() => {
  let cost = 0, value = 0, missing = 0
  for (const h of holdings.value) {
    cost += h.cost * h.qty
    if (h.card.price) value += h.card.price * h.qty
    else { value += h.cost * h.qty; missing++ }
  }
  return { cost, value, pnl: value - cost, ret: cost ? value / cost - 1 : 0, missing }
})

// ---------- Toasts ----------
export type Toast = { id: number; text: string; action?: { label: string; run: () => void } }
export const toasts = signal<Toast[]>([])
let tid = 0
export function toast(text: string, action?: Toast['action']) {
  const t = { id: ++tid, text, action }
  toasts.value = [...toasts.value.slice(-2), t]
  setTimeout(() => (toasts.value = toasts.value.filter((x) => x.id !== t.id)), action ? 5000 : 2400)
}
export const haptic = (ms = 8) => { try { navigator.vibrate?.(ms) } catch {} }

// Preferencias de herramientas
export const prefs = signal<{ packPrice: Record<string, number>; tierP: Record<string, number> }>(load('prefs', { packPrice: {}, tierP: {} }))
effect(() => save('prefs', prefs.value))
