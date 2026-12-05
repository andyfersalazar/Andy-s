import { useState } from 'preact/hooks'
import { PRODUCTS, type Product } from '../data/products'
import { ccy, currency, money } from '../lib/currency'
import { TopBar } from '../components/TopBar'
import { Icon } from '../components/Icon'
import { Score, Notice } from '../components/ui'

type Goal = 'todos' | 'abrir' | 'sellado' | 'regalo' | 'jugar'
const GOALS: Array<[Goal, string]> = [['todos', 'Todos'], ['abrir', 'Abrir'], ['sellado', 'Invertir'], ['regalo', 'Regalo'], ['jugar', 'Jugar']]

const TOOLS = [
  { to: 'herramientas/ev', icon: 'sparkle', t: 'Valor esperado', s: 'EV por sobre de cualquier set, en vivo' },
  { to: 'herramientas/ranking', icon: 'trend', t: 'Ranking de sets', s: 'Qué sets recientes rinden más al abrir' },
  { to: 'herramientas/presupuesto', icon: 'pie', t: 'Presupuesto', s: 'Reparte tu dinero con criterio' },
  { to: 'herramientas/venta', icon: 'tag', t: 'Ganancia neta', s: 'Comisiones de cada plataforma' },
  { to: 'herramientas/grading', icon: 'shield', t: '¿Gradear?', s: 'Valor esperado de enviar a PSA/CGC' },
  { to: 'guia/falsificaciones', icon: 'alert', t: 'Evita fraudes', s: 'Detecta falsas y reselladas' },
]

/** Precio estimado en la tienda local = USD × tipo de cambio × (1 + prima de importación). */
export const localPrice = (usd: number) => usd * (1 + (ccy.value.import ?? 0))

export default function Buy() {
  const [goal, setGoal] = useState<Goal>('todos')
  const [open, setOpen] = useState<string | null>(null)
  const list = PRODUCTS.filter((p) => goal === 'todos' || p.goals.includes(goal)).sort((a, b) => (goal === 'sellado' ? b.invest - a.invest : goal === 'abrir' ? b.open - a.open : 0))
  const prem = ccy.value.import ?? 0

  return (
    <>
      <TopBar />
      <div class="page">
        <h1 class="h-display">Qué <em>comprar</em></h1>
        <p class="lede">Cada producto, su costo real por sobre y para qué sirve. Elige tu objetivo y compara.</p>

        <div class="pills">
          {GOALS.map(([k, l]) => <button key={k} class={`pill${goal === k ? ' on' : ''}`} onClick={() => setGoal(k)}>{l}</button>)}
        </div>

        <div class="card list" style="margin-top:14px">
          {list.map((p, i) => <Row key={p.id} p={p} i={i} open={open === p.id} onToggle={() => setOpen(open === p.id ? null : p.id)} />)}
        </div>
        <div style="margin-top:12px">
          <Notice>
            Precios de referencia en EE. UU. (MSRP = precio oficial). {currency.value !== 'USD' ? `Para ${ccy.value.code} estimamos el precio en tienda local con el tipo de cambio actual + ${Math.round(prem * 100)}% de prima típica de importación y distribución.` : ''} Los sets especiales y agotados cotizan por encima de estos rangos.
          </Notice>
        </div>

        <section class="sec">
          <div class="sec-h"><h2>La regla de oro</h2></div>
          <div class="card pad" style="display:grid;gap:12px">
            {[
              ['¿Quieres una carta concreta?', 'Cómprala suelta. Sale 5–20 veces más barato que intentar sacarla.'],
              ['¿Quieres abrir?', 'Booster Bundle o Booster Box: el menor costo por sobre.'],
              ['¿Quieres invertir?', 'Sellado a precio oficial (cajas, ETB, UPC) y singles de Pokémon icónicos. Horizonte de años.'],
            ].map(([a, b]) => <div key={a}><b style="font-size:14.5px">{a}</b><div class="muted" style="font-size:14px">{b}</div></div>)}
          </div>
        </section>

        <section class="sec">
          <div class="sec-h"><h2>Herramientas</h2></div>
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
      </div>
    </>
  )
}

function Row({ p, i, open, onToggle }: { p: Product; i: number; open: boolean; onToggle: () => void }) {
  const perPack = p.msrp / p.packs
  return (
    <div class="tile" style={{ '--i': i, contentVisibility: 'visible' }}>
      <button class="li press" style="width:100%;text-align:left" onClick={onToggle} aria-expanded={open}>
        <span class="tool" style="padding:0;min-height:0"><span class="ic"><Icon n={p.packs >= 16 ? 'layers' : 'box'} s={19} /></span></span>
        <div class="grow">
          <div class="t">{p.name}</div>
          <div class="s">{p.alias} · {p.packs} {p.packs === 1 ? 'sobre' : 'sobres'}</div>
        </div>
        <div class="end">
          <div class="t num">{money(localPrice(p.msrp))}</div>
          <div class="s num">{money(localPrice(perPack))}/sobre</div>
        </div>
        <span class="chev" style={{ transform: open ? 'rotate(90deg)' : 'none', transition: 'transform .3s cubic-bezier(.32,.72,0,1)', display: 'grid' }}><Icon n="chev" s={18} w={2} /></span>
      </button>
      <div style={{ display: 'grid', gridTemplateRows: open ? '1fr' : '0fr', transition: 'grid-template-rows .38s cubic-bezier(.32,.72,0,1)' }}>
        <div style="overflow:hidden">
          <div style="padding:0 16px 18px;display:grid;gap:14px">
            <p class="muted" style="margin:0;font-size:14px">{p.contents}</p>
            <div class="stats two" style="box-shadow:none">
              <div><span class="label">MSRP EE. UU.</span><b class="num">{money(p.msrp, { to: 'USD' })}</b></div>
              <div><span class="label">Por sobre (tu moneda)</span><b class="num">{money(localPrice(perPack))}</b></div>
            </div>
            <div class="kv">
              <span>Rango de mercado</span><span class="num">{money(localPrice(p.street[0]))} – {money(localPrice(p.street[1]))}</span>
              <span>Para guardar sellado</span><span><Score v={p.invest} /></span>
              <span>Para abrir (valor/precio)</span><span><Score v={p.open} /></span>
            </div>
            <div class="row2" style="align-items:start">
              <div><div class="label" style="margin-bottom:6px">A favor</div><ul class="prose" style="font-size:13.5px;margin:0;padding:0;list-style:none;display:grid;gap:6px">{p.pros.map((x) => <li key={x} style="padding-left:14px;position:relative"><span class="up" style="position:absolute;left:0">+</span>{x}</li>)}</ul></div>
              <div><div class="label" style="margin-bottom:6px">En contra</div><ul class="prose" style="font-size:13.5px;margin:0;padding:0;list-style:none;display:grid;gap:6px">{p.cons.map((x) => <li key={x} style="padding-left:14px;position:relative"><span class="down" style="position:absolute;left:0">−</span>{x}</li>)}</ul></div>
            </div>
            <div class="callout tip" style="margin:0"><Icon n="bulb" s={17} /><span>{p.tip}</span></div>
          </div>
        </div>
      </div>
    </div>
  )
}
