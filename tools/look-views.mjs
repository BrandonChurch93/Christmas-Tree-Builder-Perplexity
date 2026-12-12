#!/usr/bin/env node
// npm run look:views -- [--only t1c,m1] [--tier preview] [--scale 1] [--out out/work/look/views]
// Draws the fixed study views of the look unit (kit/shared/quality-bar.md, rule 51): one fixed design, the Classic
// Red and Gold theme in the Fireside Living Room, and fixed cameras that match the framing of the approved pictures.
// The cameras are in metres, the tree at the origin, y up. They do not follow the film's shots.
// One browser, one view after the other. Writes a PNG a view and views.json beside them.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openCapture, savePng, root } from './lib/browser.mjs';
import { withModules } from './lib/load-ts.mjs';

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

/** The tree study's own exposure, read from the look settings so a label names the number in use. */
const STUDY_GAIN = /studyTreeGain:\s*([0-9.]+)/.exec(readFileSync(new URL('../src/core/lookSettings.ts', import.meta.url), 'utf8'))?.[1] ?? 'unknown';
/** The tree study's lamps, read from the look settings so a label names them as they stand. */
const STUDY_LAMPS = (() => {
  const text = readFileSync(new URL('../src/core/lookSettings.ts', import.meta.url), 'utf8');
  const study = text.slice(text.indexOf('    study: {'));
  const first = (name) => new RegExp(`name: '${name}'[^\\n]*colour: \\[([0-9.]+)`).exec(study)?.[1] ?? 'unknown';
  const sky = /skyUp: \[([0-9.]+)/.exec(study)?.[1] ?? 'unknown';
  return `key ${first('key')}, fill ${first('fill')}, behind ${first('behind')}, sky ${sky}`;
})();

// The close cameras (t1c, m2) aim at a twig and at a hang point of the real Fraser fir, grown with the switch on.
// m1 and close find their place by what hangs there (firstBallCamera below), not by a number.
/**
 * The camera of m1: it finds the first red glass ball of the design the page shows, as the film finds its first
 * ornament (src/scenes/filmDriver.ts), but among the red glass balls it takes one whose hang point is under a drawn
 * twig between the skirt and the open top, on the side the room's lens sees, the one whose twig runs most nearly
 * across the view. It frames as M1 does: level with the cap of the ball, the twig across the upper part of the
 * picture, the hook under it, and the upper half of the ball.
 */
async function firstBallCamera(look) {
  const cap = await openCapture({ query: `format=preview&scene=blockout&look=${look}` });
  let design;
  try {
    design = await cap.page.evaluate(() => {
      const api = window.__CTB;
      api.setTheme('classic');
      return api.info().design;
    });
  } finally {
    await cap.close();
  }
  const config = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
  return withModules(async (load) => {
    const { setLook } = await load('/src/core/lookSettings.ts');
    const on = look === 'fraser';
    setLook('fraser', on);
    const { growTree, hangPoint, reachAt, TWIG_FLOATS } = await load('/src/world/tree/grow.ts');
    const { drawnTwigs } = await load('/src/world/tree/fraser.ts');
    const { ballsOf, pickBall, FIRST_COLOUR } = await load('/src/scenes/filmDriver.ts');
    const { ornamentCentre, ORNAMENT_WIDTH } = await load('/src/world/ornaments/standin.ts');
    const tree = growTree(design.species, design.heightFt, config.seed);
    const h = tree.height;
    const twigs = on && design.species === 'fraser' ? drawnTwigs(tree) : tree.twigs;
    // How far a place is from the nearest drawn twig, along the twig's own line.
    const twigGap = (p) => {
      let best = Infinity;
      for (let o = 0; o < twigs.length; o += TWIG_FLOATS) {
        const len = twigs[o + 6];
        if (!(len > 0)) continue;
        const rx = p.x - twigs[o], ry = p.y - twigs[o + 1], rz = p.z - twigs[o + 2];
        const t = Math.min(len, Math.max(0, rx * twigs[o + 3] + ry * twigs[o + 4] + rz * twigs[o + 5]));
        best = Math.min(best, Math.hypot(rx - twigs[o + 3] * t, ry - twigs[o + 4] * t, rz - twigs[o + 5] * t));
      }
      return best;
    };
    const red = ballsOf(design, config.catalogue, FIRST_COLOUR, null).filter((o) => o.colour === FIRST_COLOUR);
    // How much of the crown stands in the way: the share of the sight line that passes close to a drawn twig.
    const inTheWay = (camera) => {
      let n = 0;
      for (let i = 1; i <= 10; i++) {
        const t = i / 13;
        const q = { x: camera.position[0] + (camera.target[0] - camera.position[0]) * t, y: camera.position[1] + (camera.target[1] - camera.position[1]) * t, z: camera.position[2] + (camera.target[2] - camera.position[2]) * t };
        if (twigGap(q) < 0.03) n++;
      }
      return n / 10;
    };
    // The drawn twig nearest a place, and which way it runs.
    const twigOver = (p) => {
      let best = Infinity;
      let dir = [1, 0, 0];
      for (let o = 0; o < twigs.length; o += TWIG_FLOATS) {
        const len = twigs[o + 6];
        if (!(len > 0)) continue;
        const rx = p.x - twigs[o], ry = p.y - twigs[o + 1], rz = p.z - twigs[o + 2];
        const t = Math.min(len, Math.max(0, rx * twigs[o + 3] + ry * twigs[o + 4] + rz * twigs[o + 5]));
        const d = Math.hypot(rx - twigs[o + 3] * t, ry - twigs[o + 4] * t, rz - twigs[o + 5] * t);
        if (d < best) { best = d; dir = [twigs[o + 3], twigs[o + 4], twigs[o + 5]]; }
      }
      return dir;
    };
    // M1 is taken level with the cap of the ball, from outside the crown: the lens stands at the cap's height on
    // the line from the trunk through the ball, and looks at the hook, never more than 4 degrees off level.
    const level = (p, o) => {
      const centre = ornamentCentre(tree, { at: o.at, family: 'glass', size: o.size });
      const cap = centre[1] + ORNAMENT_WIDTH[o.size] / 2;
      const r = Math.hypot(p.x, p.z);
      const distance = 0.15;
      const aim = Math.min(cap + distance * Math.tan((4 * Math.PI) / 180), (cap + p.y) / 2);
      return cam([p.x + (p.x / r) * distance, cap, p.z + (p.z / r) * distance], [p.x, aim, p.z], 24, 0.002);
    };
    const under = red
      .map((o) => ({ o, p: hangPoint(tree, o.at) }))
      .map((x) => ({ ...x, out: Math.hypot(x.p.x, x.p.z) / reachAt(tree, x.p.y) }))
      // In the band between the skirt and the open top, under a drawn twig, on the side of the tree the room's
      // lens sees (the front half), and on an outer twig: in the outer quarter of the crown.
      .filter((x) => x.p.y >= h * 0.3 && x.p.y <= h * 0.7 && twigGap(x.p) <= 0.016 && x.p.z > 0 && x.out >= 0.75)
      // How nearly its twig runs across the view: 1 is square across, 0 is straight at the lens.
      .map((x) => {
        const r = Math.hypot(x.p.x, x.p.z);
        const t = twigOver(x.p);
        return { ...x, turn: 0, across: 1 - Math.abs((t[0] * x.p.x) / r + (t[2] * x.p.z) / r), blocked: inTheWay(level(x.p, x.o)) };
      })
      // The twig most nearly across the view first.
      .sort((a, b) => b.across - a.across);
    for (const x of under) console.log(`m1 could take hang point ${x.o.at}: ${x.o.size}, out ${x.out.toFixed(2)}, across ${x.across.toFixed(2)}, in the way ${x.blocked.toFixed(1)}`);
    const ball = under[0]?.o ?? pickBall(design, config.catalogue, tree, { colour: FIRST_COLOUR, low: h * 0.4, high: h * 0.62 });
    if (!ball) { setLook('fraser', false); throw new Error('look:views: the design hangs no ball for m1 to find'); }
    const p = hangPoint(tree, ball.at);
    const centre = ornamentCentre(tree, { at: ball.at, family: 'glass', size: ball.size });
    const camera = level(p, ball);
    console.log(`m1: hang point ${ball.at}, a ${ball.size} ${ball.colour} ${ball.finish} ball at ${(p.y / h).toFixed(2)} of the height, its twig ${(under[0]?.across ?? 0).toFixed(2)} across the view (1 is square across), ${under.length} to choose from, lens at the cap's height ${camera.position[1].toFixed(3)} m aiming at ${camera.target[1].toFixed(3)} m`);
    const gap = twigGap(p);
    setLook('fraser', false);
    return { camera, found: { at: ball.at, colour: ball.colour, finish: ball.finish, size: ball.size, hang: [p.x, p.y, p.z], centre, twigGap: gap, outShare: under[0]?.out ?? null, turn: under[0]?.turn ?? null, inTheWay: under[0]?.blocked ?? null, candidates: under.length, underTwig: under.length > 0, redBalls: red.length } };
  });
}
/** The fixed views: the approved picture each is set beside, the size of the picture, the design, and the camera. */
export const VIEWS = [
  { id: 'hero', key: 'S1e', size: [1600, 893], note: 'the hero wide, the first view of the scene' },
  { id: 't1', key: 'T1', size: [896, 1200], design: BARE, camera: cam([0, 1.18, 6.3], [0, 1.08, 0], 30), note: 'the whole Fraser fir' },
  { id: 't1c', key: 'T1c', size: [1600, 893], design: BARE, camera: outside([0.414, 0.736, 0.449], 0.3, 34, 0.003, 20, 48), note: 'the close branch' },
  { id: 'm1', key: 'M1', size: [1600, 893], find: 'ball', note: 'the first red glass ball on its twig' },
  { id: 'm2', key: 'M2', size: [1600, 893], camera: outside([0.228, 0.79, 0.327], 0.24, 30, 0.006, 10, 4), note: 'the room in a gold ball' },
  { id: 'lights', key: 'S1-lights', size: [1600, 893], design: LIGHTS_ONLY, note: 'lights only' },
  { id: 'bare', key: 'S1-bare', size: [1600, 893], design: BARE, note: 'the bare tree in the room' },
  { id: 'out', key: 'S1-out', size: [1600, 893], show: { lightsOut: true }, note: 'lights out' },
  // The study scene (src/world/study): a part alone on a dark ground, its camera and light fixed in that file.
  { id: 'spray', key: 'T1c', size: [1600, 893], study: 'spray', note: 'one spray on a dark ground' },
  { id: 'far', key: 'T1c', size: [1600, 893], study: 'far', note: 'the same spray drawn as far shoots, under the same light' },
  { id: 'twig', key: 'M1', size: [1600, 893], study: 'spray', camera: cam([-0.035, -0.085, 0.095], [-0.065, 0.012, 0.0], 24, 0.002), note: 'a twig of the spray from below, as M1 sees its twig' },
  { id: 'tree', key: 'T1', size: [896, 1200], study: 'tree', note: `the whole bare 6 ft Fraser fir on grey paper, the study's own exposure gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
  { id: 'close', key: 'M1', size: [1600, 893], study: 'tree', find: 'ball', note: 'the camera of m1 on the bare tree in the study' },
];

/**
 * The shoot study (asked for with --only shoot): one shoot under each lamp, as a far shoot at the size it has in the
 * tree view (45 points long) and at twice that, and with its real needles at 8 times each size, to be averaged down.
 */
export const SHOOT_VIEWS = ['above', 'side', 'behind', 'none'].flatMap((lamp) => [
  { id: `shoot-${lamp}-far-45`, shoot: true, size: [96, 48], study: `shoot.${lamp}.far`, note: 'a far shoot, 45 points long' },
  { id: `shoot-${lamp}-far-90`, shoot: true, size: [192, 96], study: `shoot.${lamp}.far`, note: 'a far shoot, 90 points long' },
  { id: `shoot-${lamp}-near-360`, shoot: true, size: [768, 384], study: `shoot.${lamp}.near`, note: 'real needles at 8 times 45 points' },
  { id: `shoot-${lamp}-near-720`, shoot: true, size: [1536, 768], study: `shoot.${lamp}.near`, note: 'real needles at 8 times 90 points' },
  { id: `shoot-${lamp}-far-45-slant`, shoot: true, size: [96, 48], study: `shoot.${lamp}.far.slant`, note: 'a far shoot pointing at the camera, 30 degrees off the line of sight' },
  { id: `shoot-${lamp}-near-360-slant`, shoot: true, size: [768, 384], study: `shoot.${lamp}.near.slant`, note: 'real needles pointing at the camera, at 8 times the size' },
]);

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
  const wanted = only?.includes('shoot') ? SHOOT_VIEWS : VIEWS.filter((v) => !only || only.includes(v.id));
  if (wanted.some((v) => v.find)) {
    const { camera, found } = await firstBallCamera(arg('look', 'fraser'));
    for (const v of wanted) if (v.find) v.camera = camera;
    console.log(`m1 finds ${JSON.stringify(found)}`);
  }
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
        console.log(`${v.id.padEnd(7)} beside ${(v.key ?? '').padEnd(9)} ${size.width}x${size.height}  ${seconds.toFixed(1)} s  ${result.drawCalls} draw calls  ${result.trianglesDrawn} triangles`);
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
