// Servidor estático mínimo para dist/, con gzip y caché como en GitHub Pages. Uso: node tools/serve.ts [puerto]
import { createServer, type Server } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { normalize } from 'node:path'
const T: Record<string, string> = { html: 'text/html; charset=utf-8', js: 'text/javascript', json: 'application/json', wasm: 'application/wasm', woff2: 'font/woff2', svg: 'image/svg+xml', png: 'image/png', webmanifest: 'application/manifest+json', bin: 'application/octet-stream' }
export function serve(port = 0, dir = new URL('../dist/', import.meta.url).pathname): Promise<{ url: string; server: Server }> {
  const z = new Map<string, Buffer>()
  const server = createServer((q, r) => {
    let p = normalize(decodeURIComponent((q.url ?? '/').split('?')[0])).replace(/^(\.\.[/\\])+/, ''); if (p.endsWith('/')) p += 'index.html'
    const f = dir + p; if (!f.startsWith(dir) || !existsSync(f) || !statSync(f).isFile()) { r.writeHead(404).end('No está'); return }
    const e = p.split('.').pop()!, gz = /html|js|json|svg|webmanifest|wasm|bin/.test(e) && /gzip/.test(String(q.headers['accept-encoding']))
    let b: Buffer = readFileSync(f); if (gz) { const k = f + statSync(f).mtimeMs; b = z.get(k) ?? gzipSync(b); z.set(k, b) }
    r.writeHead(200, { 'content-type': T[e] ?? 'application/octet-stream', 'cache-control': 'max-age=600', ...(gz ? { 'content-encoding': 'gzip' } : {}), 'content-length': b.length }).end(b)
  })
  return new Promise(ok => server.listen(port, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${(server.address() as { port: number }).port}/`, server })))
}
if (process.argv[1]?.endsWith('serve.ts')) console.log('Tempo en', (await serve(Number(process.argv[2]) || 4173)).url)
