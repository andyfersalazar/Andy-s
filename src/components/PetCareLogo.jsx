export default function PetCareLogo({ size = 80, showBg = true }) {
  const fill = showBg ? 'white' : '#059669'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="PetCare logo"
    >
      {showBg && <circle cx="50" cy="50" r="48" fill="#059669" />}

      {/* Small medical cross — top right */}
      {showBg && (
        <g opacity="0.35">
          <rect x="72" y="16" width="4" height="12" rx="2" fill="white" />
          <rect x="68" y="20" width="12" height="4" rx="2" fill="white" />
        </g>
      )}

      {/* Paw print — main pad */}
      <ellipse cx="50" cy="64" rx="22" ry="17" fill={fill} />

      {/* Toe pads */}
      <ellipse cx="28" cy="44" rx="9.5"  ry="12"   fill={fill} transform="rotate(-20 28 44)" />
      <ellipse cx="41" cy="35" rx="9.5"  ry="11.5" fill={fill} transform="rotate(-7  41 35)" />
      <ellipse cx="59" cy="35" rx="9.5"  ry="11.5" fill={fill} transform="rotate(7   59 35)" />
      <ellipse cx="72" cy="44" rx="9.5"  ry="12"   fill={fill} transform="rotate(20  72 44)" />

      {/* Shine */}
      {showBg && (
        <ellipse cx="42" cy="59" rx="7" ry="4" fill="white" opacity="0.22" />
      )}
    </svg>
  )
}
