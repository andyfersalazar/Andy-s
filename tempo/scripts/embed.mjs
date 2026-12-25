/**
 * Prepara dist-visor/: la misma aplicación para abrirla dentro de un visor (página incrustada),
 * sin service worker ni instalación. Uso: node scripts/embed.mjs (después de npm run build)
 */
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const OUT = 'dist-visor';
rmSync(OUT, { recursive: true, force: true });
cpSync('dist', OUT, { recursive: true });
for (const f of ['sw.js', 'manifest.webmanifest', 'icono-180.png', 'icono-192.png', 'icono-512.png', 'icono-mascara.png']) rmSync(`${OUT}/${f}`, { force: true });
let h = readFileSync(`${OUT}/index.html`, 'utf8');
h = h.replace(/\s*<link rel="(manifest|apple-touch-icon)"[^>]*>/g, '').replace('</title>', `</title>\n<meta name="tempo-sin-sw" content="1">`);
writeFileSync(`${OUT}/index.html`, h);
console.log('listo', OUT);
