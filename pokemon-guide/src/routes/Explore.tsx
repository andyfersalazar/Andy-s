import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { searchCards, getSets, type Card, type CardSet } from '../lib/api'
import { ICONIC, RARITY_FILTERS } from '../data/index'
import { TopBar } from '../components/TopBar'
import { Icon } from '../components/Icon'
import { CardTile, TileSkeleton, Seg, useAsync, ErrorState } from '../components/ui'
import { fmtDate } from './Home'
import { go } from '../lib/router'

// Estado de búsqueda a nivel de módulo: sobrevive al cambiar de pestaña y volver.
const mem = { q: 'Charizard', rarity: '', order: 'new' as 'new' | 'old', cards: [] as Card[], total: 0, page: 0, key: '', setQ: '' }

export default function Explore({ tab }: { tab?: string }) {
  const view = tab === 'sets' ? 'sets' : 'cartas'
  return (
    <>
      <TopBar />
      <div class="page">
        <h1 class="h-display" style="font-size:36px">Explorar</h1>
        <div style="margin:10px 0 16px">
          <Seg value={view} options={[['cartas', 'Cartas'], ['sets', 'Sets']]} onChange={(v) => go(v === 'sets' ? 'explorar/sets' : 'explorar')} label="Vista" />
        </div>
        {view === 'cartas' ? <Cards /> : <Sets />}
      </div>
    </>
  )
}

function Cards() {
  const [q, setQ] = useState(mem.q)
  const [dq, setDq] = useState(mem.q)
  const [rarity, setRarity] = useState(mem.rarity)
  const [order, setOrder] = useState(mem.order)
  const [cards, setCards] = useState<Card[]>(mem.cards)
  const [total, setTotal] = useState(mem.total)
  const [page, setPage] = useState(mem.page)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const [nonce, setNonce] = useState(0)
  const sentinel = useRef<HTMLDivElement>(null)
  const key = `${dq}|${rarity}|${order}|${nonce}`

  useEffect(() => { const t = setTimeout(() => setDq(q.trim()), 320); return () => clearTimeout(t) }, [q])

  // Nueva búsqueda cuando cambian los filtros.
  useEffect(() => {
    if (key === mem.key && mem.cards.length) return
    let live = true
    setLoading(true); setErr('')
    searchCards({ q: dq, rarity, order, page: 1 }).then(
      (r) => { if (!live) return; setCards(r.cards); setTotal(r.total); setPage(1); Object.assign(mem, { q: dq, rarity, order, cards: r.cards, total: r.total, page: 1, key }) },
      (e) => live && setErr(String(e?.message || e)),
    ).finally(() => live && setLoading(false))
    return () => { live = false }
  }, [key])

  const more = () => {
    if (loading || cards.length >= total) return
    setLoading(true)
    searchCards({ q: dq, rarity, order, page: page + 1 }).then((r) => {
      const next = [...cards, ...r.cards.filter((c) => !cards.some((x) => x.id === c.id))]
      setCards(next); setPage(page + 1)
      Object.assign(mem, { cards: next, page: page + 1 })
    }, () => {}).finally(() => setLoading(false))
  }

  useEffect(() => {
    const el = sentinel.current
    if (!el) return
    const io = new IntersectionObserver((es) => es[0].isIntersecting && more(), { rootMargin: '800px' })
    io.observe(el)
    return () => io.disconnect()
  })

  return (
    <>
      <label class="search">
        <Icon n="search" s={19} />
        <input type="search" inputMode="search" enterKeyHint="search" placeholder="Busca un Pokémon o entrenador" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} aria-label="Buscar cartas" autoComplete="off" autoCorrect="off" spellcheck={false} />
        {q ? <button aria-label="Borrar" onClick={() => setQ('')} class="faint"><Icon n="close" s={17} /></button> : null}
      </label>
      <div class="pills" style="margin-top:12px">
        {ICONIC.map((n) => <button key={n} class={`pill${dq.toLowerCase() === n.toLowerCase() ? ' on' : ''}`} onClick={() => { setQ(n); setDq(n) }}>{n}</button>)}
      </div>
      <div class="pills" style="margin-top:8px">
        {RARITY_FILTERS.map(([v, l]) => <button key={v} class={`pill${rarity === v ? ' on' : ''}`} onClick={() => setRarity(v)}>{l}</button>)}
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin:16px 2px 12px">
        <span class="label num">{loading && !cards.length ? 'Buscando…' : `${total.toLocaleString('es')} resultados`}</span>
        <button class="label" style="display:inline-flex;align-items:center;gap:4px" onClick={() => setOrder(order === 'new' ? 'old' : 'new')}>
          <Icon n="layers" s={14} />{order === 'new' ? 'Más recientes' : 'Más antiguas'}
        </button>
      </div>
      {err && !cards.length ? <ErrorState msg={err} retry={() => setNonce((n) => n + 1)} /> : null}
      {!err && !loading && !cards.length ? <div class="empty"><b>Sin resultados</b>Prueba con el nombre en inglés, p. ej. "Charizard" o "Iono".</div> : null}
      <div class="grid" style={{ opacity: loading && page <= 1 && cards.length ? 0.5 : 1, transition: 'opacity .2s' }}>
        {cards.map((c, i) => <CardTile key={c.id} c={c} i={i % 24} />)}
        {loading && (!cards.length || page >= 1) ? <TileSkeleton n={cards.length ? 2 : 6} /> : null}
      </div>
      <div ref={sentinel} style="height:1px" />
    </>
  )
}

function Sets() {
  const { data, error, loading, reload } = useAsync(getSets, [])
  const [q, setQ] = useState(mem.setQ)
  useEffect(() => { mem.setQ = q }, [q])
  const groups = useMemo(() => {
    const t = q.trim().toLowerCase()
    const list = (data ?? []).filter((s) => !t || s.name.toLowerCase().includes(t) || s.series.toLowerCase().includes(t) || s.id.includes(t))
    const g = new Map<string, CardSet[]>()
    for (const s of list) { const k = s.series || 'Sets'; g.set(k, [...(g.get(k) ?? []), s]) }
    return [...g.entries()]
  }, [data, q])
  if (error && !data) return <ErrorState msg={error} retry={reload} />
  return (
    <>
      <label class="search">
        <Icon n="search" s={19} />
        <input type="search" placeholder="Filtra por set o serie (p. ej. 151)" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} aria-label="Filtrar sets" />
      </label>
      {loading && !data ? <div class="card list" style="margin-top:16px">{Array.from({ length: 6 }, (_, i) => <div class="li" key={i}><div class="shimmer" style="width:76px;height:34px;border-radius:8px" /><div class="grow"><div class="shimmer sk-line" style="width:60%" /></div></div>)}</div> : null}
      {groups.map(([series, sets]) => (
        <section class="sec" key={series} style="margin-top:22px">
          <div class="sec-h"><h2 style="font-size:16px">{series}</h2><span class="label">{sets.length}</span></div>
          <div class="card list">
            {sets.map((s) => (
              <a key={s.id} href={`#/set/${s.id}`} class="li press setrow" style="content-visibility:auto;contain-intrinsic-size:auto 62px">
                {s.logo ? <img class="logo" src={s.logo} alt="" loading="lazy" decoding="async" /> : <span style="width:76px" />}
                <div class="grow"><div class="t">{s.name}</div><div class="s">{fmtDate(s.releaseDate)} · {s.printed ?? s.total} cartas</div></div>
                <Icon n="chev" s={18} class="chev" />
              </a>
            ))}
          </div>
        </section>
      ))}
    </>
  )
}
