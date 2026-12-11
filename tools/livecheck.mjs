#!/usr/bin/env node
// npm run livecheck -- --url <address of the deployed index.html> [--frame 120] [--out file.png]
// Opens the deployed site fresh, draws one frame there and the same frame from the local build, and compares the
// pixels. Keeps the deployed frame as a still. The address can also sit in out/work/live.json as { "internalUrl": "..." }.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { openCapture, savePng, root } from './lib/browser.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const liveFile = join(root, 'out', 'work', 'live.json');
const url = arg('url', existsSync(liveFile) ? JSON.parse(readFileSync(liveFile, 'utf8')).internalUrl : null);
if (!url) { console.error('livecheck: --url is needed, or out/work/live.json with an internalUrl'); process.exit(1); }
const frame = Number(arg('frame', '120'));
const out = arg('out', join(root, 'out', 'work', 'stills', `live-frame-${frame}.png`));

const draw = async (target) => {
  const cap = await openCapture({ query: 'scene=test&format=preview', ...(target ? { url: target } : {}) });
  try {
    const r = await cap.page.evaluate((frame) => window.__CTB.frame(frame, 'look'), frame);
    if (target) await savePng(cap.page, out);
    return { hash: r.hash, ms: r.ms, errors: cap.errors };
  } finally {
    await cap.close();
  }
};
const live = await draw(url);
const local = await draw(null);
const same = live.hash === local.hash;
console.log(`${same ? 'PASS' : 'FAIL'}  frame ${frame} from the deployed site ${same ? 'equals' : 'differs from'} the local build (${live.hash} and ${local.hash})`);
console.log(`${live.errors.length === 0 ? 'PASS' : 'FAIL'}  no page errors on the deployed site (${live.errors.length} found)`);
for (const e of live.errors) console.log('  ' + e);
console.log(`still kept at ${out}`);
process.exit(same && live.errors.length === 0 ? 0 : 1);
