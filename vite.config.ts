import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import { validateConfig } from './src/core/config';
import { pageCopy } from './src/core/pageConfig';

/**
 * The page is sent a copy of config/showcase.json without the kit's own keys (src/core/pageConfig.ts). It stands
 * before the json reader, so the page's bundle never holds the whole file. The whole file is checked here first,
 * as the page checked it itself before: a file that is not sound stops the build, and the page while it is worked
 * on. The kit's tools, which load the source in Node (tools/lib/load-ts.mjs), and the test runner are left the
 * whole file and check it themselves (loadConfig).
 */
function pageConfig(): Plugin {
  return {
    name: 'ctb-page-config',
    enforce: 'pre',
    transform(code, id, options) {
      if (options?.ssr) return null;
      if (!id.split('?')[0].replace(/\\/g, '/').endsWith('/config/showcase.json')) return null;
      const whole = JSON.parse(code) as object;
      const problems = validateConfig(whole);
      if (problems.length) this.error(`config/showcase.json is not sound:\n- ${problems.join('\n- ')}`);
      return { code: JSON.stringify(pageCopy(whole)), map: null };
    },
  };
}

// Static site with relative paths, no server code and no outside calls (kit/05-ARCHITECTURE.md, Hosting).
export default defineConfig(({ mode }) => ({
  base: './',
  publicDir: 'public',
  plugins: mode === 'test' ? [] : [pageConfig()],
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
}));
