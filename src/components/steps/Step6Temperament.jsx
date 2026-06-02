import StepLayout from '../StepLayout'
import OptionCard from '../OptionCard'

const OPTIONS = [
  {
    id:          'angel',
    label:       'Es un ángel 😇',
    description: 'No hay problema, acepta el baño sin drama',
  },
  {
    id:          'nervous',
    label:       'Un poco nervioso/a 😰',
    description: 'Se inquieta pero coopera con paciencia',
  },
  {
    id:          'hates_water',
    label:       'Odia el agua 😱',
    description: 'Le cuesta bastante — nuestro equipo está preparado',
  },
]

export default function Step6Temperament({ formData, updateFormData, goNext, goBack }) {
  const handleSelect = (option) => {
    updateFormData('temperament', option)
    setTimeout(goNext, 220)
  }

  return (
    <StepLayout
      onBack={goBack}
      title={`¿Cómo se porta ${formData.petName} en el baño?`}
      subtitle="Así preparamos la experiencia perfecta"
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
