// Une y comprime el código en js/app.js, prepara los retos diarios y sella la caché. Ejecutar tras cada cambio.
// uso: node empaqueta.mjs [ruta a node_modules con esbuild]     --check: solo comprueba que está al día
import fs from 'node:fs'; import { createHash } from 'node:crypto'; import { createRequire } from 'node:module'
const R = new URL('../../public/ajedrez/', import.meta.url).pathname, A = process.argv.slice(2), check = A.includes('--check'), at = A.find(x => x[0] !== '-'), { build } = createRequire((at ? at + '/' : import.meta.dirname + '/') + 'x.js')('esbuild')
const out = await build({ entryPoints: [R + 'js/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', charset: 'utf8', write: false, legalComments: 'none' }), js = '// Código en js/*.js, unido con tools/ajedrez/empaqueta.mjs. chess.js: BSD-2. Iconos Tabler: MIT.\n' + out.outputFiles[0].text
const L = JSON.parse(fs.readFileSync(R + 'data/ejercicios.json')).filter(p => p.r > 750 && p.r < 1500 && p.s.length > 8), reto = JSON.stringify(L.slice(0, 365))
const F = { 'js/app.js': js, 'data/reto.json': reto }, h = createHash('sha256'); for (const f of ['index.html', 'app.css', 'onest.woff2', 'icono.svg', 'manifest.webmanifest', 'data/ejercicios.json', 'data/piezas/tempo.json']) h.update(fs.readFileSync(R + f)); h.update(js).update(reto)
F['sw.js'] = fs.readFileSync(R + 'sw.js', 'utf8').replace(/const C = '[^']*'/, `const C = 'tempo-${h.digest('hex').slice(0, 10)}'`)
let bad = 0; for (const f in F) { const old = fs.existsSync(R + f) ? fs.readFileSync(R + f, 'utf8') : ''; if (old !== F[f]) { bad++; if (!check) fs.writeFileSync(R + f, F[f]) } }
console.log(check ? (bad ? 'Falta empaquetar' : 'Al día') : `app.js ${(js.length / 1024).toFixed(0)} KB, ${L.length} retos posibles`); process.exitCode = check && bad ? 1 : 0
