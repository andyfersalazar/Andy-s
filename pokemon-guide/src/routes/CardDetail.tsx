import { useRef, useState, useMemo } from 'preact/hooks'
import { getCard, type Card } from '../lib/api'
import { priceUsd, momentum, eurToUsd, tierOf, pct } from '../lib/pricing'
import { money, currency, convert, CURRENCIES } from '../lib/currency'
import { back, go } from '../lib/router'
import { isWatched, toggleWatch, snap, addHolding } from '../lib/store'
import { Icon } from '../components/Icon'
import { Sheet, CardImage, Rarity, Delta, useAsync, ErrorState } from '../components/ui'

export default function CardDetail({ id }: { id: string }) {
  const { data: c, error, loading, reload } = useAsync(() => getCard(id), [id])
  const [adding, setAdding] = useState(false)
  const [zoom, setZoom] = useState(false)
  const watched = c ? isWatched(c.id) : false

  return (
    <>
      <Sheet full onClose={() => back('#/explorar')} title={c?.name ?? 'Carta'}
        actions={c ? (
          <button class="icon-btn" onPointerDown={(e) => e.stopPropagation()} onClick={() => toggleWatch(snap(c, priceUsd(c)))} aria-pressed={watched} aria-label={watched ? 'Dejar de seguir' : 'Seguir precio'}>
            <svg width="19" height="19" viewBox="0 0 24 24" fill={watched ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" style={{ transition: 'transform .3s cubic-bezier(.32,.72,0,1)', transform: watched ? 'scale(1.1)' : 'none' }}><path d="M12 4.5l2.3 4.7 5.2.8-3.8 3.6.9 5.2-4.6-2.4-4.6 2.4.9-5.2-3.8-3.6 5.2-.8z" /></svg>
          </button>
        ) : null}>
        {error && !c ? <ErrorState msg={error} retry={reload} /> : null}
        {loading && !c ? <DetailSkeleton /> : null}
        {c ? <Detail c={c} onAdd={() => setAdding(true)} onZoom={() => setZoom(true)} /> : null}
      </Sheet>
      {adding && c ? <AddSheet c={c} onClose={() => setAdding(false)} /> : null}
      {zoom && c ? <Zoom c={c} onClose={() => setZoom(false)} /> : null}
    </>
  )
}

function DetailSkeleton() {
  return (
    <div style="padding:8px 30px">
      <div class="cimg shimmer" style="max-width:300px;margin:0 auto" />
      <div class="shimmer sk-line" style="width:60%;height:22px;margin-top:22px" />
      <div class="shimmer sk-line" style="width:40%" />
    </div>
  )
}

function Holo({ c, onZoom }: { c: Card; onZoom: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const raf = useRef(0)
  const move = (e: PointerEvent) => {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
    cancelAnimationFrame(raf.current)
    raf.current = requestAnimationFrame(() => {
      el.classList.add('active')
      el.style.setProperty('--ry', `${(x - 0.5) * 22}deg`)
      el.style.setProperty('--rx', `${(0.5 - y) * 22}deg`)
      el.style.setProperty('--mx', `${x * 100}%`)
      el.style.setProperty('--my', `${y * 100}%`)
      el.style.setProperty('--o', '1')
    })
  }
  const leave = () => {
    const el = ref.current
    if (!el) return
    cancelAnimationFrame(raf.current)
    el.classList.remove('active')
    el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); el.style.setProperty('--o', '0')
  }
  return (
    <div class="holo-wrap" style="max-width:min(300px,72vw);margin:6px auto 0" onPointerMove={move} onPointerLeave={leave} onPointerUp={leave} onPointerCancel={leave}>
      <div class="holo" ref={ref}>
        <button style="display:block;width:100%;position:relative" onClick={onZoom} aria-label="Ampliar imagen">
          <CardImage src={c.imgLarge} fallback={c.img} alt={`${c.name} ${c.setName} ${c.number}`} large eager />
          <span class="glare" style="border-radius:4.6% / 3.3%" />
        </button>
      </div>
      <div class="label" style="text-align:center;margin-top:12px;display:flex;gap:6px;justify-content:center;align-items:center"><Icon n="zoom" s={14} />Toca para ampliar · mueve el dedo para ver el holo</div>
    </div>
  )
}

function Detail({ c, onAdd, onZoom }: { c: Card; onAdd: () => void; onZoom: () => void }) {
  const p = priceUsd(c)
  const m = momentum(c)
  const t = tierOf(c.rarity)
  const cm = c.cardmarket
  const variants = c.tcgplayer?.variants.filter((v) => v.market || v.low || v.high) ?? []
  const insights = useMemo(() => analyze(c), [c])
  const cmBars = cm ? ([['30 d', cm.avg30], ['7 d', cm.avg7], ['1 d', cm.avg1], ['Tendencia', cm.trend]] as Array<[string, number | undefined]>).filter((x) => x[1]) : []
  const cmMax = Math.max(...cmBars.map((x) => x[1] as number), 1)
  const total = c.setTotal ? `/${c.setTotal}` : ''

  return (
    <div>
      <Holo c={c} onZoom={onZoom} />

      <div style="margin-top:22px">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <Rarity r={c.rarity} />
          {c.supertype ? <span class="tag">{c.supertype}{c.subtypes?.length ? ` · ${c.subtypes.join(', ')}` : ''}</span> : null}
        </div>
        <h2 class="serif" style="font-size:34px;line-height:1.05;margin:8px 0 4px">{c.name}</h2>
        <button class="muted" style="font-size:14px;text-align:left" onClick={() => go(`set/${c.setId}`)}>
          {c.setName} · <span class="num">#{c.number}{total}</span>{c.releaseDate ? ` · ${c.releaseDate.slice(0, 4)}` : ''} <Icon n="chev" s={13} />
        </button>
        {c.artist ? <div class="label" style="margin-top:4px">Ilustración: {c.artist}</div> : null}
      </div>

      <section class="card result" style="margin-top:18px">
        <div class="label">Precio de mercado {variants[0] ? `· ${variants[0].label}` : cm ? '· Cardmarket' : ''}</div>
        <div class="big">{p ? money(p) : '—'}</div>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <Delta v={m} chip />
          <span class="label">{m != null ? '7 días vs 30 días' : 'Sin historial reciente'}</span>
        </div>
        {p ? (
          <div class="stats" style="margin-top:16px;box-shadow:none;background:var(--line)">
            {CURRENCIES.filter((x) => x.primary).map((x) => (
              <div key={x.code} style={currency.value === x.code ? 'background:var(--surface2)' : ''}>
                <span class="label">{x.flag} {x.code}</span>
                <b class="num">{money(p, { to: x.code })}</b>
              </div>
            ))}
          </div>
        ) : <p class="muted" style="margin:8px 0 0;font-size:14px">Esta carta no tiene ventas recientes registradas. Busca ventas cerradas en eBay antes de operar.</p>}
      </section>

      {variants.length ? (
        <section class="sec" style="margin-top:22px">
          <div class="sec-h"><h2 style="font-size:16px">TCGplayer por variante</h2><span class="label">{c.tcgplayer?.updated ? `act. ${c.tcgplayer.updated}` : ''}</span></div>
          <div class="card pad">
            <table class="t">
              <thead><tr><th>Variante</th><th class="r">Bajo</th><th class="r">Mercado</th><th class="r">Alto</th></tr></thead>
              <tbody>
                {variants.map((v) => (
                  <tr key={v.key}><td>{v.label}</td><td class="r num muted">{money(v.low)}</td><td class="r num" style="font-weight:600">{money(v.market)}</td><td class="r num muted">{money(v.high)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {cmBars.length ? (
        <section class="sec" style="margin-top:22px">
          <div class="sec-h"><h2 style="font-size:16px">Cardmarket · Europa</h2><span class="label">convertido de EUR</span></div>
          <div class="card pad" style="display:grid;gap:12px">
            {cmBars.map(([l, v], i) => (
              <div key={l} style="display:grid;grid-template-columns:72px minmax(0,1fr) auto;gap:10px;align-items:center">
                <span class="label">{l}</span>
                <div class="meter"><i style={{ width: `${((v as number) / cmMax) * 100}%`, animationDelay: `${i * 60}ms`, background: l === 'Tendencia' ? 'var(--holo)' : undefined }} /></div>
                <b class="num" style="font-size:14px">{money(eurToUsd(v as number))}</b>
              </div>
            ))}
            {cm?.low ? <div class="label">Desde {money(eurToUsd(cm.low))} (oferta más baja publicada)</div> : null}
          </div>
        </section>
      ) : null}

      <section class="sec" style="margin-top:22px">
        <div class="sec-h"><h2 style="font-size:16px">Lectura rápida</h2></div>
        <div class="card list">
          {insights.map((x, i) => (
            <div class="li" key={i} style="align-items:flex-start">
              <span class="tool" style="padding:0;min-height:0"><span class="ic" style="width:32px;height:32px;border-radius:10px"><Icon n={x.icon} s={16} /></span></span>
              <div class="grow"><div class="t" style="font-size:14px">{x.title}</div><div class="s" style="font-size:13.5px;line-height:1.45">{x.text}</div></div>
            </div>
          ))}
        </div>
        {t ? <div class="label" style="margin-top:10px">{t.label}: {t.note}</div> : null}
      </section>

      <div style="display:grid;gap:10px;margin-top:22px">
        <button class="btn block" onClick={onAdd}><Icon n="plus" s={18} />Agregar a mi portafolio</button>
        <div class="row2">
          <a class="btn ghost sm" href={c.tcgplayer?.url || `https://www.tcgplayer.com/search/pokemon/product?q=${encodeURIComponent(c.name + ' ' + c.number)}`} target="_blank" rel="noopener">TCGplayer <Icon n="ext" s={15} /></a>
          <a class="btn ghost sm" href={`https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(`${c.name} ${c.number}${total} ${c.setName}`)}&LH_Sold=1&LH_Complete=1`} target="_blank" rel="noopener">eBay vendidos <Icon n="ext" s={15} /></a>
        </div>
      </div>
      <p class="foot" style="margin-top:22px">Precio de mercado = promedio de ventas recientes en TCGplayer para cartas sin gradear en condición NM. Las versiones gradeadas cotizan aparte.</p>
    </div>
  )
}

type Insight = { icon: string; title: string; text: string }
function analyze(c: Card): Insight[] {
  const out: Insight[] = []
  const p = priceUsd(c) ?? 0
  const m = momentum(c)
  const v = c.tcgplayer?.variants.find((x) => x.market)
  if (m != null) {
    if (m > 0.12) out.push({ icon: 'trend', title: `Subiendo fuerte (${pct(m)})`, text: 'La media de 7 días supera claramente a la de 30. Evita comprar en pleno pico: compra por partes o espera a que se estabilice.' })
    else if (m < -0.12) out.push({ icon: 'trend', title: `Corrigiendo (${pct(m)})`, text: 'El precio cae frente a su media mensual. Si es un Pokémon icónico y te gusta a largo plazo, puede ser zona de compra; confirma con ventas cerradas.' })
    else out.push({ icon: 'trend', title: 'Precio estable', text: `Variación de ${pct(m)} entre la media semanal y la mensual. Buen momento para comparar vendedores sin prisa.` })
  }
  if (v?.low && v?.market && v.market / v.low > 1.6) out.push({ icon: 'tag', title: 'Diferencia amplia entre ofertas', text: `El precio más bajo publicado es ${money(v.low)} frente a ${money(v.market)} de mercado. Revisa condición, idioma y reputación: lo barato suele tener detalle.` })
  const modern = (c.releaseDate ?? '') >= '2016'
  if (p >= 40 && modern) out.push({ icon: 'shield', title: 'Candidata a grading', text: 'Con este valor, una copia en PSA 10 puede multiplicar su precio. Revisa centrado y esquinas antes de enviarla; usa la calculadora para decidir.' })
  else if (p >= 40 && !modern) out.push({ icon: 'shield', title: 'Carta vintage', text: 'En cartas antiguas la condición lo es todo. Prefiere copias gradeadas y verifica el certificado en la web de la empresa.' })
  if (p > 0 && p < 2) out.push({ icon: 'info', title: 'Carta de bajo valor', text: 'Ideal para colección o juego. Como inversión, las comisiones y el envío superan cualquier ganancia posible.' })
  if (p >= 100) out.push({ icon: 'alert', title: 'Pieza de alto valor', text: 'Compra con protección al comprador, pide fotos con luz y compara con al menos 5 ventas cerradas recientes.' })
  if (!out.length) out.push({ icon: 'info', title: 'Sin señales destacadas', text: 'Compara con ventas cerradas y define tu objetivo (colección o inversión) antes de comprar.' })
  return out
}

function AddSheet({ c, onClose }: { c: Card; onClose: () => void }) {
  const p = priceUsd(c)
  const local = currency.value
  const [qty, setQty] = useState(1)
  const [price, setPrice] = useState(p ? String(Math.round(convert(p, 'USD', local) * 100) / 100) : '')
  const [cond, setCond] = useState('NM')
  const [date, setDate] = useState(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` })
  const submit = (e: Event) => {
    e.preventDefault()
    const unit = parseFloat(price.replace(',', '.'))
    if (!isFinite(unit) || unit < 0 || qty < 1) return
    addHolding({ card: snap(c, p), qty, cost: convert(unit, local, 'USD'), date, cond })
    onClose()
  }
  return (
    <Sheet title="Agregar al portafolio" onClose={onClose}>
      <form onSubmit={submit} style="display:grid;gap:14px;padding-top:4px">
        <div style="display:flex;gap:12px;align-items:center">
          <div style="width:52px"><CardImage src={c.img} alt="" /></div>
          <div><b>{c.name}</b><div class="label">{c.setName} · #{c.number}</div></div>
        </div>
        <div class="row2">
          <label class="field"><span>Cantidad</span><input class="input num" type="number" inputMode="numeric" min={1} step={1} value={qty} onInput={(e) => setQty(Math.max(1, parseInt((e.target as HTMLInputElement).value) || 1))} /></label>
          <label class="field"><span>Condición</span>
            <select class="input" value={cond} onChange={(e) => setCond((e.target as HTMLSelectElement).value)}>
              {['NM', 'LP', 'MP', 'HP', 'DMG', 'PSA 10', 'PSA 9', 'CGC 10', 'BGS 9.5', 'Otro gradeo'].map((x) => <option key={x}>{x}</option>)}
            </select>
          </label>
        </div>
        <label class="field"><span>Precio pagado por unidad</span>
          <div class="input-aff"><input class="input num" type="text" inputMode="decimal" value={price} onInput={(e) => setPrice((e.target as HTMLInputElement).value)} required /><em>{local}</em></div>
        </label>
        <label class="field"><span>Fecha de compra</span><input class="input" type="date" value={date} onInput={(e) => setDate((e.target as HTMLInputElement).value)} /></label>
        <button class="btn block" type="submit"><Icon n="check" s={18} />Guardar posición</button>
        <div class="label">Se guarda solo en este dispositivo. El valor se actualiza con el precio de mercado cada vez que abres Holo.</div>
      </form>
    </Sheet>
  )
}

function Zoom({ c, onClose }: { c: Card; onClose: () => void }) {
  return (
    <div class="scrim" style="z-index:70;background:rgba(0,0,0,.92);display:grid;place-items:center;touch-action:pinch-zoom;overflow:auto" onClick={onClose} role="dialog" aria-label="Imagen ampliada">
      <img src={c.imgLarge} alt={c.name} style="width:min(94vw,734px);height:auto;border-radius:3.5%;animation:toastIn .4s cubic-bezier(.32,.72,0,1) both" />
      <button class="icon-btn" style="position:fixed;top:calc(env(safe-area-inset-top,0px) + 14px);right:14px" aria-label="Cerrar"><Icon n="close" s={18} /></button>
    </div>
  )
}
