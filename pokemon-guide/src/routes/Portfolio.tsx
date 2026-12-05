import { useEffect, useMemo, useState } from 'preact/hooks'
import { holdings, watch, portfolioTotals, removeHolding, updateSnapPrices, toggleWatch, toast, type Holding } from '../lib/store'
import { getCards } from '../lib/api'
import { priceUsd } from '../lib/pricing'
import { load, save } from '../lib/storage'
import { money } from '../lib/currency'
import { go } from '../lib/router'
import { TopBar } from '../components/TopBar'
import { Icon } from '../components/Icon'
import { Money, Delta, Seg, Notice, CountUp } from '../components/ui'

async function refresh(): Promise<number> {
  const ids = [...new Set([...holdings.value.map((h) => h.card.id), ...watch.value.map((w) => w.id)])].filter((x) => x.startsWith('p:'))
  if (!ids.length) return 0
  const m = new Map<string, number>()
  for (let i = 0; i < ids.length; i += 40) {
    const cards = await getCards(ids.slice(i, i + 40))
    cards.forEach((c) => { const p = priceUsd(c); if (p) m.set(c.id, p) })
  }
  updateSnapPrices(m)
  save('pf-refresh', Date.now())
  return m.size
}

export default function Portfolio() {
  const [tab, setTab] = useState<'pos' | 'watch'>(holdings.value.length || !watch.value.length ? 'pos' : 'watch')
  const [busy, setBusy] = useState(false)
  const t = portfolioTotals.value
  const doRefresh = (quiet = false) => {
    setBusy(true)
    refresh().then((n) => !quiet && toast(n ? `Precios actualizados (${n})` : 'Nada que actualizar'), () => !quiet && toast('Sin conexión con las fuentes de precios')).finally(() => setBusy(false))
  }
  useEffect(() => { if (Date.now() - load('pf-refresh', 0) > 30 * 60e3) doRefresh(true) }, [])

  const rows = useMemo(() => holdings.value.map((h) => {
    const value = (h.card.price ?? h.cost) * h.qty
    const cost = h.cost * h.qty
    return { h, value, cost, ret: cost ? value / cost - 1 : 0 }
  }).sort((a, b) => b.value - a.value), [holdings.value])

  return (
    <>
      <TopBar />
      <div class="page">
        <h1 class="h-display">Portafolio</h1>
        <section class="card hero" style="margin-top:10px">
          <div class="row" style="justify-content:space-between">
            <span class="label">Valor de mercado</span>
            <button class="label" style="display:inline-flex;gap:5px;align-items:center" onClick={() => doRefresh()} disabled={busy} aria-label="Actualizar precios">
              {busy ? <span class="spin" style="width:13px;height:13px" /> : <Icon n="refresh" s={14} />}Actualizar
            </button>
          </div>
          <div class="big"><CountUp value={t.value} render={(v) => money(v)} /></div>
          <div class="row">
            <Delta v={holdings.value.length ? t.ret : undefined} chip />
            <span class={`num ${t.pnl >= 0 ? 'up' : 'down'}`} style="font-weight:600;font-size:14px">{t.pnl >= 0 ? '+' : '−'}{money(Math.abs(t.pnl))}</span>
            <span class="label">invertido {money(t.cost)}</span>
          </div>
          {t.missing ? <div class="label" style="margin-top:8px">{t.missing} posición(es) sin precio de mercado: se valoran a costo.</div> : null}
        </section>

        <div style="margin:18px 0 14px">
          <Seg value={tab} onChange={setTab} options={[['pos', `Posiciones · ${holdings.value.length}`], ['watch', `Seguimiento · ${watch.value.length}`]]} label="Vista" />
        </div>

        {tab === 'pos' ? (
          rows.length ? (
            <div class="card list">
              {rows.map(({ h, value, ret }, i) => <HoldingRow key={h.uid} h={h} value={value} ret={ret} i={i} />)}
            </div>
          ) : (
            <Empty title="Aún no tienes posiciones" text="Busca una carta y toca “Agregar a mi portafolio” para registrar precio, cantidad y condición." />
          )
        ) : watch.value.length ? (
          <div class="card list">
            {watch.value.map((w, i) => (
              <div key={w.id} class="li tile" style={{ '--i': i }}>
                <button class="thumb" onClick={() => go(`carta/${w.id}`)} aria-label={w.name}><img src={w.img} alt="" loading="lazy" decoding="async" width={44} height={61} style="border-radius:4px;aspect-ratio:63/88;object-fit:cover" /></button>
                <button class="grow" style="text-align:left" onClick={() => go(`carta/${w.id}`)}><div class="t">{w.name}</div><div class="s">{w.setName} · #{w.number}</div></button>
                <div class="end"><div class="t"><Money usd={w.price} /></div></div>
                <button class="icon-btn" style="width:34px;height:34px;box-shadow:none;background:var(--bg2)" onClick={() => toggleWatch(w)} aria-label="Dejar de seguir"><Icon n="close" s={15} /></button>
              </div>
            ))}
          </div>
        ) : (
          <Empty title="Nada en seguimiento" text="Toca la estrella en cualquier carta para seguir su precio aquí." />
        )}

        <Backup />
        <div style="margin-top:14px"><Notice icon="shield">Tus datos se guardan solo en este dispositivo. Exporta un respaldo para no perderlos al cambiar de teléfono.</Notice></div>
      </div>
    </>
  )
}

function HoldingRow({ h, value, ret, i }: { h: Holding; value: number; ret: number; i: number }) {
  return (
    <div class="li tile" style={{ '--i': i }}>
      <button class="thumb" onClick={() => go(`carta/${h.card.id}`)} aria-label={h.card.name}><img src={h.card.img} alt="" loading="lazy" decoding="async" width={44} height={61} style="border-radius:4px;aspect-ratio:63/88;object-fit:cover" /></button>
      <button class="grow" style="text-align:left" onClick={() => go(`carta/${h.card.id}`)}>
        <div class="t">{h.card.name}</div>
        <div class="s">{h.qty} × {money(h.cost)} · {h.cond}</div>
      </button>
      <div class="end"><div class="t"><Money usd={value} /></div><Delta v={h.card.price ? ret : undefined} /></div>
      <button class="icon-btn" style="width:34px;height:34px;box-shadow:none;background:var(--bg2)" onClick={() => removeHolding(h.uid)} aria-label="Eliminar posición"><Icon n="trash" s={15} /></button>
    </div>
  )
}

function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div class="card empty">
      <b>{title}</b>
      <div style="margin-bottom:16px">{text}</div>
      <a class="btn sm" href="#/explorar"><Icon n="search" s={16} />Explorar cartas</a>
    </div>
  )
}

function Backup() {
  const exportJSON = () => {
    const data = JSON.stringify({ app: 'holo', v: 1, at: new Date().toISOString(), holdings: holdings.value, watch: watch.value }, null, 2)
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: `holo-portafolio-${new Date().toISOString().slice(0, 10)}.json` })
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
    navigator.clipboard?.writeText(data).catch(() => {})
    toast('Respaldo exportado')
  }
  const importJSON = (e: Event) => {
    const f = (e.target as HTMLInputElement).files?.[0]
    if (!f) return
    f.text().then((s) => {
      const j = JSON.parse(s)
      if (j?.app !== 'holo' || !Array.isArray(j.holdings)) throw new Error()
      const prevH = holdings.value, prevW = watch.value
      holdings.value = j.holdings
      watch.value = Array.isArray(j.watch) ? j.watch : []
      toast('Respaldo importado', { label: 'Deshacer', run: () => { holdings.value = prevH; watch.value = prevW } })
    }).catch(() => toast('Archivo no válido'))
    ;(e.target as HTMLInputElement).value = ''
  }
  return (
    <div class="row2" style="margin-top:18px">
      <button class="btn ghost sm" onClick={exportJSON} disabled={!holdings.value.length && !watch.value.length}>Exportar respaldo</button>
      <label class="btn ghost sm" style="cursor:pointer">Importar<input type="file" accept="application/json,.json" class="sr" onChange={importJSON} /></label>
    </div>
  )
}
