import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const root = path.dirname(fileURLToPath(import.meta.url));
const src = (pkg: string) => path.join(root, 'packages', pkg, 'src', 'index.ts');

export default defineConfig({
  resolve: {
    alias: {
      '@presentation-king/schema': src('schema'),
      '@presentation-king/design-sets': src('design-sets'),
      '@presentation-king/renderer': src('renderer'),
      '@presentation-king/server': src('server'),
    },
  },
  test: {
    include: ['packages/*/test/**/*.test.ts', 'agent/test/**/*.test.ts'],
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
