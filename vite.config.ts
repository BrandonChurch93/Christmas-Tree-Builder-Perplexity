import { defineConfig } from 'vitest/config';

// Static site with relative paths, no server code and no outside calls (kit/05-ARCHITECTURE.md, Hosting).
export default defineConfig({
  base: './',
  publicDir: 'public',
  build: {
    outDir: 'dist',
    target: 'es2022',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1500,
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
