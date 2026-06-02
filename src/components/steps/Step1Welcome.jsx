import { useState } from 'react'
import { Star, Sparkles } from 'lucide-react'
import CoolDogLogo from '../CoolDogLogo'

export default function Step1Welcome({ formData, updateFormData, goNext }) {
  const [focused, setFocused] = useState(false)
  const canContinue = formData.petName.trim().length > 0

  return (
    <div className="bg-white rounded-3xl shadow-xl overflow-hidden">
      {/* Cyan accent */}
      <div className="h-1.5 bg-gradient-to-r from-cyan-400 via-cyan-500 to-sky-400" />

      {/* Social proof badge */}
      <div className="flex justify-center pt-5 px-5">
        <div className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 rounded-full px-3 py-1.5">
          <Star size={12} className="text-amber-400 fill-amber-400" />
          <span className="text-xs font-medium text-amber-700">
            4.9/5 · Más de 1,000 perritos felices en Lima
          </span>
        </div>
      </div>

      {/* Logo */}
      <div className="flex justify-center mt-4 mb-1">
        <CoolDogLogo size={108} showBg />
      </div>

      {/* Branding + headline */}
      <div className="text-center px-6 mb-5">
        <div className="inline-flex items-center gap-1 mb-2">
          <span className="text-base font-black tracking-widest text-cyan-600 uppercase">Cool Dog</span>
          <Sparkles size={14} className="text-cyan-400" />
        </div>
        <h1 className="text-xl font-extrabold text-gray-800 leading-tight">
          Llegamos a tu casa con una experiencia{' '}
          <span className="text-cyan-500">SUPERCOOL.</span>
        </h1>
        <p className="text-sm text-gray-400 mt-1.5">
          Grooming en Pet-Truck a domicilio • Lima
        </p>
      </div>

      {/* Form */}
      <div className="px-5 pb-6 space-y-3">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">
            ¿Cómo se llama tu peludo? 🐾
          </label>
          <input
            type="text"
            value={formData.petName}
            onChange={e => updateFormData('petName', e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={e => e.key === 'Enter' && canContinue && goNext()}
            placeholder="Ej: Max, Luna, Coco…"
            maxLength={30}
            autoComplete="off"
            className={`w-full px-4 py-3.5 rounded-xl border-2 text-gray-800 placeholder-gray-300 outline-none text-base transition-all duration-200 ${
              focused
                ? 'border-cyan-500 shadow-md shadow-cyan-100'
                : 'border-gray-200'
            }`}
          />
        </div>

        <button
          onClick={goNext}
          disabled={!canContinue}
          className={`w-full py-3.5 rounded-xl font-bold text-base transition-all duration-200 active:scale-95 ${
            canContinue
              ? 'bg-cyan-500 hover:bg-cyan-600 text-white shadow-lg shadow-cyan-200'
              : 'bg-gray-100 text-gray-300 cursor-not-allowed'
          }`}
        >
          Comenzar →
        </button>
      </div>
    </div>
  )
}
