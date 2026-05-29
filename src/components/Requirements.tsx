import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, Info } from 'lucide-react'

interface Req {
  item: string
  why: string
}

interface Category {
  id: string
  emoji: string
  title: string
  subtitle: string
  color: string
  bgColor: string
  borderColor: string
  items: Req[]
  rule?: string
}

const categories: Category[] = [
  {
    id: 'receptoras',
    emoji: '🐄',
    title: 'A) Receptoras — la base del éxito',
    subtitle: 'La calidad de tus receptoras determina el 70% del resultado',
    color: 'text-forest-700',
    bgColor: 'bg-forest-50',
    borderColor: 'border-forest-200',
    rule: 'Regla de oro: si no puedes asegurar la comida de las receptoras, enfoca tus esfuerzos en eso primero.',
    items: [
      {
        item: '15–20 receptoras vacías con historial de parto reciente',
        why: 'Necesitas un buffer amplio porque no todas las vacas sincronizarán bien, algunas serán descartadas en evaluación y la tasa de preñez nunca es del 100%. Con menos receptoras, corres el riesgo de quedarte sin candidatas en el momento crítico.',
      },
      {
        item: 'Condición corporal ≥ 2.5 (escala 1–5)',
        why: 'Una vaca por debajo de CC 2 está en balance energético negativo. Su cuerpo prioriza la sobrevivencia sobre la reproducción — secretará señales hormonales que impiden la implantación del embrión o causan pérdida temprana de la gestación.',
      },
      {
        item: 'Sin enfermedad activa, fiebre o estrés extremo',
        why: 'El sistema inmune activado libera citoquinas proinflamatorias que son embriotóxicas. Un animal con fiebre de 40°C, aunque sea por una mastitis leve, tiene el útero en un ambiente hostil para el embrión.',
      },
      {
        item: 'Pastoreo consistente, forraje garantizado',
        why: 'Los cambios bruscos de alimentación alrededor de la transferencia afectan el balance hormonal. El ovario necesita señales estables de energía disponible para mantener el cuerpo lúteo que sostiene la progesterona — la hormona de la gestación.',
      },
      {
        item: 'Sin toro al menos 28 días antes',
        why: 'La presencia del toro induce celos y montas que pueden causar trauma uterino, infecciones subclínicas o estimular la liberación de prostaglandinas que destruyen el cuerpo lúteo. 28 días mínimo garantizan ciclos normales sin interferencia.',
      },
    ],
  },
  {
    id: 'instalaciones',
    emoji: '🏗️',
    title: 'B) Instalaciones y manejo',
    subtitle: 'El ambiente físico donde ocurre el proceso',
    color: 'text-blue-700',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    items: [
      {
        item: 'Corral funcional para trabajar lotes',
        why: 'El veterinario necesita acceder a cada vaca de forma eficiente y segura. Un corral sin manga o embudo hace los protocolos 3 veces más lentos, stresa al animal y complica la transferencia. La infraestructura básica no es opcional.',
      },
      {
        item: 'Vacas acostumbradas al manejo del rancho',
        why: 'Vacas "bravas" o sin acostumbrar al manejo elevan el cortisol (hormona del estrés) en hasta 300% durante el manejo. El cortisol inhibe directamente la LH y FSH — hormonas clave para la ovulación y el mantenimiento de la gestación.',
      },
      {
        item: 'Agua y sombra suficientes cerca del corral',
        why: 'En climas tropicales, las vacas en estrés calórico tienen tasas de concepción hasta 40% menores que en condiciones de confort térmico. Nunca realices el día de transferencia en horas de calor máximo sin acceso a agua fresca y sombra.',
      },
      {
        item: 'Personal de apoyo (1–2 ayudantes del mismo rancho)',
        why: 'Personal extraño en el corral incrementa el estrés de los animales. Los ayudantes del rancho conocen el comportamiento de las vacas y pueden manejarlas con menos presión, reduciendo las caídas de cortisol que afectan el resultado.',
      },
    ],
  },
  {
    id: 'equipo',
    emoji: '👨‍⚕️',
    title: 'C) Equipo humano',
    subtitle: 'El profesional que ejecuta marca la diferencia',
    color: 'text-purple-700',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200',
    rule: 'Si no tienes un MVZ con experiencia real en TE, la opción inteligente es un servicio todo incluido.',
    items: [
      {
        item: 'MVZ con experiencia comprobada en sincronización',
        why: 'Los protocolos de sincronización parecen simples en papel (poner CIDR, inyectar, retirar) pero requieren decisiones en tiempo real: qué hacer con la vaca que no respondió, cómo ajustar el protocolo por condición corporal, cuándo adelantar o retrasar la transferencia. Solo la experiencia da ese criterio.',
      },
      {
        item: 'MVZ con experiencia en transferencia de embriones',
        why: 'La técnica de transferencia requiere años de práctica. La velocidad, el ángulo de introducción del catéter, la confirmación del cuerpo lúteo antes de transferir, la decisión de cuándo NO transferir — son habilidades que no se aprenden en un manual.',
      },
      {
        item: 'MVZ capaz de hacer diagnóstico por ultrasonido',
        why: 'El diagnóstico de gestación a los 60 días requiere identificar una vesícula embrionaria de 3–5mm. Sin ultrasonido y experiencia en interpretación, el diagnóstico es impreciso y se pierden semanas de acción correctiva si hay fallos.',
      },
    ],
  },
]

export default function Requirements() {
  const [expandedCat, setExpandedCat] = useState<string>('receptoras')
  const [expandedItem, setExpandedItem] = useState<string | null>(null)

  return (
    <section id="requirements" className="section-pad bg-white">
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
            Requisitos mínimos
          </span>
          <h2 className="section-title mb-4">
            Esto separa un programa serio de una apuesta
          </h2>
          <p className="section-subtitle max-w-2xl mx-auto">
            Cada punto tiene una razón biológica o técnica. Toca el ícono{' '}
            <Info className="inline w-4 h-4 text-forest-500" />{' '}
            para entender el <em>por qué</em> detrás de cada requisito.
          </p>
        </motion.div>

        {/* Categories */}
        <div className="max-w-3xl mx-auto space-y-4">
          {categories.map((cat, catIndex) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: catIndex * 0.1 }}
              className={`card border ${
                expandedCat === cat.id ? `${cat.borderColor} shadow-md` : 'border-stone-100'
              } transition-all duration-200`}
            >
              {/* Category header */}
              <button
                onClick={() => setExpandedCat(expandedCat === cat.id ? '' : cat.id)}
                className="w-full flex items-center gap-4 p-5 text-left group"
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0 ${cat.bgColor} border ${cat.borderColor}`}>
                  {cat.emoji}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className={`font-semibold text-base ${expandedCat === cat.id ? cat.color : 'text-stone-800'}`}>
                    {cat.title}
                  </h3>
                  <p className="text-sm text-stone-400 mt-0.5">{cat.subtitle}</p>
                </div>
                <ChevronDown
                  className={`w-5 h-5 flex-shrink-0 transition-transform duration-300 ${
                    expandedCat === cat.id ? `rotate-180 ${cat.color}` : 'text-stone-300'
                  }`}
                />
              </button>

              {/* Category content */}
              <AnimatePresence initial={false}>
                {expandedCat === cat.id && (
                  <motion.div
                    key="cat-content"
                    initial={{ height: 0 }}
                    animate={{ height: 'auto' }}
                    exit={{ height: 0 }}
                    transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
                    className="overflow-hidden"
                  >
                    <div className={`border-t ${cat.borderColor} ${cat.bgColor}`}>
                      {/* Items */}
                      <ul className="divide-y divide-white/60">
                        {cat.items.map((req, i) => (
                          <li key={i} className="bg-white/50">
                            <button
                              onClick={() => setExpandedItem(
                                expandedItem === `${cat.id}-${i}` ? null : `${cat.id}-${i}`
                              )}
                              className="w-full flex items-start gap-3 p-4 text-left hover:bg-white/80 transition-colors group/item"
                            >
                              <span className={`w-5 h-5 rounded-full flex-shrink-0 mt-0.5 flex items-center justify-center text-xs font-bold ${cat.bgColor} ${cat.color} border ${cat.borderColor}`}>
                                {i + 1}
                              </span>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-stone-700">{req.item}</p>
                                <AnimatePresence>
                                  {expandedItem === `${cat.id}-${i}` && (
                                    <motion.p
                                      initial={{ height: 0, opacity: 0 }}
                                      animate={{ height: 'auto', opacity: 1 }}
                                      exit={{ height: 0, opacity: 0 }}
                                      transition={{ duration: 0.2 }}
                                      className={`mt-2 text-xs leading-relaxed ${cat.color} overflow-hidden`}
                                    >
                                      <strong className="font-semibold">¿Por qué?</strong>{' '}
                                      {req.why}
                                    </motion.p>
                                  )}
                                </AnimatePresence>
                              </div>
                              <Info className={`w-4 h-4 flex-shrink-0 mt-0.5 transition-colors ${
                                expandedItem === `${cat.id}-${i}`
                                  ? cat.color
                                  : 'text-stone-300 group-hover/item:text-stone-400'
                              }`} />
                            </button>
                          </li>
                        ))}
                      </ul>

                      {/* Rule */}
                      {cat.rule && (
                        <div className="px-4 pb-4 pt-2">
                          <div className={`p-3.5 rounded-xl border ${cat.borderColor} bg-white/60`}>
                            <p className={`text-sm font-medium ${cat.color}`}>{cat.rule}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
