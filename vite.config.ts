import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'אַרְנַב הַקְּרִיאָה',
        short_name: 'אַרְנַב הַקְּרִיאָה',
        description: 'משחק טמגוצ׳י קריאה מנוקד לגיל 6',
        theme_color: '#f6efe6',
        background_color: '#f6efe6',
        display: 'standalone',
        dir: 'rtl',
        lang: 'he',
        icons: [
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        mode: 'development',
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
  },
});
