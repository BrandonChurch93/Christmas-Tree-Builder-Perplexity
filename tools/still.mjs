#!/usr/bin/env node
// npm run still -- [--format preview] [--tier final | --samples N] [--time 0] [--frame N] [--view final|scene|glow] [--out file.png]
//                  [--camera "x,y,z;tx,ty,tz;fov;focus;aperture"]   a fixed camera in metres and degrees (not with --frame)
//                  [--scene blockout]   the scene built from a design (without it the tool asks for the test scene by name)
//                  [--theme scandi]   one of the catalogue's themes, dressed by the fill rule (blockout only)
//                  [--design '{"room":"cabin"}']   a design, whole or in part, shown before the still (blockout only);
//                                                  after --theme it changes that theme's design
//                  [--show '{"lightsOut":true,"turn":120}']   a view, whole or in part (blockout only): the tree's turn in degrees,
//                                                  the camera's tilt in degrees and closeness from 0 to 1, lights out
//                  [--play '{"lightColour":"multi"}']   a change of design, whole or in part, played from the design shown (blockout only):
//                                                  the still at --time shows the moment of the change, which began at --play-at
//                  [--play-theme scandi]   a theme, played the same way
//                  [--play-show '{"lightsOut":true}']   a view, whole or in part, played the same way: the room lamps fade
//                  [--play-at 0]   when the played change was asked for, in seconds on the app clock
//                  [--window 390x844] [--ratio 2]   the tree framed for a window of that size in CSS pixels (blockout only), by the
//                                                  framing rule for each layout; the picture is the window's size times the ratio
//                  [--free 0,0.07,1,0.948]   with --window: the part of the window the interface leaves free, as shares of it
//                                                  (left, top, right, bottom), in place of the part worked out from the window:
//                                                  the sheet lowered to its handle. The still shows the frame it ends on.
//                  [--reduced]   reduced motion: a played change is one cross-fade
//                  [--look fraser]   the look switches the page is opened with (?look=fraser, a comma list, or all): a part's
//                                                  real look in place of its stand-in, in a still or a film frame; without it nothing changes
// Draws one frame in capture mode and saves it to out/work/.
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { FILM_WINDOW, installStubInterface, openCapture, openFilm, saveFrame, savePng, root } from './lib/browser.mjs';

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
const playArg = arg('play', null);
const play = playArg ? JSON.parse(playArg) : null;
const playTheme = arg('play-theme', null);
const playShowArg = arg('play-show', null);
const playShow = playShowArg ? JSON.parse(playShowArg) : null;
const playAt = Number(arg('play-at', '0'));
const reduced = process.argv.includes('--reduced');
const windowArg = arg('window', null);
let win = null;
if (windowArg) {
  const [w, h] = windowArg.split('x').map(Number);
  const ratio = Number(arg('ratio', '2'));
  if (!(w >= 1 && h >= 1 && ratio > 0)) throw new Error('--window takes a size like 390x844, and --ratio a number above 0');
  win = { width: w, height: h, ratio };
}
const freeArg = arg('free', null);
let free = null;
if (freeArg) {
  // Two more numbers are the gap between the pills along the top, from its left edge to its right one.
  const [left, top, right, bottom, gapLeft, gapRight] = freeArg.split(',').map(Number);
  if (!win || ![left, top, right, bottom].every(Number.isFinite) || !(right > left && bottom > top)) throw new Error('--free takes four shares of the window like 0,0.07,1,0.948 and needs --window');
  free = { left, top, right, bottom, ...(gapRight > gapLeft ? { between: [gapLeft, gapRight] } : {}) };
}
let camera = null;
if (cameraArg) {
  const [pos, tgt, fov, focus, aperture] = cameraArg.split(';');
  const v3 = (t) => t.split(',').map(Number);
  camera = { position: v3(pos), target: v3(tgt), fov: Number(fov ?? 32), focus: Number(focus ?? 1), aperture: Number(aperture ?? 0) };
}
// The look switches the page is opened with; null leaves every part as the page's default has it.
const look = arg('look', null);
const out = arg('out', join(root, 'out', 'work', 'stills', `still-${sceneName ? sceneName + '-' : ''}${look ? 'look-' + look.replace(/[^a-z0-9]+/gi, '-') + '-' : ''}${win ? 'window' + win.width + 'x' + win.height : format}-${tier}-${frame ?? 't' + time}-${view}.png`));

// A frame of the film is taken as the film is: in the film's one window, with the interface over it where the page
// (or, with --stub, a plain box) shows one. Every other still is the canvas alone.
const fmt = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8')).formats[format];
const asFilm = frame !== null && !win && !!fmt && Math.abs(fmt.width / fmt.height - FILM_WINDOW.width / FILM_WINDOW.height) < 1e-6;
// The scene is always named: the Phase 0 test scene when no --scene is given, whatever the page's own default is.
const sceneQuery = 'scene=' + encodeURIComponent(sceneName ?? 'test') + (look ? '&look=' + encodeURIComponent(look) : '');
const cap = asFilm ? await openFilm({ format, size: fmt, query: sceneQuery }) : await openCapture({ query: `format=${format}${sceneQuery ? '&' + sceneQuery : ''}` });
try {
  if (asFilm && process.argv.includes('--stub')) await installStubInterface(cap.page);
  const result = await cap.page.evaluate(async ({ tier, frame, time, view, camera, samples, design, theme, show, play, playTheme, playShow, playAt, reduced, win, free }) => {
    if (win) {
      window.__CTB.setFormat({ width: Math.round(win.width * win.ratio), height: Math.round(win.height * win.ratio) });
      window.__CTB.setWindow({ width: win.width, height: win.height });
      // Asked for before the still's own time, so the glide to it is over and the still shows the frame it ends on.
      if (free) window.__CTB.setFree(free, -1e6);
    }
    window.__CTB.setDiagnostic(view);
    if (theme) window.__CTB.setTheme(theme);
    if (design) window.__CTB.setDesign(theme ? { ...window.__CTB.info().design, ...design } : design);
    if (show) window.__CTB.setView({ ...(window.__CTB.info().view ?? {}), ...show });
    // What is played comes after what is shown at once: reduced motion first, since switching it ends what plays.
    if (reduced) window.__CTB.setReduced(true);
    if (playTheme) window.__CTB.playTheme(playTheme, playAt);
    if (play) window.__CTB.play({ ...window.__CTB.info().design, ...play }, 'edit', playAt);
    if (playShow) window.__CTB.playView({ ...(window.__CTB.info().view ?? {}), ...playShow }, playAt);
    const spec = { tier, time, ...(camera ? { camera } : {}), ...(samples ? { samples: Number(samples) } : {}) };
    return frame === null ? window.__CTB.still(spec) : window.__CTB.frame(Number(frame), tier, samples ? Number(samples) : undefined);
  }, { tier, frame, time, view, camera, samples, design, theme, show, play, playTheme, playShow, playAt, reduced, win, free });
  if (asFilm) await saveFrame(cap.page, out, result.interface === true);
  else await savePng(cap.page, out);
  const counts = await cap.page.evaluate(() => { const i = window.__CTB.info(); return { standins: i.standins, counts: i.counts, shown: i.view, window: i.window }; });
  // The moment the still shows, when something was played: the ornaments as a count, the rest as the page reports it.
  const played = play || playTheme || playShow || reduced;
  const moment = played ? await cap.page.evaluate(() => { const m = window.__CTB.moment(); return m ? { ...m, ornaments: m.ornaments.length } : null; }) : undefined;
  console.log(JSON.stringify({ out, ...result, ...counts, ...(played ? { moment } : {}), errors: cap.errors }, null, 1));
} finally {
  await cap.close();
}
