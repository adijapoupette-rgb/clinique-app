/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// base './' : l'app marche aussi dans un sous-dossier (GitHub Pages).
export default defineConfig({
  base: './',
  plugins: [
    react(),
    // Tâche 0.4 : app installable (icône sur l'écran d'accueil) et utilisable sans internet.
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'MEDIGEST — Gestion médicale',
        short_name: 'MEDIGEST',
        description: 'Gestion de clinique : accueil, file d\'attente, consultations.',
        lang: 'fr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        background_color: '#f2f6fc',
        theme_color: '#1456b8',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Tous les fichiers de l'app sont gardés sur l'appareil après la première ouverture.
        globPatterns: ['**/*.{js,css,html,svg,png}'],
        navigateFallback: 'index.html',
        // Lecture des cartes : gros fichiers (~4 Mo), gardés sur l'appareil à la première utilisation
        // (ou quand l'accueil ouvre « Nouveau patient » avec internet), pas au premier chargement.
        globIgnores: ['ocr/**'],
        runtimeCaching: [
          {
            urlPattern: /\/ocr\//,
            handler: 'CacheFirst',
            options: { cacheName: 'lecture-cartes', expiration: { maxEntries: 10 } },
          },
        ],
      },
    }),
  ],
  // PouchDB attend « global » (Node) : dans le navigateur, c'est « globalThis ».
  define: { global: 'globalThis' },
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test-setup.ts'],
  },
})
