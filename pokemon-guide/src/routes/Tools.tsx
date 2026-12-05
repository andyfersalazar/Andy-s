import { useEffect, useMemo, useState } from 'preact/hooks'
import { getSets, getSetCards, type CardSet } from '../lib/api'
import { expectedValue, type EV } from '../lib/pricing'
import { money, convert, currency, ccy } from '../lib/currency'
import { prefs } from '../lib/store'
import { PLATFORMS, GRADERS } from '../data/platforms'
import { PRODUCTS } from '../data/products'
import { localPrice } from './Buy'
import { Header, Money, Notice, Seg, CardTile, useAsync, ErrorState } from '../components/ui'
import { Icon } from '../components/Icon'
import { go } from '../lib/router'

const TITLES: Record<string, string> = { ev: 'Valor esperado por sobre', ranking: 'Ranking de sets', presupuesto: 'Planificador de presupuesto', venta: 'Ganancia neta de una venta', grading: '¿Vale la pena gradear?' }

export default function Tools({ tool, arg }: { tool?: string; arg?: string }) {
  if (!tool || !TITLES[tool]) { go('productos'); return null }
  return (
    <>
      <Header title={TITLES[tool]} backTo="#/productos" />
      <div class="page">
        {tool === 'ev' ? <EVTool setId={arg} /> : tool === 'ranking' ? <Ranking /> : tool === 'presupuesto' ? <Budget /> : tool === 'venta' ? <Sale /> : <Grading />}
      </div>
    </>
  )
}

// ---------- utilidades de entrada en moneda local ----------
const L = (usd: number) => convert(usd, 'USD', currency.value)
const parse = (s: string) => { const n = parseFloat(String(s).replace(/[^\d.,-]/g, '').replace(',', '.')); return isFinite(n) ? n : 0 }
const fmtL = (v: number) => money(v, { from: currency.value })
const round = (v: number) => (v >= 100 ? Math.round(v) : Math.round(v * 100) / 100)

function MoneyInput({ label, value, onChange, hint }: { label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  return (
    <label class="field">
      <span>{label}</span>
      <div class="input-aff"><input class="input num" inputMode="decimal" value={value} onInput={(e) => onChange((e.target as HTMLInputElement).value)} /><em>{currency.value}</em></div>
      {hint ? <small class="faint" style="font-size:12px">{hint}</small> : null}
    </label>
  )
}
const oneIn = (p: number) => (p >= 1 ? `${p.toFixed(p % 1 ? 1 : 0)} por sobre` : p > 0 ? `1 en ${Math.round(1 / p)}` : '—')

// ---------- EV ----------
const evCache = new Map<string, EV>()
const modernSeries = (s: CardSet) => /scarlet|violet|mega/i.test(s.series)

function EVTool({ setId }: { setId?: string }) {
  const sets = useAsync(getSets, [])
  const candidates = useMemo(() => (sets.data ?? []).filter((s) => !/promo|energ|trainer kit|mcdonald|futsal|pop series/i.test(s.name)), [sets.data])
  const [sid, setSid] = useState(setId ?? '')
  useEffect(() => { if (!sid && candidates.length) setSid((candidates.find(modernSeries) ?? candidates[0]).id) }, [candidates])
  const set = candidates.find((s) => s.id === sid)
  const [prog, setProg] = useState<[number, number]>([0, 0])
  const cards = useAsync(() => (sid ? getSetCards(sid, (a, b) => setProg([a, b])) : Promise.resolve([])), [sid])
  const [adv, setAdv] = useState(false)
  const tierP = prefs.value.tierP
  const ev = useMemo(() => (cards.data?.length ? expectedValue(cards.data, tierP) : null), [cards.data, tierP])
  useEffect(() => { if (ev && sid) evCache.set(sid, ev) }, [ev])
  const packUsd = prefs.value.packPrice[sid] ?? localPrice(4.49) // USD equivalentes, con prima local
  const [packStr, setPackStr] = useState('')
  useEffect(() => setPackStr(String(round(L(packUsd)))), [sid, currency.value])
  const pack = parse(packStr) || L(packUsd)
  const evL = ev ? L(ev.ev) : 0
  const ratio = pack ? evL / pack : 0
  const sir = ev?.rows.find((r) => r.tier.key === 'sir')
  const pBoxSir = sir ? 1 - Math.pow(1 - sir.p, 36) : 0
  const pBoxTop = sir ? 1 - Math.pow(1 - sir.p / sir.count, 36) : 0

  const setPack = (v: string) => {
    setPackStr(v)
    const n = parse(v)
    if (n > 0) prefs.value = { ...prefs.value, packPrice: { ...prefs.value.packPrice, [sid]: convert(n, currency.value, 'USD') } }
  }
  const setTier = (k: string, n: number) => prefs.value = { ...prefs.value, tierP: { ...prefs.value.tierP, [k]: n } }

  return (
    <>
      <p class="lede" style="margin-top:8px">Cuánto vale, en promedio, lo que sale de un sobre según precios de mercado en vivo, comparado con lo que pagas por él.</p>
      <div style="display:grid;gap:12px">
        <label class="field"><span>Set</span>
          <select class="input" value={sid} onChange={(e) => setSid((e.target as HTMLSelectElement).value)} disabled={!candidates.length}>
            {!candidates.length ? <option>Cargando sets…</option> : null}
            {candidates.map((s) => <option key={s.id} value={s.id}>{s.name}{s.releaseDate ? ` (${s.releaseDate.slice(0, 4)})` : ''}</option>)}
          </select>
        </label>
        <MoneyInput label="Lo que pagas por sobre" value={packStr} onChange={setPack} hint="Divide el precio del producto entre sus sobres. Por defecto: MSRP en tu moneda." />
      </div>
      {sets.error && !sets.data ? <ErrorState msg={sets.error} retry={sets.reload} /> : null}

      <section class="card result" style="margin-top:18px">
        <div class="label">Valor esperado por sobre{set ? ` · ${set.name}` : ''}</div>
        {cards.loading || !ev ? (
          cards.error ? <ErrorState msg={cards.error} retry={cards.reload} /> : (
            <div style="padding:6px 0">
              <div class="shimmer" style="height:46px;width:55%;border-radius:10px;margin:6px 0" />
              <div class="label">{prog[1] ? `Analizando ${prog[0]} de ${prog[1]} cartas…` : 'Analizando cartas…'}</div>
            </div>
          )
        ) : (
          <>
            <div class="big">{fmtL(evL)}</div>
            <div class="label num">por sobre · pagas {fmtL(pack)} · recuperas {(ratio * 100).toFixed(0)}%</div>
            <div class="meter" style="margin-top:12px;height:10px"><i style={{ width: `${Math.min(100, ratio * 100)}%`, background: ratio >= 1 ? 'var(--up)' : ratio >= 0.7 ? 'var(--warn)' : 'var(--down)' }} /></div>
            <div class={`verdict ${ratio >= 1 ? 'good' : ratio >= 0.7 ? 'mid' : 'bad'}`}>
              <Icon n={ratio >= 1 ? 'check' : 'info'} s={15} />
              {ratio >= 1 ? 'Abrir tiene valor esperado positivo' : ratio >= 0.7 ? 'Cercano: abrir es entretenimiento razonable' : 'Mejor compra singles o guarda sellado'}
            </div>
          </>
        )}
      </section>

      {ev ? (
        <>
          <div class="stats" style="margin-top:12px">
            <div><span class="label">EV caja (36)</span><b><Money usd={ev.ev * 36} /></b></div>
            <div><span class="label">≥1 SIR por caja</span><b class="num">{sir ? `${Math.round(pBoxSir * 100)}%` : '—'}</b></div>
            <div><span class="label">Top SIR / caja</span><b class="num">{sir ? `${(pBoxTop * 100).toFixed(1)}%` : '—'}</b></div>
          </div>

          <section class="sec">
            <div class="sec-h"><h2 style="font-size:16px">De dónde viene el valor</h2><button onClick={() => setAdv(!adv)}>{adv ? 'Listo' : 'Ajustar tasas'}</button></div>
            <div class="card pad">
              <table class="t">
                <thead><tr><th>Rareza</th><th class="r">Prob.</th><th class="r">Media</th><th class="r">Aporte</th></tr></thead>
                <tbody>
                  {ev.rows.map((r) => (
                    <tr key={r.tier.key}>
                      <td><span class="rar" style={{ '--c': r.tier.color }}><i />{r.tier.short}</span><div class="faint" style="font-size:11.5px">{r.count} cartas</div></td>
                      <td class="r num">
                        {adv && !['r', 'u', 'c'].includes(r.tier.key) ? (
                          <span style="display:inline-flex;align-items:center;gap:4px">1 en <input class="input num" style="width:64px;height:34px;padding:0 8px;font-size:14px" inputMode="numeric" value={Math.round(1 / r.p)} onChange={(e) => { const n = parseFloat((e.target as HTMLInputElement).value); if (n >= 1) setTier(r.tier.key, 1 / n) }} /></span>
                        ) : oneIn(r.p)}
                      </td>
                      <td class="r num"><Money usd={r.avg} /></td>
                      <td class="r num" style="font-weight:600"><Money usd={r.contrib} /></td>
                    </tr>
                  ))}
                  {ev.reverse ? <tr><td>Reverse holo ×2</td><td class="r faint">2 por sobre</td><td class="r" /><td class="r num" style="font-weight:600"><Money usd={ev.reverse} /></td></tr> : null}
                </tbody>
              </table>
              {adv ? <button class="label" style="margin-top:10px;text-decoration:underline" onClick={() => (prefs.value = { ...prefs.value, tierP: {} })}>Restablecer tasas predeterminadas</button> : null}
            </div>
          </section>

          <section class="sec">
            <div class="sec-h"><h2 style="font-size:16px">Las cartas que mueven el set</h2><a href={`#/set/${sid}`}>Ver set</a></div>
            <div class="rail">{ev.top.slice(0, 8).map((c, i) => <CardTile key={c.id} c={c} i={i} />)}</div>
          </section>
          <Notice>Tasas de aparición aproximadas para sobres en inglés de la era Escarlata y Púrpura / Megaevolución; varían por set. En sets antiguos el cálculo es orientativo. {ev.priced}/{ev.total} cartas con precio.</Notice>
        </>
      ) : null}
    </>
  )
}

// ---------- Ranking ----------
const rankMem: { rows: Array<{ s: CardSet; ev: number }>; done: boolean } = { rows: [], done: false }
function Ranking() {
  const sets = useAsync(getSets, [])
  const [rows, setRows] = useState(rankMem.rows)
  const [running, setRunning] = useState(false)
  const [cur, setCur] = useState('')
  const targets = useMemo(() => (sets.data ?? []).filter((s) => modernSeries(s) && !/promo|energ|trainer kit|mcdonald/i.test(s.name)).slice(0, 10), [sets.data])
  const run = async () => {
    setRunning(true)
    const out: Array<{ s: CardSet; ev: number }> = []
    for (const s of targets) {
      setCur(s.name)
      try {
        const ev = evCache.get(s.id) ?? expectedValue(await getSetCards(s.id), prefs.value.tierP)
        evCache.set(s.id, ev)
        out.push({ s, ev: ev.ev })
        setRows([...out].sort((a, b) => b.ev - a.ev))
      } catch { /* set omitido */ }
    }
    rankMem.rows = [...out].sort((a, b) => b.ev - a.ev); rankMem.done = true
    setRunning(false); setCur('')
  }
  const pack = localPrice(4.49)
  const max = Math.max(...rows.map((r) => r.ev), pack)
  return (
    <>
      <p class="lede" style="margin-top:8px">Compara el valor esperado por sobre de los sets más recientes frente al precio oficial del sobre ({money(pack)}). Úsalo para decidir qué abrir.</p>
      {sets.error && !sets.data ? <ErrorState msg={sets.error} retry={sets.reload} /> : null}
      {!rows.length || running ? (
        <button class="btn block" onClick={run} disabled={running || !targets.length}>
          {running ? <><span class="spin" style="border-top-color:var(--bg)" />Analizando {cur}…</> : <><Icon n="sparkle" s={18} />Analizar {targets.length || ''} sets recientes</>}
        </button>
      ) : null}
      {rows.length ? (
        <div class="card list" style="margin-top:16px">
          {rows.map((r, i) => {
            const ratio = r.ev / pack
            return (
              <a key={r.s.id} href={`#/herramientas/ev/${r.s.id}`} class="li press tile" style={{ '--i': i, display: 'grid', gap: '8px' }}>
                <div style="display:flex;align-items:center;gap:12px">
                  <b class="num" style="width:18px;color:var(--faint)">{i + 1}</b>
                  {r.s.logo ? <img src={r.s.logo} alt="" style="width:64px;height:28px;object-fit:contain" loading="lazy" /> : null}
                  <div class="grow"><div class="t">{r.s.name}</div><div class="s">{r.s.releaseDate.slice(0, 7)}</div></div>
                  <div class="end"><div class="t"><Money usd={r.ev} /></div><div class={`s num ${ratio >= 1 ? 'up' : ratio < 0.7 ? 'down' : ''}`}>{(ratio * 100).toFixed(0)}% del sobre</div></div>
                </div>
                <div class="meter" style="height:6px"><i style={{ width: `${(r.ev / max) * 100}%`, background: ratio >= 1 ? 'var(--up)' : ratio >= 0.7 ? 'var(--warn)' : 'var(--ink)' }} /></div>
              </a>
            )
          })}
        </div>
      ) : null}
      {rankMem.done && !running ? <button class="btn ghost block" style="margin-top:12px" onClick={run}><Icon n="refresh" s={17} />Recalcular</button> : null}
      <div style="margin-top:14px"><Notice>Un EV alto no garantiza ganancias: depende de unas pocas cartas muy caras. Para invertir, el sellado de sets con EV alto y chase icónico suele sostener mejor su precio.</Notice></div>
    </>
  )
}

// ---------- Presupuesto ----------
type BGoal = 'invertir' | 'coleccionar' | 'abrir' | 'jugar'
const MIX: Record<BGoal, Array<[string, number, string]>> = {
  invertir: [['Sellado para guardar', 0.5, 'Booster box, ETB o UPC a precio oficial'], ['Singles icónicos', 0.4, 'SIR/Alt Art de Charizard, Pikachu, Umbreon, Eeveelutions…'], ['Protección y almacenamiento', 0.1, 'Fundas, toploaders, protectores acrílicos']],
  coleccionar: [['Singles que te encanten', 0.6, 'La forma más barata de tener las cartas que quieres'], ['Sobres para abrir', 0.25, 'Booster Bundle por su costo por sobre'], ['Binder y fundas', 0.15, 'Binder de apertura lateral y fundas']],
  abrir: [['Producto para abrir', 0.8, 'Booster Box o Bundles: menor costo por sobre'], ['Singles para completar', 0.1, 'La carta que no salió'], ['Fundas y toploaders', 0.1, 'Protege los hits al momento']],
  jugar: [['Mazo base', 0.3, 'Build & Battle o mazo preconstruido'], ['Singles para tu mazo', 0.6, 'Compra exactamente las cartas que necesitas'], ['Fundas y accesorios', 0.1, 'Fundas de juego y caja de mazo']],
}
function Budget() {
  const [b, setB] = useState(() => String(round(L(300))))
  const [goal, setGoal] = useState<BGoal>('invertir')
  useEffect(() => setB(String(round(L(300)))), [currency.value])
  const total = parse(b)
  const mix = MIX[goal]
  const colors = ['var(--ink)', '#8a6cf0', '#2fa59a']
  // Selección de producto sellado (greedy por puntaje) para la parte principal.
  const picks = useMemo(() => {
    const budget = total * mix[0][1]
    const pool = PRODUCTS.filter((p) => (goal === 'invertir' ? p.invest >= 4 && p.id !== 'pcetb' && p.id !== 'jpbox' : goal === 'abrir' ? ['box', 'bundle'].includes(p.id) : goal === 'jugar' ? p.id === 'bnb' : p.id === 'bundle'))
      .sort((a, z) => (goal === 'abrir' ? z.open - a.open : z.invest - a.invest) || z.msrp - a.msrp)
    let left = budget
    const out: Array<{ name: string; qty: number; cost: number }> = []
    for (const p of pool) {
      const price = L(localPrice(p.msrp))
      const q = Math.floor(left / price)
      if (q > 0) { out.push({ name: p.name, qty: q, cost: q * price }); left -= q * price }
    }
    return { out, left }
  }, [total, goal, currency.value])
  return (
    <>
      <p class="lede" style="margin-top:8px">Dinos cuánto quieres destinar y para qué. Te proponemos un reparto profesional y productos concretos.</p>
      <div style="display:grid;gap:12px">
        <MoneyInput label="Presupuesto" value={b} onChange={setB} />
        <Seg value={goal} onChange={setGoal} options={[['invertir', 'Invertir'], ['coleccionar', 'Colección'], ['abrir', 'Abrir'], ['jugar', 'Jugar']]} label="Objetivo" />
      </div>
      <section class="card result" style="margin-top:18px">
        <div class="label">Reparto recomendado</div>
        <div style="display:flex;height:14px;border-radius:7px;overflow:hidden;margin:12px 0 16px;gap:2px">
          {mix.map(([n, p], i) => <i key={n} style={{ width: `${p * 100}%`, background: colors[i], transition: 'width .5s cubic-bezier(.32,.72,0,1)' }} />)}
        </div>
        <div style="display:grid;gap:14px">
          {mix.map(([n, p, d], i) => (
            <div key={n} style="display:grid;grid-template-columns:12px minmax(0,1fr) auto;gap:10px;align-items:start">
              <i style={{ width: '10px', height: '10px', borderRadius: '3px', background: colors[i], marginTop: '5px' }} />
              <div><b style="font-size:14.5px">{n}</b><div class="label">{d}</div></div>
              <div style="text-align:right"><b class="num">{fmtL(total * p)}</b><div class="label">{Math.round(p * 100)}%</div></div>
            </div>
          ))}
        </div>
      </section>
      {picks.out.length ? (
        <section class="sec">
          <div class="sec-h"><h2 style="font-size:16px">Compra sugerida · {mix[0][0].toLowerCase()}</h2></div>
          <div class="card list">
            {picks.out.map((x) => <div class="li" key={x.name}><div class="grow"><div class="t">{x.qty} × {x.name}</div><div class="s">precio estimado en {ccy.value.code}</div></div><b class="num">{fmtL(x.cost)}</b></div>)}
            <div class="li"><div class="grow s">Restante para esta categoría</div><b class="num muted">{fmtL(picks.left)}</b></div>
          </div>
        </section>
      ) : total > 0 ? <div style="margin-top:14px"><Notice>Con este monto la parte de producto sellado no alcanza para una unidad; prioriza singles y acumula para una compra mayor.</Notice></div> : null}
      <section class="sec">
        <div class="sec-h"><h2 style="font-size:16px">Reglas para este objetivo</h2></div>
        <div class="card pad prose" style="font-size:14.5px">
          <ul style="margin:0">
            {(goal === 'invertir' ? ['Compra a MSRP o menos; no pagues hype.', 'Horizonte mínimo de 3–5 años.', 'Nunca más del 5–10% de tus ahorros en coleccionables.'] :
              goal === 'coleccionar' ? ['Elige un tema: un Pokémon, un artista o un set.', 'Compra singles en NM y enfúndalos.', 'Abre sobres por diversión, no para completar.'] :
              goal === 'abrir' ? ['Calcula el EV del set antes de comprar.', 'Compra cajas selladas de tiendas confiables.', 'Vende duplicados para financiar la siguiente compra.'] :
              ['Aprende con un mazo preconstruido.', 'Compra singles para mejorar tu lista.', 'Las cartas de juego pierden valor al rotar del formato.']).map((x) => <li key={x}>{x}</li>)}
          </ul>
        </div>
      </section>
    </>
  )
}

// ---------- Venta ----------
function Sale() {
  const [price, setPrice] = useState(() => String(round(L(100))))
  const [ship, setShip] = useState(() => String(round(L(5))))
  const [cost, setCost] = useState('')
  const [pid, setPid] = useState('tcgp')
  useEffect(() => { setPrice(String(round(L(100)))); setShip(String(round(L(5)))) }, [currency.value])
  const P = parse(price), S = parse(ship), C = parse(cost)
  const calc = (pl: (typeof PLATFORMS)[number]) => { const fee = P * pl.pct + (P > 0 ? L(pl.fixed) : 0); return { fee, net: P - fee - S } }
  const pl = PLATFORMS.find((x) => x.id === pid)!
  const r = calc(pl)
  const profit = r.net - C
  const all = PLATFORMS.map((x) => ({ x, ...calc(x) })).sort((a, b) => b.net - a.net)
  return (
    <>
      <p class="lede" style="margin-top:8px">Lo que realmente te queda al vender, después de comisiones y envío, en cada plataforma.</p>
      <div style="display:grid;gap:12px">
        <MoneyInput label="Precio de venta" value={price} onChange={setPrice} />
        <div class="row2">
          <MoneyInput label="Tu costo de envío" value={ship} onChange={setShip} />
          <MoneyInput label="Lo que pagaste (opcional)" value={cost} onChange={setCost} />
        </div>
        <label class="field"><span>Plataforma</span>
          <select class="input" value={pid} onChange={(e) => setPid((e.target as HTMLSelectElement).value)}>
            {PLATFORMS.map((x) => <option key={x.id} value={x.id}>{x.name} · {x.region}</option>)}
          </select>
        </label>
      </div>
      <section class="card result" style="margin-top:18px">
        <div class="label">Recibes en {pl.name}</div>
        <div class="big">{fmtL(r.net)}</div>
        <div class="kv" style="margin-top:12px">
          <span>Comisiones</span><span class="num down">−{fmtL(r.fee)}</span>
          <span>Envío</span><span class="num down">−{fmtL(S)}</span>
          {C > 0 ? <><span>Ganancia</span><span class={`num ${profit >= 0 ? 'up' : 'down'}`}>{fmtL(profit)} ({C ? ((profit / C) * 100).toFixed(0) : 0}%)</span></> : null}
        </div>
        <div class="label" style="margin-top:12px">{pl.note}</div>
      </section>
      <section class="sec">
        <div class="sec-h"><h2 style="font-size:16px">Comparativa</h2></div>
        <div class="card list">
          {all.map(({ x, net, fee }) => (
            <button key={x.id} class="li press" style="width:100%;text-align:left" onClick={() => setPid(x.id)}>
              <div class="grow"><div class="t">{x.name}{x.id === pid ? ' ·' : ''} <span class="faint" style="font-weight:500">{x.region}</span></div><div class="s num">comisión {fmtL(fee)}</div></div>
              <b class="num">{fmtL(net)}</b>
            </button>
          ))}
        </div>
      </section>
      <div style="margin-top:14px"><Notice>Comisiones aproximadas para vendedores particulares; cambian por país, categoría y nivel de cuenta. Verifica antes de publicar.</Notice></div>
    </>
  )
}

// ---------- Grading ----------
function Grading() {
  const [raw, setRaw] = useState(() => String(round(L(60))))
  const [v10, setV10] = useState(() => String(round(L(220))))
  const [v9, setV9] = useState(() => String(round(L(75))))
  const [p10, setP10] = useState(35)
  const [p9, setP9] = useState(45)
  const [gid, setGid] = useState('psa')
  const [ship, setShip] = useState(() => String(round(L(15))))
  useEffect(() => { setRaw(String(round(L(60)))); setV10(String(round(L(220)))); setV9(String(round(L(75)))); setShip(String(round(L(15)))) }, [currency.value])
  const g = GRADERS.find((x) => x.id === gid)!
  const R = parse(raw), A = parse(v10), B = parse(v9), Sh = parse(ship)
  const cost = L(g.cost) + Sh
  const pRest = Math.max(0, 100 - p10 - p9) / 100
  const ev = (p10 / 100) * A + (p9 / 100) * B + pRest * R * 0.85
  const gain = ev - R - cost
  const be = A - R * 0.85 > 0 ? Math.max(0, (R + cost - (p9 / 100) * B - (1 - p9 / 100) * R * 0.85) / (A - R * 0.85)) : 1
  return (
    <>
      <p class="lede" style="margin-top:8px">Calcula el valor esperado de gradear una carta según la probabilidad de obtener 10 o 9.</p>
      <div style="display:grid;gap:12px">
        <MoneyInput label="Valor raw (sin gradear, NM)" value={raw} onChange={setRaw} />
        <div class="row2">
          <MoneyInput label="Valor en 10" value={v10} onChange={setV10} />
          <MoneyInput label="Valor en 9" value={v9} onChange={setV9} />
        </div>
        <div class="row2">
          <label class="field"><span>Empresa</span>
            <select class="input" value={gid} onChange={(e) => setGid((e.target as HTMLSelectElement).value)}>
              {GRADERS.map((x) => <option key={x.id} value={x.id}>{x.name} · ~{money(x.cost)}</option>)}
            </select>
          </label>
          <MoneyInput label="Envío y seguro" value={ship} onChange={setShip} />
        </div>
        <label class="field"><span>Probabilidad de 10: <b class="num">{p10}%</b></span><input type="range" min={0} max={100} value={p10} onInput={(e) => { const v = +(e.target as HTMLInputElement).value; setP10(v); if (v + p9 > 100) setP9(100 - v) }} /></label>
        <label class="field"><span>Probabilidad de 9: <b class="num">{p9}%</b></span><input type="range" min={0} max={100 - p10} value={p9} onInput={(e) => setP9(+(e.target as HTMLInputElement).value)} /></label>
      </div>
      <section class="card result" style="margin-top:18px">
        <div class="label">Ganancia esperada al gradear con {g.name}</div>
        <div class={`big ${gain >= 0 ? 'up' : 'down'}`}>{gain >= 0 ? '+' : '−'}{fmtL(Math.abs(gain))}</div>
        <div class="kv" style="margin-top:12px">
          <span>Valor esperado gradeada</span><span class="num">{fmtL(ev)}</span>
          <span>Costo total</span><span class="num">{fmtL(cost)}</span>
          <span>Prob. de 10 para no perder</span><span class="num">{be >= 1 ? 'Inalcanzable' : `${Math.ceil(be * 100)}%`}</span>
        </div>
        <div class={`verdict ${gain > R * 0.15 ? 'good' : gain >= 0 ? 'mid' : 'bad'}`}><Icon n={gain >= 0 ? 'check' : 'alert'} s={15} />{gain > R * 0.15 ? 'Vale la pena gradear' : gain >= 0 ? 'Margen ajustado: solo si la carta luce impecable' : 'Mejor venderla o conservarla raw'}</div>
        <div class="label" style="margin-top:12px">{g.note} Tiempo estimado: {g.days}. Notas por debajo de 9 se valoran al 85% del raw.</div>
      </section>
      <div style="margin-top:14px"><Notice>Para estimar tu probabilidad de 10: cartas modernas recién abiertas y bien centradas rondan 30–60%; con cualquier defecto visible, menos del 10%. Revisa el pop report de PSA para la tasa real de cada carta.</Notice></div>
    </>
  )
}
