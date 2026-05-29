import { motion } from 'framer-motion'
import { ArrowRight, Calendar, ClipboardList, GitBranch, PhoneCall, Baby } from 'lucide-react'

const steps = [
  {
    n: 1,
    icon: Calendar,
    title: 'Planea una fecha tentativa de trabajo',
    description:
      'Define un mes objetivo para el día de transferencia. Esa fecha ancla todo el calendario hacia atrás: preparación de receptoras, sincronización, y hacia adelante: diagnóstico y nacimientos. Sin fecha, no hay plan.',
    action: 'Tip: los meses con menor estrés calórico en tu región son los ideales. En el trópico mexicano, de octubre a marzo generalmente dan mejores resultados.',
    color: 'text-blue-600',
    bg: 'bg-blue-50',
    border: 'border-blue-100',
  },
  {
    n: 2,
    icon: ClipboardList,
    title: 'Haz inventario real de receptoras',
    description:
      'No "las que crees que hay". Las que realmente estarán vacías — o recién paridas y recuperadas — cuando se acerque tu fecha objetivo. Sé conservador: es mejor tener más de las que necesitas que quedarte corto el día clave.',
    action: 'Regla: para 10 embriones necesitas 15–20 receptoras confirmadas. Para tu primera vez, ve al número alto.',
    color: 'text-forest-600',
    bg: 'bg-forest-50',
    border: 'border-forest-100',
  },
  {
    n: 3,
    icon: GitBranch,
    title: 'Decide tu ruta: A o B',
    description:
      'Ruta A si ya tienes experiencia y equipo veterinario con práctica real en TE. Ruta B (servicio todo incluido) si es tu primera vez, quieres minimizar riesgo, o no cuentas con un transferencista experimentado. La honestidad en esta decisión es lo que separa el éxito del fracaso.',
    action: 'Si tienes dudas sobre cuál ruta elegir, haz el diagnóstico primero — te dará claridad en 3 minutos.',
    color: 'text-purple-600',
    bg: 'bg-purple-50',
    border: 'border-purple-100',
  },
  {
    n: 4,
    icon: PhoneCall,
    title: 'Comunícate y aparta tu lugar en la agenda',
    description:
      'Solo aceptamos 10 proyectos por año. No porque no queramos hacer más — sino porque cada proyecto merece la presencia y el seguimiento que garantiza los resultados. Con $40,000 MXN de anticipo aseguras tu lugar y completas el pago a tu ritmo.',
    action: '¡Importante! Varios proyectos para 2026 ya están reservados. Si tienes una fecha en mente, actúa antes de que se llene.',
    color: 'text-amber-600',
    bg: 'bg-amber-50',
    border: 'border-amber-100',
  },
  {
    n: 5,
    icon: Baby,
    title: 'Espera los nacimientos y mantén el toro separado',
    description:
      'Mientras esperas tu fecha de protocolo, deja que tus vacas paran. Una receptora recién parida y recuperada (45–60 días posparto) es la candidata ideal. Y mantén el toro separado desde ya: necesitas al menos 28 días sin monta para garantizar ciclos limpios.',
    action: 'Mientras preparas: aprovecha para mejorar los corrales, asegurar el forraje y acostumbrar las vacas al manejo diario.',
    color: 'text-green-600',
    bg: 'bg-green-50',
    border: 'border-green-100',
  },
]

export default function FirstSteps() {
  return (
    <section className="section-pad bg-white">
      <div className="section-container">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <span className="badge bg-stone-100 text-stone-600 mb-4">
            Qué hacer ahora
          </span>
          <h2 className="section-title mb-4">
            5 primeros pasos para arrancar bien
          </h2>
          <p className="section-subtitle max-w-2xl mx-auto">
            Ya tienes el diagnóstico. El siguiente paso depende de dónde quedaste,
            pero estos 5 pasos aplican para todos — sea cual sea tu puntaje.
          </p>
        </motion.div>

        {/* Steps */}
        <div className="max-w-2xl mx-auto">
          {steps.map((step, i) => {
            const Icon = step.icon
            return (
              <motion.div
                key={step.n}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.45, delay: i * 0.08 }}
                className="flex gap-4 mb-4"
              >
                {/* Left: number + line */}
                <div className="flex flex-col items-center">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${step.bg} border ${step.border}`}>
                    <Icon className={`w-5 h-5 ${step.color}`} />
                  </div>
                  {i < steps.length - 1 && (
                    <div className="w-px flex-1 mt-1 bg-stone-100" style={{ minHeight: 24 }} />
                  )}
                </div>

                {/* Right: content */}
                <div className={`flex-1 pb-4 ${i < steps.length - 1 ? 'mb-0' : ''}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs font-bold uppercase tracking-widest ${step.color}`}>
                      Paso {step.n}
                    </span>
                  </div>
                  <h3 className="font-semibold text-base text-stone-800 mb-2">{step.title}</h3>
                  <p className="text-sm text-stone-500 leading-relaxed mb-3">{step.description}</p>
                  <div className={`flex items-start gap-2 p-3 rounded-xl ${step.bg} border ${step.border}`}>
                    <span className="text-base flex-shrink-0">→</span>
                    <p className={`text-xs leading-relaxed ${step.color} font-medium`}>{step.action}</p>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>

        {/* Final CTA based on score */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-6 max-w-2xl mx-auto"
        >
          <div className="grid sm:grid-cols-3 gap-3">
            {[
              {
                score: '0–4 pts',
                label: 'Prepara tu base primero',
                action: 'Ver requisitos mínimos',
                target: 'requirements',
                bg: 'bg-red-50',
                border: 'border-red-200',
                btnColor: 'bg-red-600 text-white hover:bg-red-700',
              },
              {
                score: '5–13 pts',
                label: 'Asegura tu lugar en la agenda',
                action: 'Reservar con $40,000',
                target: 'footer',
                bg: 'bg-amber-50',
                border: 'border-amber-200',
                btnColor: 'bg-amber-600 text-white hover:bg-amber-700',
              },
              {
                score: '14–16 pts',
                label: 'Decide tus embriones y arranca',
                action: 'Ver paquetes',
                target: 'packages',
                bg: 'bg-forest-50',
                border: 'border-forest-200',
                btnColor: 'bg-forest-700 text-white hover:bg-forest-800',
              },
            ].map((card, i) => (
              <div
                key={i}
                className={`rounded-2xl border ${card.border} ${card.bg} p-5 flex flex-col`}
              >
                <span className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-1">
                  {card.score}
                </span>
                <p className="text-sm font-semibold text-stone-700 mb-4 flex-1">{card.label}</p>
                <button
                  onClick={() => document.getElementById(card.target)?.scrollIntoView({ behavior: 'smooth' })}
                  className={`w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 ${card.btnColor}`}
                >
                  {card.action}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  )
}
