export default function CoolDogLogo({ size = 80, showBg = true }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Cool Dog logo"
    >
      {showBg && (
        <circle cx="100" cy="100" r="98" fill="#06b6d4" />
      )}

      {/* Left ear */}
      <ellipse
        cx="37" cy="88" rx="21" ry="36"
        fill="white" stroke="#111" strokeWidth="5"
        transform="rotate(-14 37 88)"
      />
      {/* Right ear */}
      <ellipse
        cx="163" cy="88" rx="21" ry="36"
        fill="white" stroke="#111" strokeWidth="5"
        transform="rotate(14 163 88)"
      />

      {/* Head top */}
      <ellipse cx="100" cy="68" rx="52" ry="40" fill="white" stroke="#111" strokeWidth="5" />
      {/* Face */}
      <ellipse cx="100" cy="118" rx="60" ry="58" fill="white" stroke="#111" strokeWidth="5" />
      {/* Cover seam between ears and head */}
      <rect x="44" y="55" width="112" height="62" fill="white" />

      {/* Sunglasses left lens */}
      <rect x="28" y="70" width="56" height="32" rx="9" fill="#111" />
      {/* Sunglasses right lens */}
      <rect x="116" y="70" width="56" height="32" rx="9" fill="#111" />
      {/* Bridge */}
      <rect x="84" y="80" width="32" height="9" rx="4.5" fill="#111" />
      {/* Left arm */}
      <rect x="12" y="81" width="16" height="5" rx="2.5" fill="#111" />
      {/* Right arm */}
      <rect x="172" y="81" width="16" height="5" rx="2.5" fill="#111" />
      {/* Lens shine left */}
      <rect x="34" y="76" width="12" height="5" rx="2.5" fill="white" opacity="0.25" />
      {/* Lens shine right */}
      <rect x="122" y="76" width="12" height="5" rx="2.5" fill="white" opacity="0.25" />

      {/* Cheek blush */}
      <ellipse cx="62" cy="126" rx="14" ry="9" fill="#fda4af" opacity="0.45" />
      <ellipse cx="138" cy="126" rx="14" ry="9" fill="#fda4af" opacity="0.45" />

      {/* Nose */}
      <ellipse cx="100" cy="132" rx="15" ry="11" fill="#1f2937" />
      <ellipse cx="95" cy="128" rx="4" ry="3" fill="white" opacity="0.4" />

      {/* Tongue */}
      <path d="M 80 154 Q 100 178 120 154" fill="#fb7185" stroke="#1a1a1a" strokeWidth="3.5" strokeLinejoin="round" />
      <line x1="100" y1="154" x2="100" y2="178" stroke="#1a1a1a" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
