import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'logo-store.png',
        'logo-admin.png',
        'about-couple.jpg',
        'about-staff.jpg',
        'hero-sofa.mp4',
      ],
      manifest: {
        name: 'Beds & Sofas Spain',
        short_name: 'Beds & Sofas',
        description: 'Premium beds, mattresses and sofas — La Zenia, Alicante',
        theme_color: '#5C4033',
        background_color: '#F7F3EE',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/logo-store.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/logo-store.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/logo-store.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,jpg,svg,webp,mp4}'],
      },
    }),
  ],
  server: { port: 3000 },
})
