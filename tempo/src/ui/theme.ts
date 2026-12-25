/** Temas, acentos, tableros y juegos de piezas. */
import { effect } from '@preact/signals';
import { state } from '../store/state';
import { pieceSvg, type PieceSet } from './pieces';

/** Cada acento: [claro, oscuro]. Todos cumplen AA sobre su fondo y con su texto encima. */
export const ACCENTS: Record<string, { name: string; c: [string, string] }> = {
  petroleo: { name: 'Petróleo', c: ['#0b6570', '#6cc8d1'] },
  tinta: { name: 'Tinta', c: ['#3247b0', '#9fb0ff'] },
  ciruela: { name: 'Ciruela', c: ['#86306f', '#ec9fd3'] },
  bosque: { name: 'Bosque', c: ['#2f6135', '#93cf98'] },
  grafito: { name: 'Grafito', c: ['#2b323c', '#d5dbe3'] },
};
export const BOARDS: Record<string, { name: string; l: string; d: string }> = {
  pizarra: { name: 'Pizarra', l: '#e9eef1', d: '#8ea4b3' },
  arce: { name: 'Arce', l: '#f1e2c8', d: '#bd8f64' },
  salvia: { name: 'Salvia', l: '#edf0e4', d: '#8aa384' },
  lavanda: { name: 'Lavanda', l: '#efecf5', d: '#a097c2' },
  noche: { name: 'Noche', l: '#a9b4c2', d: '#5f6f84' },
};
export const SETS: Record<PieceSet, string> = { tempo: 'Tempo', linea: 'Línea', bloque: 'Bloque', clasico: 'Clásico' };

let sheet: HTMLStyleElement | null = null, current = '';
async function paintPieces(set: PieceSet): Promise<void> {
  if (current === set) return;
  current = set;
  const art: Record<string, string> = {};
  if (set === 'clasico') { const m = await import('../data/clasico'); if (current !== set) return; Object.assign(art, m.CLASICO); }
  else for (const c of 'wb') for (const t of 'pnbrqk') art[c + t] = 'data:image/svg+xml,' + encodeURIComponent(pieceSvg(set, t, c === 'b'));
  sheet ??= document.head.appendChild(document.createElement('style'));
  sheet.textContent = Object.entries(art).map(([k, v]) => `.pc-${k}{background-image:url("${v}")}`).join('');
}

const dark = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
export const isDark = (): boolean => { const t = state.value.settings.theme; return t === 'oscuro' || (t === 'auto' && !!dark?.matches); };
export function applyTheme(): void {
  const s = state.value.settings, r = document.documentElement, d = isDark();
  r.dataset.theme = d ? 'dark' : 'light';
  r.style.setProperty('--accent', (ACCENTS[s.accent] ?? ACCENTS.petroleo).c[d ? 1 : 0]);
  const b = BOARDS[s.board] ?? BOARDS.pizarra;
  r.style.setProperty('--sq-l', b.l); r.style.setProperty('--sq-d', b.d);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', d ? '#12161b' : '#ffffff');
  void paintPieces(s.pieces);
}
export function startTheme(): void { effect(applyTheme); dark?.addEventListener('change', applyTheme); }
export const reduced = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
