import StepLayout from '../StepLayout'
import OptionCard from '../OptionCard'
import { Droplets, ShieldCheck, Sparkles } from 'lucide-react'

const BATHS = [
  {
    id:          'normal',
    label:       'Baño Básico',
    description: 'Shampoo hipoalergénico + masaje relajante + secado profesional',
    icon:        Droplets,
    iconColor:   'text-teal-400',
    priceLabel:  'Incluido',
    price:       0,
  },
  {
    id:          'medicated',
    label:       'Baño Medicado',
    description: 'Shampoo dermatológico especializado para piel sensible o afectada',
    icon:        ShieldCheck,
    iconColor:   'text-amber-500',
    priceLabel:  '+ $100',
    price:       100,
  },
  {
    id:          'spa',
    label:       'Baño Spa',
    description: 'Aromaterapia, mascarilla hidratante y masaje de relajación profunda',
    icon:        Sparkles,
    iconColor:   'text-pink-400',
    priceLabel:  '+ $180',
    price:       180,
  },
]

export default function Step4Bath({ formData, updateFormData, goNext, goBack }) {
  const isMedicated = formData.coatType?.medicatedBath

  return (
    <StepLayout
      onBack={goBack}
      title={`¿Qué tipo de baño necesita ${formData.petName}?`}
    >
      {isMedicated && (
        <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl fade-up">
          <p className="text-sm text-amber-700 leading-snug">
            💊 Recomendamos el <strong>Baño Medicado</strong> para la piel sensible de{' '}
            {formData.petName}. Puedes cambiarlo si prefieres.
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
              onClick={() => updateFormData('bathType', bath)}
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
                <span className={`flex-shrink-0 ml-auto text-sm font-extrabold ${bath.price > 0 ? 'text-emerald-600' : 'text-green-500'}`}>
                  {bath.priceLabel}
                </span>
              </div>
            </OptionCard>
          )
        })}
      </div>

      <button
        onClick={goNext}
        disabled={!formData.bathType}
        className={`mt-5 w-full py-3.5 rounded-xl font-bold text-base transition-all duration-200 active:scale-95 ${
          formData.bathType
            ? 'bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-200'
            : 'bg-gray-100 text-gray-300 cursor-not-allowed'
        }`}
      >
        Continuar →
      </button>
    </StepLayout>
  )
}
