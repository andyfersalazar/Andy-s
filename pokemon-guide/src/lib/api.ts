// Capa de datos normalizada. Fuente principal: pokemontcg.io (precios TCGplayer USD + Cardmarket EUR).
// Respaldo: TCGdex (abierto, multilenguaje). Todo se normaliza a `Card` / `CardSet`.

export type PriceVariant = { key: string; label: string; low?: number; mid?: number; high?: number; market?: number }
export type Cardmarket = { trend?: number; avg1?: number; avg7?: number; avg30?: number; low?: number; avgSell?: number; updated?: string }
export type Card = {
  id: string // con prefijo de fuente: "p:sv3pt5-199" | "d:sv03.5-199"
  name: string
  number: string
  rarity?: string
  supertype?: string
  subtypes?: string[]
  artist?: string
  setId: string
  setName: string
  setTotal?: number
  series?: string
  releaseDate?: string
  img: string
  imgLarge: string
  tcgplayer?: { url?: string; updated?: string; variants: PriceVariant[] }
  cardmarket?: Cardmarket & { url?: string }
  hp?: string
  types?: string[]
  flavor?: string
}
export type CardSet = {
  id: string
  name: string
  series: string
  releaseDate: string
  total: number
  printed?: number
  logo?: string
  symbol?: string
}

const P = 'https://api.pokemontcg.io/v2'
const D = 'https://api.tcgdex.net/v2/en'

const VARIANT_LABEL: Record<string, string> = {
  normal: 'Normal',
  holofoil: 'Holo',
  reverseHolofoil: 'Reverse holo',
  '1stEditionHolofoil': '1.ª edición holo',
  '1stEditionNormal': '1.ª edición',
  '1stEdition': '1.ª edición',
  unlimitedHolofoil: 'Unlimited holo',
  unlimited: 'Unlimited',
  'reverse-holofoil': 'Reverse holo',
  '1st-edition-holofoil': '1.ª edición holo',
  '1st-edition': '1.ª edición',
}
const VARIANT_ORDER = ['holofoil', '1stEditionHolofoil', 'unlimitedHolofoil', 'normal', '1stEditionNormal', '1stEdition', 'unlimited', 'reverseHolofoil']

// ---------- caché en memoria + deduplicación de peticiones ----------
const mem = new Map<string, { t: number; p: Promise<any> }>()
const TTL = 30 * 60e3

async function getJSON(url: string, timeout = 15000): Promise<any> {
  const hit = mem.get(url)
  if (hit && Date.now() - hit.t < TTL) return hit.p
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeout)
  const p = fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } })
    .then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return r.json()
    })
    .finally(() => clearTimeout(timer))
  mem.set(url, { t: Date.now(), p })
  p.catch(() => mem.delete(url))
  return p
}

const num = (v: any): number | undefined => {
  const n = typeof v === 'string' ? parseFloat(v) : v
  return typeof n === 'number' && isFinite(n) && n > 0 ? n : undefined
}

// ---------- pokemontcg.io ----------
const P_SELECT = 'id,name,number,rarity,supertype,subtypes,artist,set,images,tcgplayer,cardmarket,hp,types,flavorText'

function fromP(c: any): Card {
  const variants: PriceVariant[] = Object.entries(c.tcgplayer?.prices ?? {})
    .map(([k, v]: [string, any]) => ({ key: k, label: VARIANT_LABEL[k] ?? k, low: num(v?.low), mid: num(v?.mid), high: num(v?.high), market: num(v?.market) ?? num(v?.mid) }))
    .sort((a, b) => idx(a.key) - idx(b.key))
  const cm = c.cardmarket?.prices
  return {
    id: 'p:' + c.id,
    name: c.name,
    number: String(c.number ?? ''),
    rarity: c.rarity,
    supertype: c.supertype,
    subtypes: c.subtypes,
    artist: c.artist,
    setId: c.set?.id,
    setName: c.set?.name,
    setTotal: c.set?.printedTotal ?? c.set?.total,
    series: c.set?.series,
    releaseDate: c.set?.releaseDate?.replace(/\//g, '-'),
    img: c.images?.small,
    imgLarge: c.images?.large ?? c.images?.small,
    tcgplayer: c.tcgplayer ? { url: c.tcgplayer.url, updated: c.tcgplayer.updatedAt, variants } : undefined,
    cardmarket: cm
      ? { url: c.cardmarket.url, updated: c.cardmarket.updatedAt, trend: num(cm.trendPrice), avg1: num(cm.avg1), avg7: num(cm.avg7), avg30: num(cm.avg30), low: num(cm.lowPrice), avgSell: num(cm.averageSellPrice) }
      : undefined,
    hp: c.hp,
    types: c.types,
    flavor: c.flavorText,
  }
}
const idx = (k: string) => {
  const i = VARIANT_ORDER.indexOf(k)
  return i < 0 ? 99 : i
}

function fromPSet(s: any): CardSet {
  return {
    id: s.id,
    name: s.name,
    series: s.series,
    releaseDate: String(s.releaseDate ?? '').replace(/\//g, '-'),
    total: s.total,
    printed: s.printedTotal,
    logo: s.images?.logo,
    symbol: s.images?.symbol,
  }
}

// ---------- TCGdex (respaldo) ----------
function fromD(c: any): Card {
  const tp = c.pricing?.tcgplayer ?? {}
  const variants: PriceVariant[] = Object.entries(tp)
    .filter(([, v]) => v && typeof v === 'object')
    .map(([k, v]: [string, any]) => ({ key: k, label: VARIANT_LABEL[k] ?? k, low: num(v.lowPrice), mid: num(v.midPrice), high: num(v.highPrice), market: num(v.marketPrice) ?? num(v.midPrice) }))
  const cm = c.pricing?.cardmarket
  const base = c.image as string | undefined
  return {
    id: 'd:' + c.id,
    name: c.name,
    number: String(c.localId ?? ''),
    rarity: c.rarity,
    supertype: c.category,
    subtypes: c.stage ? [c.stage] : undefined,
    artist: c.illustrator,
    setId: c.set?.id,
    setName: c.set?.name,
    setTotal: c.set?.cardCount?.official,
    releaseDate: c.set?.releaseDate,
    img: base ? base + '/low.webp' : '',
    imgLarge: base ? base + '/high.webp' : '',
    tcgplayer: variants.length ? { updated: tp.updated, variants } : undefined,
    cardmarket: cm ? { updated: cm.updated, trend: num(cm.trend), avg1: num(cm.avg1), avg7: num(cm.avg7), avg30: num(cm.avg30), low: num(cm.low), avgSell: num(cm.avg) } : undefined,
    hp: c.hp ? String(c.hp) : undefined,
    types: c.types,
    flavor: c.description,
  }
}
const briefD = (c: any, set?: any): Card => ({
  id: 'd:' + c.id,
  name: c.name,
  number: String(c.localId ?? ''),
  setId: set?.id ?? String(c.id).split('-').slice(0, -1).join('-'),
  setName: set?.name ?? '',
  img: c.image ? c.image + '/low.webp' : '',
  imgLarge: c.image ? c.image + '/high.webp' : '',
})

// pokemontcg.io id ⇄ TCGdex id para sets de Escarlata y Púrpura (sv3pt5 → sv03.5).
export function toDexSet(pid: string) {
  const m = /^sv(\d+)(?:pt(\d+))?$/.exec(pid)
  if (!m) return pid
  return 'sv' + m[1].padStart(2, '0') + (m[2] ? '.' + m[2] : '')
}

// ---------- API pública ----------
export type SearchOpts = { q: string; rarity?: string; page?: number; pageSize?: number; order?: 'new' | 'old' | 'number' }

const esc = (s: string) => s.replace(/["\\]/g, '').trim()
const words = (s: string) => s.split(/[^\p{L}\p{N}]+/u).filter(Boolean)

export async function searchCards({ q, rarity, page = 1, pageSize = 24, order = 'new' }: SearchOpts): Promise<{ cards: Card[]; total: number; source: 'p' | 'd' }> {
  const term = esc(q)
  const parts = words(term).map((w) => `name:${w}*`)
  if (rarity) parts.push(`rarity:"${rarity}"`)
  const query = parts.length ? parts.join(' ') : 'supertype:pokemon'
  const orderBy = order === 'old' ? 'set.releaseDate,number' : order === 'number' ? 'number' : '-set.releaseDate,number'
  try {
    const j = await getJSON(`${P}/cards?q=${encodeURIComponent(query)}&page=${page}&pageSize=${pageSize}&orderBy=${orderBy}&select=${P_SELECT}`)
    return { cards: (j.data ?? []).map(fromP), total: j.totalCount ?? 0, source: 'p' }
  } catch (e) {
    const j = await getJSON(`${D}/cards?name=${encodeURIComponent(term)}&pagination:page=${page}&pagination:itemsPerPage=${pageSize}`)
    const arr = Array.isArray(j) ? j : []
    return { cards: arr.map((c: any) => briefD(c)), total: arr.length < pageSize ? (page - 1) * pageSize + arr.length : page * pageSize + 1, source: 'd' }
  }
}

export async function getCard(id: string): Promise<Card> {
  const [src, raw] = [id.slice(0, 1), id.slice(2)]
  if (src === 'p') {
    try {
      const j = await getJSON(`${P}/cards/${encodeURIComponent(raw)}?select=${P_SELECT}`)
      return fromP(j.data)
    } catch {
      const [s, n] = splitId(raw)
      return fromD(await getJSON(`${D}/cards/${encodeURIComponent(toDexSet(s) + '-' + n)}`))
    }
  }
  return fromD(await getJSON(`${D}/cards/${encodeURIComponent(raw)}`))
}
const splitId = (raw: string): [string, string] => {
  const i = raw.lastIndexOf('-')
  return [raw.slice(0, i), raw.slice(i + 1)]
}

/** Varias cartas por id en una sola petición. */
export async function getCards(ids: string[]): Promise<Card[]> {
  const raw = ids.map((i) => i.replace(/^p:/, ''))
  try {
    const q = '(' + raw.map((r) => `id:${r}`).join(' OR ') + ')'
    const j = await getJSON(`${P}/cards?q=${encodeURIComponent(q)}&pageSize=${ids.length}&select=${P_SELECT}`)
    return (j.data ?? []).map(fromP)
  } catch {
    const res = await Promise.allSettled(raw.map((r) => {
      const [s, n] = splitId(r)
      return getJSON(`${D}/cards/${encodeURIComponent(toDexSet(s) + '-' + n)}`).then(fromD)
    }))
    const ok = res.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
    if (!ok.length) throw new Error('Sin conexión con las fuentes de precios')
    return ok
  }
}

export async function getSets(): Promise<CardSet[]> {
  try {
    const j = await getJSON(`${P}/sets?orderBy=-releaseDate&pageSize=250&select=id,name,series,releaseDate,total,printedTotal,images`)
    return (j.data ?? []).map(fromPSet)
  } catch {
    const j = await getJSON(`${D}/sets`)
    return (Array.isArray(j) ? j : [])
      .map((s: any) => ({ id: s.id, name: s.name, series: '', releaseDate: '', total: s.cardCount?.total ?? 0, printed: s.cardCount?.official, logo: s.logo ? s.logo + '.webp' : undefined, symbol: s.symbol ? s.symbol + '.webp' : undefined }))
      .reverse()
  }
}

/** Todas las cartas de un set (paginado interno). */
export async function getSetCards(setId: string, onProgress?: (n: number, total: number) => void): Promise<Card[]> {
  try {
    const out: Card[] = []
    for (let page = 1; page < 8; page++) {
      const j = await getJSON(`${P}/cards?q=${encodeURIComponent('set.id:' + setId)}&page=${page}&pageSize=250&orderBy=number&select=${P_SELECT}`, 25000)
      out.push(...(j.data ?? []).map(fromP))
      onProgress?.(out.length, j.totalCount ?? out.length)
      if (out.length >= (j.totalCount ?? 0) || !(j.data ?? []).length) break
    }
    return out.sort((a, b) => (parseInt(a.number) || 0) - (parseInt(b.number) || 0))
  } catch {
    const s = await getJSON(`${D}/sets/${encodeURIComponent(toDexSet(setId))}`)
    return (s.cards ?? []).map((c: any) => briefD(c, s))
  }
}
