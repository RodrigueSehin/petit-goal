import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 120000, chunkSizeWarningLimit: 2500 }
})
