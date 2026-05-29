import { motion } from 'framer-motion'
import { TrendingUp, Award, ArrowRight } from 'lucide-react'

const comparison = [
  {
    route: 'Entrar a la AMCC comprando hembras de registro directamente',
    investment: 'Más de $1,000,000 MXN',
    highlight: false,
  },
  {
    route: 'Entrar a la AMCC a través del Paquete Premium de Finca Sadhana (25 embriones para ~10 gestaciones)',
    investment: '$385,000 MXN',
    highlight: true,
  },
]

const reasons = [
  {
    icon: '📈',
    title: 'Un animal sin registro vale 40% menos',
    desc: 'El mismo animal Gyr puro, misma genética, mismo desempeño — con registro vale hasta 40% más al momento de la venta. El registro no es un trámite burocrático, es valor monetario real.',
  },
  {
    icon: '🔄',
    title: 'Sus crías también califican para registro',
    desc: 'La inversión se multiplica. Cada becerro nacido de una hembra registrada hereda su elegibilidad. Tu hato se valoriza año tras año en cada parición.',
  },
  {
    icon: '🤝',
    title: 'Membresía en la AMCC',
    desc: 'Ser socio de la Asociación Mexicana de Criadores de Cebú abre puertas: subastas especializadas, ferias de ganado, redes de compradores premium. Un mercado que no existe para ganado sin registro.',
  },
  {
    icon: '💼',
    title: 'Activo que crece, no solo producción',
    desc: 'Hay ganaderos que no quieren solo vacas que ordeñen. Quieren construir un activo que valga más cada año. El registro es la diferencia entre un hato de producción y un pie de cría de alto valor.',
  },
]

export default function AmccSection() {
  return (
    <section className="section-pad bg-forest-950">
      <div className="section-container">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <span className="badge bg-white/10 text-white/70 mb-4">
            <Award className="w-3.5 h-3.5" />
            Más allá de la producción de leche
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl text-white mb-4 leading-tight">
            Construye un activo que{' '}
            <span className="text-green-400">valga más</span> cada año
          </h2>
          <p className="text-white/60 text-lg max-w-2xl mx-auto leading-relaxed">
            Hay ganaderos que no quieren solo vacas que ordeñen.
            Quieren construir un hato Gyr puro certificado ante la{' '}
            <strong className="text-white/80">Asociación Mexicana de Criadores de Cebú (AMCC)</strong>.
          </p>
        </motion.div>

        {/* Comparison table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="max-w-2xl mx-auto mb-12"
        >
          <p className="text-center text-sm font-semibold text-white/40 uppercase tracking-wider mb-4">
            La ecuación que pocos conocen
          </p>
          <div className="space-y-3">
            {comparison.map((row, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl border transition-all ${
                  row.highlight
                    ? 'bg-forest-700 border-forest-500 shadow-lg shadow-forest-900/50'
                    : 'bg-white/5 border-white/10'
                }`}
              >
                <p className={`text-sm flex-1 ${row.highlight ? 'text-white font-medium' : 'text-white/60'}`}>
                  {row.route}
                </p>
                <div className={`flex-shrink-0 font-bold text-lg ${row.highlight ? 'text-green-300' : 'text-white/40'}`}>
                  {row.investment}
                </div>
              </motion.div>
            ))}
          </div>
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4 }}
            className="text-center text-sm text-green-400 font-semibold mt-4"
          >
            Mismo resultado: podrás ser socio de la AMCC.
          </motion.p>
        </motion.div>

        {/* Why register */}
        <div className="grid sm:grid-cols-2 gap-4 max-w-3xl mx-auto mb-10">
          {reasons.map((r, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:bg-white/8 transition-colors"
            >
              <div className="text-3xl mb-3">{r.icon}</div>
              <h3 className="font-semibold text-white mb-2">{r.title}</h3>
              <p className="text-sm text-white/55 leading-relaxed">{r.desc}</p>
            </motion.div>
          ))}
        </div>

        {/* For whom */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="max-w-2xl mx-auto text-center"
        >
          <div className="bg-white/8 border border-white/15 rounded-2xl p-6 mb-6">
            <TrendingUp className="w-8 h-8 text-green-400 mx-auto mb-3" />
            <h3 className="font-display text-xl text-white mb-3">¿Para quién es este camino?</h3>
            <ul className="text-sm text-white/60 space-y-1.5 text-left max-w-sm mx-auto mb-4">
              {[
                'Ganadero con rancho establecido que quiere agregar un núcleo Gyr puro de alto valor',
                'Quien piensa en activos, no solo en litros de leche diarios',
                'Quien entiende que la inversión de hoy genera un pie de cría vendible en 5 años',
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-green-400 mt-0.5">→</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-white/40 border-t border-white/10 pt-4">
              El Programa de Reserva es la puerta de entrada más accesible.
              Con $40,000 MXN de anticipo aseguras tu lugar hoy, y completas el pago mientras preparas tu rancho.
            </p>
          </div>

          <button
            onClick={() => document.getElementById('footer')?.scrollIntoView({ behavior: 'smooth' })}
            className="inline-flex items-center gap-2 bg-green-400 text-forest-950 font-bold px-8 py-4 rounded-xl hover:bg-green-300 transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5"
          >
            Quiero construir un hato de registro
            <ArrowRight className="w-5 h-5" />
          </button>
        </motion.div>
      </div>
    </section>
  )
}
