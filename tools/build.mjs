#!/usr/bin/env node
// npm run build. Type check, then the static site into dist/.
import { execFileSync, spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { root } from './lib/load-ts.mjs';

const bin = (name) => join(root, 'node_modules', '.bin', name);
const t0 = Date.now();
execFileSync(bin('tsc'), ['--noEmit', '-p', 'tsconfig.json'], { cwd: root, stdio: 'inherit' });
// The build names its commit to the page (VITE_CTB_COMMIT, read by the probe page, src/app/probe.ts): HEAD's short
// hash. Where git gives none the build goes on without it and the page says the commit was not told.
const head = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, encoding: 'utf8' });
const commit = head.status === 0 ? head.stdout.trim() : '';
execFileSync(bin('vite'), ['build', '--logLevel', 'warn'], { cwd: root, stdio: 'inherit', env: { ...process.env, VITE_CTB_COMMIT: commit } });
console.log(`build: dist/ written in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
