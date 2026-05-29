import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Eye, EyeOff, TrendingDown } from 'lucide-react'

interface CostItem {
  label: string
  range: string
  note?: string
  width: number
}

const visibleCosts: CostItem[] = [
  { label: 'Servicio de transferencia (paquete base)', range: 'desde $127,500 MXN', width: 100 },
  { label: 'Hormonas de sincronización', range: '$3,000–$8,000 MXN', note: 'según lote', width: 35 },
  { label: 'Diagnóstico y re-chequeos (ultrasonido)', range: '$1,500–$4,000 MXN', width: 25 },
  { label: 'Logística: traslados y viáticos', range: '$2,000–$6,000 MXN', note: '> 400 km', width: 28 },
  { label: 'Consumibles (agujas, guantes, material)', range: '$500–$1,500 MXN', width: 12 },
  { label: 'Cadena de frío (si aplica)', range: '$800–$2,000 MXN', width: 15 },
]

const hiddenCosts = [
  {
    icon: '⏳',
    label: 'No planear con tiempo',
    description: 'Perder la ventana óptima del año puede costar un ciclo completo de 6 meses. Tiempo que no se recupera.',
    severity: 'high',
  },
  {
    icon: '🔄',
    label: 'Repetir protocolos por fallos evitables',
    description: 'Un protocolo de sincronización fallido cuesta tiempo, hormonas y desgaste del equipo. Si el fallo fue por receptoras mal preparadas, se repite el mismo error.',
    severity: 'high',
  },
  {
    icon: '😔',
    label: 'Desgaste del hato y del personal',
    description: 'Manejos frecuentes sin resultados desmoralizan al equipo y estresan al hato. El agotamiento operacional es un costo real pero invisible en la hoja de cálculo.',
    severity: 'medium',
  },
  {
    icon: '💀',
    label: 'Destruir el proyecto por primera mala experiencia',
    description: 'El costo más alto es el que lleva a decidir "nunca más embriones". Una primera experiencia mal gestionada puede cerrar la puerta a años de genética superior.',
    severity: 'critical',
  },
]

const severityConfig = {
  high: { bg: 'bg-red-50', border: 'border-red-100', text: 'text-red-700', badge: 'bg-red-100 text-red-700' },
  medium: { bg: 'bg-amber-50', border: 'border-amber-100', text: 'text-amber-700', badge: 'bg-amber-100 text-amber-700' },
  critical: { bg: 'bg-red-100', border: 'border-red-200', text: 'text-red-800', badge: 'bg-red-200 text-red-800' },
}

export default function CostSection() {
  const [showHidden, setShowHidden] = useState(false)

  return (
    <section className="section-pad bg-stone-50">
      <div className="section-container">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <span className="badge bg-amber-100 text-amber-700 mb-4">
            Costos reales
          </span>
          <h2 className="section-title mb-4">
            El presupuesto completo que nadie te cuenta
          </h2>
          <p className="section-subtitle max-w-2xl mx-auto">
            Los costos visibles son solo la mitad del presupuesto real.
            Los costos ocultos son los que realmente destruyen los proyectos.
          </p>
        </motion.div>

        <div className="max-w-3xl mx-auto space-y-6">
          {/* Visible costs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="card p-6"
          >
            <h3 className="font-semibold text-stone-800 mb-1 flex items-center gap-2">
              <Eye className="w-4 h-4 text-forest-600" />
              Costos visibles — los que sí contemplas
            </h3>
            <p className="text-sm text-stone-400 mb-5">Los rubros que debes considerar antes de arrancar</p>

            <div className="space-y-4">
              {visibleCosts.map((cost, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm text-stone-600 flex-1 pr-4">
                      {cost.label}
                      {cost.note && (
                        <span className="text-stone-400 text-xs ml-1">({cost.note})</span>
                      )}
                    </span>
                    <span className="text-sm font-semibold text-forest-700 flex-shrink-0">
                      {cost.range}
                    </span>
                  </div>
                  <div className="progress-bar">
                    <motion.div
                      className="progress-fill"
                      initial={{ width: 0 }}
                      whileInView={{ width: `${cost.width}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.8, delay: i * 0.08 + 0.3, ease: 'easeOut' }}
                    />
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="mt-5 pt-4 border-t border-stone-100 flex items-center justify-between">
              <span className="text-sm text-stone-500">Nota sobre garantía de gestación:</span>
              <span className="text-xs text-stone-400 max-w-xs text-right">
                Aplica según paquete y requiere cumplir requisitos mínimos de receptoras y manejo.
              </span>
            </div>
          </motion.div>

          {/* Hidden costs reveal */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="card overflow-hidden"
          >
            <button
              onClick={() => setShowHidden(!showHidden)}
              className="w-full flex items-center justify-between p-6 text-left group"
            >
              <div>
                <div className="flex items-center gap-2 mb-1">
                  {showHidden ? (
                    <EyeOff className="w-4 h-4 text-red-600" />
                  ) : (
                    <TrendingDown className="w-4 h-4 text-red-500" />
                  )}
                  <h3 className="font-semibold text-stone-800">
                    El costo más caro: el oculto
                  </h3>
                </div>
                <p className="text-sm text-stone-400">
                  {showHidden
                    ? 'Los 4 costos que realmente destruyen proyectos'
                    : 'Toca para ver lo que casi nadie considera — y por qué es lo más importante'}
                </p>
              </div>
              <div className="ml-4">
                <div className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  showHidden ? 'bg-red-100 text-red-700' : 'bg-stone-100 text-stone-600 group-hover:bg-red-50 group-hover:text-red-600'
                }`}>
                  {showHidden ? 'Ocultar' : 'Revelar'}
                </div>
              </div>
            </button>

            <AnimatePresence>
              {showHidden && (
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: 'auto' }}
                  exit={{ height: 0 }}
                  transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
                  className="overflow-hidden"
                >
                  <div className="px-6 pb-6 border-t border-stone-100 bg-stone-50/50 pt-4">
                    <div className="grid sm:grid-cols-2 gap-3">
                      {hiddenCosts.map((cost, i) => {
                        const config = severityConfig[cost.severity as keyof typeof severityConfig]
                        return (
                          <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className={`p-4 rounded-xl border ${config.bg} ${config.border}`}
                          >
                            <div className="flex items-start gap-3">
                              <span className="text-xl flex-shrink-0">{cost.icon}</span>
                              <div>
                                <div className="flex items-center gap-2 mb-1.5">
                                  <h4 className={`text-sm font-semibold ${config.text}`}>{cost.label}</h4>
                                </div>
                                <p className="text-xs text-stone-600 leading-relaxed">{cost.description}</p>
                              </div>
                            </div>
                          </motion.div>
                        )
                      })}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Bottom insight */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="text-center p-5 bg-forest-50 border border-forest-100 rounded-2xl"
          >
            <p className="text-sm text-forest-700 leading-relaxed">
              <strong>El dinero se resuelve con más facilidad cuando primero tienes claridad del proceso.</strong>
              {' '}No empieces por el precio. Empieza por lo que realmente define el resultado:
              receptoras, manejo, sanidad y ejecución.
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
