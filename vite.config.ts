import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

/** GitHub Pages serves the app from /<repository name>/. The publishing workflow fills in the name. Set BASE_PATH=/ for a custom domain. */
const base = process.env.BASE_PATH ?? '/usaaio-pocket/'

export default defineConfig({
  base,
  define: { __BUILD__: JSON.stringify(process.env.GITHUB_SHA?.slice(0, 7) ?? 'local') },
  build: { target: 'es2020', chunkSizeWarningLimit: 1500 },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], navigateFallback: 'index.html', cleanupOutdatedCaches: true, maximumFileSizeToCacheInBytes: 5e6 },
      manifest: {
        id: base, name: 'USAAIO Pocket', short_name: 'AIO Pocket',
        description: 'Short practice for USAAIO Round 1: math, AI and Python.',
        start_url: base, scope: base, display: 'standalone', orientation: 'portrait',
        background_color: '#f6f7f9', theme_color: '#2456c4',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    projects: [
      { extends: true, test: { name: 'unit', include: ['tests/unit/**/*.test.{ts,tsx}'], environment: 'node' } },
      { extends: true, test: { name: 'supabase', include: ['tests/supabase/**/*.test.ts'], environment: 'node', testTimeout: 30000, fileParallelism: false } },
    ],
  },
})
