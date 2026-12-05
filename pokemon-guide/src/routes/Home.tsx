import { useEffect, useMemo } from 'preact/hooks'
import { getCards, getSets, type Card } from '../lib/api'
import { INDEX_IDS } from '../data/index'
import { priceUsd, momentum } from '../lib/pricing'
import { money } from '../lib/currency'
import { load, save } from '../lib/storage'
import { go } from '../lib/router'
import { updateSnapPrices, holdings, portfolioTotals } from '../lib/store'
import { CHAPTERS } from '../data/guide'
import { TopBar } from '../components/TopBar'
import { Icon } from '../components/Icon'
import { CardTile, TileSkeleton, useAsync, CountUp, Delta, Money, Notice } from '../components/ui'

type Cached = { t: number; cards: Card[] }

async function loadIndex(): Promise<{ cards: Card[]; stale?: number }> {
  try {
    const cards = await getCards(INDEX_IDS.map((x) => 'p:' + x))
    if (cards.length) save('index', { t: Date.now(), cards } satisfies Cached)
    return { cards }
  } catch (e) {
    const c = load<Cached | null>('index', null)
    if (c?.cards?.length) return { cards: c.cards, stale: c.t }
    throw e
  }
}

const TOOLS = [
  { to: 'herramientas/ev', icon: 'sparkle', t: 'Valor por sobre', s: '¿Conviene abrir este set?' },
  { to: 'herramientas/presupuesto', icon: 'pie', t: 'Presupuesto', s: 'Qué comprar con tu dinero' },
  { to: 'herramientas/venta', icon: 'tag', t: 'Ganancia neta', s: 'Comisiones por plataforma' },
  { to: 'herramientas/grading', icon: 'shield', t: '¿Gradear?', s: 'PSA, CGC, BGS, TAG' },
]

export function Home() {
  const idx = useAsync(loadIndex, [])
  const sets = useAsync(getSets, [])

  const stats = useMemo(() => {
    const cards = idx.data?.cards ?? []
    const priced = cards.map((c) => ({ c, p: priceUsd(c) ?? 0, m: momentum(c) })).filter((x) => x.p > 0)
    const total = priced.reduce((a, x) => a + x.p, 0)
    const withM = priced.filter((x) => x.m != null)
    // Momentum ponderado por valor (Cardmarket: media 7d vs 30d).
    const w = withM.reduce((a, x) => a + x.p, 0)
    const mom = w ? withM.reduce((a, x) => a + x.p * (x.m as number), 0) / w : undefined
    const sorted = [...priced].sort((a, b) => b.p - a.p)
    const movers = [...withM].sort((a, b) => (b.m as number) - (a.m as number))
    return { total, mom, sorted, movers, n: priced.length }
  }, [idx.data])

  useEffect(() => {
    if (!idx.data?.cards) return
    const m = new Map<string, number>()
    idx.data.cards.forEach((c) => { const p = priceUsd(c); if (p) m.set(c.id, p) })
    updateSnapPrices(m)
  }, [idx.data])

  const recent = (sets.data ?? []).slice(0, 10)
  const done = load<string[]>('read', []).length
  const pt = portfolioTotals.value

  return (
    <>
      <TopBar />
      <div class="page">
        <h1 class="h-display">El mercado de cartas Pokémon, <em>claro</em>.</h1>
        <p class="lede">Precios en vivo, qué comprar y cómo invertir con criterio. Tu guía profesional de bolsillo.</p>

        <section class="card hero" aria-label="Índice Holo">
          <div class="row" style="justify-content:space-between">
            <span class="label">Índice Holo · {stats.n || INDEX_IDS.length} cartas emblemáticas</span>
            <button class="label" onClick={() => go('explorar')} style="display:inline-flex;align-items:center;gap:2px">Ver <Icon n="chev" s={14} /></button>
          </div>
          {idx.loading && !idx.data ? (
            <>
              <div class="shimmer" style="height:50px;width:70%;border-radius:10px;margin:10px 0 8px" />
              <div class="shimmer sk-line" style="width:40%" />
              <div class="bars">{Array.from({ length: 19 }, (_, i) => <i key={i} style={{ height: '30%' }} />)}</div>
            </>
          ) : idx.error ? (
            <div style="padding:14px 0 4px">
              <b>Sin conexión con las fuentes de precios.</b>
              <div class="muted" style="font-size:13px;margin:4px 0 12px">El resto de la guía funciona sin conexión.</div>
              <button class="btn sm ghost" onClick={idx.reload}><Icon n="refresh" s={16} />Reintentar</button>
            </div>
          ) : (
            <>
              <div class="big"><CountUp value={stats.total} render={(v) => money(v)} /></div>
              <div class="row">
                <Delta v={stats.mom} chip />
                <span class="label">momentum 7 vs 30 días · Cardmarket</span>
              </div>
              <div class="bars" aria-label="Momentum por carta">
                {stats.sorted.map((x, i) => {
                  const m = x.m ?? 0
                  return <i key={x.c.id} title={`${x.c.name}: ${(m * 100).toFixed(1)}%`} class={m > 0.005 ? 'up' : m < -0.005 ? 'down' : ''} style={{ height: `${18 + Math.min(82, Math.abs(m) * 400)}%`, animationDelay: `${i * 25}ms` }} />
                })}
              </div>
              {idx.data?.stale ? <div class="label" style="margin-top:8px">Datos guardados del {new Date(idx.data.stale).toLocaleDateString('es')}</div> : null}
            </>
          )}
        </section>

        <section class="sec">
          <div class="sec-h"><h2>Las más valiosas</h2><a href="#/explorar">Explorar</a></div>
          <div class="rail">
            {idx.data ? stats.sorted.slice(0, 10).map((x, i) => <CardTile key={x.c.id} c={x.c} i={i} />) : <TileSkeleton n={3} />}
          </div>
        </section>

        {stats.movers.length > 3 ? (
          <section class="sec">
            <div class="sec-h"><h2>Movimientos de la semana</h2></div>
            <div class="card list">
              {[...stats.movers.slice(0, 3), ...stats.movers.slice(-2).reverse()].map(({ c, p, m }) => (
                <button key={c.id} class="li press" onClick={() => go(`carta/${c.id}`)}>
                  <img class="thumb" src={c.img} alt="" loading="lazy" decoding="async" width={44} height={61} style="border-radius:4px;aspect-ratio:63/88;object-fit:cover" />
                  <div class="grow" style="text-align:left">
                    <div class="t">{c.name}</div>
                    <div class="s">{c.setName}</div>
                  </div>
                  <div class="end"><div class="t"><Money usd={p} /></div><Delta v={m} /></div>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        <section class="sec">
          <div class="sec-h"><h2>Empieza aquí</h2><a href="#/guia">{done}/{CHAPTERS.length} leídos</a></div>
          <div class="card list">
            {CHAPTERS.slice(0, 4).map((c) => (
              <a key={c.id} href={`#/guia/${c.id}`} class="li press chapter-li">
                <span class="n">{c.n}</span>
                <div class="grow"><div class="t">{c.title}</div><div class="s">{c.kicker}</div></div>
                <Icon n="chev" s={18} class="chev" />
              </a>
            ))}
          </div>
        </section>

        <section class="sec">
          <div class="sec-h"><h2>Herramientas</h2><a href="#/productos">Qué comprar</a></div>
          <div class="tools">
            {TOOLS.map((t, i) => (
              <a key={t.to} href={`#/${t.to}`} class="card tool press tile" style={{ '--i': i }}>
                <span class="ic"><Icon n={t.icon} s={20} /></span>
                <b>{t.t}</b>
                <span>{t.s}</span>
              </a>
            ))}
          </div>
        </section>

        {holdings.value.length ? (
          <section class="sec">
            <a href="#/portafolio" class="card pad press" style="display:flex;align-items:center;gap:12px">
              <span class="tool"><span class="ic" style="width:42px;height:42px"><Icon n="wallet" s={20} /></span></span>
              <div class="grow"><div class="label">Tu portafolio</div><b style="font-size:20px"><Money usd={pt.value} /></b></div>
              <Delta v={pt.ret} chip />
            </a>
          </section>
        ) : null}

        <section class="sec">
          <div class="sec-h"><h2>Sets recientes</h2><a href="#/explorar/sets">Todos</a></div>
          <div class="card list">
            {sets.loading && !sets.data
              ? Array.from({ length: 4 }, (_, i) => <div class="li" key={i}><div class="shimmer" style="width:76px;height:34px;border-radius:8px" /><div class="grow"><div class="shimmer sk-line" style="width:60%" /><div class="shimmer sk-line" style="width:30%" /></div></div>)
              : recent.map((s) => (
                  <a key={s.id} href={`#/set/${s.id}`} class="li press setrow">
                    {s.logo ? <img class="logo" src={s.logo} alt="" loading="lazy" decoding="async" /> : null}
                    <div class="grow"><div class="t">{s.name}</div><div class="s">{s.series} · {fmtDate(s.releaseDate)} · {s.printed ?? s.total} cartas</div></div>
                    <Icon n="chev" s={18} class="chev" />
                  </a>
                ))}
            {sets.error && !sets.data ? <div class="li muted">No se pudieron cargar los sets.</div> : null}
          </div>
        </section>

        <div class="sec">
          <Notice>Precios de mercado de TCGplayer (USD) y Cardmarket (EUR) vía pokemontcg.io, convertidos a tu moneda. Información educativa, no es asesoría financiera.</Notice>
        </div>
        <p class="foot">Holo no está afiliado a Nintendo, Game Freak, Creatures ni The Pokémon Company. Pokémon y sus nombres son marcas de sus respectivos dueños.</p>
      </div>
    </>
  )
}

export const fmtDate = (d?: string) => {
  if (!d) return ''
  const [y, m, day] = d.split('-').map(Number)
  if (!y) return d
  return new Date(y, (m || 1) - 1, day || 1).toLocaleDateString('es', { month: 'short', year: 'numeric' })
}
