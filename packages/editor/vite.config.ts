import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

const src = (pkg: string) =>
  fileURLToPath(new URL(`../${pkg}/src/index.ts`, import.meta.url));

const deckServerPort = process.env.PK_SERVER_PORT ?? '5177';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@presentation-king/schema': src('schema'),
      '@presentation-king/design-sets': src('design-sets'),
      '@presentation-king/renderer': src('renderer'),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': `http://127.0.0.1:${deckServerPort}`,
      '/assets-deck': `http://127.0.0.1:${deckServerPort}`,
      '/ws': {
        target: `ws://127.0.0.1:${deckServerPort}`,
        ws: true,
      },
    },
  },
});
