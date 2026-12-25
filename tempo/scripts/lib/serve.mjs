// Servidor estático mínimo con gzip, para pruebas y mediciones sobre dist/.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8' };
const zip = new Map();
export async function serve(dir = 'dist', port = 0) {
  const ctl = { conexion: 0 }; // milisegundos que se añaden al documento para imitar DNS + TCP + TLS
  const s = createServer(async (q, r) => {
    let p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    if (p.endsWith('/')) { p += 'index.html'; if (ctl.conexion) await new Promise(ok => setTimeout(ok, ctl.conexion)); }
    try {
      const f = join(dir, p), ext = extname(f), body = await readFile(f), text = !['.png', '.woff2'].includes(ext);
      const h = { 'content-type': MIME[ext] ?? 'application/octet-stream', 'cache-control': p.includes('/assets/') ? 'max-age=31536000,immutable' : 'no-cache' };
      if (text && /gzip/.test(q.headers['accept-encoding'] ?? '')) { if (!zip.has(f)) zip.set(f, gzipSync(body)); r.writeHead(200, { ...h, 'content-encoding': 'gzip' }); r.end(zip.get(f)); } else { r.writeHead(200, h); r.end(body); }
    } catch { r.writeHead(404); r.end('no encontrado'); }
  });
  await new Promise(ok => s.listen(port, '127.0.0.1', ok));
  return { ctl, url: `http://localhost:${s.address().port}/`, close: () => { s.closeAllConnections?.(); s.close(); } };
}
