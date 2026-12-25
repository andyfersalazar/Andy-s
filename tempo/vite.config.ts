import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

/** Deja Stockfish junto a la aplicación: el .js busca su .wasm en la misma carpeta. */
function motor(): Plugin {
  return { name: 'motor', buildStart() { mkdirSync('public/motor', { recursive: true }); for (const e of ['js', 'wasm']) { const f = `stockfish-19-lite-single.${e}`; if (!existsSync('public/motor/' + f)) copyFileSync('node_modules/stockfish/bin/' + f, 'public/motor/' + f); } } };
}
/** Mete el CSS en el HTML: la primera pintura no espera otra petición. */
function inlineCss(): Plugin {
  return {
    name: 'css-en-linea', enforce: 'post', apply: 'build',
    generateBundle(_, b) {
      const html = b['index.html'];
      if (!html || html.type !== 'asset') return;
      html.source = String(html.source).replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g, (_m, f) => { const c = b[f]; if (!c || c.type !== 'asset') return _m; delete b[f]; return `<style>${String(c.source).replace(/url\((?!data:)([^)]+)\)/g, (_u, p) => `url(assets/${String(p).replace(/^.*\//, '')})`)}</style>`; });
    },
  };
}
export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(JSON.parse(readFileSync('package.json', 'utf8')).version) },
  plugins: [motor(), inlineCss()],
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } } as never,
  worker: { format: 'es' },
  build: { target: 'es2022', cssCodeSplit: false, assetsInlineLimit: 0, modulePreload: { polyfill: false, resolveDependencies: (_f, d) => d.filter(x => !x.endsWith('.css')) }, chunkSizeWarningLimit: 900 },
  server: { port: 5173 },
});
