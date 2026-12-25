// Icono de la app: el caballo del juego «Tempo» sobre el color de acento. Los PNG se pintan con Chromium (solo hace falta al cambiar el dibujo).
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { pieceSvg } from '../src/board/pieces.ts'
const n = pieceSvg('n', false, { wf: '#fffefb', ws: '#fffefb', wl: '#12655e', bf: '', bs: '', bl: '' }).replace(/^<svg[^>]*>|<\/svg>$/g, '')
const svg = (r: number) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" rx="${r}" fill="#12655e"/><g transform="translate(21 20) scale(1.13)">${n}</g></svg>`, P = new URL('../public/', import.meta.url)
writeFileSync(new URL('icon.svg', P), svg(22))
const { chromium } = createRequire('/opt/')('playwright'), b = await chromium.launch()
for (const s of [192, 512]) { const p = await b.newPage({ viewport: { width: s, height: s } }); await p.setContent(`<style>*{margin:0}svg{display:block;width:${s}px;height:${s}px}</style>${svg(0)}`); writeFileSync(new URL(`icon-${s}.png`, P), await p.screenshot()); await p.close() }
await b.close()
