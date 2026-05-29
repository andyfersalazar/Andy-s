import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronRight, RotateCcw, CheckCircle2, ArrowRight } from 'lucide-react'

interface Question {
  id: number
  category: string
  categoryColor: string
  question: string
  options: { label: string; points: number }[]
}

const questions: Question[] = [
  {
    id: 1,
    category: 'A) Receptoras',
    categoryColor: 'text-forest-600',
    question: 'Receptoras disponibles hoy — listas, no "más o menos"',
    options: [
      { label: 'No sé cuántas están listas / estoy calculando', points: 0 },
      { label: 'Tengo algunas vacas vacías, pero no estoy seguro de que alcancen', points: 1 },
      { label: 'Tengo suficientes y ya están identificadas por lote', points: 2 },
    ],
  },
  {
    id: 2,
    category: 'A) Receptoras',
    categoryColor: 'text-forest-600',
    question: 'Condición corporal y estabilidad de manejo',
    options: [
      { label: 'Varias están flacas y hay otras que no cumplen con la edad', points: 0 },
      { label: 'Están aceptables, pero hay variación y me falta orden', points: 1 },
      { label: 'Están estables (CC ≥ 2.5) y el manejo se mantiene constante', points: 2 },
    ],
  },
  {
    id: 3,
    category: 'A) Receptoras',
    categoryColor: 'text-forest-600',
    question: 'Días sin toro / control reproductivo',
    options: [
      { label: 'Aún hay toro con las vacas', points: 0 },
      { label: 'Ya retiré el toro hace poco', points: 1 },
      { label: 'Vacías y con control claro: fechas y lotes definidos', points: 2 },
    ],
  },
  {
    id: 4,
    category: 'B) Calendario e instalaciones',
    categoryColor: 'text-blue-600',
    question: 'Capacidad real de sostener manejo adecuado',
    options: [
      { label: 'Mi trabajo / personal no permite un calendario estricto', points: 0 },
      { label: 'Puedo, pero no sé qué hacer ni cómo hacerlo', points: 1 },
      { label: 'Sí, puedo sostener fechas y manejo sin improvisar', points: 2 },
    ],
  },
  {
    id: 5,
    category: 'B) Calendario e instalaciones',
    categoryColor: 'text-blue-600',
    question: 'Instalaciones y manejo sin estrés',
    options: [
      { label: 'Manejar las vacas es difícil — no están acostumbradas', points: 0 },
      { label: 'Es posible, tengo corral y están acostumbradas al manejo', points: 1 },
      { label: 'Corral funcional, manejo tranquilo, agua y sombra disponibles', points: 2 },
    ],
  },
  {
    id: 6,
    category: 'C) Equipo humano',
    categoryColor: 'text-purple-600',
    question: 'Experiencia del profesional que ejecutará la transferencia',
    options: [
      { label: 'Tengo MVZ pero sin experiencia en TE / no tengo veterinario', points: 0 },
      { label: 'Necesito orientación y consejo de alguien que sepa', points: 1 },
      { label: 'Tengo un profesional con experiencia real: sincronización + TE + diagnóstico', points: 2 },
    ],
  },
  {
    id: 7,
    category: 'C) Equipo humano',
    categoryColor: 'text-purple-600',
    question: 'Responsabilidad del resultado global',
    options: [
      { label: 'Cada quien haría su parte y "a ver cómo sale"', points: 0 },
      { label: 'Quiero un equipo que se comprometa con mi proyecto', points: 1 },
      { label: 'Hay un plan claro y alguien responsable del resultado y del seguimiento', points: 2 },
    ],
  },
  {
    id: 8,
    category: 'D) Sanidad',
    categoryColor: 'text-amber-600',
    question: 'Sanidad y estabilidad del hato',
    options: [
      { label: 'Hubo enfermedad / estrés fuerte reciente o el hato está inestable', points: 0 },
      { label: 'En general está bien — sin problemas recientes', points: 1 },
      { label: 'Sanidad al día y hato estable: sin brotes ni cambios recientes', points: 2 },
    ],
  },
]

interface Result {
  range: string
  title: string
  description: string
  action: string
  actionLabel: string
  color: string
  bgColor: string
  borderColor: string
  emoji: string
}

const results: Result[] = [
  {
    range: '0–4',
    title: 'Primero prepara tu base',
    description: 'Te falta dirección y orden para ejecutar sin improvisar. Buena noticia: esta guía es exactamente el primer paso. Revisa los requisitos mínimos, ajusta receptoras y manejo. Evalúa tu progreso continuamente y contáctanos cuando alcances puntaje medio.',
    action: 'requirements',
    actionLabel: 'Revisar requisitos mínimos',
    color: 'text-red-700',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200',
    emoji: '🏗️',
  },
  {
    range: '5–13',
    title: 'Momento ideal para el servicio todo incluido',
    description: 'Estás en el momento adecuado para recibir acompañamiento y planear con seriedad. Sin enredarte con el proceso y con respaldo en cada paso. Reserva tu lugar en la agenda desde hoy con $40,000 MXN de anticipo y completa el pago mientras todo se pone en su lugar.',
    action: 'packages',
    actionLabel: 'Ver paquetes disponibles',
    color: 'text-amber-700',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    emoji: '🤝',
  },
  {
    range: '14–16',
    title: '¡Tu rancho está listo para ejecutar!',
    description: 'Tienes una base sólida. Revisa los embriones y paquetes disponibles, elige el que se ajusta a tu objetivo genético y confirma disponibilidad de agenda. Solo aceptamos 10 proyectos por año — asegura tu lugar.',
    action: 'packages',
    actionLabel: 'Elegir mi paquete',
    color: 'text-forest-700',
    bgColor: 'bg-forest-50',
    borderColor: 'border-forest-200',
    emoji: '🚀',
  },
]

function getResult(score: number): Result {
  if (score <= 4) return results[0]
  if (score <= 13) return results[1]
  return results[2]
}

export default function DiagnosticQuiz() {
  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [selected, setSelected] = useState<number | null>(null)
  const [showResult, setShowResult] = useState(false)

  const total = questions.length
  const progress = (current / total) * 100
  const score = Object.values(answers).reduce((a, b) => a + b, 0)
  const result = getResult(score)

  const handleSelect = (points: number) => {
    setSelected(points)
  }

  const handleNext = () => {
    if (selected === null) return
    const newAnswers = { ...answers, [current]: selected }
    setAnswers(newAnswers)
    setSelected(null)

    if (current < total - 1) {
      setCurrent(c => c + 1)
    } else {
      setShowResult(true)
    }
  }

  const reset = () => {
    setCurrent(0)
    setAnswers({})
    setSelected(null)
    setShowResult(false)
  }

  const q = questions[current]

  return (
    <section id="diagnostic" className="section-pad bg-white">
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
            Diagnóstico interactivo
          </span>
          <h2 className="section-title mb-4">
            ¿Qué tan listo está tu rancho?
          </h2>
          <p className="section-subtitle max-w-2xl mx-auto">
            8 preguntas, 3 minutos. Al final sabrás exactamente en qué punto estás
            y cuál es el siguiente paso correcto para ti.
          </p>
        </motion.div>

        <div className="max-w-xl mx-auto">
          <AnimatePresence mode="wait">
            {!showResult ? (
              <motion.div
                key={`question-${current}`}
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }}
                transition={{ duration: 0.3 }}
              >
                {/* Progress */}
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-stone-400">
                      Pregunta {current + 1} de {total}
                    </span>
                    <span className={`text-sm font-medium ${q.categoryColor}`}>
                      {q.category}
                    </span>
                  </div>
                  <div className="progress-bar">
                    <motion.div
                      className="progress-fill"
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 0.4 }}
                    />
                  </div>
                </div>

                {/* Question card */}
                <div className="card p-6 mb-4">
                  <h3 className="font-semibold text-lg text-stone-800 mb-5 text-balance">
                    {q.question}
                  </h3>

                  <div className="space-y-3">
                    {q.options.map((opt, i) => (
                      <button
                        key={i}
                        onClick={() => handleSelect(opt.points)}
                        className={`w-full flex items-start gap-3 p-4 rounded-xl border-2 text-left transition-all duration-200 ${
                          selected === opt.points
                            ? 'border-forest-500 bg-forest-50 shadow-sm'
                            : 'border-stone-100 hover:border-stone-300 hover:bg-stone-50'
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-full border-2 flex-shrink-0 mt-0.5 flex items-center justify-center transition-all ${
                          selected === opt.points
                            ? 'border-forest-500 bg-forest-500'
                            : 'border-stone-300'
                        }`}>
                          {selected === opt.points && (
                            <div className="w-2 h-2 rounded-full bg-white" />
                          )}
                        </div>
                        <span className={`text-sm leading-relaxed ${
                          selected === opt.points ? 'text-forest-800 font-medium' : 'text-stone-600'
                        }`}>
                          {opt.label}
                        </span>
                        {opt.points > 0 && (
                          <span className={`ml-auto flex-shrink-0 text-xs px-1.5 py-0.5 rounded-full font-medium ${
                            selected === opt.points
                              ? opt.points === 2 ? 'bg-forest-100 text-forest-700' : 'bg-amber-100 text-amber-700'
                              : 'bg-stone-100 text-stone-400'
                          }`}>
                            +{opt.points}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Next button */}
                <button
                  onClick={handleNext}
                  disabled={selected === null}
                  className={`w-full flex items-center justify-center gap-2 py-4 rounded-xl font-semibold text-base transition-all duration-200 ${
                    selected !== null
                      ? 'bg-forest-700 text-white hover:bg-forest-800 shadow-md hover:shadow-lg'
                      : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                  }`}
                >
                  {current < total - 1 ? 'Siguiente pregunta' : 'Ver mi diagnóstico'}
                  <ChevronRight className="w-5 h-5" />
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="result"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4 }}
              >
                {/* Score display */}
                <div className="text-center mb-6">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
                    className={`inline-flex items-center justify-center w-24 h-24 rounded-full text-5xl mb-4 ${result.bgColor} border-4 ${result.borderColor}`}
                  >
                    {result.emoji}
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                  >
                    <p className="text-stone-400 text-sm mb-1">Tu puntaje total</p>
                    <p className={`text-5xl font-bold ${result.color} mb-1`}>{score}</p>
                    <p className="text-stone-400 text-sm">de 16 puntos posibles · rango {result.range}</p>
                  </motion.div>
                </div>

                {/* Result card */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className={`card border-2 ${result.borderColor} p-6 mb-4`}
                >
                  <h3 className={`font-display text-2xl ${result.color} mb-3`}>{result.title}</h3>
                  <p className="text-stone-600 text-sm leading-relaxed mb-5">{result.description}</p>

                  {/* Score breakdown */}
                  <div className="space-y-2 mb-5 p-4 bg-stone-50 rounded-xl">
                    <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2">
                      Desglose por categoría
                    </p>
                    {[
                      { label: 'Receptoras (3 preguntas)', ids: [0, 1, 2], max: 6 },
                      { label: 'Instalaciones y calendario (2 preguntas)', ids: [3, 4], max: 4 },
                      { label: 'Equipo humano (2 preguntas)', ids: [5, 6], max: 4 },
                      { label: 'Sanidad (1 pregunta)', ids: [7], max: 2 },
                    ].map(cat => {
                      const catScore = cat.ids.reduce((sum, id) => sum + (answers[id] ?? 0), 0)
                      const catProgress = (catScore / cat.max) * 100
                      return (
                        <div key={cat.label}>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="text-stone-500">{cat.label}</span>
                            <span className="font-medium text-stone-700">{catScore}/{cat.max}</span>
                          </div>
                          <div className="progress-bar h-1.5">
                            <motion.div
                              className={`h-full rounded-full ${
                                catProgress === 100 ? 'bg-forest-500' :
                                catProgress >= 50 ? 'bg-amber-500' : 'bg-red-400'
                              }`}
                              initial={{ width: 0 }}
                              animate={{ width: `${catProgress}%` }}
                              transition={{ duration: 0.6, delay: 0.4 }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  <button
                    onClick={() => document.getElementById(result.action)?.scrollIntoView({ behavior: 'smooth' })}
                    className="w-full btn-primary"
                  >
                    {result.actionLabel}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </motion.div>

                <button
                  onClick={reset}
                  className="w-full flex items-center justify-center gap-2 py-3 text-sm text-stone-400 hover:text-stone-600 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  Repetir diagnóstico
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Answer trail (dots) */}
          {!showResult && (
            <div className="flex justify-center gap-1.5 mt-4">
              {questions.map((_, i) => (
                <div
                  key={i}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i < current
                      ? 'bg-forest-400 w-4'
                      : i === current
                      ? 'bg-forest-600 w-6'
                      : 'bg-stone-200 w-1.5'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
