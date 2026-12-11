#!/usr/bin/env node
// npm run still -- [--format preview] [--tier final | --samples N] [--time 0] [--frame N] [--view final|scene|glow] [--out file.png]
//                  [--camera "x,y,z;tx,ty,tz;fov;focus;aperture"]   a fixed camera in metres and degrees (not with --frame)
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
const samples = arg('samples', null);
const cameraArg = arg('camera', null);
let camera = null;
if (cameraArg) {
  const [pos, tgt, fov, focus, aperture] = cameraArg.split(';');
  const v3 = (t) => t.split(',').map(Number);
  camera = { position: v3(pos), target: v3(tgt), fov: Number(fov ?? 32), focus: Number(focus ?? 1), aperture: Number(aperture ?? 0) };
}
const out = arg('out', join(root, 'out', 'work', 'stills', `still-${format}-${tier}-${frame ?? 't' + time}-${view}.png`));

const cap = await openCapture({ query: `format=${format}` });
try {
  const result = await cap.page.evaluate(async ({ tier, frame, time, view, camera, samples }) => {
    window.__CTB.setDiagnostic(view);
    const spec = { tier, time, ...(camera ? { camera } : {}), ...(samples ? { samples: Number(samples) } : {}) };
    return frame === null ? window.__CTB.still(spec) : window.__CTB.frame(Number(frame), tier);
  }, { tier, frame, time, view, camera, samples });
  await savePng(cap.page, out);
  console.log(JSON.stringify({ out, ...result, errors: cap.errors }, null, 1));
} finally {
  await cap.close();
}
