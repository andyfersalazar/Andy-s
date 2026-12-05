import { CURRENCIES, currency, fx, money, refreshRates } from '../lib/currency'
import { haptic } from '../lib/store'
import { Sheet } from './ui'
import { Icon } from './Icon'

export function CurrencySheet({ onClose }: { onClose: () => void }) {
  const f = fx.value
  const when = f.updated ? new Date(f.updated).toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' }) : null
  const pick = (c: string) => { currency.value = c; haptic(); setTimeout(onClose, 120) }
  const Opt = ({ code }: { code: string }) => {
    const c = CURRENCIES.find((x) => x.code === code)!
    return (
      <button class={`ccy-opt${currency.value === code ? ' on' : ''}`} onClick={() => pick(code)} aria-pressed={currency.value === code}>
        <span class="fl">{c.flag}</span>
        <span><b style="display:block;font-size:15px">{c.code}</b><span class="label">{c.name}</span></span>
        <span class="v num">{code === 'USD' ? 'Base' : `US$1 = ${money(1, { to: code })}`}</span>
        {currency.value === code ? <Icon n="check" s={18} /> : null}
      </button>
    )
  }
  return (
    <Sheet title="Moneda" onClose={onClose}>
      <div class="label" style="margin:4px 4px 8px">Principales</div>
      {CURRENCIES.filter((c) => c.primary).map((c) => <Opt key={c.code} code={c.code} />)}
      <div class="label" style="margin:18px 4px 8px">Otras monedas</div>
      {CURRENCIES.filter((c) => !c.primary).map((c) => <Opt key={c.code} code={c.code} />)}
      <div style="margin-top:16px">
        <div class="notice">
          <Icon n="globe" s={16} />
          <div>
            {f.source === 'live' ? `Tipo de cambio en vivo · actualizado ${when}.` : f.source === 'cache' ? `Tipo de cambio guardado · ${when}.` : 'Sin conexión: usando tipos de cambio aproximados.'}{' '}
            Los precios de cartas se originan en USD (TCGplayer) y EUR (Cardmarket) y se convierten al instante.{' '}
            <button style="text-decoration:underline;font-weight:600" onClick={() => refreshRates(true)}>Actualizar</button>
          </div>
        </div>
      </div>
    </Sheet>
  )
}
