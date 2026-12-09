import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs', 'iife'],
  dts: true,
  sourcemap: true,
  clean: true,
  minify: false,
  outDir: 'dist',
  // IIFE build for CDN: dist/visual-weaver.umd.js (actually IIFE, works as UMD global)
  // tsup names iife output as index.iife.js — we rename via banner trick in post-build
  esbuildOptions(options) {
    options.target = 'es2020'
  }
})
