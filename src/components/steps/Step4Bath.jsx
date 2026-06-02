import StepLayout from '../StepLayout'
import OptionCard from '../OptionCard'
import { Droplets, ShieldCheck, Sparkles } from 'lucide-react'

const BATHS = [
  {
    id:          'normal',
    label:       'Baño Normal',
    description: 'Shampoo premium + secado + cepillado',
    icon:        Droplets,
    iconColor:   'text-blue-400',
    priceLabel:  'Incluido',
    price:       0,
  },
  {
    id:          'medicated',
    label:       'Baño Medicado',
    description: 'Con shampoo dermatológico para piel sensible o afectada',
    icon:        ShieldCheck,
    iconColor:   'text-amber-500',
    priceLabel:  '+ S/ 15',
    price:       15,
  },
  {
    id:          'spa',
    label:       'Spa Relajante',
    description: 'Aromaterapia, mascarilla hidratante y masaje',
    icon:        Sparkles,
    iconColor:   'text-pink-400',
    priceLabel:  '+ S/ 25',
    price:       25,
  },
]

export default function Step4Bath({ formData, updateFormData, goNext, goBack }) {
  const isMedicated = formData.coatType?.medicatedBath

  const handleSelect = (bath) => {
    updateFormData('bathType', bath)
  }

  const canContinue = !!formData.bathType

  return (
    <StepLayout
      onBack={goBack}
      title={`¿Qué tipo de baño necesita ${formData.petName}?`}
    >
      {isMedicated && (
        <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl fade-up">
          <p className="text-sm text-amber-700 leading-snug">
            💊 Recomendamos el <strong>Baño Medicado</strong> para la piel sensible de{' '}
            {formData.petName}. Puedes cambiarlo si lo deseas.
          </p>
        </div>
      )}

      <div className="space-y-3">
        {BATHS.map(bath => {
          const Icon = bath.icon
          return (
            <OptionCard
              key={bath.id}
              selected={formData.bathType?.id === bath.id}
              onClick={() => handleSelect(bath)}
              className="p-4"
            >
              <div className="flex items-start gap-3 pr-6">
                <div className={`flex-shrink-0 mt-0.5 ${bath.iconColor}`}>
                  <Icon size={22} />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-gray-800 text-sm">{bath.label}</p>
                  <p className="text-xs text-gray-400 mt-0.5 leading-snug">{bath.description}</p>
                </div>
                <span
                  className={`flex-shrink-0 ml-auto text-sm font-extrabold ${
                    bath.price > 0 ? 'text-cyan-600' : 'text-green-500'
                  }`}
                >
                  {bath.priceLabel}
                </span>
              </div>
            </OptionCard>
          )
        })}
      </div>

      <button
        onClick={goNext}
        disabled={!canContinue}
        className={`mt-5 w-full py-3.5 rounded-xl font-bold text-base transition-all duration-200 active:scale-95 ${
          canContinue
            ? 'bg-cyan-500 hover:bg-cyan-600 text-white shadow-lg shadow-cyan-200'
            : 'bg-gray-100 text-gray-300 cursor-not-allowed'
        }`}
      >
        Continuar →
      </button>
    </StepLayout>
  )
}
