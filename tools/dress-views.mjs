#!/usr/bin/env node
// npm run dress:views -- [--only m1,m2,ball-red,ball-gold,levels] [--tier preview] [--scale 1] [--out out/work/dress/views] [--time]
// The study views of the dressing, each to be set beside an approved picture (references/approved): the Classic Red
// and Gold theme in the Fireside Living Room with the real fir, the real room and the real ornaments switched on.
//   m1         the first red ball on its twig, at the lens the look unit's m1 stands at; the theme
//              hangs that ball in Glitter, and for this picture it is given the Mirror finish         beside M1
//   m2         a Large gold mirror ball on the hearth's side, the lens 0.24 m off with its back to
//              the hearth, 30 degrees: the hearth stands in the middle of the ball                    beside M2
//   m2-back    the same ball on the same line from 0.9 m, where it shows the picture of the room that
//              every ball shares and not one of its own                                               beside M2
//   ball-red   one ball alone in the grey studio (src/world/ornaments/study.ts)                       beside O1
//   ball-gold  the same in gold                                                                       beside O1g
//   levels     the gold ball alone at the three sizes its three levels are drawn at
// --time draws nothing to a file: it times a live picture of the first view standing still and with the balls'
// picture of the room made anew, with the real ornaments and with their stand-ins.
// ball-red, ball-gold and levels need the study to know the word 'ball' (two lines in src/world/study/scene.ts, the
// look unit's file); the balls' counts are read from info().ornaments, which the scene fills once it builds them.
// One browser, one page after the other. Writes a PNG a view and views.json beside them.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openCapture, savePng, root } from './lib/browser.mjs';
import { withModules } from './lib/load-ts.mjs';
import { staleDist } from './look-views.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const LOOK = 'fraser,room,ornaments';
const config = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
const cam = (position, target, fov, aperture = 0) => ({
  position, target, fov, aperture,
  focus: Math.hypot(position[0] - target[0], position[1] - target[1], position[2] - target[2]),
});

/** The lenses that are found by what hangs on the tree: m1 by the look unit's own rule, m2 by the hearth. */
async function foundCameras() {
  return withModules(async (load) => {
    const { setLook } = await load('/src/core/lookSettings.ts');
    setLook('fraser', true);
    try {
      const { growTree, hangPoint } = await load('/src/world/tree/grow.ts');
      const { drawnTwigs } = await load('/src/world/tree/fraser.ts');
      const { themeDesign } = await load('/src/scenes/themes.ts');
      const { ballsOf, FIRST_COLOUR, BALL_COLOUR, BALL_FINISH } = await load('/src/scenes/filmDriver.ts');
      const { ornamentCentre } = await load('/src/world/ornaments/standin.ts');
      const { firstBallChoices, levelCamera, inTheWay } = await load('/src/world/study/firstBall.ts');
      const { roomPlan, inWorld } = await load('/src/world/rooms/plan.ts');
      const design = themeDesign('classic', config.catalogue, config.defaults, config.seed);
      const tree = growTree(design.species, design.heightFt, config.seed);
      const twigs = drawnTwigs(tree);
      // m1: the look unit's own rule and lens (src/world/study/firstBall.ts), so the picture stands where its m1
      // stands. The Classic theme hangs that ball in Glitter: for this picture alone it is given the Mirror finish.
      const red = ballsOf(design, config.catalogue, FIRST_COLOUR, null).filter((o) => o.colour === FIRST_COLOUR);
      const under = firstBallChoices(tree, twigs, red);
      const first = under[0]?.o;
      if (!first) throw new Error('dress:views: the look unit\'s rule finds no red ball for m1');
      const m1 = levelCamera(tree, hangPoint(tree, first.at), first);
      const mirror = ballsOf(design, config.catalogue, FIRST_COLOUR, BALL_FINISH)[0];
      if (!mirror) throw new Error('dress:views: the design hangs no red mirror ball to take the finish of');
      console.log(`m1: hang point ${first.at}, a ${first.size} ${first.colour} ${first.design} ball the theme hangs in ${first.finish}; drawn for this picture as ${mirror.design} in ${mirror.finish}`);
      const swap = { at: first.at, design: mirror.design, finish: mirror.finish };
      // m2: the Large gold mirror balls, the one that stands most squarely between the trunk and the firebox's mouth
      // with the clearest sight; the lens on the line from the ball to the mouth.
      const plan = roomPlan('living');
      const firebox = plan.boxes.find((b) => b.name === 'firebox');
      if (!firebox) throw new Error('dress:views: the living room has no firebox to turn the lens of m2 from');
      const mouth = inWorld(plan, firebox.at);
      const gold = ballsOf(design, config.catalogue, BALL_COLOUR, BALL_FINISH).filter((o) => o.size === 'Large');
      const rows = gold.map((o) => {
        const c = ornamentCentre(tree, { at: o.at, family: 'glass', size: o.size });
        const to = [mouth[0] - c[0], mouth[1] - c[1], mouth[2] - c[2]];
        const far = Math.hypot(...to);
        // The lens stands on the line from the ball's middle to the mouth and looks a little over the middle, so the cap and the hook are in the picture.
        const at = (off, aperture) => cam([c[0] + (to[0] / far) * off, c[1] + (to[1] / far) * off, c[2] + (to[2] / far) * off], [c[0], c[1] + 0.012, c[2]], 30, aperture);
        const lens = at(0.24, 0.006);
        // The same line from 0.9 m: the ball is then under the width at which it takes a picture of its own, and shows the picture every ball shares.
        const back = at(0.9, 0);
        const side = (c[0] * mouth[0] + c[2] * mouth[2]) / (Math.hypot(c[0], c[2]) * Math.hypot(mouth[0], mouth[2]));
        return { o, c, lens, back, side, blocked: inTheWay(twigs, lens) };
      }).sort((a, b) => (a.blocked - b.blocked) || (b.side - a.side));
      for (const r of rows) console.log(`m2 could take hang point ${r.o.at}: toward the hearth ${r.side.toFixed(2)} (1 is straight toward it), in the way ${r.blocked.toFixed(2)}`);
      const pick = rows.find((r) => r.side > 0.3) ?? rows[0];
      if (!pick) throw new Error('dress:views: the design hangs no Large gold mirror ball for m2');
      console.log(`m2: hang point ${pick.o.at}, a ${pick.o.size} ${pick.o.colour} ${pick.o.design} ball in ${pick.o.finish}, its middle at ${pick.c.map((v) => v.toFixed(3)).join(',')}; the firebox's mouth at ${mouth.map((v) => v.toFixed(2)).join(',')}`);
      return { m1, m2: pick.lens, 'm2-back': pick.back, swap, found: { m1: first, m2: pick.o } };
    } finally {
      setLook('fraser', false);
    }
  });
}

const hex = (name) => {
  const found = config.catalogue.colours.find((c) => c[0] === name);
  if (!found) throw new Error(`dress:views: the catalogue has no colour named ${name}`);
  return found[1].replace('#', '');
};
const RED = hex('Red');
const GOLD = hex('Gold');

/** The fixed views. A view with `study` is the ball alone; one with `find` takes its lens from foundCameras. */
export const VIEWS = [
  { id: 'm1', key: 'M1', size: [1600, 893], find: 'm1', note: 'the first red ball on its twig at the look unit\'s lens, given the Mirror finish for this picture' },
  { id: 'm2', key: 'M2', size: [1600, 893], find: 'm2', note: 'the room in a Large gold mirror ball, the lens with its back to the hearth' },
  { id: 'm2-back', key: 'M2', size: [1600, 893], find: 'm2-back', note: 'the same ball on the same line from 0.9 m: it shows the picture of the room every ball shares' },
  { id: 'ball-red', key: 'O1', size: [1200, 1200], study: `ball.${RED}.Medium`, note: 'one red mirror ball alone in the grey studio' },
  { id: 'ball-gold', key: 'O1g', size: [1200, 1200], study: `ball.${GOLD}.Medium`, note: 'one gold mirror ball alone in the grey studio' },
  // The three levels: the same ball and lens on pictures small enough that the middle and the far level are drawn.
  { id: 'level-near', key: 'O1g', size: [600, 600], study: `ball.${GOLD}.Medium`, levels: true, note: 'the near level, as drawn' },
  { id: 'level-mid', key: 'O1g', size: [200, 200], study: `ball.${GOLD}.Medium`, levels: true, note: 'the middle level, as drawn' },
  { id: 'level-far', key: 'O1g', size: [48, 48], study: `ball.${GOLD}.Medium`, levels: true, note: 'the far level, as drawn' },
];

const stale = staleDist();
if (stale) {
  console.error(`dress:views: dist/ is older than ${stale}. It would draw the last build, not the code as it is. Run npm run build first.`);
  process.exit(1);
}

if (process.argv.includes('--time')) {
  // A live picture eight times at one moment (the balls' pictures of the room stand), then eight times each a half
  // second on (the pictures are made anew each time): the middle one of each eight. At the first view, where every
  // ball is far and shows the shared picture, and at the lens of m2, where one ball holds a picture of its own.
  const mid = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
  const lenses = [['the first view', null], ['the lens of m2', (await foundCameras()).m2]];
  for (const look of [LOOK, 'fraser,room']) {
    const cap = await openCapture({ query: `format=preview&scene=blockout&look=${look}` });
    try {
      console.log(`look=${look}`);
      for (const [name, camera] of lenses) {
        const rows = await cap.page.evaluate(async (camera) => {
          const api = window.__CTB;
          api.setTheme('classic');
          const still = async (time) => {
            const t = performance.now();
            const r = await api.still({ tier: 'look', time, ...(camera ? { camera } : {}) });
            return { ms: performance.now() - t, draws: r.drawCalls, triangles: r.trianglesDrawn };
          };
          const balls = () => api.info().ornaments ?? null;
          const taken = () => (balls() ? [...balls().taken] : null);
          await still(0);
          await still(0);
          const t0 = taken();
          const same = [];
          for (let i = 0; i < 8; i += 1) same.push(await still(0));
          const t1 = taken();
          const anew = [];
          for (let i = 1; i <= 8; i += 1) anew.push(await still(i * 0.5));
          const t2 = taken();
          return { same, anew, taken: [t0, t1, t2], stats: balls() ? JSON.parse(JSON.stringify(balls())) : null };
        }, camera);
        console.log(` ${name}`);
        console.log(`  standing still: ${mid(rows.same.map((r) => r.ms)).toFixed(1)} ms a picture (eight: ${rows.same.map((r) => r.ms.toFixed(0)).join(' ')}), ${rows.same[7].draws} draw calls, ${rows.same[7].triangles} triangles`);
        console.log(`  each a half second on: ${mid(rows.anew.map((r) => r.ms)).toFixed(1)} ms a picture (eight: ${rows.anew.map((r) => r.ms.toFixed(0)).join(' ')}), ${rows.anew[7].draws} draw calls, ${rows.anew[7].triangles} triangles`);
        if (rows.stats) {
          console.log(`  pictures of the room taken [shared, own]: before ${rows.taken[0]}, after eight standing still ${rows.taken[1]}, after eight moved on ${rows.taken[2]}`);
          console.log(`  balls ${JSON.stringify(rows.stats)}`);
        }
      }
      if (cap.errors.length) console.log('errors on the page:\n' + cap.errors.join('\n'));
    } finally {
      await cap.close();
    }
  }
  process.exit(0);
}

const only = arg('only', null)?.split(',');
const tier = arg('tier', 'preview');
const scale = Number(arg('scale', '1'));
const dir = arg('out', join(root, 'out', 'work', 'dress', 'views'));
mkdirSync(dir, { recursive: true });
const wanted = VIEWS.filter((v) => (only ? only.includes(v.id) || (v.levels && only.includes('levels')) : !v.levels));
if (wanted.some((v) => v.find)) {
  const found = await foundCameras();
  for (const v of wanted) if (v.find) {
    v.camera = found[v.find];
    if (v.find === 'm1') v.swap = found.swap;
    console.log(`${v.id} lens at ${v.camera.position.map((x) => x.toFixed(3)).join(',')} looking at ${v.camera.target.map((x) => x.toFixed(3)).join(',')}, ${v.camera.fov} degrees`);
  }
}
const record = [];
const errors = [];
for (const study of [...new Set(wanted.map((v) => v.study ?? ''))]) {
  const cap = await openCapture({ query: `format=preview&scene=${study ? `study&study=${study}` : 'blockout'}&look=${LOOK}` });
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
          if (v.swap) {
            const design = api.info().design;
            api.setDesign({ ...design, ornaments: design.ornaments.map((o) => (o.at === v.swap.at ? { ...o, design: v.swap.design, finish: v.swap.finish } : o)) });
          }
          api.setView({ ...(api.info().view ?? {}), lightsOut: false, turn: 0, tilt: 0, closer: 0 });
        }
        return api.still({ tier, time: 0, ...(v.camera ? { camera: v.camera } : {}) }).then((r) => ({ ...r, balls: api.info().ornaments ? JSON.parse(JSON.stringify(api.info().ornaments)) : null }));
      }, { v, size, tier });
      const file = join(dir, `${v.id}.png`);
      await savePng(cap.page, file);
      const seconds = (Date.now() - started) / 1000;
      record.push({ id: v.id, key: v.key, note: v.note, file: file.slice(root.length + 1), ...size, tier, seconds, samples: result.samples, drawCalls: result.drawCalls, trianglesDrawn: result.trianglesDrawn, balls: result.balls, ...(v.camera ? { camera: v.camera } : {}), ...(v.swap ? { swap: v.swap } : {}) });
      console.log(`${v.id.padEnd(10)} beside ${(v.key ?? '').padEnd(5)} ${size.width}x${size.height}  ${seconds.toFixed(1)} s  ${result.drawCalls} draw calls  ${result.trianglesDrawn} triangles${result.balls ? `  balls by level ${result.balls.levels.join('/')}, ${result.balls.draws} draws of theirs` : ''}`);
    }
    errors.push(...cap.errors);
  } finally {
    await cap.close();
  }
}
if (errors.length) console.log('errors on the page:\n' + errors.join('\n'));
writeFileSync(join(dir, 'views.json'), JSON.stringify(record, null, 1) + '\n');
if (errors.length) process.exit(1);
