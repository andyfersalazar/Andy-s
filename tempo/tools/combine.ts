// Reúne los registros de tools/match.ts en docs/torneo.json. Uso: node tools/combine.ts registro.log…
import { readFileSync, writeFileSync } from 'node:fs'
import { RIVALS } from '../src/content/rivals.ts'
const o: Record<string, { w: number; d: number; l: number; near: number; any: number; mv: number }> = {}
for (const f of process.argv.slice(2)) {
  const t = readFileSync(f, 'utf8').trim().split('\n').at(-1)!; if (!t.startsWith('{')) continue
  const j = JSON.parse(t), k = `${j.a}>${j.b}`, c = o[k] ??= { w: 0, d: 0, l: 0, near: 0, any: 0, mv: 0 }, r = String(j.regala[j.b]).match(/([\d.]+)% a la vista, ([\d.]+)% total \((\d+)\)/)!
  c.w += j.w; c.d += j.d; c.l += j.l; c.near += +r[1] / 100 * +r[3]; c.any += +r[2] / 100 * +r[3]; c.mv += +r[3]
}
const out = RIVALS.slice(1).map((r, i) => { const b = RIVALS[i], c = o[`${r.id}>${b.id}`]; if (!c) return { pareja: `${r.name} – ${b.name}`, partidas: 0 }; const n = c.w + c.d + c.l; return { pareja: `${r.name} – ${b.name}`, partidas: n, gana: c.w, tablas: c.d, pierde: c.l, puntos: +((c.w + c.d / 2) / n * 100).toFixed(0) } })
const nl = o['lola>nilo'], res = { parejas: out, nilo: nl && { jugadas: nl.mv, regalaALaVista: +(nl.near / nl.mv * 100).toFixed(2), regalaContandoLejanas: +(nl.any / nl.mv * 100).toFixed(2) } }
writeFileSync(new URL('../docs/torneo.json', import.meta.url), JSON.stringify(res, null, 1)); console.table(out); console.log(res.nilo)
