import { useState, useRef } from 'react'
import BubbleBackground from './components/BubbleBackground'
import ProgressBar from './components/ProgressBar'
import Step1Welcome    from './components/steps/Step1Welcome'
import Step2Size       from './components/steps/Step2Size'
import Step3Coat       from './components/steps/Step3Coat'
import Step4Bath       from './components/steps/Step4Bath'
import Step5Cut        from './components/steps/Step5Cut'
import Step6Temperament from './components/steps/Step6Temperament'
import Step7Location   from './components/steps/Step7Location'
import Step8Result     from './components/steps/Step8Result'

const TOTAL_STEPS = 7

const INITIAL_FORM = {
  petName:     '',
  size:        null,
  coatType:    null,
  bathType:    null,
  cutStyle:    '',
  temperament: null,
  location:    { type: null, coords: null, address: '' },
}

export default function App() {
  const [currentStep, setCurrentStep] = useState(1)
  const directionRef = useRef('forward')
  const [formData, setFormData] = useState(INITIAL_FORM)

  const updateFormData = (key, value) => {
    setFormData(prev => ({ ...prev, [key]: value }))
  }

  const goNext = () => {
    directionRef.current = 'forward'
    setCurrentStep(s => s + 1)
  }

  const goBack = () => {
    directionRef.current = 'back'
    setCurrentStep(s => s - 1)
  }

  const total = () => {
    return (
      (formData.size?.price        || 0) +
      (formData.coatType?.price    || 0) +
      (formData.bathType?.price    || 0)
    )
  }

  const sharedProps = { formData, updateFormData, goNext, goBack }

  const STEPS = {
    1: <Step1Welcome    {...sharedProps} />,
    2: <Step2Size       {...sharedProps} />,
    3: <Step3Coat       {...sharedProps} />,
    4: <Step4Bath       {...sharedProps} />,
    5: <Step5Cut        {...sharedProps} />,
    6: <Step6Temperament {...sharedProps} />,
    7: <Step7Location   {...sharedProps} />,
    8: <Step8Result     {...sharedProps} total={total()} />,
  }

  const animClass =
    directionRef.current === 'back' ? 'step-enter-back' : 'step-enter-fwd'

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-sky-50 to-blue-50 relative overflow-hidden">
      <BubbleBackground />

      <div className="relative z-10 min-h-screen flex flex-col items-center px-4 py-6 pb-10">
        {/* Progress bar — only on steps 1-7 */}
        {currentStep <= TOTAL_STEPS && (
          <ProgressBar currentStep={currentStep} totalSteps={TOTAL_STEPS} />
        )}

        {/* Step container — key forces remount → re-triggers CSS animation */}
        <div
          key={currentStep}
          className={`w-full max-w-sm ${animClass}`}
        >
          {STEPS[currentStep]}
        </div>
      </div>
    </div>
  )
}
