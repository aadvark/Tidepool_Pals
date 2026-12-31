import { defineConfig } from 'vite'
export default defineConfig({ root: 'landing', base: './', publicDir: false, build: { target: 'es2020', assetsInlineLimit: 0, assetsDir: 'site', outDir: '../dist-site', emptyOutDir: true } })
