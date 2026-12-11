import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // NF-002 : installable et hors ligne ; F-005 : nouvelle version appliquée par l'app, sur
    // l'accueil seulement (`prompt` : jamais d'activation inconditionnelle en pleine partie).
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icone-espion.svg', 'apple-touch-icon-espion.png'],
      manifest: {
        name: 'Undercover',
        short_name: 'Undercover',
        description: 'Le jeu Undercover sur un seul téléphone passé de main en main.',
        lang: 'fr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f5f5f7',
        theme_color: '#0071e3',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // App shell, banque de mots (chunk à la demande), icônes, polices (F-026) : tout hors ligne.
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest,woff2}'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
    // A11Y-013, F-026 : les feuilles de style sont lues telles quelles (`?raw`) par des tests.
    css: { include: [/styles\/(app|tokens)\.css\?raw$/] },
    coverage: {
      provider: 'v8',
      // Tous les fichiers de src sont mesurés, même sans test (équivalent de coverage.all).
      include: ['src/**/*.{ts,tsx}'],
      // src/main.tsx : point de câblage, justifié dans docs/gates/exclusions-couverture.md.
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/vite-env.d.ts', 'src/main.tsx'],
      reportsDirectory: 'coverage',
    },
  },
})
