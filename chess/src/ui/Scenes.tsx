import { memo } from 'react'
import type { Chapter } from '../data/types'

/**
 * Hand-built 2D vignettes for every era of the chronicle.
 * 400×240 canvas, layered silhouettes, gentle ambient motion (CSS).
 */

const Stars = ({ n = 24, seed = 1, h = 120 }: { n?: number; seed?: number; h?: number }) => (
  <g className="sc-stars">
    {Array.from({ length: n }, (_, i) => {
      const x = (i * 97 * seed + 13) % 400
      const y = (i * 53 * seed + 7) % h
      return <circle key={i} cx={x} cy={y} r={(i % 3) * 0.5 + 0.6} fill="#fff" style={{ animationDelay: `${(i % 7) * 0.4}s` }} />
    })}
  </g>
)

const Windows = ({ x, y, cols, rows, w = 4, h = 6, gx = 8, gy = 11, seed = 1 }: { x: number; y: number; cols: number; rows: number; w?: number; h?: number; gx?: number; gy?: number; seed?: number }) => (
  <g className="sc-windows">
    {Array.from({ length: cols * rows }, (_, i) => {
      const c = i % cols, r = Math.floor(i / cols)
      const lit = (i * 37 * seed) % 5 > 1
      return lit ? <rect key={i} x={x + c * gx} y={y + r * gy} width={w} height={h} rx={0.6} style={{ animationDelay: `${(i * 0.37) % 5}s` }} /> : null
    })}
  </g>
)

function India() {
  return (
    <>
      <defs>
        <linearGradient id="in-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a1d4f" /><stop offset=".55" stopColor="#e0623a" /><stop offset="1" stopColor="#ffc46b" /></linearGradient>
      </defs>
      <rect width="400" height="240" fill="url(#in-sky)" />
      <circle className="sc-sun" cx="290" cy="128" r="38" fill="#ffe2a0" opacity=".95" />
      <path d="M0 170 Q100 150 200 165 T400 160 V240 H0z" fill="#8a3a3a" opacity=".55" />
      {/* temple shikhara */}
      <g fill="#3a1630">
        <path d="M130 190 L130 150 Q145 95 160 60 Q175 95 190 150 L190 190z" />
        <path d="M155 60 h10 v-10 h-10z" /><circle cx="160" cy="46" r="5" />
        <path d="M95 190 V160 Q108 128 120 112 Q132 128 145 160 V190z" />
        <path d="M178 190 V165 Q190 138 200 126 Q212 138 222 165 V190z" />
        <rect x="80" y="186" width="160" height="10" />
      </g>
      {/* palms */}
      <g fill="#2b0f26" className="sc-sway">
        <path d="M330 200 C326 170 328 140 334 112 L337 112 C333 140 332 170 336 200z" />
        <path d="M335 112 c-20-6-34 4-40 12 c14-8 26-8 40-8z M335 112 c18-10 34-4 42 4 c-14-4-28-4-42-2z M335 112 c-6-14-20-22-34-20 c12 2 24 10 34 22z M335 112 c4-16 18-22 32-20 c-12 4-24 10-32 22z" />
      </g>
      <path d="M0 196 H400 V240 H0z" fill="#2b0f26" />
      <g className="sc-ripple" stroke="#ffd18a" strokeWidth="1.5" opacity=".5">
        <path d="M250 212 h60 M262 222 h40 M276 231 h18" />
      </g>
    </>
  )
}

function Persia() {
  return (
    <>
      <defs><linearGradient id="pe-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081c2e" /><stop offset="1" stopColor="#1d5a6c" /></linearGradient></defs>
      <rect width="400" height="240" fill="url(#pe-sky)" />
      <Stars n={30} seed={3} />
      <path className="sc-moon" d="M318 40 a22 22 0 1 0 18 34 a18 18 0 1 1 -18 -34z" fill="#fbe7b0" />
      <g fill="#0c2a36">
        <path d="M60 200 V140 Q60 100 100 90 Q140 100 140 140 V200z" />
        <rect x="96" y="70" width="8" height="22" /><circle cx="100" cy="66" r="5" />
        <rect x="160" y="80" width="14" height="120" /><path d="M156 80 h22 l-11 -16z" />
        <path d="M190 200 V130 Q240 70 290 130 V200z" />
        <rect x="236" y="56" width="8" height="24" /><circle cx="240" cy="52" r="5" />
        <rect x="300" y="96" width="12" height="104" /><path d="M297 96 h18 l-9 -14z" />
      </g>
      {/* iwan arch with glow */}
      <path d="M218 200 V160 Q240 132 262 160 V200z" fill="#f2b95a" className="sc-glow" />
      <path d="M0 200 H400 V240 H0z" fill="#071923" />
      <g fill="#f2b95a" opacity=".85" className="sc-windows"><rect x="92" y="150" width="5" height="10" rx="2.5" /><rect x="104" y="150" width="5" height="10" rx="2.5" /></g>
    </>
  )
}

function Andalus() {
  return (
    <>
      <defs><linearGradient id="an-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6c66a" /><stop offset="1" stopColor="#d8743b" /></linearGradient></defs>
      <rect width="400" height="240" fill="url(#an-sky)" />
      <circle className="sc-sun" cx="80" cy="70" r="26" fill="#fff1c4" />
      <path d="M0 190 Q90 120 200 130 T400 150 V240 H0z" fill="#b5592f" />
      <g fill="#7b3420">
        <rect x="150" y="96" width="70" height="44" /><rect x="146" y="82" width="12" height="20" /><rect x="212" y="82" width="12" height="20" />
        <rect x="174" y="70" width="22" height="30" /><path d="M170 70 h30 l-15 -14z" />
        <rect x="250" y="112" width="40" height="30" /><rect x="262" y="94" width="14" height="22" />
        <rect x="110" y="118" width="34" height="24" />
      </g>
      <path d="M0 200 Q120 180 240 200 T400 196 V240 H0z" fill="#5b2414" />
      {/* foreground horseshoe arches frame */}
      <g fill="#3a160c">
        <path d="M0 0 H40 V240 H0z M360 0 H400 V240 H360z" />
        <path d="M40 0 H360 V34 Q360 20 340 22 Q300 26 290 60 Q280 40 250 36 Q220 34 210 60 Q200 34 170 36 Q140 40 130 60 Q120 26 80 22 Q48 20 40 34z" />
      </g>
      <g fill="none" stroke="#f6c66a" strokeWidth="1.2" opacity=".6"><path d="M48 32 Q80 24 120 54 M352 32 Q320 24 280 54" /></g>
    </>
  )
}

function Valencia() {
  return (
    <>
      <defs><linearGradient id="va-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a6fb0" /><stop offset="1" stopColor="#9fd7ec" /></linearGradient></defs>
      <rect width="400" height="240" fill="url(#va-sky)" />
      <circle className="sc-sun" cx="320" cy="60" r="22" fill="#fff6cf" />
      <g className="sc-cloud" fill="#fff" opacity=".7"><ellipse cx="90" cy="50" rx="34" ry="10" /><ellipse cx="112" cy="44" rx="20" ry="9" /></g>
      <path d="M0 176 H400 V240 H0z" fill="#1f5f94" />
      <g className="sc-ripple" stroke="#cdeefc" strokeWidth="1.4" opacity=".6"><path d="M30 194 h40 M120 206 h60 M250 198 h50 M320 214 h40" /></g>
      {/* Micalet-like octagonal bell tower + city */}
      <g fill="#7a4b2c">
        <rect x="170" y="70" width="34" height="110" /><rect x="166" y="64" width="42" height="10" /><rect x="176" y="46" width="22" height="20" /><path d="M174 46 h26 l-13 -10z" />
        <rect x="110" y="128" width="54" height="52" /><path d="M108 128 h58 l-29 -18z" />
        <rect x="212" y="120" width="70" height="60" /><rect x="290" y="140" width="40" height="40" /><rect x="60" y="146" width="44" height="34" />
      </g>
      <Windows x={178} y={86} cols={3} rows={7} w={3} h={6} gx={9} gy={12} seed={2} />
      {/* crowned queen emblem */}
      <g transform="translate(330 120)" fill="#ffd36a" className="sc-float">
        <path d="M-14 8 L-18 -10 L-8 -2 L0 -16 L8 -2 L18 -10 L14 8z" /><rect x="-14" y="8" width="28" height="5" rx="2" />
      </g>
    </>
  )
}

function Paris() {
  return (
    <>
      <rect width="400" height="240" fill="#3b2316" />
      {/* windows to the street */}
      <g>
        {[40, 160, 280].map(x => (
          <g key={x}>
            <path d={`M${x} 150 V70 Q${x + 40} 30 ${x + 80} 70 V150z`} fill="#1c2a3e" />
            <path d={`M${x + 40} 40 V150 M${x} 100 H${x + 80}`} stroke="#5b3a24" strokeWidth="4" />
            <circle cx={x + 60} cy={70} r={3} fill="#ffe2a0" className="sc-windows" />
          </g>
        ))}
      </g>
      {/* hanging lamps */}
      {[100, 220, 340].map((x, i) => (
        <g key={x} className="sc-lamp" style={{ animationDelay: `${i * 0.6}s` }}>
          <line x1={x} y1={0} x2={x} y2={30} stroke="#1a0f08" strokeWidth="2" />
          <path d={`M${x - 12} 40 Q${x} 22 ${x + 12} 40z`} fill="#a86b2f" />
          <circle cx={x} cy={44} r={30} fill="#ffcf7a" opacity=".18" />
          <circle cx={x} cy={42} r={5} fill="#ffe7b0" />
        </g>
      ))}
      <path d="M0 170 H400 V240 H0z" fill="#26150c" />
      {/* tables with boards and steam */}
      {[70, 210, 330].map((x, i) => (
        <g key={x}>
          <rect x={x - 40} y={176} width="80" height="8" rx="3" fill="#6d4322" />
          <rect x={x - 4} y={184} width="8" height="40" fill="#4a2c16" />
          <g transform={`translate(${x - 20} 166)`}>
            {Array.from({ length: 8 }, (_, k) => <rect key={k} x={(k % 4) * 6} y={Math.floor(k / 4) * 5} width="6" height="5" fill={(k + Math.floor(k / 4)) % 2 ? '#e8d3ad' : '#7a5230'} />)}
          </g>
          <path className="sc-steam" style={{ animationDelay: `${i * 0.7}s` }} d={`M${x + 26} 166 q-4 -8 0 -14 q4 -6 0 -14`} stroke="#f1e2c8" strokeWidth="2" fill="none" opacity=".5" />
          <rect x={x + 22} y={166} width="9" height="9" rx="2" fill="#f1e2c8" />
        </g>
      ))}
    </>
  )
}

function Philidor() {
  return (
    <>
      <defs><radialGradient id="ph-c" cx=".5" cy=".55" r=".6"><stop offset="0" stopColor="#6a4626" /><stop offset="1" stopColor="#1e140c" /></radialGradient></defs>
      <rect width="400" height="240" fill="url(#ph-c)" />
      {/* staves */}
      <g stroke="#e9cf98" strokeWidth="1" opacity=".55" className="sc-drift">
        {[0, 1, 2, 3, 4].map(i => <path key={i} d={`M-20 ${60 + i * 7} C100 ${40 + i * 7} 240 ${90 + i * 7} 420 ${58 + i * 7}`} fill="none" />)}
      </g>
      <g fill="#ffe2a0" className="sc-drift">
        <g transform="translate(110 66)"><ellipse rx="5" ry="3.6" transform="rotate(-20)" /><rect x="3.5" y="-22" width="1.6" height="22" /></g>
        <g transform="translate(190 82)"><ellipse rx="5" ry="3.6" transform="rotate(-20)" /><rect x="3.5" y="-22" width="1.6" height="22" /></g>
        <g transform="translate(270 64)"><ellipse rx="5" ry="3.6" transform="rotate(-20)" /><rect x="3.5" y="-22" width="1.6" height="22" /><path d="M5 -22 q8 4 6 12" stroke="#ffe2a0" strokeWidth="1.6" fill="none" /></g>
      </g>
      {/* desk, candle, pawns */}
      <path d="M0 190 H400 V240 H0z" fill="#2a1a0e" />
      <rect x="40" y="180" width="320" height="12" rx="3" fill="#5a3818" />
      <g className="sc-candle">
        <rect x="80" y="140" width="10" height="40" fill="#f3e7cf" />
        <path d="M85 124 q-6 8 0 16 q6 -8 0 -16z" fill="#ffcf5a" />
        <circle cx="85" cy="132" r="26" fill="#ffcf7a" opacity=".16" />
      </g>
      <g fill="#f3e7cf">
        {[200, 228, 256, 284].map((x, i) => (
          <g key={x} transform={`translate(${x} ${180 - (i % 2) * 2})`}>
            <circle cy="-24" r="6" /><path d="M-7 0 c0-10 4-15 7-15 s7 5 7 15z" /><rect x="-9" y="-2" width="18" height="4" rx="2" />
          </g>
        ))}
      </g>
    </>
  )
}

function London() {
  return (
    <>
      <defs><linearGradient id="lo-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3d4a52" /><stop offset="1" stopColor="#9aa79f" /></linearGradient></defs>
      <rect width="400" height="240" fill="url(#lo-sky)" />
      {/* Crystal Palace: glass barrel vault */}
      <g>
        <path d="M40 180 V130 Q200 40 360 130 V180z" fill="#c9dcd6" opacity=".55" />
        <path d="M120 180 V110 Q200 60 280 110 V180z" fill="#e3efea" opacity=".6" />
        <g stroke="#56686a" strokeWidth="1" fill="none" opacity=".7">
          {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${40 + i * 26.6} 180 V${130 - Math.sin((i / 12) * Math.PI) * 60}`} />)}
          <path d="M40 130 Q200 40 360 130 M120 110 Q200 60 280 110" />
        </g>
      </g>
      <g className="sc-fog" fill="#cfd8d2" opacity=".35"><ellipse cx="80" cy="170" rx="120" ry="18" /><ellipse cx="320" cy="160" rx="140" ry="16" /></g>
      <path d="M0 186 H400 V240 H0z" fill="#2a3136" />
      {/* gas lamps */}
      {[60, 340].map((x, i) => (
        <g key={x}>
          <rect x={x - 2} y={130} width="4" height="58" fill="#1a1f22" />
          <path d={`M${x - 8} 130 h16 l-3 -12 h-10z`} fill="#1a1f22" />
          <circle className="sc-lampglow" style={{ animationDelay: `${i}s` }} cx={x} cy={124} r={24} fill="#ffd58a" opacity=".3" />
          <rect x={x - 4} y={120} width="8" height="9" fill="#ffe2a0" />
        </g>
      ))}
    </>
  )
}

function Opera() {
  return (
    <>
      <rect width="400" height="240" fill="#2b0a10" />
      <path d="M60 240 V80 Q200 40 340 80 V240z" fill="#4a1220" />
      <ellipse className="sc-glow" cx="200" cy="200" rx="130" ry="30" fill="#ffcf7a" opacity=".25" />
      {/* boxes */}
      <g fill="#6a1b2a" stroke="#d6a548" strokeWidth="1.5">
        {[0, 1, 2].map(r => [0, 1].map(s => <rect key={`${r}${s}`} x={s ? 340 : 20} y={70 + r * 46} width="40" height="34" rx="4" />))}
      </g>
      {/* chandelier */}
      <g className="sc-chandelier">
        <line x1="200" y1="0" x2="200" y2="30" stroke="#d6a548" strokeWidth="2" />
        <path d="M168 34 Q200 60 232 34z" fill="#d6a548" />
        {[-28, -14, 0, 14, 28].map(dx => <circle key={dx} cx={200 + dx} cy={38 + Math.abs(dx) / 6} r="3" fill="#fff2c4" />)}
        <circle cx="200" cy="40" r="40" fill="#fff2c4" opacity=".12" />
      </g>
      {/* curtains */}
      <g fill="#a3162e">
        <path d="M0 0 H130 Q110 60 120 120 Q100 170 110 240 H0z" />
        <path d="M400 0 H270 Q290 60 280 120 Q300 170 290 240 H400z" />
      </g>
      <g stroke="#7a0f20" strokeWidth="3" fill="none" opacity=".7">
        <path d="M30 0 Q24 120 34 240 M70 0 Q60 120 70 240 M370 0 Q376 120 366 240 M330 0 Q340 120 330 240" />
      </g>
      <path d="M0 0 H400 V22 Q200 40 0 22z" fill="#d6a548" opacity=".9" />
    </>
  )
}

function NewYork() {
  return (
    <>
      <defs><linearGradient id="ny-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1530" /><stop offset="1" stopColor="#38407a" /></linearGradient></defs>
      <rect width="400" height="240" fill="url(#ny-sky)" />
      <Stars n={22} seed={5} h={90} />
      <g fill="#141b3a">
        <rect x="20" y="130" width="40" height="110" /><rect x="66" y="110" width="34" height="130" />
        {/* Empire State */}
        <rect x="160" y="80" width="60" height="160" /><rect x="170" y="60" width="40" height="24" /><rect x="180" y="40" width="20" height="24" /><rect x="188" y="14" width="4" height="28" />
        <rect x="110" y="120" width="44" height="120" /><rect x="228" y="100" width="44" height="140" /><rect x="280" y="130" width="50" height="110" /><rect x="336" y="116" width="46" height="124" />
      </g>
      <Windows x={168} y={90} cols={6} rows={12} seed={3} gx={9} />
      <Windows x={72} y={118} cols={3} rows={10} seed={7} gx={9} />
      <Windows x={234} y={108} cols={4} rows={11} seed={11} gx={9} />
      <Windows x={286} y={138} cols={4} rows={8} seed={13} gx={11} />
      <circle className="sc-beacon" cx="190" cy="14" r="3" fill="#ff4d4d" />
    </>
  )
}

function DeepBlue() {
  return (
    <>
      <rect width="400" height="240" fill="#050d24" />
      <g stroke="#1f4d9a" strokeWidth="1" opacity=".5">
        {Array.from({ length: 11 }, (_, i) => <line key={i} x1={200} y1={150} x2={-200 + i * 80} y2={240} />)}
        {[160, 176, 198, 226].map(y => <line key={y} x1={0} y1={y} x2={400} y2={y} />)}
      </g>
      {[60, 150, 250, 340].map((x, k) => (
        <g key={x}>
          <rect x={x - 30} y={40} width="60" height="110" rx="4" fill="#0c1d44" stroke="#2a5bb8" />
          {Array.from({ length: 9 }, (_, r) => (
            <g key={r}>
              <rect x={x - 24} y={48 + r * 11} width="48" height="7" rx="1.5" fill="#12285c" />
              <circle className="sc-led" style={{ animationDelay: `${((r * 7 + k * 3) % 10) * 0.23}s` }} cx={x + 18} cy={51.5 + r * 11} r="1.6" fill={(r + k) % 3 ? '#4dd0ff' : '#3ef08f'} />
            </g>
          ))}
        </g>
      ))}
      <text x="200" y="28" textAnchor="middle" fill="#4dd0ff" fontSize="12" fontFamily="Sora, sans-serif" letterSpacing="4" opacity=".8">200 000 000 / s</text>
    </>
  )
}

function Today() {
  return (
    <>
      <defs><linearGradient id="to-sky" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0e3b2c" /><stop offset="1" stopColor="#1a2550" /></linearGradient></defs>
      <rect width="400" height="240" fill="url(#to-sky)" />
      <g stroke="#35d07f" strokeWidth="1" opacity=".35" fill="none">
        <circle cx="200" cy="130" r="90" /><ellipse cx="200" cy="130" rx="90" ry="32" /><ellipse cx="200" cy="130" rx="40" ry="90" />
      </g>
      {[[120, 70], [290, 90], [260, 190], [140, 186], [200, 44]].map(([x, y], i) => (
        <circle key={i} className="sc-led" style={{ animationDelay: `${i * 0.5}s` }} cx={x} cy={y} r="3.4" fill="#ffc24b" />
      ))}
      <g transform="translate(170 72)" className="sc-float">
        <rect width="60" height="112" rx="10" fill="#0b1210" stroke="#35d07f" strokeWidth="2" />
        <g transform="translate(6 30)">
          {Array.from({ length: 64 }, (_, k) => <rect key={k} x={(k % 8) * 6} y={Math.floor(k / 8) * 6} width="6" height="6" fill={(k + Math.floor(k / 8)) % 2 ? '#2e7d57' : '#e8f1e8'} />)}
        </g>
      </g>
    </>
  )
}

const SCENES: Record<Chapter['scene'], () => JSX.Element> = {
  india: India, persia: Persia, andalus: Andalus, valencia: Valencia, paris: Paris, philidor: Philidor,
  london: London, opera: Opera, newyork: NewYork, deepblue: DeepBlue, today: Today,
}

export const Scene = memo(function Scene({ scene, className = '' }: { scene: Chapter['scene']; className?: string }) {
  const S = SCENES[scene]
  return (
    <svg className={`scene ${className}`} viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <S />
    </svg>
  )
})
