export default function PetMovilLogo({ size = 80, showBg = true }) {
  const fill = showBg ? 'white' : '#2563eb'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Petmóvil logo"
    >
      {showBg && <circle cx="50" cy="50" r="48" fill="#2563eb" />}

      {/* Main central pad */}
      <ellipse cx="50" cy="66" rx="23" ry="18" fill={fill} />

      {/* Toe pads */}
      <ellipse cx="28" cy="45" rx="9.5"  ry="12"   fill={fill} transform="rotate(-20 28 45)" />
      <ellipse cx="42" cy="36" rx="9.5"  ry="11.5" fill={fill} transform="rotate(-7  42 36)" />
      <ellipse cx="58" cy="36" rx="9.5"  ry="11.5" fill={fill} transform="rotate(7   58 36)" />
      <ellipse cx="72" cy="45" rx="9.5"  ry="12"   fill={fill} transform="rotate(20  72 45)" />

      {/* Subtle shine on main pad */}
      {showBg && (
        <ellipse cx="42" cy="61" rx="7" ry="4" fill="white" opacity="0.25" />
      )}
    </svg>
  )
}
