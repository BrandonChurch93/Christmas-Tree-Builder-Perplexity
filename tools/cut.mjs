#!/usr/bin/env node
// npm run cut. Writes cut/SHOTS.md from cut/shots.json. `--check` only says whether it is current.
// Once a track is locked (cut/MAP.json) this command also writes cut/CUTLIST.json and cut/CUES.md (Phase 6).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { withModules, root } from './lib/load-ts.mjs';
import { renderShotsMd } from './lib/shots-md.mjs';

const check = process.argv.includes('--check');
const cfg = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
const shots = JSON.parse(readFileSync(join(root, cfg.film.shotsFile), 'utf8'));
const text = await withModules(async (load) => renderShotsMd(shots, cfg.film, await load('/src/film/lens.ts')));
const file = join(root, 'cut', 'SHOTS.md');
const have = existsSync(file) ? readFileSync(file, 'utf8') : null;
if (check) {
  if (have !== text) {
    console.error('cut: cut/SHOTS.md is not current. Run `npm run cut`.');
    process.exit(1);
  }
  console.log('cut: cut/SHOTS.md is current');
} else {
  if (have !== text) writeFileSync(file, text);
  console.log(`cut: cut/SHOTS.md ${have === text ? 'already current' : 'written'} (${shots.shots.length} shots)`);
}
