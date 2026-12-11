#!/usr/bin/env node
// npm run still -- [--format preview] [--tier final] [--time 0] [--frame N] [--view final|scene|glow] [--out file.png]
// Draws one frame in capture mode and saves it to out/work/.
import { join } from 'node:path';
import { openCapture, savePng, root } from './lib/browser.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const format = arg('format', 'preview');
const tier = arg('tier', 'final');
const frame = arg('frame', null);
const time = Number(arg('time', '0'));
const view = arg('view', 'final');
const out = arg('out', join(root, 'out', 'work', 'stills', `still-${format}-${tier}-${frame ?? 't' + time}-${view}.png`));

const cap = await openCapture({ query: `format=${format}` });
try {
  const result = await cap.page.evaluate(async ({ tier, frame, time, view }) => {
    window.__CTB.setDiagnostic(view);
    return frame === null ? window.__CTB.still({ tier, time }) : window.__CTB.frame(Number(frame), tier);
  }, { tier, frame, time, view });
  await savePng(cap.page, out);
  console.log(JSON.stringify({ out, ...result, errors: cap.errors }, null, 1));
} finally {
  await cap.close();
}
