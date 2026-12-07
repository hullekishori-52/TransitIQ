import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon.svg'],
      manifest: {
        name: 'TransitIQ — Intelligent Public Transport Platform',
        short_name: 'TransitIQ',
        description: 'Real-Time Public Transport Tracking and Passenger Assistance Platform',
        theme_color: '#070c18',
        background_color: '#070c18',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        // Cache static application assets
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        // Exclude live APIs and GPS updates from service-worker cache
        navigateFallbackDenylist: [/^\/api/]
      }
    })
  ],
  server: {
    host: '0.0.0.0', // Listen on all network interfaces for Android mobile phone Wi-Fi testing
    port: 5173
  }
});
