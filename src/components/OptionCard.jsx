export default function OptionCard({ selected, onClick, children, className = '' }) {
  return (
    <button
      onClick={onClick}
      className={`relative w-full text-left rounded-xl border-2 transition-all duration-200 active:scale-95 ${
        selected
          ? 'border-emerald-500 bg-emerald-50 shadow-md shadow-emerald-100/60'
          : 'border-gray-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/30'
      } ${className}`}
    >
      {selected && (
        <span className="absolute top-2.5 right-2.5 w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center check-pop z-10">
          <svg width="10" height="8" viewBox="0 0 10 8" fill="none" aria-hidden="true">
            <path
              d="M1 4L3.5 6.5L9 1"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      )}
      {children}
    </button>
  )
}
