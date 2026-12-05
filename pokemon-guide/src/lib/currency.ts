import { signal, computed, effect } from '@preact/signals'
import { load, save } from './storage'

export type Ccy = { code: string; name: string; locale: string; flag: string; primary?: boolean; import?: number }

// `import`: prima típica sobre el precio de EE. UU. para producto sellado en tiendas locales
// (importación, aranceles, distribución). Es una referencia editable por el usuario.
export const CURRENCIES: Ccy[] = [
  { code: 'USD', name: 'Dólar estadounidense', locale: 'en-US', flag: '🇺🇸', primary: true, import: 0 },
  { code: 'MXN', name: 'Peso mexicano', locale: 'es-MX', flag: '🇲🇽', primary: true, import: 0.2 },
  { code: 'PEN', name: 'Sol peruano', locale: 'es-PE', flag: '🇵🇪', primary: true, import: 0.3 },
  { code: 'EUR', name: 'Euro', locale: 'es-ES', flag: '🇪🇺', import: 0.05 },
  { code: 'GBP', name: 'Libra esterlina', locale: 'en-GB', flag: '🇬🇧', import: 0.05 },
  { code: 'JPY', name: 'Yen japonés', locale: 'ja-JP', flag: '🇯🇵', import: 0 },
  { code: 'CAD', name: 'Dólar canadiense', locale: 'en-CA', flag: '🇨🇦', import: 0.1 },
  { code: 'BRL', name: 'Real brasileño', locale: 'pt-BR', flag: '🇧🇷', import: 0.45 },
  { code: 'ARS', name: 'Peso argentino', locale: 'es-AR', flag: '🇦🇷', import: 0.6 },
  { code: 'CLP', name: 'Peso chileno', locale: 'es-CL', flag: '🇨🇱', import: 0.3 },
  { code: 'COP', name: 'Peso colombiano', locale: 'es-CO', flag: '🇨🇴', import: 0.3 },
  { code: 'AUD', name: 'Dólar australiano', locale: 'en-AU', flag: '🇦🇺', import: 0.15 },
  { code: 'KRW', name: 'Won surcoreano', locale: 'ko-KR', flag: '🇰🇷', import: 0.1 },
  { code: 'CHF', name: 'Franco suizo', locale: 'de-CH', flag: '🇨🇭', import: 0.1 },
]
export const byCode = (c: string) => CURRENCIES.find((x) => x.code === c) ?? CURRENCIES[0]

// Respaldo aproximado (USD base) para cuando no hay red ni caché. Se reemplaza en cuanto llega el tipo de cambio en vivo.
const FALLBACK: Record<string, number> = {
  USD: 1, MXN: 18.4, PEN: 3.42, EUR: 0.86, GBP: 0.75, JPY: 152, CAD: 1.39, BRL: 5.45,
  ARS: 1420, CLP: 940, COP: 3950, AUD: 1.53, KRW: 1410, CHF: 0.8,
}

type RatesState = { rates: Record<string, number>; source: 'live' | 'cache' | 'fallback'; updated: number }

const cached = load<RatesState | null>('fx', null)
export const fx = signal<RatesState>(cached ? { ...cached, source: 'cache' } : { rates: FALLBACK, source: 'fallback', updated: 0 })

function guessCurrency(): string {
  try {
    const l = (navigator.languages?.[0] || navigator.language || '').toLowerCase()
    if (l.endsWith('-mx')) return 'MXN'
    if (l.endsWith('-pe')) return 'PEN'
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''
    if (/Mexico|Cancun|Merida|Monterrey|Tijuana|Chihuahua|Hermosillo|Mazatlan/.test(tz)) return 'MXN'
    if (tz === 'America/Lima') return 'PEN'
  } catch {}
  return 'USD'
}

export const currency = signal<string>(load('ccy', guessCurrency()))
effect(() => save('ccy', currency.value))

export const ccy = computed(() => byCode(currency.value))

const TTL = 6 * 3600e3
export async function refreshRates(force = false) {
  const now = Date.now()
  if (!force && fx.value.source !== 'fallback' && now - fx.value.updated < TTL) return
  try {
    const r = await fetch('https://open.er-api.com/v6/latest/USD')
    if (!r.ok) throw new Error(String(r.status))
    const j = await r.json()
    if (j?.result !== 'success' || !j.rates?.MXN) throw new Error('bad payload')
    const rates: Record<string, number> = {}
    for (const c of CURRENCIES) rates[c.code] = Number(j.rates[c.code]) || FALLBACK[c.code]
    const updated = (Number(j.time_last_update_unix) || now / 1000) * 1000
    fx.value = { rates, source: 'live', updated }
    save('fx', fx.value)
  } catch {
    /* mantenemos caché/respaldo */
  }
}

/** Convierte un monto en `from` (USD por defecto) a la moneda activa o a `to`. */
export function convert(amount: number, from = 'USD', to = currency.value): number {
  const r = fx.value.rates
  const usd = from === 'USD' ? amount : amount / (r[from] || FALLBACK[from] || 1)
  return to === 'USD' ? usd : usd * (r[to] || FALLBACK[to] || 1)
}

const fmtCache = new Map<string, Intl.NumberFormat>()
function nf(code: string, digits: number, compact: boolean) {
  const k = `${code}|${digits}|${compact}`
  let f = fmtCache.get(k)
  if (!f) {
    const c = byCode(code)
    f = new Intl.NumberFormat(c.locale, {
      style: 'currency',
      currency: code,
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: compact ? 0 : digits,
      maximumFractionDigits: compact ? 1 : digits,
      notation: compact ? 'compact' : 'standard',
    })
    fmtCache.set(k, f)
  }
  return f
}
const ZERO_DEC = new Set(['JPY', 'KRW', 'CLP', 'COP', 'ARS'])

/** Formatea un monto expresado en USD (o `from`) en la moneda activa. */
export function money(amountUsd: number | null | undefined, opts: { from?: string; to?: string; compact?: boolean } = {}): string {
  if (amountUsd == null || !isFinite(amountUsd)) return '—'
  const to = opts.to ?? currency.value
  const v = convert(amountUsd, opts.from ?? 'USD', to)
  const big = Math.abs(v) >= 1000
  const digits = ZERO_DEC.has(to) || (big && !opts.compact) ? 0 : 2
  return nf(to, digits, !!opts.compact && Math.abs(v) >= 10000).format(v)
}

/** Código corto para desambiguar "$" (USD/MXN comparten símbolo). */
export const ccySuffix = (code = currency.value) => (['USD', 'MXN', 'CAD', 'AUD', 'ARS', 'CLP', 'COP'].includes(code) ? code : '')
