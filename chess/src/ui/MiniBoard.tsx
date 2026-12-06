import { memo } from 'react'
import type { Marker, Position } from '../board/Board'
import { PieceSvg } from '../board/Pieces'

/** Lightweight, non-interactive board for previews and cards. */
export const MiniBoard = memo(function MiniBoard({ position, markers = [], orientation = 'w', theme = 'esmeralda', className = '' }: {
  position: Position; markers?: Marker[]; orientation?: 'w' | 'b'; theme?: string; className?: string
}) {
  const flip = orientation === 'b'
  const cells = []
  for (let vy = 0; vy < 8; vy++) for (let vx = 0; vx < 8; vx++) {
    const f = flip ? 7 - vx : vx, r = flip ? vy : 7 - vy
    const sq = 'abcdefgh'[f] + (r + 1)
    const p = position[sq]
    const mk = markers.filter(m => m.sq === sq).map(m => m.kind)
    cells.push(
      <div key={sq} className={`msq ${(f + r) % 2 === 0 ? 'd' : 'l'}${mk.includes('danger') ? ' danger' : ''}`}>
        {mk.includes('star') && <svg className="mstar" viewBox="0 0 24 24"><path d="M12 2.6l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 16.8l-5.8 3.3 1.4-6.4-4.9-4.4 6.5-.7z" /></svg>}
        {p && <PieceSvg piece={p} />}
      </div>,
    )
  }
  return <div className={`miniboard theme-${theme} ${className}`}>{cells}</div>
})
