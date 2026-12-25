// Juego de piezas propio «Tempo»: siluetas geométricas con la misma base. Se dibuja dos veces (contorno y relleno) para que las formas se fundan.
const base = '<path d="M14.6 37.2h18.8l2.4 4.3a1.3 1.3 0 0 1-1.1 2H13.3a1.3 1.3 0 0 1-1.1-2z"/>'
const SHAPE: Record<string, [string, string]> = {
  p: ['<circle cx="24" cy="17" r="6.3"/><path d="M18.2 23.4h11.6a1.4 1.4 0 0 1 0 2.8H18.2a1.4 1.4 0 0 1 0-2.8zM20.6 25.5h6.8c.3 5.200 2.200 8.900 5 12H15.6c2.800-3.100 4.700-6.800 5-12z"/>', ''],
  n: ['<path d="M34 37.500C35.700 25.800 34.600 14.600 25.800 10.800L25 6.200a.8.8 0 0 0-1.400-.4L20.300 9.900C16.300 11.400 13.700 14.800 12.200 19.200L8.700 24.700c-1 1.700-.6 3.700 1 4.800l1.900 1.300c1.400.9 3 .7 4.200-.4l2.300-2.200c2.100-.1 3.800-.700 5.200-1.900C22.800 30.300 15.800 31.800 14.600 37.500z"/>', '<circle cx="18.300" cy="17.700" r="1.500" class="d"/><path d="M27.300 14.300c3 2.900 4.300 7.300 4 12.400" class="l"/><path d="M12.300 26.600l.9-.9" class="l"/>'],
  b: ['<circle cx="24" cy="7.300" r="2.700"/><path d="M24 9.200c5.600 4.300 8.300 8.700 8.300 12.700 0 3.200-1.700 5.500-4.500 6.800h-7.600c-2.800-1.300-4.500-3.600-4.500-6.800 0-4 2.700-8.400 8.300-12.700z"/><path d="M18 28.100h12a1.400 1.400 0 0 1 0 2.800H18a1.400 1.400 0 0 1 0-2.800zM20.700 30.300h6.600c.4 3 1.900 5.200 4.500 7.200H16.200c2.600-2 4.100-4.200 4.500-7.200z"/>', '<path d="M27.600 15.300l-4.400 5.700" class="l"/>'],
  r: ['<path d="M13.200 9.200h4.700v3.700h3.800V9.200h4.600v3.700h3.800V9.200h4.700v7.300l-3.600 3.700H16.800l-3.600-3.700z"/><path d="M17.300 19h13.400l1.500 18.500H15.800z"/>', '<path d="M17.300 20.500h13.400" class="l"/>'],
  q: ['<circle cx="9.700" cy="14.200" r="2.500"/><circle cx="17" cy="9.900" r="2.500"/><circle cx="24" cy="8.200" r="2.500"/><circle cx="31" cy="9.900" r="2.500"/><circle cx="38.300" cy="14.200" r="2.500"/><path d="M9.700 14.600l6.600 8.200.7-12.600 5.300 11.400L24 8.600l1.700 13L31 10.200l.7 12.600 6.600-8.200-4.700 15.600H14.400z"/><path d="M14.200 29h19.600l-1.200 8.500H15.400z"/>', '<path d="M15.200 31.400h17.600" class="l"/>'],
  k: ['<path d="M22.500 3.300h3v3.100h3.100v3h-3.100v4h-3v-4h-3.100v-3h3.100z"/><path d="M24 12.300c1.800 0 3.200 1.300 3.700 3.100 5-2.300 11-.200 11 5.600 0 4.400-3 7.200-5.400 9.400H14.700c-2.400-2.200-5.400-5-5.400-9.400 0-5.800 6-7.900 11-5.600.5-1.800 1.900-3.100 3.700-3.100z"/><path d="M14.500 29h19l-1 8.500h-17z"/>', '<path d="M15.200 31.400h17.600M24 17.500v9" class="l"/>'],
}
export interface Palette { wf: string; ws: string; wl: string; bf: string; bs: string; bl: string }
export const PALETTES: Record<string, Palette> = {
  tempo: { wf: '#fffefb', ws: '#33403f', wl: '#33403f', bf: '#324241', bs: '#182221', bl: '#c9d6d2' },
  madera: { wf: '#f6dfb4', ws: '#6d431f', wl: '#8a5a2e', bf: '#7a4526', bs: '#38190a', bl: '#e9c08e' },
}
export function pieceSvg(k: string, black: boolean, pal: Palette): string {
  const [s, d] = SHAPE[k], f = black ? pal.bf : pal.wf, st = black ? pal.bs : pal.ws, l = black ? pal.bl : pal.wl
  const det = d.replace(/class="d"/g, `fill="${l}"`).replace(/class="l"/g, `fill="none" stroke="${l}" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"`)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><g fill="${st}" stroke="${st}" stroke-width="3" stroke-linejoin="round">${s}${base}</g><g fill="${f}">${s}${base}</g>${det}</svg>`
}
export type SetName = 'tempo' | 'madera' | 'clasico' | 'icono'
export const SETS: [SetName, string][] = [['tempo', 'Tempo'], ['madera', 'Madera'], ['clasico', 'Clásico'], ['icono', 'Trazo']]
export const uri = (svg: string) => `url("data:image/svg+xml,${svg.replace(/#/g, '%23').replace(/"/g, "'").replace(/</g, '%3C').replace(/>/g, '%3E')}")`

/** Imágenes de un juego: clave «wn», «bq»… Los juegos ajenos se cargan aparte. */
export async function pieceSet(name: SetName): Promise<Record<string, string>> {
  if (name === 'clasico' || name === 'icono') return (await import('./pieces-extra.ts')).extra(name)
  return builtin(name)
}
export function builtin(name: string): Record<string, string> {
  const o: Record<string, string> = {}
  for (const k of 'pnbrqk') { o['w' + k] = uri(pieceSvg(k, false, PALETTES[name])); o['b' + k] = uri(pieceSvg(k, true, PALETTES[name])) }
  return o
}
