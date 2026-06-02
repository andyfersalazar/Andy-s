export default function ProgressBar({ currentStep, totalSteps }) {
  const pct = Math.round((currentStep / totalSteps) * 100)

  return (
    <div className="w-full max-w-sm mb-3 px-1">
      <div className="flex justify-between items-center mb-1.5">
        <span className="text-xs font-semibold text-emerald-700">
          Paso {currentStep} de {totalSteps}
        </span>
        <span className="text-xs text-gray-400">{pct}% completado</span>
      </div>
      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-emerald-400 to-emerald-600 rounded-full transition-all duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
