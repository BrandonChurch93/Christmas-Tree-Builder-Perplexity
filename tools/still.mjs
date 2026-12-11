#!/usr/bin/env node
// npm run still -- [--format preview] [--tier final | --samples N] [--time 0] [--frame N] [--view final|scene|glow] [--out file.png]
//                  [--camera "x,y,z;tx,ty,tz;fov;focus;aperture"]   a fixed camera in metres and degrees (not with --frame)
//                  [--scene blockout]   the scene built from a design (the test scene is the default)
//                  [--theme scandi]   one of the catalogue's themes, dressed by the fill rule (blockout only)
//                  [--design '{"room":"cabin"}']   a design, whole or in part, shown before the still (blockout only);
//                                                  after --theme it changes that theme's design
//                  [--show '{"lightsOut":true,"turn":120}']   a view, whole or in part (blockout only): the tree's turn in degrees,
//                                                  the camera's tilt in degrees and closeness from 0 to 1, lights out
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
const sceneName = arg('scene', null);
const designArg = arg('design', null);
const design = designArg ? JSON.parse(designArg) : null;
const theme = arg('theme', null);
const showArg = arg('show', null);
const show = showArg ? JSON.parse(showArg) : null;
let camera = null;
if (cameraArg) {
  const [pos, tgt, fov, focus, aperture] = cameraArg.split(';');
  const v3 = (t) => t.split(',').map(Number);
  camera = { position: v3(pos), target: v3(tgt), fov: Number(fov ?? 32), focus: Number(focus ?? 1), aperture: Number(aperture ?? 0) };
}
const out = arg('out', join(root, 'out', 'work', 'stills', `still-${sceneName ? sceneName + '-' : ''}${format}-${tier}-${frame ?? 't' + time}-${view}.png`));

const cap = await openCapture({ query: `format=${format}${sceneName ? '&scene=' + encodeURIComponent(sceneName) : ''}` });
try {
  const result = await cap.page.evaluate(async ({ tier, frame, time, view, camera, samples, design, theme, show }) => {
    window.__CTB.setDiagnostic(view);
    if (theme) window.__CTB.setTheme(theme);
    if (design) window.__CTB.setDesign(theme ? { ...window.__CTB.info().design, ...design } : design);
    if (show) window.__CTB.setView({ ...(window.__CTB.info().view ?? {}), ...show });
    const spec = { tier, time, ...(camera ? { camera } : {}), ...(samples ? { samples: Number(samples) } : {}) };
    return frame === null ? window.__CTB.still(spec) : window.__CTB.frame(Number(frame), tier);
  }, { tier, frame, time, view, camera, samples, design, theme, show });
  await savePng(cap.page, out);
  const counts = await cap.page.evaluate(() => { const i = window.__CTB.info(); return { standins: i.standins, counts: i.counts, shown: i.view }; });
  console.log(JSON.stringify({ out, ...result, ...counts, errors: cap.errors }, null, 1));
} finally {
  await cap.close();
}
