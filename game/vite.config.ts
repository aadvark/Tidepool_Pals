import { defineConfig } from 'vite'
// Relative paths so the same build runs on a website, inside Android and inside Facebook.
export default defineConfig({ base: './', build: { target: 'es2020', assetsInlineLimit: 0 } })
