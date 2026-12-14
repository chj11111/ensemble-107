import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readdirSync } from 'node:fs'
import path from 'node:path'
const art = readdirSync('public/assets', { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.png'))
  .map((file) => file.split(path.sep).join('/'))
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { target: 'es2020' },
  define: { __LOCAL_ART__: JSON.stringify(art) },
})
