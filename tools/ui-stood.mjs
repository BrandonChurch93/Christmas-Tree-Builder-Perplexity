#!/usr/bin/env node
// The preloader as it stands in index.html from the first paint, before the script is in. This writes it between the
// two marks <!--stood--> and <!--/stood--> from src/ui/loader.ts (stoodHtml), so the page and the script hold one
// preloader in one wording. tests/ui-stood.test.ts ends red when index.html is not what this would write.
//   node tools/ui-stood.mjs           writes index.html
//   node tools/ui-stood.mjs --check   writes nothing; ends red when index.html would change
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, withModules } from './lib/load-ts.mjs';

const file = join(root, 'index.html');
const html = readFileSync(file, 'utf8');
const marks = /<!--stood-->[\s\S]*?<!--\/stood-->/;
if (!marks.test(html)) { console.error('ui-stood: index.html has no <!--stood--> and <!--/stood--> marks'); process.exit(1); }
const stood = await withModules(async (load) => (await load('/src/ui/loader.ts')).stoodHtml());
const next = html.replace(marks, () => `<!--stood-->${stood}<!--/stood-->`);
if (next === html) { console.log(`ui-stood: index.html is as written (${stood.length} bytes of preloader)`); process.exit(0); }
if (process.argv.includes('--check')) { console.error('ui-stood: index.html is not what src/ui/loader.ts would write. Run node tools/ui-stood.mjs'); process.exit(1); }
writeFileSync(file, next);
console.log(`ui-stood: index.html written (${stood.length} bytes of preloader)`);
