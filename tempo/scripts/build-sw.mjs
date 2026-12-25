// Genera dist/sw.js con la lista exacta de archivos de esta versión.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const dist = 'dist', walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(dist).map(f => relative(dist, f).replaceAll('\\', '/')).filter(f => f !== 'sw.js').sort();
const engine = files.filter(f => f.startsWith('motor/')), core = files.filter(f => !f.startsWith('motor/'));
const hash = createHash('sha256'); for (const f of core) hash.update(f).update(readFileSync(join(dist, f)));
const eh = createHash('sha256'); for (const f of engine) eh.update(readFileSync(join(dist, f)));
const v = hash.digest('hex').slice(0, 10), ev = eh.digest('hex').slice(0, 10);
const tpl = readFileSync('scripts/sw.template.js', 'utf8');
writeFileSync(join(dist, 'sw.js'), tpl.replace('__APP__', JSON.stringify('tempo-' + v)).replace('__MOTOR__', JSON.stringify('tempo-motor-' + ev)).replace('__CORE__', JSON.stringify(['./', ...core.filter(f => f !== 'index.html')])).replace('__ENGINE__', JSON.stringify(engine)));
const size = l => Math.round(l.reduce((a, f) => a + statSync(join(dist, f)).size, 0) / 1024);
console.log(`sw.js ${v}: ${core.length} archivos (${size(core)} KB) + motor (${size(engine)} KB)`);
