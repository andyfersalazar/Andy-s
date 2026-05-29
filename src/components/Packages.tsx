import { useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle2, Star, ExternalLink } from 'lucide-react'

interface Package {
  id: string
  name: string
  price: number
  perGestacion?: string
  subtitle: string
  badge?: string
  badgeColor?: string
  color: string
  bgColor: string
  borderColor: string
  headerBg: string
  features: string[]
  embryoType: string
  guarantee: string
  support: string
  extra?: string[]
}

const packages: Package[] = [
  {
    id: 'basic',
    name: 'Básico',
    price: 127500,
    subtitle: 'Para quien quiere variedad de toros y ejecutar con base sólida',
    color: 'text-stone-700',
    bgColor: 'bg-white',
    borderColor: 'border-stone-200',
    headerBg: 'bg-stone-50',
    embryoType: '10 embriones convencionales Gyr o Girolando ⅝',
    guarantee: 'Garantía de gestación 30%',
    support: '6 meses asistencia remota',
    features: [
      '10 embriones convencionales Gyr o Girolando ⅝',
      '1 protocolo de preparación de receptoras',
      '4 visitas técnicas al rancho',
      'Garantía de gestación 30%',
      '6 meses de asistencia remota',
      'Kilometraje incluido hasta 400 km',
      'Embriones adicionales: $7,500 c/u',
    ],
  },
  {
    id: 'plus',
    name: 'Plus',
    price: 147000,
    subtitle: 'Sexado hembra y mejor genética, con apoyo hormonal incluido',
    badge: 'Más popular',
    badgeColor: 'bg-blue-100 text-blue-700',
    color: 'text-blue-700',
    bgColor: 'bg-white',
    borderColor: 'border-blue-300',
    headerBg: 'bg-blue-50',
    embryoType: '10 embriones sexados hembra Gyr o Girolando F1 (80% hembra)',
    guarantee: 'Garantía de gestación 30%',
    support: '6 meses asistencia remota',
    features: [
      '10 embriones sexados hembra Gyr o Girolando F1',
      'Mejores familias lecheras — 80% hembra',
      '1 protocolo de preparación de receptoras',
      '4 visitas técnicas al rancho',
      '1 paquete de hormonas para 15 animales',
      'Garantía de gestación 30%',
      '6 meses de asistencia remota',
      'Kilometraje incluido hasta 400 km',
      'Embriones adicionales: $9,000 c/u',
    ],
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 160000,
    subtitle: 'Máxima genética, mayor cobertura y registro AMCC incluido',
    badge: 'Registro AMCC',
    badgeColor: 'bg-forest-100 text-forest-700',
    color: 'text-forest-700',
    bgColor: 'bg-white',
    borderColor: 'border-forest-300',
    headerBg: 'bg-forest-50',
    embryoType: '10 embriones sexados hembra Gyr o Girolando ⅝ (90% hembra)',
    guarantee: 'Garantía de gestación 40%',
    support: '12 meses asistencia remota',
    extra: ['Registro de animales nacidos en el proyecto (AMCC)'],
    features: [
      '10 embriones sexados hembra Gyr o Girolando ⅝',
      'Mejores toros del mundo — 90% hembra',
      '1 protocolo de preparación de receptoras',
      '4 visitas técnicas al rancho',
      '1 paquete de hormonas para 20 animales',
      'Garantía de gestación 40%',
      '12 meses de asistencia remota',
      'Registro de animales nacidos (AMCC) incluido',
      'Kilometraje incluido hasta 400 km',
      'Embriones adicionales: $15,000 c/u',
    ],
  },
]

const payPerGestacion = [
  { type: 'Convencional', price: '$29,000 MXN / gestación' },
  { type: 'Sexado Plus', price: '$37,000 MXN / gestación' },
  { type: 'Sexado Premium', price: '$42,000 MXN / gestación' },
]

const frozenEmbryos = [
  { type: 'Convencional', desc: 'Gyr o Girolando ⅝ — sin sexar', price: '$6,500 MXN' },
  { type: 'Sexado Plus', desc: 'Gyr, Girolando F1, Girsey — 80% hembra', price: '$8,500 MXN' },
  { type: 'Sexado Premium', desc: 'Gyr o Girolando ⅝ — 90% hembra', price: '$10,000 MXN' },
]

export default function Packages() {
  const [activeTab, setActiveTab] = useState<'paquetes' | 'gestacion' | 'solo-genetica'>('paquetes')

  return (
    <section id="packages" className="section-pad bg-stone-50">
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
            Paquetes disponibles
          </span>
          <h2 className="section-title mb-4">
            Elige el programa que se ajusta a tu objetivo
          </h2>
          <p className="section-subtitle max-w-2xl mx-auto">
            Precios vigentes a partir del 1 de mayo de 2026.
            La garantía aplica según el paquete y requiere cumplir los requisitos mínimos.
          </p>
        </motion.div>

        {/* Tab switcher */}
        <div className="flex justify-center mb-8">
          <div className="flex bg-stone-200 rounded-xl p-1 gap-1">
            {(['paquetes', 'gestacion', 'solo-genetica'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  activeTab === tab
                    ? 'bg-white text-stone-800 shadow-sm'
                    : 'text-stone-500 hover:text-stone-700'
                }`}
              >
                {tab === 'paquetes' ? 'Paquetes todo incluido'
                 : tab === 'gestacion' ? 'Pago por gestación'
                 : 'Solo genética'}
              </button>
            ))}
          </div>
        </div>

        {/* Paquetes */}
        {activeTab === 'paquetes' && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <div className="grid md:grid-cols-3 gap-4 max-w-5xl mx-auto">
              {packages.map((pkg, idx) => (
                <motion.div
                  key={pkg.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className={`card border-2 ${pkg.borderColor} flex flex-col relative`}
                >
                  {/* Badge */}
                  {pkg.badge && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <span className={`flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full ${pkg.badgeColor} shadow-sm`}>
                        <Star className="w-3 h-3" />
                        {pkg.badge}
                      </span>
                    </div>
                  )}

                  {/* Header */}
                  <div className={`p-5 ${pkg.headerBg} border-b ${pkg.borderColor}`}>
                    <h3 className={`font-display text-2xl ${pkg.color} mb-1`}>
                      {pkg.name}
                    </h3>
                    <p className="text-xs text-stone-500 mb-4">{pkg.subtitle}</p>
                    <div>
                      <span className={`text-3xl font-bold ${pkg.color}`}>
                        ${pkg.price.toLocaleString('es-MX')}
                      </span>
                      <span className="text-stone-400 text-sm ml-1">MXN</span>
                    </div>
                  </div>

                  {/* Features */}
                  <div className="p-5 flex-1">
                    <ul className="space-y-2.5">
                      {pkg.features.map((f, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className={`w-4 h-4 flex-shrink-0 mt-0.5 ${pkg.color}`} />
                          <span className="text-sm text-stone-600">{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* CTA */}
                  <div className="p-5 pt-0">
                    <button
                      onClick={() => document.getElementById('footer')?.scrollIntoView({ behavior: 'smooth' })}
                      className={`w-full py-3.5 rounded-xl font-semibold text-sm transition-all duration-200 ${
                        pkg.id === 'premium'
                          ? 'bg-forest-700 text-white hover:bg-forest-800'
                          : pkg.id === 'plus'
                          ? 'bg-blue-600 text-white hover:bg-blue-700'
                          : 'bg-stone-800 text-white hover:bg-stone-900'
                      }`}
                    >
                      Reservar {pkg.name}
                    </button>
                    <p className="text-xs text-stone-400 text-center mt-2">
                      $40,000 MXN de anticipo para asegurar tu lugar
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="text-center text-sm text-stone-400 mt-6"
            >
              Kilometraje adicional sobre 400 km: $20 MXN/km por visita ($80 MXN total en 4 visitas).
              Solo 10 proyectos por año.
            </motion.p>
          </motion.div>
        )}

        {/* Pago por gestación */}
        {activeTab === 'gestacion' && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="max-w-xl mx-auto"
          >
            <div className="card p-6 mb-4">
              <h3 className="font-semibold text-stone-800 mb-2">Pago por Gestación</h3>
              <p className="text-sm text-stone-500 mb-5">
                Solo pagas por gestaciones confirmadas por ultrasonido a los 60 días.
                Mínimo 7 gestaciones. Visitas ilimitadas.
              </p>
              <div className="divide-y divide-stone-100">
                {payPerGestacion.map((item, i) => (
                  <div key={i} className="flex items-center justify-between py-3.5">
                    <div>
                      <p className="font-medium text-stone-700">{item.type}</p>
                    </div>
                    <p className="text-forest-700 font-semibold">{item.price}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="p-4 bg-forest-50 border border-forest-100 rounded-xl text-sm text-forest-700 text-center">
              Esta modalidad requiere evaluación previa. Contáctanos para confirmar disponibilidad.
            </div>
          </motion.div>
        )}

        {/* Solo genética */}
        {activeTab === 'solo-genetica' && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="max-w-xl mx-auto"
          >
            <div className="card p-6 mb-4">
              <h3 className="font-semibold text-stone-800 mb-2">Embriones congelados — solo genética</h3>
              <p className="text-sm text-stone-500 mb-5">
                Para el ganadero con veterinario propio y receptoras listas.
                Mínimo 10 embriones. Envío gratis en México.{' '}
                <strong>Sin garantía de gestación.</strong>
              </p>
              <div className="divide-y divide-stone-100">
                {frozenEmbryos.map((item, i) => (
                  <div key={i} className="py-3.5">
                    <div className="flex items-center justify-between mb-0.5">
                      <p className="font-medium text-stone-700">{item.type}</p>
                      <p className="text-forest-700 font-semibold">{item.price}</p>
                    </div>
                    <p className="text-xs text-stone-400">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-700">
              Esta opción es para ranchos con experiencia comprobada en TE y equipo veterinario propio. No incluye protocolo, visitas ni garantía.
            </div>
          </motion.div>
        )}
      </div>
    </section>
  )
}
