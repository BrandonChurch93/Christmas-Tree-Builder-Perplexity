#!/usr/bin/env node
// node tools/film-own.mjs
// A check line of the film: a ball's own picture of the room is 1024 pixels wide in S10's frames of the film
// (OWN_PICTURE_FACES, src/film/looks.ts) and the settings' own 512 in every other frame and in a still.
//
// One sitting of the browser, about two and a half minutes on the planning machine: frame 942 (S10), frame 990 (the
// shot after it) and a still, at the preview tier, with the look "fraser,room,ornaments". dist/ must be built. The
// tool takes no lock itself: run it under the machine's browser lock, for instance
//   flock -o -w 3400 /tmp/ctb-browser.lock timeout 300 node tools/film-own.mjs
// It says one line and exits 1 when the line does not end in "ok".
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { openFilm, root } from './lib/browser.mjs';

const fmt = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8')).formats.preview;
const cap = await openFilm({ format: 'preview', size: fmt, query: 'scene=blockout&look=' + encodeURIComponent('fraser,room,ornaments') });
let got;
try {
  got = await cap.page.evaluate(async () => {
    const api = window.__CTB;
    const faces = () => api.info().ornaments?.ownFaces ?? null;
    const out = {};
    await api.frame(942, 'preview');
    out.s10 = faces();
    await api.frame(990, 'preview');
    out.other = faces();
    await api.still({ tier: 'preview', time: 0 });
    out.still = faces();
    return out;
  });
} finally {
  await cap.close();
}
const ok = got.s10 === 1024 && got.other === 512 && got.still === 512 && cap.errors.length === 0;
console.log(`s10 own picture: frame 942 ${got.s10}, frame 990 ${got.other}, a still ${got.still}, page errors ${cap.errors.length}: ${ok ? 'ok' : 'FAILED'}`);
process.exit(ok ? 0 : 1);
