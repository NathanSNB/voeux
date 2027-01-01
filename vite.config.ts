import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages sert 404.html pour les liens directs comme /<uuid>.
// On copie donc index.html en 404.html pour que l'application se charge.
function pagesFallback() {
  return {
    name: 'pages-fallback',
    apply: 'build',
    closeBundle() {
      const dist = resolve('dist')
      copyFileSync(resolve(dist, 'index.html'), resolve(dist, '404.html'))
    },
  }
}

export default defineConfig({
  // Le site est servi à la racine du domaine personnalisé voeux.mathysie.eu.
  base: '/',
  plugins: [react(), pagesFallback()],
})
