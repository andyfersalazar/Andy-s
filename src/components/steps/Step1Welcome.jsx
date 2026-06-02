import { useState } from 'react'
import { Star, Shield } from 'lucide-react'
import PetMovilLogo from '../PetMovilLogo'

export default function Step1Welcome({ formData, updateFormData, goNext }) {
  const [focused, setFocused] = useState(false)
  const canContinue = formData.petName.trim().length > 0

  return (
    <div className="bg-white rounded-3xl shadow-xl overflow-hidden">
      {/* Blue accent */}
      <div className="h-1.5 bg-gradient-to-r from-blue-500 via-blue-600 to-indigo-500" />

      {/* Social proof badge */}
      <div className="flex justify-center pt-5 px-5">
        <div className="inline-flex items-center gap-1.5 bg-blue-50 border border-blue-200 rounded-full px-3 py-1.5">
          <Star size={12} className="text-amber-400 fill-amber-400" />
          <span className="text-xs font-medium text-blue-700">
            4.8/5 · Cientos de mascotas atendidas en Lima
          </span>
        </div>
      </div>

      {/* Logo */}
      <div className="flex justify-center mt-4 mb-2">
        <PetMovilLogo size={100} showBg />
      </div>

      {/* Brand + headline */}
      <div className="text-center px-6 mb-5">
        <p className="text-xs font-bold tracking-widest text-blue-500 uppercase mb-1">Petmóvil</p>
        <h1 className="text-xl font-extrabold text-gray-800 leading-tight">
          Tu mascota merece el{' '}
          <span className="text-blue-600">mejor cuidado,</span>{' '}
          sin salir de casa.
        </h1>
        <p className="text-sm text-gray-400 mt-2">
          Peluquería móvil a domicilio · Lima y Callao
        </p>

        {/* Trust badges */}
        <div className="flex items-center justify-center gap-4 mt-3">
          <div className="flex items-center gap-1">
            <Shield size={12} className="text-green-500" />
            <span className="text-xs text-gray-500">Equipo certificado</span>
          </div>
          <div className="w-px h-3 bg-gray-200" />
          <div className="flex items-center gap-1">
            <Shield size={12} className="text-green-500" />
            <span className="text-xs text-gray-500">Unidad 100% equipada</span>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="px-5 pb-6 space-y-3">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">
            ¿Cómo se llama tu mascota? 🐾
          </label>
          <input
            type="text"
            value={formData.petName}
            onChange={e => updateFormData('petName', e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={e => e.key === 'Enter' && canContinue && goNext()}
            placeholder="Ej: Max, Luna, Rocky…"
            maxLength={30}
            autoComplete="off"
            className={`w-full px-4 py-3.5 rounded-xl border-2 text-gray-800 placeholder-gray-300 outline-none text-base transition-all duration-200 ${
              focused
                ? 'border-blue-600 shadow-md shadow-blue-100'
                : 'border-gray-200'
            }`}
          />
        </div>

        <button
          onClick={goNext}
          disabled={!canContinue}
          className={`w-full py-3.5 rounded-xl font-bold text-base transition-all duration-200 active:scale-95 ${
            canContinue
              ? 'bg-amber-400 hover:bg-amber-500 text-blue-900 shadow-lg shadow-amber-200'
              : 'bg-gray-100 text-gray-300 cursor-not-allowed'
          }`}
        >
          Agendar ahora →
        </button>
      </div>
    </div>
  )
}
