import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: '/index.html',
        runtimeCaching: [
          { urlPattern: /\/firebase-config\.json$/, handler: 'NetworkFirst', options: { cacheName: 'cfg', networkTimeoutSeconds: 3 } },
        ],
      },
      manifest: {
        name: 'Apuntes de Matemática y Física',
        short_name: 'Apuntes',
        description: 'Apuntes de Matemática y Física para preparar y dar clases',
        lang: 'es', start_url: '/', display: 'standalone', orientation: 'any',
        background_color: '#ffffff', theme_color: '#2f6fed',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
  ],
  build: { chunkSizeWarningLimit: 2500 },
})
