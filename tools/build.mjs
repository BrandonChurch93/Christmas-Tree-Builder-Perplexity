#!/usr/bin/env node
// npm run build. Type check, then the static site into dist/.
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { root } from './lib/load-ts.mjs';

const bin = (name) => join(root, 'node_modules', '.bin', name);
const t0 = Date.now();
execFileSync(bin('tsc'), ['--noEmit', '-p', 'tsconfig.json'], { cwd: root, stdio: 'inherit' });
execFileSync(bin('vite'), ['build', '--logLevel', 'warn'], { cwd: root, stdio: 'inherit' });
console.log(`build: dist/ written in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
