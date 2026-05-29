import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, HelpCircle } from 'lucide-react'

const faqs = [
  {
    q: '¿Qué es exactamente una transferencia de embriones bovinos?',
    a: 'La transferencia de embriones (TE) consiste en implantar un embrión de genética superior — producido por una vaca donadora de élite — en el útero de una vaca receptora de menor valor genético. La receptora gestará y dará a luz un becerro con la genética de la donadora. Es como tener una "madre de alquiler" que lleva la gestación.',
  },
  {
    q: '¿Por qué es mejor que la inseminación artificial (IA)?',
    a: 'Con IA, una vaca produce un becerro al año. Con TE, una vaca donadora puede producir 10–20 embriones por ciclo de superovulación, multiplicando exponencialmente su genética. Los embriones también pueden ser sexados para garantizar el sexo de la cría, y de razas superiores imposibles de encontrar localmente.',
  },
  {
    q: '¿Cuánto tiempo dura todo el proceso, desde el primer contacto hasta el nacimiento del becerro?',
    a: 'El proceso completo toma aproximadamente 10–11 meses: 2–3 meses de preparación del rancho y agenda, 1 semana de protocolo de sincronización, 1 día de transferencia, 60 días hasta diagnóstico de gestación, y 9 meses de gestación. El primer becerro puede nacer en 10–12 meses desde que inicias.',
  },
  {
    q: '¿Qué significa "garantía de gestación" y cómo funciona?',
    a: 'La garantía significa que si el porcentaje de preñez real (confirmado por ultrasonido a los 60 días) es menor al garantizado en tu paquete (30% o 40%), Finca Sadhana realizará visitas adicionales, ajustes o reposición de embriones para alcanzar la meta. La garantía requiere que el rancho cumpla los requisitos mínimos de receptoras, manejo y sanidad.',
  },
  {
    q: '¿Qué pasa si mis receptoras no quedan preñadas en el primer intento?',
    a: 'Es normal que no todas las receptoras queden preñadas en el primer ciclo — ningún programa serio promete 100%. Por eso planeas más receptoras que embriones. Las vacas vacías pueden entrar al siguiente ciclo de sincronización. Con el servicio todo incluido, tu veterinario analiza las causas y ajusta el protocolo.',
  },
  {
    q: '¿Por qué solo aceptan 10 proyectos por año?',
    a: 'La calidad del servicio requiere presencia física, seguimiento personalizado y responsabilidad real por resultado. Aceptar más proyectos implicaría diluir el acompañamiento y comprometer la garantía. Los 10 cupos se llenan con anticipación — muchos clientes reservan su lugar con 6–8 meses de antelación.',
  },
  {
    q: '¿Los embriones Gyr o Girolando funcionan bien en el trópico mexicano?',
    a: 'Sí, son razas especialmente adaptadas al clima cálido y húmedo del trópico mexicano. El Gyr Lechero y el Girolando (cruce Gir × Holandés) son reconocidos mundialmente por su producción de leche en condiciones tropicales, resistencia al calor, tolerancia a garrapatas y adaptación al pastoreo. Son ideales para Tabasco, Veracruz, Chiapas y regiones similares.',
  },
  {
    q: '¿Qué es el registro AMCC y por qué importa económicamente?',
    a: 'El registro en la Asociación Mexicana de Criadores de Cebú (AMCC) certifica el linaje puro de un animal Gyr. Un animal sin registro puede venderse como "Gyr" pero sin respaldo oficial. Un animal con registro tiene trazabilidad genética certificada, accede a subastas especializadas donde los precios son 40–100% mayores, y sus crías también califican para registro — multiplicando el valor de la inversión.',
  },
  {
    q: '¿Puedo hacer el proceso si estoy a más de 400 km de Tenosique, Tabasco?',
    a: 'Sí. El costo por kilómetro adicional sobre los 400 km incluidos es de $20 MXN por visita ($80 MXN total en las 4 visitas estándar). Para proyectos en estados distantes como Sonora, Chihuahua o Baja California, analizamos la logística y podemos combinar visitas o coordinar con socios locales. Contáctanos para evaluar tu caso.',
  },
  {
    q: '¿Cómo reservo mi lugar en la agenda?',
    a: 'Contacta al equipo de Finca Sadhana a través de WhatsApp o correo electrónico. Para asegurar tu lugar en la agenda anual (solo 10 proyectos), se requiere un anticipo de $40,000 MXN. El saldo se completa a tu ritmo antes de la fecha de inicio del protocolo.',
  },
]

export default function FAQ() {
  const [open, setOpen] = useState<number | null>(0)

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
            <HelpCircle className="w-3.5 h-3.5" />
            Preguntas frecuentes
          </span>
          <h2 className="section-title mb-4">
            Lo que los ganaderos preguntan más
          </h2>
          <p className="section-subtitle max-w-2xl mx-auto">
            Respuestas directas a las dudas más comunes antes de arrancar un proyecto de embriones.
          </p>
        </motion.div>

        {/* FAQ items */}
        <div className="max-w-2xl mx-auto space-y-3">
          {faqs.map((faq, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.04 }}
              className={`card border transition-all duration-200 ${
                open === i ? 'border-forest-200 shadow-sm' : 'border-stone-100'
              }`}
            >
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className="w-full flex items-start justify-between gap-4 p-5 text-left group"
              >
                <span className={`text-sm font-semibold leading-relaxed transition-colors ${
                  open === i ? 'text-forest-700' : 'text-stone-700 group-hover:text-forest-700'
                }`}>
                  {faq.q}
                </span>
                <ChevronDown
                  className={`w-5 h-5 flex-shrink-0 mt-0.5 transition-transform duration-300 ${
                    open === i ? 'rotate-180 text-forest-500' : 'text-stone-300'
                  }`}
                />
              </button>

              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.div
                    key="content"
                    initial={{ height: 0 }}
                    animate={{ height: 'auto' }}
                    exit={{ height: 0 }}
                    transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="px-5 pb-5 border-t border-forest-50 pt-3">
                      <p className="text-sm text-stone-600 leading-relaxed">{faq.a}</p>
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
