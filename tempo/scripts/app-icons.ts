/** Dibuja los iconos de la aplicación con el caballo propio. Uso: node --import tsx scripts/app-icons.ts */
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { pieceSvg } from '../src/ui/pieces';
const { chromium } = createRequire(import.meta.url)('playwright');

const inner = pieceSvg('bloque', 'n', false).replace(/^<svg[^>]*>|<\/svg>$/g, ''), vb = /viewBox="([^"]+)"/.exec(pieceSvg('bloque', 'n', false))![1];
const icon = (radius: number, scale: number) => { const s = 512 * scale, o = (512 - s) / 2; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${radius}" fill="#0b6570"/><svg x="${o}" y="${o - 6}" width="${s}" height="${s}" viewBox="${vb}" color="#fff">${inner}</svg></svg>`; };
writeFileSync('public/icono.svg', icon(116, 0.74));
const b = await chromium.launch(), p = await b.newPage();
for (const [f, n, r, s] of [['icono-180', 180, 0, 0.7], ['icono-192', 192, 116, 0.74], ['icono-512', 512, 116, 0.74], ['icono-mascara', 512, 0, 0.58]] as const) {
  await p.setViewportSize({ width: n, height: n });
  await p.setContent(`<style>body{margin:0}svg{display:block}body>svg{width:${n}px;height:${n}px}</style>${icon(r, s)}`);
  await p.screenshot({ path: `public/${f}.png`, omitBackground: true });
}
await b.close();
