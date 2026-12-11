#!/usr/bin/env node
// npm run hostcheck. The built site against the host limits in the config.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { root } from './lib/load-ts.mjs';

const cfg = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
const dist = join(root, 'dist');
if (!existsSync(join(dist, 'index.html'))) { console.error('hostcheck: dist/index.html is missing. Run npm run build.'); process.exit(1); }
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(dist).map((p) => ({ path: relative(dist, p), size: statSync(p).size }));
const mb = (b) => b / 1048576;
const total = files.reduce((s, f) => s + f.size, 0);
const largest = files.reduce((a, b) => (b.size > a.size ? b : a));
const html = readFileSync(join(dist, 'index.html'), 'utf8');
// First load: the page and everything it names directly. Lazy parts are fetched on first use.
const named = new Set(['index.html']);
for (const m of html.matchAll(/(?:src|href)="\.?\/?([^"#?]+)"/g)) if (files.some((f) => f.path === m[1])) named.add(m[1]);
const first = files.filter((f) => named.has(f.path)).reduce((s, f) => s + f.size, 0);
const outside = [...html.matchAll(/(?:src|href)="(https?:)?\/\/[^"]+"/g)].map((m) => m[0]);
const absolute = [...html.matchAll(/(?:src|href)="\/[^/"][^"]*"/g)].map((m) => m[0]);
const lines = [
  [`total ${mb(total).toFixed(2)} MB, limit ${cfg.host.maxShippedMb} MB`, mb(total) <= cfg.host.maxShippedMb],
  [`largest file ${largest.path} at ${mb(largest.size).toFixed(2)} MB, limit ${cfg.host.maxFileMb} MB`, mb(largest.size) <= cfg.host.maxFileMb],
  [`first load ${mb(first).toFixed(2)} MB, limit ${cfg.host.firstLoadMaxMb} MB`, mb(first) <= cfg.host.firstLoadMaxMb],
  [`no outside calls in index.html (${outside.length} found)`, outside.length === 0],
  [`relative paths only in index.html (${absolute.length} absolute found)`, absolute.length === 0],
];
let ok = true;
for (const [what, pass] of lines) { console.log(`${pass ? 'PASS' : 'FAIL'}  ${what}`); ok &&= pass; }
console.log(`hostcheck: ${files.length} files, ${ok ? 'green' : 'RED'}`);
process.exit(ok ? 0 : 1);
