import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'

const steps = [
  {
    n: '01',
    emoji: '⭐',
    title: 'La donadora de élite',
    subtitle: 'La vaca con genética superior',
    description:
      'Una vaca donadora Gyr o Girolando de alto valor genético recibe un protocolo de superovulación hormonal. En lugar de un óvulo, produce 8–15 óvulos fértiles en un solo ciclo. Luego se insemina con semen de los mejores toros del mundo.',
    color: 'from-purple-500 to-indigo-500',
    bg: 'bg-purple-50',
    border: 'border-purple-100',
    textColor: 'text-purple-700',
    badge: 'Genética élite',
  },
  {
    n: '02',
    emoji: '🔬',
    title: 'Los embriones',
    subtitle: '7 días de desarrollo',
    description:
      'A los 7 días de la inseminación, los embriones están en estadio de mórula o blástula — unas 64–256 células. Se cosechan por lavado uterino, se clasifican por calidad (1 a 4), y se congelan en nitrógeno líquido a –196°C para conservar su viabilidad durante meses o años.',
    color: 'from-cyan-500 to-blue-500',
    bg: 'bg-cyan-50',
    border: 'border-cyan-100',
    textColor: 'text-cyan-700',
    badge: '–196°C en nitrógeno',
  },
  {
    n: '03',
    emoji: '🐄',
    title: 'La receptora',
    subtitle: 'El "útero de alquiler"',
    description:
      'Una vaca receptora — de menor valor genético pero con buena condición corporal y salud reproductiva — recibe un protocolo de sincronización para que su ciclo esté exactamente en el punto correcto. El embrión se deposita en su cuerno uterino cuando está lista para recibirlo.',
    color: 'from-green-500 to-emerald-500',
    bg: 'bg-green-50',
    border: 'border-green-100',
    textColor: 'text-green-700',
    badge: 'Sincronización precisa',
  },
  {
    n: '04',
    emoji: '🐮',
    title: 'El becerro de élite',
    subtitle: '9 meses después',
    description:
      'La receptora gesta y da a luz un becerro con el 100% de la genética de la donadora y del toro. El becerro es genéticamente hijo de la donadora, aunque lo haya gestado otra vaca. Una donadora puede generar 20–30 becerros élite al año — algo biológicamente imposible con gestación natural.',
    color: 'from-amber-500 to-orange-500',
    bg: 'bg-amber-50',
    border: 'border-amber-100',
    textColor: 'text-amber-700',
    badge: 'Genética 100% de la donadora',
  },
]

export default function ProcessBio() {
  return (
    <section className="section-pad bg-stone-50 overflow-hidden">
      <div className="section-container">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <span className="badge bg-purple-100 text-purple-700 mb-4">
            ¿Cómo funciona?
          </span>
          <h2 className="section-title mb-4">
            La transferencia de embriones,{' '}
            <span className="italic">explicada en 4 pasos</span>
          </h2>
          <p className="section-subtitle max-w-2xl mx-auto">
            Entender la biología del proceso te da claridad sobre por qué cada
            requisito existe y por qué la ejecución precisa es innegociable.
          </p>
        </motion.div>

        {/* Steps */}
        <div className="max-w-4xl mx-auto">
          {/* Desktop: horizontal flow */}
          <div className="hidden sm:flex items-start gap-3 mb-8">
            {steps.map((step, i) => (
              <div key={i} className="flex items-start flex-1 gap-2">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.12 }}
                  className={`flex-1 rounded-2xl border ${step.border} ${step.bg} p-5`}
                >
                  {/* Step number + emoji */}
                  <div className="flex items-center justify-between mb-3">
                    <span className={`text-xs font-bold uppercase tracking-widest ${step.textColor}`}>
                      {step.n}
                    </span>
                    <span className="text-2xl">{step.emoji}</span>
                  </div>

                  {/* Badge */}
                  <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full mb-3 bg-white/70 ${step.textColor}`}>
                    {step.badge}
                  </span>

                  <h3 className={`font-semibold text-base mb-0.5 ${step.textColor}`}>
                    {step.title}
                  </h3>
                  <p className="text-xs text-stone-400 mb-3">{step.subtitle}</p>
                  <p className="text-sm text-stone-600 leading-relaxed">{step.description}</p>
                </motion.div>

                {/* Arrow connector */}
                {i < steps.length - 1 && (
                  <div className="flex-shrink-0 mt-12">
                    <ArrowRight className="w-5 h-5 text-stone-300" />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Mobile: vertical stack */}
          <div className="sm:hidden space-y-3">
            {steps.map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className={`rounded-2xl border ${step.border} ${step.bg} p-5`}
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl bg-white/70 border ${step.border}`}>
                    {step.emoji}
                  </div>
                  <div>
                    <span className={`text-xs font-bold uppercase tracking-wider ${step.textColor}`}>
                      Paso {step.n}
                    </span>
                    <h3 className={`font-semibold ${step.textColor}`}>{step.title}</h3>
                  </div>
                </div>
                <p className="text-sm text-stone-600 leading-relaxed">{step.description}</p>
              </motion.div>
            ))}
          </div>

          {/* Key insight */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mt-6 grid sm:grid-cols-3 gap-4"
          >
            {[
              {
                stat: '20–30×',
                label: 'más becerros élite por año vs gestación natural',
                icon: '📈',
              },
              {
                stat: '90%',
                label: 'de probabilidad de hembra con embrión sexado Premium',
                icon: '🧬',
              },
              {
                stat: '100%',
                label: 'de la genética de la donadora en cada becerro nacido',
                icon: '⭐',
              },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.3 + i * 0.1 }}
                className="text-center p-5 bg-white rounded-2xl border border-stone-100 shadow-sm"
              >
                <div className="text-3xl mb-2">{item.icon}</div>
                <div className="text-3xl font-bold text-forest-700 mb-1">{item.stat}</div>
                <p className="text-xs text-stone-500 leading-tight">{item.label}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  )
}
