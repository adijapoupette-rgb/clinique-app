/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' : l'app marche aussi dans un sous-dossier (GitHub Pages, tâche 0.3).
export default defineConfig({
  base: './',
  plugins: [react()],
  // PouchDB attend « global » (Node) : dans le navigateur, c'est « globalThis ».
  define: { global: 'globalThis' },
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test-setup.ts'],
  },
})
