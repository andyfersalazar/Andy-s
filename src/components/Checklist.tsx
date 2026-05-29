import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { CheckSquare, Square, RotateCcw } from 'lucide-react'

interface CheckItem {
  id: string
  text: string
  why?: string
}

interface Phase {
  id: string
  label: string
  emoji: string
  items: CheckItem[]
}

const phases: Phase[] = [
  {
    id: 'antes',
    label: 'Antes de empezar',
    emoji: '📋',
    items: [
      { id: 'obj', text: 'Definir objetivo del programa', why: 'Leche, doble propósito, pie de cría o reemplazos — el objetivo define qué genética seleccionar.' },
      { id: 'num', text: 'Definir número de embriones a transferir', why: 'Esto determina cuántas receptoras necesitas y qué paquete se ajusta a tu meta.' },
      { id: 'inv', text: 'Hacer inventario real de receptoras', why: 'No "las que crees que hay" — las que realmente estarán vacías y listas en la fecha.' },
      { id: 'food', text: 'Garantizar alimentación suficiente para las receptoras', why: 'Sin pasto garantizado, el proyecto no debe arrancar. Es el requisito no negociable #1.' },
      { id: 'san', text: 'Confirmar programa sanitario completo', why: 'Vacunas, desparasitación, vitaminación — todo al día antes de iniciar protocolos.' },
      { id: 'inst', text: 'Preparar instalaciones y logística de manejo', why: 'Corrales, manga, agua, sombra — el ambiente físico listo antes del primer día.' },
    ],
  },
  {
    id: 'sync',
    label: 'Día de sincronización',
    emoji: '💉',
    items: [
      { id: 'calm', text: 'Manejo tranquilo — evitar estrés', why: 'El cortisol liberado por el estrés inhibe la respuesta hormonal al protocolo.' },
      { id: 'reg', text: 'Registro completo por receptora', why: 'Identificación, número de arete, observaciones clínicas — la base del seguimiento.' },
      { id: 'hora', text: 'Respetar horarios del protocolo hormonal', why: 'Los intervalos de horas en protocolos de sincronización no son aproximados — son exactos.' },
      { id: 'agua', text: 'Agua y forraje disponible todo el día', why: 'Estrés por sed o hambre en este día compromete la respuesta ovárica al protocolo.' },
    ],
  },
  {
    id: 'te',
    label: 'Día de transferencia',
    emoji: '🎯',
    items: [
      { id: 'ventana', text: 'Confirmar la ventana correcta de transferencia', why: 'La ventana óptima es de ±6 horas. Fuera de ella, las tasas de preñez caen drásticamente.' },
      { id: 'lote', text: 'Lote listo y manejable antes de que llegue el veterinario', why: 'Cada hora de espera con el embrión descongelado reduce la viabilidad del mismo.' },
      { id: 'reg-te', text: 'Registro de transferencia por receptora', why: 'Qué embrión fue a qué vaca, calidad del embrión, observaciones — datos críticos.' },
      { id: 'post', text: 'Recibir y anotar indicaciones post-transferencia', why: 'El veterinario dará instrucciones específicas de manejo para los próximos 30 días.' },
      { id: 'calm-te', text: 'Manejo mínimo después de la transferencia', why: 'Las primeras 72 horas son las más vulnerables para la implantación del embrión.' },
    ],
  },
  {
    id: 'diag',
    label: '60 días después',
    emoji: '📡',
    items: [
      { id: 'fecha', text: 'Agendar diagnóstico de gestación desde el día de la TE', why: 'No esperes a los 60 días para agendar. La fecha del diagnóstico se define el mismo día de transferencia.' },
      { id: 'ultra', text: 'Diagnóstico por ultrasonido con MVZ', why: 'El diagnóstico confirma gestación o vacía. Da la información para el siguiente paso.' },
      { id: 'datos', text: 'Tomar decisiones basadas en datos reales', why: 'Qué repetir, qué corregir, qué mejorar — sin datos no puedes optimizar.' },
      { id: 'retro', text: 'Retroalimentación del programa completo', why: 'Dónde se ganó y dónde se perdió — el aprendizaje que prepara el siguiente ciclo.' },
    ],
  },
]

export default function Checklist() {
  const [checks, setChecks] = useState<Record<string, boolean>>({})
  const [activePhase, setActivePhase] = useState('antes')

  useEffect(() => {
    const saved = localStorage.getItem('fs-checklist')
    if (saved) setChecks(JSON.parse(saved))
  }, [])

  const toggle = (id: string) => {
    const next = { ...checks, [id]: !checks[id] }
    setChecks(next)
    localStorage.setItem('fs-checklist', JSON.stringify(next))
  }

  const reset = () => {
    setChecks({})
    localStorage.removeItem('fs-checklist')
  }

  const allItems = phases.flatMap(p => p.items)
  const totalChecked = allItems.filter(item => checks[item.id]).length
  const totalItems = allItems.length
  const progress = Math.round((totalChecked / totalItems) * 100)

  const currentPhase = phases.find(p => p.id === activePhase)!
  const phaseChecked = currentPhase.items.filter(i => checks[i.id]).length

  return (
    <section className="section-pad bg-white">
      <div className="section-container">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-10"
        >
          <span className="badge bg-forest-100 text-forest-700 mb-4">
            Checklist de preparación
          </span>
          <h2 className="section-title mb-4">
            Lista de control para tu proyecto
          </h2>
          <p className="section-subtitle max-w-2xl mx-auto">
            Tu progreso se guarda automáticamente. Úsalo como referencia real antes de arrancar.
          </p>
        </motion.div>

        <div className="max-w-2xl mx-auto">
          {/* Overall progress */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="card p-5 mb-6"
          >
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-sm text-stone-400">Progreso total</p>
                <p className="text-2xl font-bold text-forest-700">{progress}%</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-stone-400">{totalChecked} de {totalItems} completados</p>
                <button
                  onClick={reset}
                  className="mt-1 flex items-center gap-1 text-xs text-stone-400 hover:text-red-500 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reiniciar
                </button>
              </div>
            </div>
            <div className="progress-bar h-3">
              <motion.div
                className="h-full bg-gradient-to-r from-forest-500 to-forest-400 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
              />
            </div>
            {progress === 100 && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mt-3 text-sm text-forest-600 font-medium text-center"
              >
                ¡Perfecto! Tu rancho está preparado para ejecutar. 🎉
              </motion.p>
            )}
          </motion.div>

          {/* Phase tabs */}
          <div className="flex gap-2 overflow-x-auto pb-2 mb-4 scrollbar-hide">
            {phases.map(phase => {
              const pChecked = phase.items.filter(i => checks[i.id]).length
              const pTotal = phase.items.length
              const pDone = pChecked === pTotal
              return (
                <button
                  key={phase.id}
                  onClick={() => setActivePhase(phase.id)}
                  className={`flex-shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                    activePhase === phase.id
                      ? 'bg-forest-700 text-white shadow-sm'
                      : pDone
                      ? 'bg-forest-50 text-forest-600 border border-forest-200'
                      : 'bg-stone-50 text-stone-600 hover:bg-stone-100 border border-stone-100'
                  }`}
                >
                  <span>{phase.emoji}</span>
                  <span className="hidden sm:inline">{phase.label}</span>
                  <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                    activePhase === phase.id
                      ? 'bg-white/20 text-white'
                      : pDone
                      ? 'bg-forest-100 text-forest-600'
                      : 'bg-stone-100 text-stone-500'
                  }`}>
                    {pChecked}/{pTotal}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Items */}
          <motion.div
            key={activePhase}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="card overflow-hidden"
          >
            <div className="p-4 border-b border-stone-100 bg-stone-50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xl">{currentPhase.emoji}</span>
                <h3 className="font-semibold text-stone-800">{currentPhase.label}</h3>
              </div>
              <span className="text-sm text-stone-400">
                {phaseChecked} / {currentPhase.items.length}
              </span>
            </div>

            <ul className="divide-y divide-stone-50">
              {currentPhase.items.map((item, i) => (
                <motion.li
                  key={item.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <button
                    onClick={() => toggle(item.id)}
                    className="w-full flex items-start gap-3 p-4 text-left hover:bg-stone-50 transition-colors group"
                  >
                    <div className={`mt-0.5 flex-shrink-0 transition-colors ${
                      checks[item.id] ? 'text-forest-500' : 'text-stone-300 group-hover:text-stone-400'
                    }`}>
                      {checks[item.id]
                        ? <CheckSquare className="w-5 h-5" />
                        : <Square className="w-5 h-5" />
                      }
                    </div>
                    <div className="flex-1">
                      <p className={`text-sm font-medium transition-colors ${
                        checks[item.id] ? 'text-stone-400 line-through' : 'text-stone-700'
                      }`}>
                        {item.text}
                      </p>
                      {item.why && !checks[item.id] && (
                        <p className="text-xs text-stone-400 mt-0.5 leading-relaxed">{item.why}</p>
                      )}
                    </div>
                  </button>
                </motion.li>
              ))}
            </ul>
          </motion.div>

          {/* CTA hint */}
          {progress < 100 && progress > 0 && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-4 text-center text-sm text-stone-400"
            >
              Completa la lista para saber si tu rancho está listo.{' '}
              <button
                onClick={() => document.getElementById('diagnostic')?.scrollIntoView({ behavior: 'smooth' })}
                className="text-forest-600 hover:underline font-medium"
              >
                O haz el diagnóstico ahora →
              </button>
            </motion.p>
          )}
        </div>
      </div>
    </section>
  )
}
