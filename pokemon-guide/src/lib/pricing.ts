import type { Card } from './api'
import { fx } from './currency'

/** Precio de referencia en USD: TCGplayer market (variante principal) o, si falta, tendencia de Cardmarket convertida. */
export function priceUsd(c: Card | undefined | null): number | undefined {
  if (!c) return undefined
  const v = c.tcgplayer?.variants?.find((x) => x.market) ?? c.tcgplayer?.variants?.find((x) => x.mid)
  if (v) return v.market ?? v.mid
  const e = c.cardmarket?.trend ?? c.cardmarket?.avg30 ?? c.cardmarket?.avgSell
  return e ? eurToUsd(e) : undefined
}
export const eurToUsd = (eur: number) => eur / (fx.value.rates.EUR || 0.86)

/** Momentum (Cardmarket): variación de la media de 7 días frente a la de 30 días. */
export function momentum(c: Card | undefined): number | undefined {
  const a7 = c?.cardmarket?.avg7, a30 = c?.cardmarket?.avg30
  if (!a7 || !a30) return undefined
  const m = a7 / a30 - 1
  return Math.abs(m) > 3 ? undefined : m
}

// ---------- Rarezas → niveles para el valor esperado (EV) ----------
export type Tier = { key: string; label: string; short: string; p: number; color: string; match: (r: string) => boolean; note: string }

// Probabilidad aproximada de que UN sobre inglés (era Escarlata y Púrpura / Megaevolución) contenga una carta de ese nivel.
// Basado en aperturas comunitarias a gran escala; varía por set. Editable en la calculadora.
export const TIERS: Tier[] = [
  { key: 'mhr', label: 'Mega Hyper Rare', short: 'MHR', p: 1 / 900, color: '#e2b23a', match: (r) => /mega hyper/i.test(r), note: 'Nivel máximo de la era Megaevolución. Extremadamente escasa.' },
  { key: 'hr', label: 'Hyper Rare (dorada)', short: 'HR', p: 1 / 90, color: '#d4a537', match: (r) => /hyper rare|rare secret|rare rainbow|gold/i.test(r), note: 'Cartas doradas con textura. Altas en tirada pero suelen valer menos que las SIR populares.' },
  { key: 'sir', label: 'Special Illustration Rare', short: 'SIR', p: 1 / 60, color: '#c25dd6', match: (r) => /special illustration/i.test(r), note: 'Arte completo con escena. El “chase” principal de cada set moderno.' },
  { key: 'ir', label: 'Illustration Rare', short: 'IR', p: 1 / 12, color: '#5a8dee', match: (r) => /^illustration rare/i.test(r) || /trainer gallery/i.test(r), note: 'Arte completo de Pokémon básicos y fases. Gran relación coste/belleza.' },
  { key: 'ur', label: 'Ultra Rare (full art)', short: 'UR', p: 1 / 15, color: '#2fa59a', match: (r) => /ultra rare|rare ultra|full art/i.test(r), note: 'Full art de Pokémon ex y entrenadores con textura.' },
  { key: 'ace', label: 'ACE SPEC Rare', short: 'ACE', p: 1 / 20, color: '#e0566b', match: (r) => /ace spec/i.test(r), note: 'Cartas de entrenador muy jugadas en competitivo; valor ligado al metajuego.' },
  { key: 'shiny', label: 'Shiny Rare', short: 'SHN', p: 1 / 8, color: '#7f8a99', match: (r) => /shiny/i.test(r), note: 'Solo en sets especiales con subconjunto shiny.' },
  { key: 'dr', label: 'Double Rare (ex)', short: 'RR', p: 1 / 6, color: '#8a6cf0', match: (r) => /double rare|holo v\b|vmax|vstar|holo ex|holo gx/i.test(r), note: 'Pokémon ex con arte normal. Precio bajo salvo los más jugados.' },
  { key: 'r', label: 'Rare / Holo Rare', short: 'R', p: 1, color: '#7f8a99', match: (r) => /^rare( holo)?$/i.test(r), note: 'Slot de rara garantizado cuando no sale algo mejor.' },
  { key: 'u', label: 'Uncommon', short: 'U', p: 3, color: '#9aa3ae', match: (r) => /^uncommon$/i.test(r), note: '3 por sobre.' },
  { key: 'c', label: 'Common', short: 'C', p: 4, color: '#b4bac2', match: (r) => /^common$/i.test(r), note: '4 por sobre.' },
]
export const tierOf = (r?: string) => (r ? TIERS.find((t) => t.match(r)) : undefined)

export type TierRow = { tier: Tier; count: number; avg: number; p: number; contrib: number; top?: Card }
export type EV = { rows: TierRow[]; ev: number; reverse: number; priced: number; total: number; top: Card[] }

/**
 * Valor esperado de un sobre: Σ p(nivel) × precio medio del nivel + 2 slots reverse holo.
 * El slot de rara se ajusta para que la probabilidad total de "hit" no supere 1.
 */
export function expectedValue(cards: Card[], overrides: Record<string, number> = {}): EV {
  const groups = new Map<string, Card[]>()
  let priced = 0
  for (const c of cards) {
    const t = tierOf(c.rarity)
    if (!t) continue
    if (priceUsd(c)) priced++
    const g = groups.get(t.key) ?? []
    g.push(c)
    groups.set(t.key, g)
  }
  const hitKeys = TIERS.filter((t) => !['r', 'u', 'c'].includes(t.key)).map((t) => t.key)
  let hitP = 0
  const rows: TierRow[] = []
  for (const t of TIERS) {
    const g = groups.get(t.key)
    if (!g?.length) continue
    const prices = g.map((c) => priceUsd(c) ?? 0)
    const avg = prices.reduce((a, b) => a + b, 0) / g.length
    const p = overrides[t.key] ?? t.p
    if (hitKeys.includes(t.key)) hitP += p
    const top = g.reduce((a, b) => ((priceUsd(b) ?? 0) > (priceUsd(a) ?? 0) ? b : a), g[0])
    rows.push({ tier: t, count: g.length, avg, p, contrib: 0, top })
  }
  for (const r of rows) {
    const p = r.tier.key === 'r' ? Math.max(0, 1 - Math.min(hitP, 1)) : r.p
    r.p = p
    r.contrib = p * r.avg
  }
  // Reverse holo: 2 por sobre, de comunes/infrecuentes/raras.
  const rev = cards
    .filter((c) => ['c', 'u', 'r'].includes(tierOf(c.rarity)?.key ?? ''))
    .map((c) => c.tcgplayer?.variants.find((v) => v.key === 'reverseHolofoil')?.market ?? 0)
    .filter((x) => x > 0)
  const reverse = rev.length ? (2 * rev.reduce((a, b) => a + b, 0)) / rev.length : 0
  const ev = rows.reduce((a, r) => a + r.contrib, 0) + reverse
  const top = [...cards].sort((a, b) => (priceUsd(b) ?? 0) - (priceUsd(a) ?? 0)).slice(0, 12)
  return { rows: rows.sort((a, b) => b.contrib - a.contrib), ev, reverse, priced, total: cards.length, top }
}

export const pct = (x: number | undefined, digits = 1) =>
  x == null || !isFinite(x) ? '—' : `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(x * 100).toFixed(digits)}%`
