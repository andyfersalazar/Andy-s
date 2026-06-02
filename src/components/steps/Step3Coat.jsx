import StepLayout from '../StepLayout'
import OptionCard from '../OptionCard'

const COATS = [
  {
    id:           'short',
    label:        'Pelo Corto',
    icon:         '🔵',
    examples:     'Pug, Beagle, Boxer',
    priceLabel:   'Incluido',
    price:        0,
    medicatedBath: false,
  },
  {
    id:           'long',
    label:        'Pelo Largo / Rizado',
    icon:         '🌀',
    examples:     'Shih Tzu, Poodle, Bichón',
    priceLabel:   '+ S/ 20',
    price:        20,
    medicatedBath: false,
  },
  {
    id:           'double',
    label:        'Doble Capa',
    icon:         '❄️',
    examples:     'Husky, Golden, Samoyedo',
    priceLabel:   '+ S/ 30',
    price:        30,
    medicatedBath: false,
  },
  {
    id:           'sensitive',
    label:        'Sin pelo / Piel Sensible',
    icon:         '💊',
    examples:     'Perro Peruano, alergias, sarna',
    priceLabel:   'Incluido',
    price:        0,
    medicatedBath: true,
  },
]

const MEDICATED = { id: 'medicated', label: 'Medicado', price: 15 }

export default function Step3Coat({ formData, updateFormData, goNext, goBack }) {
  const handleSelect = (coat) => {
    updateFormData('coatType', coat)
    if (coat.medicatedBath) {
      updateFormData('bathType', MEDICATED)
    }
    setTimeout(goNext, 220)
  }

  return (
    <StepLayout
      onBack={goBack}
      title={`¿Cómo es el pelaje de ${formData.petName}?`}
      subtitle="Esto nos ayuda a preparar el tratamiento ideal"
    >
      <div className="grid grid-cols-2 gap-3">
        {COATS.map(coat => (
          <OptionCard
            key={coat.id}
            selected={formData.coatType?.id === coat.id}
            onClick={() => handleSelect(coat)}
            className="p-4 pt-3"
          >
            <div className="pr-5">
              <span className="text-3xl">{coat.icon}</span>
              <p className="font-bold text-gray-800 mt-2 text-sm leading-tight">{coat.label}</p>
              <p className="text-xs text-gray-400 mt-0.5 leading-tight">{coat.examples}</p>
              <p
                className={`text-sm font-extrabold mt-2 ${
                  coat.price > 0 ? 'text-cyan-600' : 'text-green-500'
                }`}
              >
                {coat.priceLabel}
              </p>
              {coat.medicatedBath && (
                <span className="inline-block mt-1 text-[10px] bg-amber-100 text-amber-700 font-semibold px-1.5 py-0.5 rounded-md">
                  Baño Medicado
                </span>
              )}
            </div>
          </OptionCard>
        ))}
      </div>
    </StepLayout>
  )
}
