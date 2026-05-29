import { motion } from 'framer-motion'
import { Leaf, MessageCircle, Mail, MapPin, ArrowRight, Calendar } from 'lucide-react'

export default function Footer() {
  return (
    <footer id="footer">
      {/* CTA Section */}
      <section className="py-16 sm:py-20 bg-gradient-to-br from-forest-800 to-forest-950">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-2xl mx-auto"
          >
            <span className="inline-flex items-center gap-2 bg-white/10 text-white/70 text-xs font-semibold uppercase tracking-widest px-4 py-2 rounded-full mb-6">
              <Calendar className="w-3.5 h-3.5" />
              Agenda 2026 — Cupos limitados
            </span>

            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl text-white mb-4 leading-tight">
              ¿Listo para tu primer proyecto?
            </h2>
            <p className="text-white/65 text-lg mb-8 leading-relaxed">
              Solo aceptamos 10 proyectos por año para garantizar el acompañamiento que cada
              rancho merece. Asegura tu lugar antes de que se llene.
            </p>

            {/* Steps */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center items-center mb-10">
              {[
                { n: '1', text: 'Haz tu diagnóstico' },
                { n: '2', text: 'Elige tu paquete' },
                { n: '3', text: 'Reserva tu lugar ($40K)' },
              ].map((step, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-full bg-white/15 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                      {step.n}
                    </span>
                    <span className="text-white/80 text-sm">{step.text}</span>
                  </div>
                  {i < 2 && (
                    <ArrowRight className="w-4 h-4 text-white/30 hidden sm:block" />
                  )}
                </div>
              ))}
            </div>

            {/* Contact buttons */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <a
                href="https://wa.me/521XXXXXXXXXX?text=Hola,%20me%20interesa%20un%20proyecto%20de%20embriones%20con%20Finca%20Sadhana"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-green-500 hover:bg-green-400 text-white font-semibold px-8 py-4 rounded-xl transition-all duration-200 hover:shadow-xl hover:-translate-y-0.5 text-base"
              >
                <MessageCircle className="w-5 h-5" />
                Contactar por WhatsApp
              </a>
              <a
                href="mailto:contacto@fincasadhana.mx"
                className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 border border-white/25 text-white font-semibold px-8 py-4 rounded-xl transition-all duration-200 text-base"
              >
                <Mail className="w-5 h-5" />
                Enviar correo
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer bar */}
      <div className="bg-forest-950 border-t border-white/5">
        <div className="section-container py-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            {/* Brand */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-forest-700 flex items-center justify-center">
                <Leaf className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-white font-semibold">Finca Sadhana</p>
                <div className="flex items-center gap-1 text-white/40 text-xs">
                  <MapPin className="w-3 h-3" />
                  Tenosique, Tabasco · México
                </div>
              </div>
            </div>

            {/* Links */}
            <div className="flex flex-wrap justify-center gap-x-6 gap-y-2">
              {[
                { label: 'El Proceso', id: 'journey' },
                { label: 'Requisitos', id: 'requirements' },
                { label: 'Calculadora', id: 'calculator' },
                { label: 'Diagnóstico', id: 'diagnostic' },
                { label: 'Paquetes', id: 'packages' },
              ].map(link => (
                <button
                  key={link.id}
                  onClick={() => document.getElementById(link.id)?.scrollIntoView({ behavior: 'smooth' })}
                  className="text-xs text-white/40 hover:text-white/70 transition-colors"
                >
                  {link.label}
                </button>
              ))}
            </div>

            {/* Copy */}
            <p className="text-xs text-white/30 text-center sm:text-right">
              © 2026 Finca Sadhana<br />
              Todos los derechos reservados
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}
