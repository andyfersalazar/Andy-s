import StepLayout from '../StepLayout'
import OptionCard from '../OptionCard'

const OPTIONS = [
  {
    id:          'angel',
    label:       'Muy tranquilo/a 😇',
    description: 'Se porta muy bien, acepta el baño sin problema',
  },
  {
    id:          'nervous',
    label:       'Un poco nervioso/a 😰',
    description: 'Se inquieta un poco, pero con paciencia coopera',
  },
  {
    id:          'hates_water',
    label:       'Le cuesta mucho 😱',
    description: 'Nuestros estilistas tienen experiencia con mascotas reactivas',
  },
]

export default function Step6Temperament({ formData, updateFormData, goNext, goBack }) {
  const handleSelect = (opt) => {
    updateFormData('temperament', opt)
    setTimeout(goNext, 220)
  }

  return (
    <StepLayout
      onBack={goBack}
      title={`¿Cómo reacciona ${formData.petName} al baño?`}
      subtitle="Preparamos la visita según su temperamento"
    >
      <div className="space-y-3">
        {OPTIONS.map(opt => (
          <OptionCard
            key={opt.id}
            selected={formData.temperament?.id === opt.id}
            onClick={() => handleSelect(opt)}
            className="p-4"
          >
            <div className="pr-6">
              <p className="font-bold text-gray-800 text-sm">{opt.label}</p>
              <p className="text-xs text-gray-400 mt-0.5 leading-snug">{opt.description}</p>
            </div>
          </OptionCard>
        ))}
      </div>
    </StepLayout>
  )
}
