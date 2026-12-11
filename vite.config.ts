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
    // Several builders share one small machine, so a heavy test may wait for a processor.
    // The default of 5 seconds failed one under that load; the tests themselves are unchanged.
    testTimeout: 30000,
    hookTimeout: 30000,
  },
});
