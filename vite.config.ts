import { defineConfig } from 'vite'
import {readdirSync,statSync} from 'node:fs'
const models=new URL('./public/models/',import.meta.url)
const sizes=Object.fromEntries(readdirSync(models).filter(f=>f.endsWith('.glb')).map(f=>[f,statSync(new URL(f,models)).size]))
export default defineConfig({
  define: {__GLB_BYTES__:JSON.stringify(sizes)},
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 120000, chunkSizeWarningLimit: 2500 }
})
