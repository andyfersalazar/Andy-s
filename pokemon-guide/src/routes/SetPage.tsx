import { useMemo, useState } from 'preact/hooks'
import { getSetCards, getSets } from '../lib/api'
import { expectedValue, priceUsd, tierOf } from '../lib/pricing'
import { Header, CardTile, TileSkeleton, Seg, useAsync, ErrorState, Money, Notice } from '../components/ui'
import { Icon } from '../components/Icon'
import { fmtDate } from './Home'

export default function SetPage({ id }: { id: string }) {
  const sets = useAsync(getSets, [])
  const set = sets.data?.find((s) => s.id === id)
  const [prog, setProg] = useState<[number, number]>([0, 0])
  const cards = useAsync(() => getSetCards(id, (a, b) => setProg([a, b])), [id])
  const [sort, setSort] = useState<'price' | 'num'>('price')
  const [hits, setHits] = useState(false)

  const ev = useMemo(() => (cards.data ? expectedValue(cards.data) : null), [cards.data])
  const list = useMemo(() => {
    let l = cards.data ?? []
    if (hits) l = l.filter((c) => { const k = tierOf(c.rarity)?.key; return k && !['c', 'u', 'r'].includes(k) })
    return sort === 'price' ? [...l].sort((a, b) => (priceUsd(b) ?? 0) - (priceUsd(a) ?? 0)) : l
  }, [cards.data, sort, hits])
  const master = useMemo(() => (cards.data ?? []).reduce((a, c) => a + (priceUsd(c) ?? 0), 0), [cards.data])
  const top10 = useMemo(() => [...(cards.data ?? [])].map((c) => priceUsd(c) ?? 0).sort((a, b) => b - a).slice(0, 10).reduce((a, b) => a + b, 0), [cards.data])

  return (
    <>
      <Header title={set?.name ?? 'Set'} backTo="#/explorar/sets" />
      <div class="page">
        {set?.logo ? <img src={set.logo} alt={set.name} style="height:64px;width:auto;max-width:70%;object-fit:contain;margin:10px 0 12px" /> : null}
        <h1 class="h-display" style="font-size:34px">{set?.name ?? id}</h1>
        <p class="lede">{[set?.series, fmtDate(set?.releaseDate), set ? `${set.printed ?? set.total} cartas (${set.total} con secretas)` : ''].filter(Boolean).join(' · ')}</p>

        {cards.data ? (
          <div class="stats">
            <div><span class="label">Set completo</span><b><Money usd={master} compact /></b></div>
            <div><span class="label">Top 10</span><b><Money usd={top10} compact /></b></div>
            <div><span class="label">EV por sobre</span><b><Money usd={ev?.ev} /></b></div>
          </div>
        ) : null}

        {cards.data && ev && ev.ev > 0 ? (
          <a href={`#/herramientas/ev/${id}`} class="card pad press" style="display:flex;align-items:center;gap:12px;margin-top:12px">
            <Icon n="sparkle" s={20} />
            <div class="grow"><b style="font-size:14.5px">¿Conviene abrir sobres de este set?</b><div class="label">Desglose del valor esperado por rareza</div></div>
            <Icon n="chev" s={18} class="chev" />
          </a>
        ) : null}

        <div style="display:flex;gap:10px;align-items:center;margin:20px 0 14px">
          <div style="flex:1"><Seg value={sort} options={[['price', 'Por precio'], ['num', 'Por número']]} onChange={setSort} label="Orden" /></div>
          <button class={`pill${hits ? ' on' : ''}`} style="height:44px" onClick={() => setHits(!hits)}>Solo hits</button>
        </div>

        {cards.error && !cards.data ? <ErrorState msg={cards.error} retry={cards.reload} /> : null}
        {cards.loading && !cards.data ? (
          <>
            {prog[1] ? <div class="label" style="margin-bottom:10px">Cargando {prog[0]} de {prog[1]} cartas…</div> : null}
            <div class="grid"><TileSkeleton n={6} /></div>
          </>
        ) : (
          <div class="grid">{list.map((c, i) => <CardTile key={c.id} c={c} i={i % 24} />)}</div>
        )}
        {cards.data && !list.length ? <div class="empty"><b>Sin cartas</b>No hay cartas que coincidan.</div> : null}
        {cards.data ? <div style="margin-top:24px"><Notice>“Set completo” suma el precio de mercado de una copia de cada carta (variante principal). EV con tasas de aparición promedio de la era actual.</Notice></div> : null}
      </div>
    </>
  )
}
