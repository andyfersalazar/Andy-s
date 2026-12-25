import { defineConfig, type Plugin } from 'vite'
// La hoja de estilos va dentro del HTML: la primera pantalla se pinta con una sola descarga.
const inlineCss = (): Plugin => ({
  name: 'inline-css', enforce: 'post', apply: 'build',
  generateBundle(_, b) {
    const html = b['index.html']; if (!html || html.type !== 'asset') return
    let h = String(html.source)
    for (const k in b) { const f = b[k]; if (f.type === 'asset' && k.endsWith('.css')) { const re = new RegExp(`\\s*<link rel="stylesheet"[^>]*${k.split('/').pop()!.replace(/[.]/g, '\\.')}">`); if (re.test(h)) { h = h.replace(re, '').replace('</head>', () => `<style>${f.source}</style>\n</head>`); delete b[k] } } }
    html.source = h
  },
})
export default defineConfig({
  base: './', plugins: [inlineCss()],
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  build: { target: 'es2022', modulePreload: { polyfill: false }, assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
  worker: { format: 'es' },
})
