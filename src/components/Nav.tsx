import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, X, Leaf } from 'lucide-react'

const navLinks = [
  { id: 'journey', label: 'El Proceso' },
  { id: 'requirements', label: 'Requisitos' },
  { id: 'calculator', label: 'Calculadora' },
  { id: 'diagnostic', label: 'Diagnóstico' },
  { id: 'packages', label: 'Paquetes' },
]

export default function Nav() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('')
  const [scrollProgress, setScrollProgress] = useState(0)

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      setScrolled(scrollTop > 20)
      setScrollProgress(docHeight > 0 ? (scrollTop / docHeight) * 100 : 0)

      const sections = navLinks.map(l => document.getElementById(l.id))
      const current = sections
        .filter(Boolean)
        .reverse()
        .find(s => s && window.scrollY >= s.offsetTop - 100)
      if (current) setActiveSection(current.id)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
    setMenuOpen(false)
  }

  return (
    <>
      {/* Progress bar */}
      <div className="fixed top-0 left-0 right-0 z-50 h-0.5 bg-stone-200">
        <motion.div
          className="h-full bg-forest-500 origin-left"
          style={{ scaleX: scrollProgress / 100 }}
          initial={{ scaleX: 0 }}
          transition={{ duration: 0 }}
        />
      </div>

      <motion.header
        initial={{ y: -60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className={`fixed top-0.5 left-0 right-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'bg-white/95 backdrop-blur-md shadow-sm border-b border-stone-100'
            : 'bg-transparent'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-14 sm:h-16">
            {/* Logo */}
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex items-center gap-2 group"
            >
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                scrolled ? 'bg-forest-700' : 'bg-white/20'
              }`}>
                <Leaf className={`w-4 h-4 ${scrolled ? 'text-white' : 'text-white'}`} />
              </div>
              <span className={`font-display text-base sm:text-lg font-medium transition-colors ${
                scrolled ? 'text-forest-800' : 'text-white'
              }`}>
                Finca Sadhana
              </span>
            </button>

            {/* Desktop nav */}
            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map(link => (
                <button
                  key={link.id}
                  onClick={() => scrollTo(link.id)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                    activeSection === link.id
                      ? 'bg-forest-700 text-white'
                      : scrolled
                      ? 'text-stone-600 hover:text-forest-700 hover:bg-forest-50'
                      : 'text-white/80 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {link.label}
                </button>
              ))}
              <button
                onClick={() => scrollTo('diagnostic')}
                className={`ml-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
                  scrolled
                    ? 'bg-forest-700 text-white hover:bg-forest-800'
                    : 'bg-white text-forest-800 hover:bg-forest-50'
                }`}
              >
                Hacer diagnóstico
              </button>
            </nav>

            {/* Mobile menu button */}
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className={`md:hidden p-2 rounded-lg transition-colors ${
                scrolled ? 'text-stone-700 hover:bg-stone-100' : 'text-white hover:bg-white/10'
              }`}
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </motion.header>

      {/* Mobile menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-x-0 top-14 z-30 bg-white border-b border-stone-100 shadow-lg md:hidden"
          >
            <nav className="px-4 py-4 flex flex-col gap-1">
              {navLinks.map(link => (
                <button
                  key={link.id}
                  onClick={() => scrollTo(link.id)}
                  className={`flex items-center px-4 py-3 rounded-xl text-sm font-medium text-left transition-colors ${
                    activeSection === link.id
                      ? 'bg-forest-50 text-forest-700'
                      : 'text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  {link.label}
                </button>
              ))}
              <button
                onClick={() => scrollTo('diagnostic')}
                className="mt-2 w-full btn-primary py-3 text-sm"
              >
                Hacer mi diagnóstico
              </button>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
