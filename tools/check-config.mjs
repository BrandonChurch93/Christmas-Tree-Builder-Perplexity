#!/usr/bin/env node
// npm run check:config. The same validator the app runs at startup, plus the checks that need the disk.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { withModules, root } from './lib/load-ts.mjs';

const problems = await withModules(async (load) => {
  const { validateConfig } = await load('/src/core/config.ts');
  const cfg = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
  const out = validateConfig(cfg, { approvedExists: (file) => existsSync(join(root, file)) });
  for (const key of ['shotsFile', 'cuesFile']) {
    if (!existsSync(join(root, cfg.film[key]))) out.push(`film.${key} points at ${cfg.film[key]}, which does not exist`);
  }
  // The two typefaces the config names are faces the app serves (public/fonts/fonts.css).
  const served = readFileSync(join(root, 'public', 'fonts', 'fonts.css'), 'utf8');
  for (const [use, name] of Object.entries(cfg.typefaces ?? {})) {
    if (!served.includes(`font-family:'${name}'`)) out.push(`typefaces.${use} names ${name}, which public/fonts/fonts.css does not serve`);
  }
  return out;
});
if (problems.length) {
  console.error(`check:config FAILED, ${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log('check:config: the config is sound (keys, references, catalogue, themes, typefaces, film grid, approved pictures)');
