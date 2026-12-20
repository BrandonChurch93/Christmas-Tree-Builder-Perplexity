#!/usr/bin/env node
// npm run build. Type check, then the static site into dist/.
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './lib/load-ts.mjs';

const bin = (name) => join(root, 'node_modules', '.bin', name);
const t0 = Date.now();
execFileSync(bin('tsc'), ['--noEmit', '-p', 'tsconfig.json'], { cwd: root, stdio: 'inherit' });
// The build names its commit to the page (VITE_CTB_COMMIT, read by the probe page, src/app/probe.ts): HEAD's short
// hash. Where git gives none the build goes on without it and the page says the commit was not told.
// The page's bundle carries a copy of the config without the kit's own keys and does not check it again
// (src/core/pageConfig.ts), so the whole file is checked here, with the approved pictures, before the copy is made.
execFileSync(process.execPath, [join(root, 'tools', 'check-config.mjs')], { cwd: root, stdio: 'inherit' });
const head = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, encoding: 'utf8' });
const commit = head.status === 0 ? head.stdout.trim() : '';
execFileSync(bin('vite'), ['build', '--logLevel', 'warn'], { cwd: root, stdio: 'inherit', env: { ...process.env, VITE_CTB_COMMIT: commit } });
// No line of the kit's own keys may reach a visitor: the build fails if one of these is in the page's code.
const whole = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
const kitLines = [whole.repo.url, whole.repo.author, whole.sharedRules.repo, whole.host.production, whole.quality.note, whole.sound.music, whole.intro.note, 'sound.elevenLabsCap'];
const assets = join(root, 'dist', 'assets');
for (const file of readdirSync(assets).filter((f) => f.endsWith('.js'))) {
  const text = readFileSync(join(assets, file), 'utf8');
  const found = kitLines.filter((line) => typeof line === 'string' && line.length > 0 && text.includes(line));
  if (found.length) throw new Error(`build: ${found.length} of the kit's own lines of the config, or its check, are in dist/assets/${file}; the page copy was not taken (vite.config.ts, src/core/config.ts)`);
}
console.log(`build: dist/ written in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
