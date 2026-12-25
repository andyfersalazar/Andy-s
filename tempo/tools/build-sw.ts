// Escribe dist/sw.js con la lista de archivos y una versión que depende de su contenido.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const D = new URL('../dist/', import.meta.url).pathname, out: string[] = []
const walk = (d: string) => { for (const f of readdirSync(D + d)) { const p = d + f; statSync(D + p).isDirectory() ? walk(p + '/') : out.push(p) } }
walk(''); const files = out.filter(f => f !== 'sw.js' && !f.endsWith('.map') && !f.endsWith('package.json')).sort(), h = createHash('sha256')
for (const f of files) h.update(f).update(readFileSync(D + f))
const big = files.filter(f => /^(engines|nets|data)\//.test(f)), core = files.filter(f => !big.includes(f) && !/licenses|icon-512/.test(f)), rest = files.filter(f => !big.includes(f) && !core.includes(f))
const js = readFileSync(new URL('sw.js', import.meta.url), 'utf8').replace('__V__', 'tempo-' + h.digest('hex').slice(0, 10)).replace('__CORE__', JSON.stringify(['./', ...core.filter(f => f !== 'index.html')])).replace('__REST__', JSON.stringify(rest)).replace('__BIG__', JSON.stringify(big))
writeFileSync(D + 'sw.js', js)
const kb = (l: string[]) => Math.round(l.reduce((a, f) => a + statSync(D + f).size, 0) / 1024)
console.log(`sw.js: ${core.length} archivos básicos (${kb(core)} KB) y ${big.length + rest.length} aparte (${kb(big) + kb(rest)} KB)`)
