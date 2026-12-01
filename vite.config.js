import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// BASE_PATH diisi otomatis oleh GitHub Actions ("/kgen/") saat deploy ke GitHub Pages.
// Untuk development lokal atau hosting di domain sendiri, base tetap "/".
export default defineConfig({
  plugins: [react()],
  base: process.env.BASE_PATH || '/',
})
