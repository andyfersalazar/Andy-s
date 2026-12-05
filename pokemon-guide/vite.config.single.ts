import { defineConfig } from 'vite'
import preact from '@preact/preset-vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Un solo archivo HTML autocontenido (para abrir sin servidor).
export default defineConfig({
  plugins: [preact(), viteSingleFile()],
  base: './',
  css: { postcss: { plugins: [] } }, // aislado del proyecto padre
  build: { outDir: 'dist-single', target: 'es2020', cssCodeSplit: false, assetsInlineLimit: 1e8 },
})
