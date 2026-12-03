import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Hasil build = satu file dist/index.html yang bisa dibuka langsung (klik dua kali), tanpa server.
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  base: './',
})
