import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, AlertCircle } from 'lucide-react'

interface Phase {
  id: number
  emoji: string
  title: string
  timeframe: string
  color: string
  bgColor: string
  borderColor: string
  actions: string[]
  why: string
  tip?: string
}

const phases: Phase[] = [
  {
    id: 1,
    emoji: '🏡',
    title: 'Preparación del rancho',
    timeframe: '8–12 semanas antes',
    color: 'text-forest-700',
    bgColor: 'bg-forest-50',
    borderColor: 'border-forest-200',
    actions: [
      'Inventario real de receptoras disponibles',
      'Separar el toro al menos 28 días antes',
      'Garantizar forraje suficiente y estable',
      'Revisar y actualizar programa sanitario',
      'Preparar instalaciones y corrales',
    ],
    why: 'Las receptoras son el factor #1 del éxito. El 70% de los fracasos ocurre por vacas mal preparadas, no por embriones de mala calidad. Una vaca estresada, flaca o recién parida no mantiene la gestación aunque el embrión sea perfecto.',
    tip: 'Regla de oro: si no puedes garantizar la alimentación de tus receptoras, ese es tu primer proyecto — antes de pensar en embriones.',
  },
  {
    id: 2,
    emoji: '🔬',
    title: 'Evaluación veterinaria',
    timeframe: '4–6 semanas antes',
    color: 'text-blue-700',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    actions: [
      'MVZ evalúa condición corporal (meta: ≥ 2.5/5)',
      'Ultrasonido o palpación rectal por receptora',
      'Descarte de animales no aptos',
      'Confirmación de ciclo reproductivo activo',
      'Ajustes de nutrición y suplementación',
    ],
    why: 'No todas las vacas "disponibles" son verdaderas receptoras. El veterinario puede identificar quistes ováricos, cuerpos lúteos persistentes o ciclos anómalos que harían fallar la transferencia. Este filtro profesional salva toda la inversión.',
  },
  {
    id: 3,
    emoji: '💉',
    title: 'Protocolo de sincronización',
    timeframe: '7–9 días antes del día 0',
    color: 'text-purple-700',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200',
    actions: [
      'Colocación del dispositivo de progesterona (CIDR)',
      'Inyección inicial de estradiol o GnRH',
      'Manejo tranquilo — cero estrés térmico',
      'Monitoreo de alimentación y agua',
      'Registro individual de cada receptora',
    ],
    why: 'La sincronización garantiza que TODAS las receptoras estén exactamente en el mismo punto del ciclo cuando llegue el embrión. Sin sincronización precisa, transferirías embriones a vacas en fases reproductivas incompatibles — el embrión no sobreviviría ni 48 horas.',
  },
  {
    id: 4,
    emoji: '🧊',
    title: 'Día de transferencia',
    timeframe: 'Día 0 — La ventana crítica',
    color: 'text-amber-700',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    actions: [
      'Descongelación del embrión en cadena de frío controlada',
      'Clasificación visual del embrión (calidad 1–4)',
      'Confirmación de ovulación por ultrasonido',
      'Transferencia al cuerno uterino ipsilateral',
      'Registro completo por receptora + indicaciones post-TE',
    ],
    why: 'La ventana de transferencia exitosa es de menos de 12 horas. El transferencista debe ser experto: la técnica de deposición del embrión, la profundidad, el ángulo y la velocidad determinan si el embrión sobrevive o no. No hay margen para el ensayo-error.',
    tip: '¡Advertencia! Usar personal empírico sin entrenamiento certificado en TE es la causa #1 de fracasos totales en proyectos de primera vez.',
  },
  {
    id: 5,
    emoji: '🤫',
    title: 'Período silencioso de implantación',
    timeframe: 'Días 1–30 post-transferencia',
    color: 'text-teal-700',
    bgColor: 'bg-teal-50',
    borderColor: 'border-teal-200',
    actions: [
      'Manejo mínimo e indispensable del hato',
      'Sin cambios bruscos en alimentación',
      'Protección de estrés calórico extremo',
      'Agua y sombra garantizadas 24/7',
      'Observación diaria sin intervención innecesaria',
    ],
    why: 'El embrión se implanta en la pared uterina durante este período. Cualquier estrés — calor extremo, manejo brusco, cambio de dieta o enfermedad — puede provocar la pérdida de la gestación temprana. Este mes "aburrido" es tan crítico como el día de la transferencia.',
  },
  {
    id: 6,
    emoji: '📡',
    title: 'Diagnóstico de gestación',
    timeframe: 'Día 60 — Confirmación',
    color: 'text-green-700',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
    actions: [
      'Ultrasonido por MVZ con experiencia',
      'Confirmación visual de vesícula embrionaria',
      'Registro: gestante vs vacía vs repetición',
      'Análisis del porcentaje de preñez por lote',
      'Decisión de siguiente protocolo si aplica',
    ],
    why: 'El diagnóstico a los 60 días (no a los 30, no a los 90) es el estándar de oro. Permite actuar rápido si hay pérdidas, optimizar el siguiente ciclo de receptoras vacías, y calcular el retorno real de la inversión. Sin diagnóstico documentado, no sabes qué corregir.',
  },
  {
    id: 7,
    emoji: '🌿',
    title: 'Seguimiento de gestación',
    timeframe: 'Meses 2–8',
    color: 'text-lime-700',
    bgColor: 'bg-lime-50',
    borderColor: 'border-lime-200',
    actions: [
      'Nutrición ajustada por trimestre de gestación',
      'Vacunas preparto: clostridiales, rinotraqueítis, BVD',
      'Control de parásitos interno y externo',
      'Monitoreo de condición corporal mensual',
      'Separación del grupo de gestantes avanzadas',
    ],
    why: 'Una gestación de 9 meses bien manejada produce un becerro fuerte, con buen peso al nacer y sistema inmune competente. Descuidar la nutrición en el último trimestre es el error más costoso — el 80% del crecimiento fetal ocurre en los últimos 3 meses.',
  },
  {
    id: 8,
    emoji: '⚠️',
    title: 'Preparación para el parto',
    timeframe: '2–3 semanas antes del nacimiento',
    color: 'text-orange-700',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-200',
    actions: [
      'Separar vacas próximas a parir a área limpia y seca',
      'Revisar signos de parto inminente diariamente',
      'Preparar equipo de asistencia al parto',
      'Tener calostro de respaldo congelado',
      'Asegurar vitaminas E y selenio preparto',
    ],
    why: 'El 90% de los problemas al parto son prevenibles con preparación. Una vaca sin espacio adecuado, sin vigilancia o sin intervención oportuna puede perder su becerro en horas. Después de 9 meses de gestación y una inversión significativa, el parto no puede ser improvisado.',
  },
  {
    id: 9,
    emoji: '🐄',
    title: 'Nacimiento y primeras horas',
    timeframe: '¡El resultado!',
    color: 'text-forest-700',
    bgColor: 'bg-forest-50',
    borderColor: 'border-forest-300',
    actions: [
      'Parto asistido si no progresa en 30–45 min',
      'Becerro respira, de pie y buscando la ubre',
      'Primer calostro en las primeras 2–4 horas',
      'Identificación: arete, microchip o tatuaje',
      'Registro de nacimiento para trámite AMCC (si aplica)',
    ],
    why: 'Las primeras 6 horas de vida son críticas e irreversibles. El calostro contiene el 100% de los anticuerpos que tendrá el becerro en sus primeras semanas — su único sistema inmune. Un becerro que no recibe calostro a tiempo tiene 4 veces más probabilidad de morir antes del destete.',
    tip: '¡Felicidades! Cada becerro nacido es un activo que ya tiene valor desde el primer día. Con embriones Gyr puro y registro AMCC, ese animal puede valer más de $80,000 MXN al año de edad.',
  },
]

export default function JourneyMap() {
  const [expandedId, setExpandedId] = useState<number | null>(1)

  return (
    <section id="journey" className="section-pad bg-white">
      <div className="section-container">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <span className="badge bg-forest-100 text-forest-700 mb-4">
            El proceso completo
          </span>
          <h2 className="section-title mb-4">
            De la vaca preparada al becerro nacido
          </h2>
          <p className="section-subtitle max-w-2xl mx-auto">
            9 fases, ~9 meses, una sola meta: becerros de genética superior en tu rancho.
            Toca cada fase para ver qué se hace y <strong className="text-forest-700">por qué importa</strong>.
          </p>
        </motion.div>

        {/* Timeline */}
        <div className="max-w-3xl mx-auto">
          {phases.map((phase, index) => (
            <motion.div
              key={phase.id}
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.5, delay: index * 0.05 }}
              className="relative flex gap-4 mb-3"
            >
              {/* Left: number + connector */}
              <div className="flex flex-col items-center flex-shrink-0">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl z-10 border-2 ${phase.borderColor} ${phase.bgColor} shadow-sm`}>
                  {phase.emoji}
                </div>
                {index < phases.length - 1 && (
                  <div className="w-0.5 flex-1 mt-1 mb-0 bg-gradient-to-b from-stone-200 to-transparent min-h-[16px]" />
                )}
              </div>

              {/* Right: content */}
              <div className={`flex-1 border rounded-2xl overflow-hidden transition-all duration-200 ${
                expandedId === phase.id ? `border-opacity-100 ${phase.borderColor} shadow-sm` : 'border-stone-100 hover:border-stone-200'
              } mb-2`}>
                {/* Header */}
                <button
                  onClick={() => setExpandedId(expandedId === phase.id ? null : phase.id)}
                  className="w-full flex items-center justify-between p-4 text-left group"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-0.5">
                      <span className={`text-xs font-semibold uppercase tracking-wider ${phase.color}`}>
                        Fase {phase.id}
                      </span>
                      <span className="hidden sm:inline text-stone-300">·</span>
                      <span className="text-xs text-stone-400">{phase.timeframe}</span>
                    </div>
                    <h3 className={`font-semibold text-base ${expandedId === phase.id ? phase.color : 'text-stone-800'} transition-colors`}>
                      {phase.title}
                    </h3>
                  </div>
                  <ChevronDown
                    className={`w-5 h-5 flex-shrink-0 ml-3 transition-all duration-300 ${
                      expandedId === phase.id ? `rotate-180 ${phase.color}` : 'text-stone-300 group-hover:text-stone-400'
                    }`}
                  />
                </button>

                {/* Expanded content */}
                <AnimatePresence initial={false}>
                  {expandedId === phase.id && (
                    <motion.div
                      key="content"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
                      className="overflow-hidden"
                    >
                      <div className={`px-4 pb-4 ${phase.bgColor} border-t ${phase.borderColor}`}>
                        {/* Actions */}
                        <div className="pt-3 mb-3">
                          <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2">
                            Acciones clave
                          </p>
                          <ul className="space-y-1.5">
                            {phase.actions.map((action, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm text-stone-700">
                                <span className={`w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 ${phase.color.replace('text-', 'bg-')}`} />
                                {action}
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Why section */}
                        <div className="p-3.5 bg-white/70 rounded-xl border border-white/60">
                          <p className="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-1.5">
                            ¿Por qué importa?
                          </p>
                          <p className="text-sm text-stone-700 leading-relaxed">{phase.why}</p>
                        </div>

                        {/* Tip */}
                        {phase.tip && (
                          <div className={`mt-3 flex items-start gap-2.5 p-3 rounded-xl border ${
                            phase.tip.includes('¡Felicidades')
                              ? 'bg-forest-100 border-forest-200'
                              : 'bg-amber-50 border-amber-200'
                          }`}>
                            <AlertCircle className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
                              phase.tip.includes('¡Felicidades') ? 'text-forest-600' : 'text-amber-600'
                            }`} />
                            <p className={`text-xs leading-relaxed ${
                              phase.tip.includes('¡Felicidades') ? 'text-forest-700' : 'text-amber-700'
                            }`}>
                              {phase.tip}
                            </p>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Bottom callout */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mt-8 max-w-3xl mx-auto text-center p-6 bg-forest-700 rounded-2xl text-white"
        >
          <p className="font-display text-xl mb-2">
            Cada fase es un eslabón de la cadena.
          </p>
          <p className="text-white/75 text-sm leading-relaxed">
            Rompes un eslabón y el resultado se compromete. Por eso el servicio todo incluido
            de Finca Sadhana supervisa <strong>cada una de estas fases</strong> — no solo el día de la transferencia.
          </p>
        </motion.div>
      </div>
    </section>
  )
}
