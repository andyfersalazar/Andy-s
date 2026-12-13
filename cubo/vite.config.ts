import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig(({ mode }) => {
  const single = mode === 'single'
  return {
    plugins: [react(), ...(single ? [viteSingleFile()] : [])],
    base: single ? './' : '/Andy-s/cubo/',
    define: { __SINGLE__: JSON.stringify(single) },
    build: single
      ? { outDir: 'dist-single', assetsInlineLimit: 100000000, cssCodeSplit: false }
      : { outDir: 'dist', target: 'es2020' },
  }
})
