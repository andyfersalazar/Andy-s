import { useState } from 'react'
import { Star, ShieldCheck, Clock } from 'lucide-react'
import PetCareLogo from '../PetCareLogo'

export default function Step1Welcome({ formData, updateFormData, goNext }) {
  const [focused, setFocused] = useState(false)
  const canContinue = formData.petName.trim().length > 0

  return (
    <div className="bg-white rounded-3xl shadow-xl overflow-hidden">
      {/* Green accent */}
      <div className="h-1.5 bg-gradient-to-r from-emerald-400 via-emerald-600 to-teal-500" />

      {/* Social proof badge */}
      <div className="flex justify-center pt-5 px-5">
        <div className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 rounded-full px-3 py-1.5">
          <Star size={12} className="text-amber-400 fill-amber-400" />
          <span className="text-xs font-medium text-emerald-800">
            +15 años de experiencia · Más de 50,000 mascotas atendidas
          </span>
        </div>
      </div>

      {/* Logo */}
      <div className="flex justify-center mt-4 mb-2">
        <PetCareLogo size={100} showBg />
      </div>

      {/* Brand + headline */}
      <div className="text-center px-6 mb-5">
        <p className="text-xs font-bold tracking-widest text-emerald-600 uppercase mb-1">
          PetCare · CDMX
        </p>
        <h1 className="text-xl font-extrabold text-gray-800 leading-tight">
          Estética canina profesional,{' '}
          <span className="text-emerald-600">directo a tu puerta.</span>
        </h1>
        <p className="text-sm text-gray-400 mt-2">
          Baño, corte y cuidado completo a domicilio · CDMX y Zona Metropolitana
        </p>

        {/* Trust row */}
        <div className="flex items-center justify-center gap-4 mt-3">
          <div className="flex items-center gap-1">
            <ShieldCheck size={12} className="text-emerald-500" />
            <span className="text-xs text-gray-500">Productos hipoalergénicos</span>
          </div>
          <div className="w-px h-3 bg-gray-200" />
          <div className="flex items-center gap-1">
            <Clock size={12} className="text-emerald-500" />
            <span className="text-xs text-gray-500">Servicio puntual</span>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="px-5 pb-6 space-y-3">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">
            ¿Cómo se llama tu perrito? 🐾
          </label>
          <input
            type="text"
            value={formData.petName}
            onChange={e => updateFormData('petName', e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={e => e.key === 'Enter' && canContinue && goNext()}
            placeholder="Ej: Max, Canela, Thor…"
            maxLength={30}
            autoComplete="off"
            className={`w-full px-4 py-3.5 rounded-xl border-2 text-gray-800 placeholder-gray-300 outline-none text-base transition-all duration-200 ${
              focused
                ? 'border-emerald-500 shadow-md shadow-emerald-100'
                : 'border-gray-200'
            }`}
          />
        </div>

        <button
          onClick={goNext}
          disabled={!canContinue}
          className={`w-full py-3.5 rounded-xl font-bold text-base transition-all duration-200 active:scale-95 ${
            canContinue
              ? 'bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-200'
              : 'bg-gray-100 text-gray-300 cursor-not-allowed'
          }`}
        >
          Agendar mi cita →
        </button>
      </div>
    </div>
  )
}
