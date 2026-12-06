import { memo } from 'react'
import type { PieceChar } from '../data/types'

/**
 * Original geometric piece set ("Gambito"). Drawn on a 45×45 grid, two-tone
 * gradients for volume, crisp outlines for legibility at small sizes.
 */
const SHAPES: Record<string, JSX.Element> = {
  p: (
    <>
      <path d="M15.5 33.5c0-6.2 3.2-10.3 7-10.3s7 4.1 7 10.3z" />
      <rect x="17" y="19.6" width="11" height="3.6" rx="1.8" />
      <circle cx="22.5" cy="13.6" r="5.6" />
      <rect x="11.5" y="33" width="22" height="5.4" rx="2.7" />
    </>
  ),
  r: (
    <>
      <path d="M14.2 33.6l1.6-14.4h13.4l1.6 14.4z" />
      <rect x="13.2" y="16.8" width="18.6" height="3.4" rx="1.2" />
      <path d="M12.6 17.4V9.6h4.2v3h3.6v-3h4.2v3h3.6v-3h4.2v7.8z" strokeLinejoin="round" />
      <rect x="10.5" y="33" width="24" height="5.4" rx="2.7" />
    </>
  ),
  b: (
    <>
      <path d="M15.4 33.6c0-5.6 2.6-8.2 3.6-10.2h7c1 2 3.6 4.6 3.6 10.2z" />
      <rect x="16.6" y="21" width="11.8" height="3.4" rx="1.7" />
      <path d="M22.5 7.4c5 3.2 7.6 7.6 6.4 11.6-.6 2-3.2 2.7-6.4 2.7s-5.8-.7-6.4-2.7c-1.2-4 1.4-8.4 6.4-11.6z" />
      <circle cx="22.5" cy="6.2" r="2.1" />
      <path d="M25.6 11.6l-4.6 5.6" fill="none" strokeLinecap="round" />
      <rect x="11.5" y="33" width="22" height="5.4" rx="2.7" />
    </>
  ),
  n: (
    <>
      <path d="M14.6 33.6c-.4-5.2 2.4-8.6 5.6-11.2-2.8.4-5 1.2-7.2 2.6-1.4.8-3-.2-2.8-1.8.4-3.4 2.6-7.4 5.8-10.4 1.2-1.2 2.4-2.2 3.4-3.6l.6-3.6 2.6 2.6c6.8.8 11 6.4 11 13.6 0 4.8-.6 8.6-.6 11.8z" strokeLinejoin="round" />
      <path d="M22.4 9.6c4.6 1.6 7.4 6 7.4 11.4" fill="none" strokeLinecap="round" opacity=".55" />
      <circle cx="17.6" cy="14.4" r="1.3" className="pc-eye" />
      <path d="M12.2 22.2l1.6-.6" fill="none" strokeLinecap="round" className="pc-eye-stroke" />
      <rect x="11.5" y="33" width="22" height="5.4" rx="2.7" />
    </>
  ),
  q: (
    <>
      <path d="M13.6 33.6l2.2-11h13.4l2.2 11z" />
      <path d="M9.8 13.8l5.6 9.4h14.2l5.6-9.4-6 4.6-2.8-8-3.9 7.6-3.9-7.6-2.8 8z" strokeLinejoin="round" />
      <circle cx="9.8" cy="13" r="2.3" />
      <circle cx="19" cy="9.4" r="2.3" />
      <circle cx="26" cy="9.4" r="2.3" />
      <circle cx="35.2" cy="13" r="2.3" />
      <rect x="14.6" y="21.4" width="15.8" height="3.4" rx="1.7" />
      <rect x="10.5" y="33" width="24" height="5.4" rx="2.7" />
    </>
  ),
  k: (
    <>
      <path d="M12.8 33.6c0-6.2 2.8-9.8 3.6-12.4h12.2c.8 2.6 3.6 6.2 3.6 12.4z" />
      <rect x="14" y="19" width="17" height="3.6" rx="1.8" />
      <path d="M14.2 19.4c-1.8-5.8 3.6-9 8.3-9s10.1 3.2 8.3 9z" />
      <rect x="20.8" y="1.8" width="3.4" height="10.4" rx="1.2" />
      <rect x="17.2" y="4.6" width="10.6" height="3.4" rx="1.2" />
      <rect x="10" y="33" width="25" height="5.4" rx="2.7" />
    </>
  ),
}

export const PieceSvg = memo(function PieceSvg({ piece, className }: { piece: PieceChar; className?: string }) {
  const white = piece === piece.toUpperCase()
  const t = piece.toLowerCase()
  return (
    <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
      <g
        fill={white ? 'url(#pc-w)' : 'url(#pc-b)'}
        stroke={white ? '#2a2420' : '#0c0c10'}
        strokeWidth={1.5}
        className={white ? 'pc-white' : 'pc-black'}
      >
        {SHAPES[t]}
      </g>
    </svg>
  )
})

/** Shared gradients — mount once near the root. */
export function PieceDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <linearGradient id="pc-w" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.55" stopColor="#f3eee4" />
          <stop offset="1" stopColor="#d9d0bf" />
        </linearGradient>
        <linearGradient id="pc-b" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#5b5b66" />
          <stop offset="0.5" stopColor="#34343c" />
          <stop offset="1" stopColor="#1b1b21" />
        </linearGradient>
      </defs>
    </svg>
  )
}

export const PIECE_NAMES: Record<string, string> = { p: 'peón', n: 'caballo', b: 'alfil', r: 'torre', q: 'dama', k: 'rey' }
