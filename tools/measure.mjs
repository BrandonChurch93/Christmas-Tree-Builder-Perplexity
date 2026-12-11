#!/usr/bin/env node
// npm run measure -- --cut. Measures; nothing here changes the work (kit/07-QUALITY-BAR.md, Machine checks).
//   --cut      no gap or overlap, every landmark on its frame, cues on the grid, the shot sheet current
//   --budget   triangles, draw calls and texture memory inside `levels` (arrives in Phase 3)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { withModules, root } from './lib/load-ts.mjs';
import { renderShotsMd } from './lib/shots-md.mjs';

const args = process.argv.slice(2);
const known = ['--cut', '--budget'];
const asked = args.filter((a) => known.includes(a));
if (!asked.length) {
  console.error('measure: say what to measure. Built so far: --cut. Not built yet: --budget (Phase 3), the framing checks (with the cameras).');
  process.exit(2);
}
if (asked.includes('--budget')) {
  console.error('measure --budget: not built yet. It arrives with the look sample in Phase 3. Nothing was measured.');
  process.exit(2);
}

const read = (rel) => JSON.parse(readFileSync(join(root, rel), 'utf8'));
const cfg = read('config/showcase.json');
const shots = read(cfg.film.shotsFile);
const sheet = read(cfg.film.cuesFile);
const draftFile = 'references/drafts/film-draft-02/shots.json';
const draft = existsSync(join(root, draftFile)) ? read(draftFile) : undefined;

const checks = await withModules(async (load) => {
  const { checkCut } = await load('/src/film/cut.ts');
  const lens = await load('/src/film/lens.ts');
  const list = checkCut(shots, sheet, cfg.film, draft);
  if (!draft) list.push({ name: 'draft', ok: false, detail: `${draftFile} is missing, so the cut cannot be compared with Film Draft 02` });
  const file = join(root, 'cut', 'SHOTS.md');
  let current = false;
  let why = 'cut/SHOTS.md does not exist. Run `npm run cut`';
  if (existsSync(file)) {
    try {
      current = readFileSync(file, 'utf8') === renderShotsMd(shots, cfg.film, lens);
      why = 'cut/SHOTS.md does not match cut/shots.json. Run `npm run cut`';
    } catch (e) {
      why = `cut/SHOTS.md could not be written from cut/shots.json: ${e.message}`;
    }
  }
  list.push({ name: 'shot sheet', ok: current, detail: current ? 'cut/SHOTS.md is current with cut/shots.json' : why });
  return list;
});

const failed = checks.filter((c) => !c.ok);
for (const c of checks) console.log(`${c.ok ? 'ok  ' : 'FAIL'}  ${c.name.padEnd(12)} ${c.detail}`);
mkdirSync(join(root, 'out', 'work'), { recursive: true });
writeFileSync(join(root, 'out', 'work', 'measure-cut.json'), `${JSON.stringify({ at: new Date().toISOString(), green: failed.length === 0, checks }, null, 1)}\n`);
if (failed.length) {
  console.error(`measure --cut FAILED: ${failed.length} of ${checks.length} checks. Record: out/work/measure-cut.json`);
  process.exit(1);
}
console.log(`measure --cut: green, ${checks.length} of ${checks.length} checks (MEASURED on the planning grid; no track exists yet). Record: out/work/measure-cut.json`);
