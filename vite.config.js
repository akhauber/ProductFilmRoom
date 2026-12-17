import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages serves the site from /ProductFilmRoom/. The deploy workflow
  // passes the right path in, so a custom domain works without changes here.
  base: process.env.BASE_PATH || '/',
  plugins: [react()],
})
