import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      manifest: false,
      workbox: {
        globPatterns: ['**/*.{js,mjs,css,html,svg,png,woff2,wav,webmanifest}'],
        globIgnores: ['**/scores/**', '**/pdfjs-wasm/**'],
        navigateFallback: 'index.html',
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /\/scores\//,
            handler: 'CacheFirst',
            options: { cacheName: 'scores', expiration: { maxEntries: 200 } },
          },
          {
            urlPattern: /\/pdfjs-wasm\//,
            handler: 'CacheFirst',
            options: { cacheName: 'pdfjs-wasm', expiration: { maxEntries: 20 } },
          },
          {
            urlPattern: ({ sameOrigin }) => !sameOrigin,
            handler: 'NetworkOnly',
          },
        ],
      },
    }),
  ],
})
