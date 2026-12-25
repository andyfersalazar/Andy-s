// Retratos de los rivales: formas planas, sin imágenes externas.
import type { Rival } from '../content/rivals.ts'
const SK = ['#f3cfae', '#e0ac84', '#b97b50', '#8a5636']
const H: Record<string, [number, string, string, string?]> = { // piel, color de pelo, pelo (detrás|delante), extra
  nilo: [0, '#a5562a', 'M14 23c-1-10 5-14 11-13 7-2 12 4 11 13-3-6-6-7-10-6-5 1-9 1-12 6z'],
  lola: [1, '#3b2420', 'M11 38c-1-9 0-27 14-28s15 18 14 28h-5c2-8 1-13-1-17-5 1-10 0-13-3-2 4-5 10-4 20z'],
  bruno: [2, '#1f1a18', 'M14 21c0-8 4-12 11-12s11 4 11 12l-2-4c-6 1-12 1-18 0z', '<path d="M16 28c1 8 5 10 9 10s8-2 9-10c-2 3-5 3-9 3s-7 0-9-3z" fill="#1f1a18"/>'],
  carmen: [1, '#6b6f73', 'M13 24c-1-10 4-15 12-15s13 5 12 15c-2-3-3-6-5-8-5 2-10 2-14 0-2 2-4 5-5 8zM20 8a5 4 0 0 1 10 0z', '<g fill="none" stroke="#2b2b2b" stroke-width="1.3"><circle cx="20.500" cy="25" r="3.500"/><circle cx="29.500" cy="25" r="3.500"/><path d="M24 25h2"/></g>'],
  mateo: [0, '#d9a441', 'M13 22c-2-9 5-14 12-13 8-2 13 5 11 13-1-3-3-5-5-6l-2 2-3-3-4 3-2-2c-3 1-6 3-7 6z'],
  ines: [3, '#17110f', 'M12 28C9 14 15 8 25 8s16 6 13 20c3-1 2 5-1 4 0-5-1-11-4-14-5 1-11 1-16 0-3 3-4 9-4 14-3 1-4-5-1-4z'],
  tomas: [2, '#2a1c17', 'M13 24c-2-6 0-9 2-10-1-3 4-5 6-3 2-3 8-2 9 1 4-1 7 4 5 7 2 2 1 4 0 5-1-4-3-6-6-6-4 1-7 0-10-1-3 0-5 3-6 7z'],
  valeria: [0, '#8b2d22', 'M12 36c-2-12-1-27 13-27s15 14 13 27l-4-3c1-6 0-11-3-15-6 3-11 2-14 1-2 4-2 9-1 14z'],
  akira: [1, '#111417', 'M13 23c-1-9 4-14 12-14s13 5 12 14l-3-6-3 2-2-3-4 3-3-3-3 3-3-2z'],
  vera: [0, '#e8e6e0', 'M13 30c-2-12 1-21 12-21s14 9 12 21l-3 1c1-6 0-9-1-13H17c-1 4-2 7-1 13z'],
  eco: [1, '#12655e', 'M13 24c-2-10 4-15 12-15s14 5 12 15c-3-4-5-7-12-7s-9 3-12 7z'],
}
export function Face({ r, s = 44 }: { r: Pick<Rival, 'id' | 'hue'>; s?: number }) {
  const [sk, hc, hp, ex] = H[r.id] ?? H.eco, c = SK[sk]
  return <svg class="av" width={s} height={s} viewBox="0 0 50 50" aria-hidden="true" dangerouslySetInnerHTML={{ __html: `<rect width="50" height="50" fill="hsl(${r.hue} 42% 82%)"/><path d="M8 52c0-9 7-13 17-13s17 4 17 13z" fill="hsl(${r.hue} 38% 42%)"/><path d="M21 33h8v7c-2 3-6 3-8 0z" fill="${c}" style="filter:brightness(.9)"/><path d="M15 23c0-7 4-11 10-11s10 4 10 11c0 8-4 13-10 13s-10-5-10-13z" fill="${c}"/>${ex && r.id === 'bruno' ? ex : ''}<path d="${hp}" fill="${hc}"/><g fill="#2a2320"><circle cx="20.700" cy="25" r="1.250"/><circle cx="29.300" cy="25" r="1.250"/></g><path d="M22 30.500c2 1.500 4 1.500 6 0" fill="none" stroke="#7b3f32" stroke-width="1.300" stroke-linecap="round"/>${ex && r.id !== 'bruno' ? ex : ''}` }} />
}
