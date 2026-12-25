// Genera los iconos usados (Tabler Icons, MIT) y la tipografía recortada (Onest, OFL).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import subsetFont from 'subset-font'
const root = new URL('..', import.meta.url), nodes = (k: string) => JSON.parse(readFileSync(new URL(`node_modules/@tabler/icons/tabler-nodes-${k}.json`, root), 'utf8'))
const O = nodes('outline'), F = nodes('filled')
const use = 'sun chess barbell chart-line settings player-play search chevron-left chevron-right chevron-down arrow-back-up flag bulb eye refresh flame shield-check trophy clock users message share copy check x plus trash bookmark book school crown route lock star pencil arrow-right adjustments download upload info-circle bolt arrows-exchange rotate-2 dots player-skip-back player-track-next puzzle alert-triangle question-mark stairs-up target history chess-king chess-queen chess-rook chess-bishop chess-knight heart-handshake door-exit volume microphone calendar-week arrows-move eraser'.split(' ')
const inner = (n: [string, Record<string, string>][]) => n.map(([t, a]) => `<${t} ${Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('')
const out: Record<string, string> = {}
for (const k of use) { if (!O[k]) throw new Error('Falta el icono ' + k); out[k] = inner(O[k]) }
for (const k of ['sun', 'flame', 'star', 'chess', 'chess-king', 'chess-queen', 'chess-rook', 'chess-bishop', 'chess-knight', 'bookmark', 'trophy']) if (F[k]) out[k + '-f'] = inner(F[k])
writeFileSync(new URL('src/ui/icons.ts', root), `// Generado por tools/build-assets.ts. Tabler Icons © Paweł Kuna, licencia MIT.\nexport const ICONS: Record<string, string> = ${JSON.stringify(out, null, 0)}\n`)
mkdirSync(new URL('public/fonts/', root), { recursive: true })
let chars = ''; for (let i = 32; i < 127; i++) chars += String.fromCharCode(i)
chars += '¡¿áéíóúüñÁÉÍÓÚÜÑçàèòïâêôäößåøæœ«»“”‘’·–—…×÷±½¼¾°ªº€−→←↑↓′″©®™\u00a0'
const f = await subsetFont(readFileSync(new URL('node_modules/@fontsource-variable/onest/files/onest-latin-wght-normal.woff2', root)), chars, { targetFormat: 'woff2', variationAxes: { wght: { min: 400, max: 750 } } })
writeFileSync(new URL('public/fonts/onest.woff2', root), f)
console.log(Object.keys(out).length, 'iconos,', f.length, 'bytes de tipografía')
