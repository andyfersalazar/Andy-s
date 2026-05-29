import { motion } from 'framer-motion'
import { ArrowDown, CheckCircle2, Star, Shield } from 'lucide-react'

const stats = [
  { value: '280', suffix: ' días', label: 'de gestación guiada', icon: '🗓️' },
  { value: '90', suffix: '%', label: 'hembra con embrión sexado', icon: '🧬' },
  { value: '10', suffix: '', label: 'proyectos por año — sin excepción', icon: '🔒' },
]

const pills = [
  { icon: CheckCircle2, text: 'Garantía de gestación incluida' },
  { icon: Shield, text: 'Servicio veterinario completo' },
  { icon: Star, text: 'Genética Gyr y Girolando élite' },
]

export default function Hero() {
  const scrollToJourney = () =>
    document.getElementById('journey')?.scrollIntoView({ behavior: 'smooth' })

  return (
    <section className="relative min-h-screen flex flex-col overflow-hidden bg-hero-pattern">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-forest-950 via-forest-800 to-forest-700 animate-gradient" />

      {/* Decorative circles */}
      <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-forest-600/20 blur-3xl" />
      <div className="absolute -bottom-20 -left-20 w-80 h-80 rounded-full bg-forest-500/15 blur-3xl" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-forest-600/5 blur-3xl" />

      <div className="relative flex-1 flex flex-col justify-center section-container pt-20 pb-10">
        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.6 }}
          className="mb-6"
        >
          <span className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 text-white/90 text-xs font-semibold uppercase tracking-widest px-4 py-2 rounded-full">
            <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
            Finca Sadhana · Tenosique, Tabasco · 2026
          </span>
        </motion.div>

        {/* Main heading */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.7 }}
          className="mb-6"
        >
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl xl:text-7xl text-white leading-[1.1] text-balance">
            De la preparación de
            <br />
            <span className="text-green-300">tu vaca</span> al{' '}
            <span className="italic">nacimiento</span>
            <br />
            del becerro.
          </h1>
        </motion.div>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.6 }}
          className="text-white/70 text-lg sm:text-xl max-w-2xl mb-8 leading-relaxed"
        >
          La guía completa de transferencia de embriones bovinos: requisitos reales,
          costos verdaderos, proceso paso a paso y diagnóstico de tu rancho.
          Sin improvisación. Con garantía.
        </motion.p>

        {/* Pills */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.6 }}
          className="flex flex-wrap gap-2 mb-10"
        >
          {pills.map(({ icon: Icon, text }) => (
            <div
              key={text}
              className="flex items-center gap-1.5 bg-white/10 backdrop-blur-sm border border-white/15 text-white/80 text-sm px-3 py-1.5 rounded-full"
            >
              <Icon className="w-3.5 h-3.5 text-green-300" />
              {text}
            </div>
          ))}
        </motion.div>

        {/* CTA buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55, duration: 0.6 }}
          className="flex flex-col sm:flex-row gap-3 mb-14"
        >
          <button
            onClick={scrollToJourney}
            className="inline-flex items-center justify-center gap-2 bg-white text-forest-800 font-semibold px-7 py-4 rounded-xl text-base hover:bg-green-50 transition-all duration-200 hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0"
          >
            Ver el proceso completo
            <ArrowDown className="w-4 h-4" />
          </button>
          <button
            onClick={() => document.getElementById('diagnostic')?.scrollIntoView({ behavior: 'smooth' })}
            className="inline-flex items-center justify-center gap-2 bg-white/10 backdrop-blur-sm border border-white/25 text-white font-semibold px-7 py-4 rounded-xl text-base hover:bg-white/20 transition-all duration-200"
          >
            Hacer mi diagnóstico
          </button>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, duration: 0.6 }}
          className="grid grid-cols-3 gap-3 sm:gap-6 max-w-2xl"
        >
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.7 + i * 0.1, duration: 0.4 }}
              className="text-center bg-white/8 backdrop-blur-sm border border-white/10 rounded-2xl px-3 py-4"
            >
              <div className="text-2xl mb-1">{stat.icon}</div>
              <div className="font-display text-2xl sm:text-3xl text-white font-medium leading-none">
                {stat.value}
                <span className="text-green-300">{stat.suffix}</span>
              </div>
              <div className="text-white/50 text-xs mt-1 leading-tight">{stat.label}</div>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* Scroll indicator */}
      <motion.button
        onClick={scrollToJourney}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 0.6 }}
        className="relative pb-8 flex flex-col items-center gap-2 text-white/40 hover:text-white/70 transition-colors mx-auto"
      >
        <span className="text-xs uppercase tracking-widest">Explorar</span>
        <motion.div
          animate={{ y: [0, 6, 0] }}
          transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
        >
          <ArrowDown className="w-5 h-5" />
        </motion.div>
      </motion.button>
    </section>
  )
}
