import { ChevronLeft } from 'lucide-react'

export default function StepLayout({ onBack, title, subtitle, children }) {
  return (
    <div className="bg-white rounded-3xl shadow-xl overflow-hidden">
      {/* Green top accent bar */}
      <div className="h-1.5 bg-gradient-to-r from-emerald-400 via-emerald-600 to-teal-500" />

      <div className="px-5 pt-5 pb-6">
        {/* Header row */}
        <div className="flex items-start gap-3 mb-5">
          {onBack && (
            <button
              onClick={onBack}
              aria-label="Volver"
              className="flex-shrink-0 mt-0.5 w-9 h-9 flex items-center justify-center rounded-xl bg-gray-100 hover:bg-emerald-50 hover:text-emerald-600 active:scale-90 transition-all duration-150"
            >
              <ChevronLeft size={20} className="text-gray-500" />
            </button>
          )}
          <div>
            <h2 className="text-lg font-bold text-gray-800 leading-snug">{title}</h2>
            {subtitle && (
              <p className="text-sm text-gray-400 mt-0.5">{subtitle}</p>
            )}
          </div>
        </div>

        {children}
      </div>
    </div>
  )
}
