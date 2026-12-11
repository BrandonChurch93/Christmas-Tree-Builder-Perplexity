#!/usr/bin/env node
// npm run look:views -- [--only t1c,m1] [--tier preview] [--scale 1] [--out out/work/look/views]
// Draws the fixed study views of the look unit (kit/shared/quality-bar.md, rule 51): one fixed design, the Classic
// Red and Gold theme in the Fireside Living Room, and fixed cameras that match the framing of the approved pictures.
// The cameras are in metres, the tree at the origin, y up. They do not follow the film's shots.
// One browser, one view after the other. Writes a PNG a view and views.json beside them.
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openCapture, savePng, root } from './lib/browser.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};

const BARE = { lights: 0, ornaments: [], garland: null, gifts: 0 };
const LIGHTS_ONLY = { ornaments: [], garland: null, gifts: 0 };
const cam = (position, target, fov, aperture = 0) => ({
  position, target, fov, aperture,
  focus: Math.hypot(position[0] - target[0], position[1] - target[1], position[2] - target[2]),
});
/** A camera that looks at a point of the tree from outside it: straight out from the trunk, turned and lifted by degrees. */
const outside = (at, distance, fov, aperture, turn = 0, lift = 0) => {
  const a = Math.atan2(at[0], at[2]) + (turn * Math.PI) / 180;
  const l = (lift * Math.PI) / 180;
  return cam([at[0] + Math.sin(a) * Math.cos(l) * distance, at[1] + Math.sin(l) * distance, at[2] + Math.cos(a) * Math.cos(l) * distance], at, fov, aperture);
};

// The close cameras (t1c, m1, m2, close) aim at a twig and at hang points of the real Fraser fir, grown with the switch on.
// m1 and close look at a place under a twig on the lamp side of the real Fraser fir at 7.5 ft. The picture set beside
// M1 for a report is the film's own frame of the first ornament, drawn by the stills tool with the look switched on:
// npm run still -- --scene blockout --frame 540 --tier preview --look fraser --out out/work/look/views/m1.png
const M1_AT = [0.374, 1.212, 0.231];
/** The fixed views: the approved picture each is set beside, the size of the picture, the design, and the camera. */
export const VIEWS = [
  { id: 'hero', key: 'S1e', size: [1600, 893], note: 'the hero wide, the first view of the scene' },
  { id: 't1', key: 'T1', size: [896, 1200], design: BARE, camera: cam([0, 1.18, 6.3], [0, 1.08, 0], 30), note: 'the whole Fraser fir' },
  { id: 't1c', key: 'T1c', size: [1600, 893], design: BARE, camera: outside([0.414, 0.736, 0.449], 0.3, 34, 0.003, 20, 48), note: 'the close branch' },
  { id: 'm1', key: 'M1', size: [1600, 893], camera: outside(M1_AT, 0.2, 24, 0.006, 40, 4), note: 'a hook on a twig' },
  { id: 'm2', key: 'M2', size: [1600, 893], camera: outside([0.228, 0.79, 0.327], 0.24, 30, 0.006, 10, 4), note: 'the room in a gold ball' },
  { id: 'lights', key: 'S1-lights', size: [1600, 893], design: LIGHTS_ONLY, note: 'lights only' },
  { id: 'bare', key: 'S1-bare', size: [1600, 893], design: BARE, note: 'the bare tree in the room' },
  { id: 'out', key: 'S1-out', size: [1600, 893], show: { lightsOut: true }, note: 'lights out' },
  // The study scene (src/world/study): a part alone on a dark ground, its camera and light fixed in that file.
  { id: 'spray', key: 'T1c', size: [1600, 893], study: 'spray', note: 'one spray on a dark ground' },
  { id: 'twig', key: 'M1', size: [1600, 893], study: 'spray', camera: cam([-0.035, -0.085, 0.095], [-0.065, 0.012, 0.0], 24, 0.002), note: 'a twig of the spray from below, as M1 sees its twig' },
  { id: 'tree', key: 'T1', size: [896, 1200], study: 'tree', note: 'the whole bare Fraser fir on a dark ground' },
  { id: 'close', key: 'M1', size: [1600, 893], study: 'tree', camera: outside(M1_AT, 0.2, 24, 0.006, 40, 4), note: 'the hook camera of m1 on the bare tree in the study' },
];

/** The newest source file that is newer than the build in dist/, or null when the build is current. */
export function staleDist() {
  const built = join(root, 'dist', 'index.html');
  if (!existsSync(built)) return 'nothing: there is no build';
  const at = statSync(built).mtimeMs;
  let newest = null;
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const f = join(dir, e.name);
      if (e.isDirectory()) walk(f);
      else if (statSync(f).mtimeMs > at && (!newest || statSync(f).mtimeMs > statSync(newest).mtimeMs)) newest = f;
    }
  };
  for (const d of ['src', 'config']) walk(join(root, d));
  return newest ? newest.slice(root.length + 1) : null;
}

if (process.argv[1] && process.argv[1].endsWith('look-views.mjs')) {
  const only = arg('only', null)?.split(',');
  const tier = arg('tier', 'preview');
  const scale = Number(arg('scale', '1'));
  const dir = arg('out', join(root, 'out', 'work', 'look', 'views'));
  mkdirSync(dir, { recursive: true });
  const stale = staleDist();
  if (stale) {
    console.error(`look:views: dist/ is older than ${stale}. It would draw the last build, not the code as it is. Run npm run build first.`);
    process.exit(1);
  }
  const record = [];
  const errors = [];
  const wanted = VIEWS.filter((v) => !only || only.includes(v.id));
  // One page for the designed scene and one for each study, opened one after the other.
  const pages = [...new Set(wanted.map((v) => v.study ?? ''))];
  for (const study of pages) {
    const cap = await openCapture({ query: `format=preview&scene=${study ? `study&study=${study}` : 'blockout'}&look=${arg('look', 'fraser')}` });
    try {
      for (const v of wanted.filter((x) => (x.study ?? '') === study)) {
        const size = { width: Math.round(v.size[0] * scale), height: Math.round(v.size[1] * scale) };
        const started = Date.now();
        const result = await cap.page.evaluate(({ v, size, tier }) => {
          const api = window.__CTB;
          api.setFormat(size);
          api.setDiagnostic('final');
          if (!v.study) {
            api.setTheme('classic');
            if (v.design) api.setDesign({ ...api.info().design, ...v.design });
            api.setView({ ...(api.info().view ?? {}), lightsOut: false, turn: 0, tilt: 0, closer: 0, ...(v.show ?? {}) });
          }
          return api.still({ tier, time: 0, ...(v.camera ? { camera: v.camera } : {}) });
        }, { v, size, tier });
        const file = join(dir, `${v.id}.png`);
        await savePng(cap.page, file);
        const seconds = (Date.now() - started) / 1000;
        record.push({ id: v.id, key: v.key, note: v.note, file: file.slice(root.length + 1), ...size, tier, seconds, samples: result.samples, drawCalls: result.drawCalls, trianglesDrawn: result.trianglesDrawn });
        console.log(`${v.id.padEnd(7)} beside ${v.key.padEnd(9)} ${size.width}x${size.height}  ${seconds.toFixed(1)} s  ${result.drawCalls} draw calls  ${result.trianglesDrawn} triangles`);
      }
      errors.push(...cap.errors);
    } finally {
      await cap.close();
    }
  }
  if (errors.length) console.log('errors on the page:\n' + errors.join('\n'));
  writeFileSync(join(dir, 'views.json'), JSON.stringify(record, null, 1) + '\n');
  if (errors.length) process.exit(1);
}
