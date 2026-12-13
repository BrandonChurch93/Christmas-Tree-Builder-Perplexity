#!/usr/bin/env node
// npm run measure -- --cut | --framing. Measures; nothing here changes the work (kit/07-QUALITY-BAR.md, Machine checks).
//   --cut      no gap or overlap, every landmark on its frame, cues on the grid, the shot sheet current
//   --framing  the framing checks of kit/02-SUBJECT.md at the screens of the config; what waits for the film says so
//   --budget   triangles, draw calls and texture memory of the live page inside `levels`, at the three levels
//              (tools/measure-budget.mjs; --look <words> and --part <names> are read there)
// Exit codes: 0 green; 1 a check failed; 2 nothing was measured (--budget: a number could not be measured);
// 3 nothing failed, and a check is not measured yet.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { withModules, root } from './lib/load-ts.mjs';
import { renderShotsMd } from './lib/shots-md.mjs';

const args = process.argv.slice(2);
const known = ['--cut', '--framing', '--budget'];
const asked = args.filter((a) => known.includes(a));
if (!asked.length) {
  console.error('measure: say what to measure: --cut, --framing or --budget.');
  process.exit(2);
}

const read = (rel) => JSON.parse(readFileSync(join(root, rel), 'utf8'));
const cfg = read('config/showcase.json');
let code = 0;
mkdirSync(join(root, 'out', 'work'), { recursive: true });

if (asked.includes('--budget')) {
  const { runBudget } = await import('./measure-budget.mjs');
  code = Math.max(code, await runBudget(args));
}

if (asked.includes('--framing')) {
  const { lines, verdict, walls, wallWords } = await withModules(async (load) => {
    const m = await load('/src/scenes/framingChecks.ts');
    // The film's shots, so the checks that speak of the film's cameras are measured on them.
    const { buildTimeline } = await load('/src/film/timeline.ts');
    const { loadConfig } = await load('/src/core/config.ts');
    const config = loadConfig();
    const list = m.framingChecks(config, undefined, buildTimeline(read(cfg.film.shotsFile), config));
    const walls = m.wallChecks(config, buildTimeline(read(cfg.film.shotsFile), config));
    return { lines: list, verdict: m.framingVerdict(list), walls, wallWords: walls.map(m.wallWords) };
  });
  for (const c of lines) console.log(`${c.ok === null ? 'wait' : c.ok ? 'ok  ' : 'FAIL'}  ${c.name.padEnd(16)} ${c.detail}`);
  // The walls and the film's cameras: a report, shot by shot. The blockout does not draw a wall the lens stands behind.
  console.log(`walls            ${wallWords.length ? `${wallWords.length} shots of the film have something to say (a wall the lens stands behind is not drawn in that frame):` : 'in no shot of the film does the lens stand behind a wall, and nothing of a room lies between the lens and what it looks at'}`);
  for (const w of wallWords) console.log(`                 ${w}`);
  const { code: framingCode, summary, ...counts } = verdict;
  writeFileSync(join(root, 'out', 'work', 'measure-framing.json'), `${JSON.stringify({ at: new Date().toISOString(), ...counts, checks: lines, walls }, null, 1)}\n`);
  (framingCode === 1 ? console.error : console.log)(`${summary} Record: out/work/measure-framing.json`);
  code = Math.max(code, framingCode);
}

if (asked.includes('--cut')) {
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
  writeFileSync(join(root, 'out', 'work', 'measure-cut.json'), `${JSON.stringify({ at: new Date().toISOString(), green: failed.length === 0, checks }, null, 1)}\n`);
  if (failed.length) {
    console.error(`measure --cut FAILED: ${failed.length} of ${checks.length} checks. Record: out/work/measure-cut.json`);
    code = Math.max(code, 1);
  } else console.log(`measure --cut: green, ${checks.length} of ${checks.length} checks (MEASURED on the planning grid; no track exists yet). Record: out/work/measure-cut.json`);
}
process.exit(code);
