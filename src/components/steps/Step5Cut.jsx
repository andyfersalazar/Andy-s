import { useState } from 'react'
import { Scissors } from 'lucide-react'
import StepLayout from '../StepLayout'

export default function Step5Cut({ formData, updateFormData, goNext, goBack }) {
  const [value, setValue] = useState(formData.cutStyle || '')

  const handleContinue = () => {
    updateFormData('cutStyle', value.trim())
    goNext()
  }

  const handleSkip = () => {
    updateFormData('cutStyle', '')
    goNext()
  }

  return (
    <StepLayout
      onBack={goBack}
      title={`¿Algún corte especial para ${formData.petName}?`}
      subtitle="Opcional — puedes describirlo o saltear este paso"
    >
      <div className="flex items-center gap-2 mb-3">
        <Scissors size={18} className="text-cyan-500" />
        <span className="text-sm text-gray-500">Describe el estilo deseado</span>
      </div>

      <textarea
        value={value}
        onChange={e => setValue(e.target.value)}
        placeholder={`Ej: Corte de raza, solo patas y cara, deja el lomo largo…`}
        maxLength={200}
        rows={4}
        className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-cyan-500 focus:shadow-md focus:shadow-cyan-100 outline-none resize-none text-sm text-gray-700 placeholder-gray-300 transition-all duration-200"
      />

      <div className="flex items-center justify-between mt-1 mb-5">
        <span className="text-xs text-gray-300">{value.length}/200</span>
        {value.length > 0 && (
          <span className="text-xs text-cyan-500 font-medium">¡Genial! Lo tendremos en cuenta 🐾</span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={handleSkip}
          className="py-3.5 rounded-xl border-2 border-gray-200 text-gray-500 font-semibold text-sm hover:bg-gray-50 active:scale-95 transition-all duration-200"
        >
          Omitir
        </button>
        <button
          onClick={handleContinue}
          className="py-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white font-bold text-sm shadow-lg shadow-cyan-200 active:scale-95 transition-all duration-200"
        >
          Continuar →
        </button>
      </div>
    </StepLayout>
  )
}
