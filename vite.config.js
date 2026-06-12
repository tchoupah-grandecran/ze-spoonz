import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // On pointe vers le manifest.json existant plutôt que de le dupliquer
      manifest: {
        name: 'Ze Spoonz',
        short_name: 'Ze Spoonz',
        description: 'Le guide secret des restos de la bande',
        start_url: '/',
        display: 'standalone',
        background_color: '#FAF9F5',
        theme_color: '#FAF9F5',
        icons: [
          {
            src: '/logo192.png',
            sizes: 'any',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },
      // Injecte automatiquement toutes les balises <meta> iOS manquantes
      // dans le <head>, y compris apple-mobile-web-app-status-bar-style
      // avec la bonne combinaison pour le mode bord-à-bord
      injectRegister: 'auto',
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg}']
      },
      devOptions: {
        enabled: true
      }
    })
  ],
})