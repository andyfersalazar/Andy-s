import { motion } from 'framer-motion'
import { CheckCircle2, ArrowRight, AlertCircle } from 'lucide-react'

const routes = [
  {
    id: 'A',
    title: 'Ruta A — Embriones + acompañamiento',
    subtitle: 'Para quien ya tiene experiencia',
    description: 'Tú ejecutas el proceso. Nosotros validamos cada paso contigo. Dos cabezas piensan mejor que una.',
    color: 'text-forest-700',
    bgColor: 'bg-forest-50',
    borderColor: 'border-forest-200',
    buttonClass: 'btn-secondary',
    forYouIf: [
      'Ya has hecho transferencia de embriones antes',
      'Tienes MVZ/transferencista con experiencia comprobada en TE',
      'Tienes receptoras en preparación activa',
      'Manejas un calendario disciplinado y escrito',
    ],
    notForYouIf: [
      'Es tu primera vez con TE',
      'Tu veterinario no tiene experiencia específica en TE',
      'Aún no tienes receptoras evaluadas',
    ],
  },
  {
    id: 'B',
    title: 'Ruta B — Servicio todo incluido',
    subtitle: 'Para quien quiere resultados seguros',
    description: 'La clave no es comprar embriones. La clave es ejecutar bien para lograr preñeces. Nosotros nos hacemos cargo.',
    color: 'text-white',
    bgColor: 'bg-forest-700',
    borderColor: 'border-forest-600',
    buttonClass: 'bg-white text-forest-800 font-semibold px-6 py-3.5 rounded-xl hover:bg-green-50 transition-all duration-200',
    forYouIf: [
      'Es tu primera vez con transferencia de embriones',
      'Quieres reducir el riesgo al mínimo posible',
      'Buscas resultados garantizados y documentados',
      'No cuentas con equipo experto en TE propio',
    ],
    notForYouIf: [
      'Tu rancho no puede cumplir requisitos mínimos de manejo',
      'No puedes garantizar alimentación de receptoras',
    ],
  },
]

export default function TwoRoutes() {
  return (
    <section className="section-pad bg-stone-50">
      <div className="section-container">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <span className="badge bg-stone-200 text-stone-600 mb-4">
            Dos rutas recomendadas
          </span>
          <h2 className="section-title mb-4">
            Elige la ruta que se adapta a tu situación
          </h2>
          <p className="section-subtitle max-w-2xl mx-auto">
            No hay ruta mejor que la otra en abstracto. Hay una ruta que encaja mejor
            <strong> con dónde estás tú hoy</strong>.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-5 max-w-3xl mx-auto">
          {routes.map((route, idx) => (
            <motion.div
              key={route.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.15 }}
              className={`rounded-2xl border overflow-hidden ${route.bgColor} ${route.borderColor}`}
            >
              {/* Header */}
              <div className={`p-6 ${idx === 1 ? '' : ''}`}>
                <div className={`inline-flex items-center justify-center w-10 h-10 rounded-xl font-bold text-lg mb-4 ${
                  idx === 1 ? 'bg-white/20 text-white' : 'bg-forest-100 text-forest-700'
                }`}>
                  {route.id}
                </div>
                <h3 className={`font-display text-xl mb-1 ${route.color}`}>
                  {route.title}
                </h3>
                <p className={`text-sm mb-3 ${idx === 1 ? 'text-white/70' : 'text-stone-400'}`}>
                  {route.subtitle}
                </p>
                <p className={`text-sm leading-relaxed ${idx === 1 ? 'text-white/85' : 'text-stone-600'}`}>
                  {route.description}
                </p>
              </div>

              {/* For you if */}
              <div className={`px-6 pb-2 ${idx === 1 ? 'border-t border-white/20' : 'border-t border-forest-100'}`}>
                <p className={`text-xs font-semibold uppercase tracking-wider mt-4 mb-3 ${
                  idx === 1 ? 'text-white/50' : 'text-stone-400'
                }`}>
                  Es para ti si...
                </p>
                <ul className="space-y-2">
                  {route.forYouIf.map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
                        idx === 1 ? 'text-green-300' : 'text-forest-500'
                      }`} />
                      <span className={`text-sm ${idx === 1 ? 'text-white/80' : 'text-stone-600'}`}>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Not for you if */}
              <div className={`px-6 pb-6 mt-3`}>
                <p className={`text-xs font-semibold uppercase tracking-wider mb-3 ${
                  idx === 1 ? 'text-white/40' : 'text-stone-300'
                }`}>
                  Espera si...
                </p>
                <ul className="space-y-2">
                  {route.notForYouIf.map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <AlertCircle className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
                        idx === 1 ? 'text-red-300' : 'text-red-400'
                      }`} />
                      <span className={`text-sm ${idx === 1 ? 'text-white/60' : 'text-stone-500'}`}>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* CTA */}
              <div className={`px-6 pb-6`}>
                <button
                  onClick={() => document.getElementById('diagnostic')?.scrollIntoView({ behavior: 'smooth' })}
                  className={`w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-semibold text-sm transition-all duration-200 ${
                    idx === 1
                      ? 'bg-white text-forest-800 hover:bg-green-50'
                      : 'bg-forest-700 text-white hover:bg-forest-800'
                  }`}
                >
                  Hacer diagnóstico para confirmar
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Warning signs section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-10 max-w-3xl mx-auto"
        >
          <div className="card border-red-100 p-6">
            <h3 className="font-semibold text-stone-800 mb-4 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-500" />
              No arranques todavía si...
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              {[
                'No sabes cuántas receptoras tienes disponibles',
                'No puedes sostener alimentación y manejo por escasez de pasto',
                'Tu hato está inestable: compra reciente, enfermedad, sequía o inundaciones',
                'Lo estás haciendo "para ver si pega" — sin un plan escrito',
              ].map((signal, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2.5 p-3 bg-red-50 rounded-xl border border-red-100"
                >
                  <span className="text-red-400 text-lg flex-shrink-0">✕</span>
                  <p className="text-sm text-red-700">{signal}</p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
