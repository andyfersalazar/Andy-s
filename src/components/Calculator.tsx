import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Calculator as CalcIcon, Info } from 'lucide-react'

interface PackageRec {
  name: string
  price: number
  highlight: string
  color: string
}

export default function Calculator() {
  const [embryos, setEmbryos] = useState(10)

  const calc = useMemo(() => {
    const minReceptoras = Math.ceil(embryos * 1.5)
    const maxReceptoras = Math.ceil(embryos * 2)
    const minGestations = Math.floor(embryos * 0.3)
    const maxGestations = Math.floor(embryos * 0.5)

    let pkg: PackageRec
    if (embryos <= 10) {
      pkg = { name: 'Paquete Básico', price: 127500, highlight: 'Ideal para tu cantidad', color: 'text-forest-600' }
    } else if (embryos <= 20) {
      pkg = { name: 'Paquete Plus', price: 147000, highlight: 'Sexado hembra recomendado', color: 'text-blue-600' }
    } else {
      pkg = { name: 'Paquete Premium', price: 160000, highlight: 'Máxima genética y registro', color: 'text-purple-600' }
    }

    const extrasMin = embryos > 10 ? (embryos - 10) * 7500 : 0
    const extrasMax = embryos > 10 ? (embryos - 10) * 15000 : 0
    const totalMin = pkg.price + extrasMin
    const totalMax = pkg.price + extrasMax

    return { minReceptoras, maxReceptoras, minGestations, maxGestations, pkg, totalMin, totalMax }
  }, [embryos])

  const formatMXN = (n: number) =>
    '$' + n.toLocaleString('es-MX') + ' MXN'

  return (
    <section id="calculator" className="section-pad bg-forest-700">
      <div className="section-container">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-10"
        >
          <span className="badge bg-white/15 text-white mb-4">
            <CalcIcon className="w-3.5 h-3.5" />
            Calculadora de proyecto
          </span>
          <h2 className="font-display text-3xl sm:text-4xl text-white mb-4">
            ¿Cuántas receptoras necesitas?
          </h2>
          <p className="text-white/70 text-lg max-w-xl mx-auto">
            Este punto evita el error #1: "me faltaron vientres". Ajusta el número de embriones y ve los números reales.
          </p>
        </motion.div>

        <div className="max-w-2xl mx-auto">
          {/* Slider card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="bg-white rounded-2xl p-6 mb-4"
          >
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-semibold text-stone-600">
                Embriones a transferir
              </label>
              <motion.span
                key={embryos}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-3xl font-bold text-forest-700 tabular-nums"
              >
                {embryos}
              </motion.span>
            </div>

            <input
              type="range"
              min={5}
              max={50}
              step={5}
              value={embryos}
              onChange={e => setEmbryos(+e.target.value)}
              className="w-full h-2 bg-stone-200 rounded-full appearance-none cursor-pointer accent-forest-600 mb-3"
            />
            <div className="flex justify-between text-xs text-stone-400">
              <span>5 embriones</span>
              <span>50 embriones</span>
            </div>

            {embryos < 10 && (
              <div className="mt-4 flex items-start gap-2 p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-700">
                <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                Recomendamos mínimo 10 embriones para justificar la logística y el costo del protocolo.
              </div>
            )}
          </motion.div>

          {/* Results grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            {[
              {
                label: 'Receptoras mínimas',
                value: `${calc.minReceptoras}–${calc.maxReceptoras}`,
                sub: 'vacas vacías listas',
                color: 'bg-white',
                note: '1.5–2× embriones',
              },
              {
                label: 'Gestaciones esperadas',
                value: `${calc.minGestations}–${calc.maxGestations}`,
                sub: 'preñeces confirmadas',
                color: 'bg-white',
                note: 'tasa 30–50%',
              },
              {
                label: 'Paquete recomendado',
                value: calc.pkg.name.split(' ')[1],
                sub: calc.pkg.name.split(' ')[0],
                color: 'bg-white',
                note: calc.pkg.highlight,
              },
              {
                label: 'Inversión estimada',
                value: formatMXN(calc.totalMin),
                sub: embryos > 10 ? `hasta ${formatMXN(calc.totalMax)}` : 'precio fijo paquete',
                color: 'bg-green-50',
                note: 'con garantía de gestación',
              },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className={`${item.color} rounded-xl p-4 border border-white/50`}
              >
                <p className="text-xs text-stone-400 mb-1">{item.label}</p>
                <motion.p
                  key={`${item.value}-${embryos}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-lg font-bold text-stone-800 leading-tight"
                >
                  {item.value}
                </motion.p>
                <p className="text-xs text-stone-500 mt-0.5">{item.sub}</p>
                <p className="text-xs text-stone-400 mt-1 pt-1 border-t border-stone-100">{item.note}</p>
              </motion.div>
            ))}
          </div>

          {/* Example note */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center"
          >
            <p className="text-white/60 text-sm">
              Ejemplo: {embryos} embriones → prepárate con{' '}
              <strong className="text-white">{calc.minReceptoras}–{calc.maxReceptoras} receptoras</strong>.{' '}
              {embryos <= 10 ? 'Para primera vez, ve siempre al rango alto.' : 'Incluye margen para animales descartados en evaluación.'}
            </p>
          </motion.div>

          {/* If ranch can't support */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3 }}
            className="mt-6 p-4 bg-white/10 border border-white/20 rounded-xl text-center"
          >
            <p className="text-white/80 text-sm leading-relaxed">
              Si tu rancho no puede sostener {calc.minReceptoras}–{calc.maxReceptoras} receptoras con comida y manejo adecuados,{' '}
              <strong className="text-white">primero optimiza eso</strong>.
              Ahí está el verdadero cuello de botella.
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
