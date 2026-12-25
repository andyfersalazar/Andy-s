// Capturas para revisar a ojo. Uso: node tools/shots.ts carpeta "ruta,ruta" "360x640,390x844,1280x800" "claro,oscuro" [escala]
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { serve } from './serve.ts'
import { seed } from './seed.ts'
const { chromium } = createRequire('/opt/')('playwright'), [dir, routes, sizes = '360x640', themes = 'claro', scale = '1'] = process.argv.slice(2), { url, server } = await serve(), b = await chromium.launch()
mkdirSync(dir, { recursive: true }); let errs = 0
await Promise.all(sizes.split(',').flatMap(z => themes.split(',').map(async t => {
  const [width, height] = z.split('x').map(Number), c = await b.newContext({ viewport: { width, height }, deviceScaleFactor: +scale, hasTouch: width < 800, isMobile: width < 800, serviceWorkers: 'block' })
  const p = await c.newPage(); p.on('console', (m: any) => { if (['error', 'warning'].includes(m.type())) { errs++; console.log(z, t, m.type(), m.text().slice(0, 300)) } }); p.on('pageerror', (e: Error) => { errs++; console.log(z, t, 'EXC', e.message.slice(0, 300)) })
  await p.addInitScript(seed, { theme: t })
  for (const r of routes.split(',')) {
    const [h, act] = r.split('|'); await p.goto(url + '#' + h); await p.reload(); await p.waitForSelector('[data-ready]'); await p.waitForTimeout(900)
    for (const s of (act ?? '').split('>').filter(Boolean)) { if (/^\d+$/.test(s)) await p.waitForTimeout(+s); else await p.click(s, { timeout: 4000 }).catch((e: Error) => console.log('CLIC', s, e.message.split('\n')[0])) }
    await p.waitForTimeout(500); await p.screenshot({ path: `${dir}/${h.replace(/[^a-z0-9]/gi, '_')}${act ? '_' + act.replace(/[^a-z0-9]/gi, '').slice(0, 14) : ''}-${width}-${t}.png` })
    const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) console.log(z, h, 'desborda', o)
  }
})))
await b.close(); server.close(); console.log('errores:', errs)
