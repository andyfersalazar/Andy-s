import StepLayout from '../StepLayout'
import OptionCard from '../OptionCard'

const SIZES = [
  { id: 'small',  label: 'Pequeño',  icon: '🐩',   examples: 'Chihuahua, Yorkshire', price: 50  },
  { id: 'medium', label: 'Mediano',  icon: '🐕',   examples: 'Beagle, Cocker',       price: 70  },
  { id: 'large',  label: 'Grande',   icon: '🦮',   examples: 'Labrador, Golden',     price: 90  },
  { id: 'giant',  label: 'Gigante',  icon: '🐕‍🦺', examples: 'Husky, Rottweiler',    price: 120 },
]

export default function Step2Size({ formData, updateFormData, goNext, goBack }) {
  const handleSelect = (size) => {
    updateFormData('size', size)
    setTimeout(goNext, 220)
  }

  return (
    <StepLayout
      onBack={goBack}
      title={`¿De qué tamaño es ${formData.petName}?`}
      subtitle="Selecciona el que más se acerque"
    >
      <div className="grid grid-cols-2 gap-3">
        {SIZES.map(size => (
          <OptionCard
            key={size.id}
            selected={formData.size?.id === size.id}
            onClick={() => handleSelect(size)}
            className="p-4 pt-3"
          >
            <div className="pr-5">
              <span className="text-3xl">{size.icon}</span>
              <p className="font-bold text-gray-800 mt-2 text-sm">{size.label}</p>
              <p className="text-xs text-gray-400 mt-0.5 leading-tight">{size.examples}</p>
              <p className="text-sm font-extrabold text-cyan-600 mt-2">S/ {size.price}</p>
            </div>
          </OptionCard>
        ))}
      </div>
    </StepLayout>
  )
}
