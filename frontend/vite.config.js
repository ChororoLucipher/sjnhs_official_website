import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The frontend has no secrets, so Vite never looks for environment files.
  envDir: false,
  server: {
    proxy: { '/api': 'http://localhost:5000' },
  },
})
