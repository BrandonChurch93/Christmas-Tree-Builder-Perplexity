#!/usr/bin/env node
// node tools/trim-views.mjs [--only hero,foot,b1,close] [--tier preview] [--scale 1] [--out out/work/trim/views]
//                           [--tag T] [--bare] [--gifts N] [--out-lights] [--level high] [--design key=value,...]
//                           [--words boughs,size] [--turn degrees]
// The study views of the trimmings at the tree's foot, each to be set beside an approved picture
// (references/approved): the Classic Red and Gold theme in the Fireside Living Room with the real fir, room,
// ornaments and lights on, and the real trimmings behind the word look=trim.
//   hero   the app's own first view                                                  beside S1e
//   foot   the same sight line, the lens drawn in on the foot of the tree            beside S1e's foot
//   b1     the skirt from the front and above, as B1 looks down on its cloth         beside B1
//   close  the cloth from 0.5 m, where its weave is told apart                       beside B1's weave
//   gifts  the gifts of the real packing, the lens drawn in on them                  beside S1e's foot
//   star   the topper on the leader from the first view's side and below            beside S1e's star and P1
//   crown  the middle of the crown, where the garland crosses it                    beside S1-G
//   beads  the garland from under a metre                                           beside G1's second cell
// --bare draws the same views with the word off (the stand-ins), so a piece's own draws and triangles can be read
// off the difference. --tag goes into the file names. --gifts N sets how many gifts stand there (the theme's own
// count without it). --out-lights draws the room with its lamps out. --level sets the quality level first.
// --design sets fields of the design by name (paper=Red, topperSize=Large, topperGlow=true).
// A still is drawn with the page at the level asked (high where none is) and the room and the trimmings at high, as
// the scene draws every still; the head line of each view says so.
// --live reads no still: it opens the live page at --level (medium where none is said), waits for its loader to go,
// and counts the draws of whole frames of the page's own first view as the page draws them by itself (kit/REQUESTS.md
// row 111): a frame that takes no face of a mirror picture, the heaviest frame, the main picture's own run, and each
// face apart, beside the level's limit of draw calls. No picture is saved. With --bare it reads the stand-ins.
// The numbers of each view (draw calls, triangles) are printed and written to views.json beside the pictures.
// Under each view stand its draws by the picture they went into: the main picture alone, each face of the mirror
// picture, and the passes after, counted at the page's own calls and set out by the size of the picture drawn into.
// One browser, one page. With CTB_DIST the pictures are of that copy of the built site and dist/ is not asked for.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openCapture, savePng, root } from './lib/browser.mjs';
import { staleDist } from './look-views.mjs';
import { keptWords } from './ui-review-lib.mjs';

// Where a live reading begins. What the page draws behind its loader is not in it, so its heaviest frame is the
// heaviest of the page at rest and not the heaviest the page ever draws.
const BEGINS = 'the reading begins when the loader is gone: the page at rest, not what it draws behind its loader';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const BARE = process.argv.includes('--bare');
// --words adds look words to the address, as a trial word of another folder on a private join.
const WORDS = arg('words', '');
const LOOK = `fraser,room,ornaments,lights${BARE ? '' : ',trim'}${WORDS ? `,${WORDS}` : ''}`;
const TAG = arg('tag', '');
const cam = (position, target, fov, aperture = 0) => ({
  position, target, fov, aperture,
  focus: Math.hypot(position[0] - target[0], position[1] - target[1], position[2] - target[2]),
});

/** The fixed views. A view with no camera is the app's own first view. */
export const VIEWS = [
  { id: 'hero', key: 'S1e', size: [1600, 893], note: 'the hero wide, the first view of the scene' },
  { id: 'foot', key: 'S1e', size: [1600, 893], camera: cam([0.35, 0.75, 3.3], [0.05, 0.12, 0], 30), note: 'the foot of the tree from the first view\'s side' },
  { id: 'b1', key: 'B1', size: [1600, 893], camera: cam([0, 1.05, 2.5], [0, 0.06, 0], 36), note: 'the skirt from the front and above' },
  { id: 'close', key: 'B1', size: [1600, 893], camera: cam([0.3, 0.3, 0.95], [0.22, 0.02, 0.55], 30), note: 'the cloth from half a metre' },
  { id: 'gifts', key: 'S1e', size: [1600, 893], camera: cam([0.3, 0.7, 2.6], [0.2, 0.15, 1.0], 30), note: 'the gifts of the real packing from the first view\'s side, drawn in' },
  { id: 'star', key: 'S1e', size: [1600, 893], camera: cam([0.28, 2.08, 1.5], [0, 2.37, 0], 22), note: 'the topper on the 7.5 ft tree, from the first view\'s side and below' },
  { id: 'crown', key: 'S1-G', size: [1600, 893], camera: cam([0.3, 1.2, 2.6], [0.03, 1.1, 0.3], 28), note: 'the middle of the crown from the first view\'s side, where the garland crosses it' },
  { id: 'beads', key: 'G1', size: [1600, 893], camera: cam([0.12, 1.2, 1.25], [0.02, 1.15, 0.42], 22), note: 'the garland from under a metre, where a bead\'s facets are told apart' },
];

if (!process.env.CTB_DIST) {
  const stale = staleDist();
  if (stale) {
    console.error(`trim-views: dist/ is older than ${stale}. It would draw the last build, not the code as it is. Run npm run build first.`);
    process.exit(1);
  }
}

const only = arg('only', null)?.split(',');
const tier = arg('tier', 'preview');
const scale = Number(arg('scale', '1'));
const gifts = arg('gifts', null);
const level = arg('level', null);
// --turn D turns the tree on its stand by D degrees from the first view, as a visitor turns it (0 without it).
const turn = Number(arg('turn', '0'));
const dark = process.argv.includes('--out-lights');
const fields = Object.fromEntries((arg('design', '') || '').split(',').filter(Boolean).map((pair) => {
  const [key, value] = pair.split('=');
  return [key, value === 'true' ? true : value === 'false' ? false : value !== '' && !Number.isNaN(Number(value)) ? Number(value) : value];
}));
const dir = arg('out', join(root, 'out', 'work', 'trim', 'views'));
mkdirSync(dir, { recursive: true });
const wanted = VIEWS.filter((v) => !only || only.includes(v.id));
const record = [];
// Every draw the page asks for is counted by the picture it goes into: a run is the draws into one picture
// before the page turns to another. A mark is laid where each of the page's frames begins.
const countDraws = (page) =>
  page.evaluate(() => {
    const P = WebGL2RenderingContext.prototype;
    const ids = new WeakMap();
    let next = 1;
    const log = (window.__trimPasses = { runs: [], on: 0, size: '' });
    const bind = P.bindFramebuffer;
    P.bindFramebuffer = function (target, fb) {
      if (target !== 0x8ca8) {
        if (fb && !ids.has(fb)) ids.set(fb, next++);
        log.on = fb ? ids.get(fb) : 0;
      }
      return bind.call(this, target, fb);
    };
    const port = P.viewport;
    P.viewport = function (x, y, w, h) {
      log.size = `${w}x${h}`;
      return port.call(this, x, y, w, h);
    };
    for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) {
      const draw = P[name];
      P[name] = function (...a) {
        const last = log.runs[log.runs.length - 1];
        if (last && !log.fresh && last.on === log.on && last.size === log.size) last.draws += 1;
        else log.runs.push({ on: log.on, size: log.size, draws: 1 });
        log.fresh = false;
        return draw.apply(this, a);
      };
    }
    log.frames = [];
    log.times = [];
    let at = -1;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (step) =>
      raf((t) => {
        if (t !== at) {
          at = t;
          log.frames.push(log.runs.length);
          log.times.push(performance.now());
          // A frame's first draw begins a run of its own, so no run lies over two frames.
          log.fresh = true;
        }
        step(t);
      });
  });

if (process.argv.includes('--live')) {
  const { readFileSync } = await import('node:fs');
  const asked = level ?? 'medium';
  const limit = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8')).levels[asked]?.maxDrawCalls;
  const size = { width: 1600, height: 893 };
  // The live page with the real fir and room comes to its load later than the 30 s the opener's browser waits by
  // itself (READ in the first reading's log: the wait ran out). The opener is not this tool's file, so for the
  // length of the call each new page is given a longer wait, as tools/measure-budget.mjs does; nothing else moves.
  const { chromium } = await import('playwright');
  const launch = chromium.launch;
  chromium.launch = async function patient(...args) {
    const made = await launch.apply(this, args);
    const newPage = made.newPage.bind(made);
    made.newPage = async (...page) => {
      const p = await newPage(...page);
      p.setDefaultNavigationTimeout(150000);
      return p;
    };
    return made;
  };
  let live;
  try {
    live = await openCapture({ mode: 'live', query: `scene=blockout&look=${LOOK}&level=${asked}`, viewport: size });
  } finally {
    delete chromium.launch;
  }
  // The live page is opened by a look word: a release build closes it, and the tool stops with one line
  // (./ui-review-lib.mjs).
  await keptWords(live, { look: null });
  let code = 0;
  try {
    await live.page.waitForFunction(() => !document.getElementById('loader'), null, { timeout: 120000 });
    await countDraws(live.page);
    const WANT = 26;
    const read = await live.page.evaluate(
      ({ want }) =>
        new Promise((done) => {
          const log = window.__trimPasses;
          const t0 = performance.now();
          const tick = () => {
            const waited = performance.now() - t0;
            if (log.frames.length > want || waited > 150000) done({ runs: log.runs.slice(), frames: log.frames.slice(), times: log.times.map((t) => t - t0), seconds: waited / 1000, level: window.__CTB.info?.().level ?? null });
            else setTimeout(tick, 50);
          };
          tick();
        }),
      { want: WANT },
    );
    // Whole frames only: from one mark to the next, the first after the count began left out.
    const frames = [];
    for (let k = 1; k + 1 < read.frames.length; k += 1) frames.push(read.runs.slice(read.frames[k], read.frames[k + 1]));
    const isFace = (run) => /^(\d+)x\1$/.test(run.size) && run.on !== 0;
    const total = (f) => f.reduce((n, run) => n + run.draws, 0);
    const plain = frames.filter((f) => !f.some(isFace));
    const withFace = frames.filter((f) => f.some(isFace));
    const most = (list) => list.reduce((a, f) => (a === null || total(f) > total(a) ? f : a), null);
    const main = (f) => f.filter((run) => !isFace(run)).reduce((n, run) => Math.max(n, run.draws), 0);
    const heaviest = most(frames);
    console.log(`live   the page's own first view  level ${asked}${read.level && read.level !== asked ? ` (the page says ${read.level})` : ''}  ${size.width}x${size.height}  ${frames.length} whole frames over ${read.seconds.toFixed(1)} s  look=${LOOK}`);
    // How long the page took over each whole frame, by its own clock: a slow machine shows as a number.
    const took = [];
    for (let k = 1; k + 1 < read.times.length; k += 1) took.push((read.times[k + 1] - read.times[k]) / 1000);
    console.log(`         ${BEGINS}`);
    if (took.length) console.log(`         a frame took ${Math.min(...took).toFixed(2)} to ${Math.max(...took).toFixed(2)} s on this machine`);
    if (!heaviest) {
      console.log('         no whole frame was drawn in the wait');
      code = 2;
    } else {
      const quiet = most(plain);
      console.log(`         a frame that takes no face: ${quiet ? `${total(quiet)} draws at most (${plain.length} such frames), ${main(quiet)} of them the main picture's largest run` : 'none in the wait'}`);
      console.log(`         the heaviest frame: ${total(heaviest)} draws${limit ? ` of ${limit} at ${asked}` : ''}${withFace.length ? ` (${withFace.length} frames took a face)` : ''}`);
      const faces = {};
      for (const f of frames) for (const run of f) if (isFace(run)) (faces[run.size] ??= []).push(run.draws);
      for (const [name, draws] of Object.entries(faces)) console.log(`         faces ${name.padEnd(9)} ${draws.length} taken, the most ${Math.max(...draws)} draws; each: ${draws.join(' ')}`);
      if (!Object.keys(faces).length) console.log('         no face of a mirror picture was taken in the wait');
      writeFileSync(join(dir, `live${TAG ? `.${TAG}` : ''}.json`), JSON.stringify({ look: LOOK, level: asked, ...size, begins: BEGINS, seconds: read.seconds, frames: frames.map((f) => ({ draws: total(f), main: main(f), faces: f.filter(isFace).map((run) => ({ size: run.size, draws: run.draws })) })), limit: limit ?? null }, null, 1) + '\n');
      if (limit && total(heaviest) > limit) code = 1;
    }
    if (live.errors.length) console.log('errors on the page:\n' + live.errors.join('\n'));
  } finally {
    await live.close();
  }
  process.exit(code);
}

const cap = await openCapture({ query: `format=preview&scene=blockout&look=${LOOK}` });
try {
  await countDraws(cap.page);
  for (const v of wanted) {
    const size = { width: Math.round(v.size[0] * scale), height: Math.round(v.size[1] * scale) };
    const started = Date.now();
    const result = await cap.page.evaluate(async ({ v, size, tier, gifts, level, dark, fields, turn }) => {
      const api = window.__CTB;
      api.setFormat(size);
      api.setDiagnostic('final');
      api.setTheme('classic');
      if (level) api.setLevel(level);
      if (gifts !== null) {
        const design = api.info().design;
        api.setDesign({ ...design, gifts: Number(gifts) });
      }
      if (Object.keys(fields).length) api.setDesign({ ...api.info().design, ...fields });
      api.setView({ ...(api.info().view ?? {}), lightsOut: dark, turn, tilt: 0, closer: 0 });
      window.__trimPasses.runs.length = 0;
      const r = await api.still({ tier, time: 0, ...(v.camera ? { camera: v.camera } : {}) });
      // The runs by the size of the picture drawn into, in the order the page first drew into each.
      const bySize = [];
      for (const run of window.__trimPasses.runs) {
        let row = bySize.find((b) => b.size === run.size);
        if (!row) bySize.push((row = { size: run.size, pictures: [], draws: [] }));
        if (!row.pictures.includes(run.on)) row.pictures.push(run.on);
        row.draws.push(run.draws);
      }
      const d = api.info().design;
      return { ...r, base: d.base, gifts: d.gifts, topper: `${d.topper} ${d.topperSize}`, paper: d.paper, passes: bySize.map((b) => ({ size: b.size, pictures: b.pictures.length, draws: b.draws })) };
    }, { v, size, tier, gifts, level, dark, fields, turn });
    const file = join(dir, `${v.id}${TAG ? `.${TAG}` : ''}.png`);
    await savePng(cap.page, file);
    const seconds = (Date.now() - started) / 1000;
    record.push({ id: v.id, key: v.key, note: v.note, look: LOOK, file: file.slice(root.length + 1), ...size, tier, seconds, samples: result.samples, drawCalls: result.drawCalls, trianglesDrawn: result.trianglesDrawn, passes: result.passes, topper: result.topper, paper: result.paper, base: result.base, ...(v.camera ? { camera: v.camera } : {}) });
    console.log(`${v.id.padEnd(6)} beside ${v.key.padEnd(4)} ${size.width}x${size.height}  ${seconds.toFixed(1)} s  ${result.drawCalls} draw calls  ${result.trianglesDrawn} triangles  base ${JSON.stringify(result.base)}  level ${level ?? 'high'}, room and trimmings at high  look=${LOOK}`);
    for (const p of result.passes) console.log(`         drawn into ${p.size.padEnd(10)} ${String(p.pictures).padStart(2)} picture(s), ${p.draws.length} run(s) of draws: ${p.draws.join(' ')}`);
  }
  if (cap.errors.length) console.log('errors on the page:\n' + cap.errors.join('\n'));
} finally {
  await cap.close();
}
writeFileSync(join(dir, `views${TAG ? `.${TAG}` : ''}.json`), JSON.stringify(record, null, 1) + '\n');
if (cap.errors.length) process.exit(1);
