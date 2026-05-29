import { motion } from 'framer-motion'
import { XCircle, CheckCircle2, AlertTriangle } from 'lucide-react'

const withPlan = [
  'Receptoras evaluadas y en condición óptima',
  'Calendario escrito con fechas definidas',
  'MVZ con experiencia real en TE',
  'Seguimiento técnico en cada fase',
  'Alguien responsable del resultado global',
  'Registro por receptora para aprender y mejorar',
]

const withoutPlan = [
  'Receptoras "las que había" — sin evaluar',
  'Calendario improvisado sobre la marcha',
  'Personal empírico que "supuestamente sabe"',
  'Cero seguimiento técnico con orden',
  'Nadie responsable del resultado final',
  'Sin registro: no sabes qué salió mal',
]

export default function TruthSection() {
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
          <span className="badge bg-red-100 text-red-700 mb-4">
            La verdad incómoda
          </span>
          <h2 className="section-title mb-4">
            Improvisación + inexperiencia = desastre
          </h2>
          <p className="section-subtitle max-w-2xl mx-auto">
            Comprar embriones y ejecutarlo tú mismo puede funcionar.
            Pero solo cuando tienes <strong>todo lo que se necesita</strong> para hacerlo bien.
          </p>
        </motion.div>

        {/* Comparison grid */}
        <div className="grid md:grid-cols-2 gap-4 max-w-3xl mx-auto mb-10">
          {/* Without plan */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="card border-red-100"
          >
            <div className="p-5 border-b border-red-50 bg-red-50">
              <div className="flex items-center gap-2 text-red-700">
                <XCircle className="w-5 h-5" />
                <span className="font-semibold text-sm">Sin preparación adecuada</span>
              </div>
              <p className="text-xs text-red-500 mt-1">Lo más común en proyectos que fracasan</p>
            </div>
            <ul className="divide-y divide-stone-50">
              {withoutPlan.map((item, i) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.07 }}
                  className="flex items-start gap-3 p-4"
                >
                  <XCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-stone-600">{item}</span>
                </motion.li>
              ))}
            </ul>
          </motion.div>

          {/* With plan */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="card border-forest-200"
          >
            <div className="p-5 border-b border-forest-100 bg-forest-50">
              <div className="flex items-center gap-2 text-forest-700">
                <CheckCircle2 className="w-5 h-5" />
                <span className="font-semibold text-sm">Con programa serio</span>
              </div>
              <p className="text-xs text-forest-500 mt-1">Lo que distingue proyectos exitosos</p>
            </div>
            <ul className="divide-y divide-stone-50">
              {withPlan.map((item, i) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.07 }}
                  className="flex items-start gap-3 p-4"
                >
                  <CheckCircle2 className="w-4 h-4 text-forest-500 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-stone-700">{item}</span>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        </div>

        {/* Real story callout */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="max-w-3xl mx-auto"
        >
          <div className="flex gap-4 p-5 bg-amber-50 border border-amber-200 rounded-2xl">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-800 mb-1">Lo vivimos en carne propia.</p>
              <p className="text-sm text-amber-700 leading-relaxed">
                Un cliente quiso reducir costos usando una persona empírica que "según sabía" palpar y
                preparar animales. Accedimos (error nuestro). El resultado fue un fracaso completo — cero gestaciones.
                Desde entonces, los servicios veterinarios completos son <strong>no negociables</strong> en
                todos nuestros proyectos.
              </p>
              <p className="text-xs text-amber-600 mt-2 font-medium">— Equipo Finca Sadhana</p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
