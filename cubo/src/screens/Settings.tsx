import { Header, Tap } from '../components/ui'
import { useStore, actions } from '../lib/store'
import { motion } from 'framer-motion'

function Toggle({ on, onChange, label, desc }: { on: boolean; onChange: (v: boolean) => void; label: string; desc: string }) {
  return (
    <button onClick={() => onChange(!on)} className="flex w-full items-center gap-4 px-4 py-4 text-left">
      <div className="flex-1">
        <div className="font-semibold">{label}</div>
        <div className="mt-0.5 text-[13px] text-fog-400">{desc}</div>
      </div>
      <span className={`relative h-[30px] w-[50px] shrink-0 rounded-full transition-colors ${on ? 'bg-volt' : 'bg-white/15'}`}>
        <motion.span layout transition={{ type: 'spring', stiffness: 600, damping: 35 }} className="absolute top-[3px] h-6 w-6 rounded-full bg-white shadow" style={{ left: on ? 23 : 3 }} />
      </span>
    </button>
  )
}

export function Settings() {
  const s = useStore((x) => x.settings)
  return (
    <div className="pb-tabbar">
      <Header title="Ajustes" />
      <div className="px-5">
        <h1 className="font-display text-[30px] font-semibold tracking-tight">Ajustes</h1>
        <div className="card mt-5 divide-y divide-white/[0.06]">
          <Toggle on={s.inspection} onChange={(v) => actions.setSetting('inspection', v)} label="Inspección WCA (15 s)" desc="+2 entre 15 y 17 s, DNF después de 17 s." />
          <Toggle on={s.hideWhileTiming} onChange={(v) => actions.setSetting('hideWhileTiming', v)} label="Modo enfoque" desc="Oculta todo mientras el cronómetro corre." />
          <Toggle on={s.haptics} onChange={(v) => actions.setSetting('haptics', v)} label="Vibración" desc="Respuesta háptica en Android." />
        </div>
        <div className="card mt-4 p-4 text-[13.5px] leading-relaxed text-fog-400">
          Tus datos (metas, pasos y tiempos) se guardan solo en este dispositivo. Instala Giro desde el menú del navegador ("Agregar a pantalla de inicio") para usarlo como app y sin conexión.
        </div>
        <Tap onClick={() => { if (confirm('¿Borrar todo tu progreso y volver a la bienvenida?')) actions.reset() }} className="btn mt-4 w-full border border-rose-400/20 bg-rose-400/[0.06] text-rose-300">Reiniciar todo</Tap>
        <p className="mt-6 text-center text-[12px] text-fog-600">Giro · métodos y eventos según la WCA (actualizado dic 2026)</p>
      </div>
    </div>
  )
}
