import { signal } from '@preact/signals'
import { go } from '../lib/router'
import { ccy, fx } from '../lib/currency'

export const ccyOpen = signal(false)

/** Barra superior de las pantallas raíz: marca + selector de moneda. */
export function TopBar() {
  const live = fx.value.source !== 'fallback'
  return (
    <div class="top" data-top>
      <button class="brand" onClick={() => go('')} aria-label="Holo, inicio"><i />Holo</button>
      <span class="sp" />
      <button class="ccy-btn" onClick={() => (ccyOpen.value = true)} aria-label={`Moneda: ${ccy.value.name}. Cambiar`}>
        <span class={`dot${live ? '' : ' off'}`} />
        {ccy.value.flag} {ccy.value.code}
      </button>
    </div>
  )
}
