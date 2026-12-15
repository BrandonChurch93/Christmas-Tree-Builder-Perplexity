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
//   m1-own     the lens the M1 pair is judged at: M1's measures on a red mirror ball whose stem runs
//              across the picture (--m1-own-at N names the hang point)                                beside M1
//   ball-red   one ball alone in the grey studio (src/world/ornaments/study.ts)                       beside O1
//   ball-gold  the same in gold                                                                       beside O1g
//   levels     the gold ball alone at the three sizes its three levels are drawn at
// --time draws nothing to a file: it times a live picture of the first view standing still and with the balls'
// picture of the room made anew, with the real ornaments and with their stand-ins.
// --live draws frames as the live app draws them and tells their draws and triangles; --alone draws one film frame
// after another and fresh, and tells whether the two are the same picture.
// --tag T goes into the file names; --samples N draws a view with that many samples in place of the tier's;
// --bare draws the views with the stand-ins in place of the real ornaments, so a view's own cost can be read off.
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
// --bare: the same views with the stand-ins in place of the real ornaments, so a view's own cost can be read off.
// --lights: the strand as the look builds it (the lights word), on a tree that holds that part: the ball then
// stands in the strand's own light. The design is made with the word on, as the page makes it.
// --look W: the look word whole, in place of the one put together here (all: every real unit, the trimmings too).
const ASKED = arg('look', '');
const LIGHTS = process.argv.includes('--lights') || ASKED.split(',').some((w) => w === 'all' || w === 'lights');
const LOOK = ASKED || (process.argv.includes('--bare') ? 'fraser,room' : 'fraser,room,ornaments') + (LIGHTS ? ',lights' : '');
// --tag is put into the file names, so two pictures of one view stand side by side.
const TAG = arg('tag', '');
const ADDRESS = `look=${LOOK}`;
const config = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
const cam = (position, target, fov, aperture = 0) => ({
  position, target, fov, aperture,
  focus: Math.hypot(position[0] - target[0], position[1] - target[1], position[2] - target[2]),
});

/** m2: the Large gold mirror balls of a design, the one that stands most squarely between the trunk and the
 * firebox's mouth with the clearest sight; the lens on the line from the ball to the mouth. */
async function m2Pick(load, design, tree, twigs) {
  const { ballsOf, goldOf, BALL_FINISH } = await load('/src/scenes/filmDriver.ts');
  const { ornamentCentre, ORNAMENT_WIDTH } = await load('/src/world/ornaments/standin.ts');
  const { inTheWay } = await load('/src/world/study/firstBall.ts');
  const { roomPlan, inWorld } = await load('/src/world/rooms/plan.ts');
  const plan = roomPlan('living');
  const firebox = plan.boxes.find((b) => b.name === 'firebox');
  if (!firebox) throw new Error('dress:views: the living room has no firebox to turn the lens of m2 from');
  const mouth = inWorld(plan, firebox.at);
  const gold = ballsOf(design, config.catalogue, goldOf(design, config.catalogue), BALL_FINISH).filter((o) => o.size === 'Large');
  const rows = gold.map((o) => {
    const c = ornamentCentre(tree, { at: o.at, family: 'glass', size: o.size });
    const to = [mouth[0] - c[0], mouth[1] - c[1], mouth[2] - c[2]];
    const far = Math.hypot(...to);
    // The lens stands on the line from the ball's middle to the mouth and looks a little over the middle, so the cap and the hook are in the picture.
    const at = (off, aperture) => cam([c[0] + (to[0] / far) * off, c[1] + (to[1] / far) * off, c[2] + (to[2] / far) * off], [c[0], c[1] + 0.012, c[2]], 30, aperture);
    // The lens is set sharp on the ball's own face, a little inside it, where the room's small picture stands in the glass, and its opening is small: the pits in the silver and the room are sharp together, as M2 has them.
    const lens = { ...at(0.24, 0.003), focus: 0.24 - 0.4 * (ORNAMENT_WIDTH[o.size] / 2) };
    // The same line from 0.9 m: the ball is then under the width at which it takes a picture of its own, and shows the picture every ball shares.
    const back = at(0.9, 0);
    const side = (c[0] * mouth[0] + c[2] * mouth[2]) / (Math.hypot(c[0], c[2]) * Math.hypot(mouth[0], mouth[2]));
    return { o, c, lens, back, side, blocked: inTheWay(twigs, lens) };
  }).sort((a, b) => (a.blocked - b.blocked) || (b.side - a.side));
  for (const r of rows) console.log(`m2 could take hang point ${r.o.at}: toward the hearth ${r.side.toFixed(2)} (1 is straight toward it), in the way ${r.blocked.toFixed(2)}`);
  const pick = rows.find((r) => r.side > 0.3) ?? rows[0];
  if (!pick) throw new Error('dress:views: the design hangs no Large gold mirror ball for m2');
  console.log(`m2: hang point ${pick.o.at}, a ${pick.o.size} ${pick.o.colour} ${pick.o.design} ball in ${pick.o.finish}, its middle at ${pick.c.map((v) => v.toFixed(3)).join(',')}; the firebox's mouth at ${mouth.map((v) => v.toFixed(2)).join(',')}`);
  return pick;
}

/** The lenses that are found by what hangs on the tree: m1 by the look unit's own rule, m2 by the hearth. */
async function foundCameras() {
  return withModules(async (load) => {
    const { setLook } = await load('/src/core/lookSettings.ts');
    setLook('fraser', true);
    if (LIGHTS) setLook('lights', true);
    try {
      const { growTree, hangPoint } = await load('/src/world/tree/grow.ts');
      const { drawnTwigs } = await load('/src/world/tree/fraser.ts');
      const { themeDesign } = await load('/src/scenes/themes.ts');
      const { ballsOf, FIRST_COLOUR, BALL_FINISH } = await load('/src/scenes/filmDriver.ts');
      const { ornamentCentre, ORNAMENT_WIDTH } = await load('/src/world/ornaments/standin.ts');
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
      const pick = await m2Pick(load, design, tree, twigs);
      // m1-own: the lens the M1 pair is judged at, the dressing's own, set to M1's measures: the ball 43.5 per cent
      // of the frame's width and right of its middle, 55 per cent of its height in the frame (0.45 under the bottom
      // edge, read anew at 2:00 AM MT, Dec 13, by a circle laid on M1; 51 per cent before), the lens 9 degrees
      // over the ball's middle. It stands on a real red ball whose hook lies over its stem, where that stem runs
      // across the sight (above 0.75) with a clear sight; of such balls the one whose stem runs most level. The stem
      // wins over the face: of its clear lenses those with the stem most across, and of them the one that stands
      // nearest the way to the fire, so that the face holds what it can of the hearth. MEASURED at 9:30 PM over every
      // red ball of the theme and 72 lenses round each: no hang point shows the fire in the ball's face.
      const { isReal, placeBall } = await load('/src/world/ornaments/build.ts');
      const { hookOf } = await load('/src/world/ornaments/balls.ts');
      const { familyOf } = await load('/src/app/design.ts');
      const { lookSettings } = await load('/src/core/lookSettings.ts');
      const plan = roomPlan('living');
      const fireBox = plan.boxes.find((b) => b.name === 'fire');
      if (!fireBox) throw new Error('dress:views: the living room has no fire to turn the lens of m1-own to');
      const fire = inWorld(plan, fireBox.at);
      const M1 = { wide: 0.435, cut: 0.55, side: 0.235, over: 9, fov: lookSettings.firstBall.fov, across: 0.75 };
      const lensOf = (c, width, az, focusAt) => {
        const frameW = width / M1.wide;
        const frameH = (frameW * 893) / 1600;
        const far = frameH / (2 * Math.tan((M1.fov * Math.PI) / 360));
        const over = (M1.over * Math.PI) / 180;
        const position = [c[0] + far * Math.cos(over) * Math.cos(az), c[1] + far * Math.sin(over), c[2] + far * Math.cos(over) * Math.sin(az)];
        // The frame's right, level: the sight turned a quarter to the right.
        const sight = [c[0] - position[0], c[2] - position[2]];
        const n = Math.hypot(sight[0], sight[1]);
        const right = [-sight[1] / n, 0, sight[0] / n];
        const target = [c[0] - right[0] * M1.side * frameW, c[1] + width / 2 - M1.cut * width + frameH / 2, c[2] - right[2] * M1.side * frameW];
        // Sharp on the hook's foot, the opening as the look lens's for its distance.
        const focus = Math.hypot(position[0] - focusAt[0], position[1] - focusAt[1], position[2] - focusAt[2]);
        return { position, target, fov: M1.fov, aperture: (lookSettings.firstBall.aperture * far) / lookSettings.firstBall.distance, focus };
      };
      const reds = design.ornaments
        .map((o) => (o.at === swap.at ? { ...o, design: swap.design, finish: swap.finish } : o))
        .filter((o) => o.colour === FIRST_COLOUR)
        .map((o) => ({ o, ask: { at: o.at, family: familyOf(o.design, config.catalogue), size: o.size, colour: '#ffffff', finish: o.finish } }))
        .filter((x) => isReal(x.ask));
      const ownAsk = Number(arg('m1-own-at', '-1'));
      const own = [];
      for (const { o, ask } of reds) {
        if (ownAsk >= 0 && o.at !== ownAsk) continue;
        const ball = placeBall(tree, ask);
        const hook = hookOf(ball);
        if (!hook.seated || !ball.stem) continue;
        const c = ball.centre;
        const d = ball.stem.dir;
        const toFire = Math.atan2(fire[2] - c[2], fire[0] - c[0]);
        const clear = [];
        for (let k = 0; k < 72; k += 1) {
          const az = (k * 5 * Math.PI) / 180;
          const along = d[0] * Math.cos(az) + d[2] * Math.sin(az);
          // How much of the stem's run lies across the sight (1: all of it).
          const across = Math.hypot(d[0] - Math.cos(az) * along, d[2] - Math.sin(az) * along);
          const lens = lensOf(c, ball.radius * 2, az, hook.foot);
          if (across <= M1.across || inTheWay(twigs, lens) > 0) continue;
          const off = Math.abs(((((az - toFire) * 180) / Math.PI + 540) % 360) - 180);
          clear.push({ lens, across, off, az: k * 5 });
        }
        // The stem wins: of the clear lenses those within 0.03 of the most across, and of them the nearest the fire.
        const most = Math.max(0, ...clear.map((x) => x.across));
        const best = clear.filter((x) => x.across >= most - 0.03).sort((a, b) => a.off - b.off)[0];
        if (best) own.push({ o, ...best, tilt: Math.abs(d[1]), length: hook.length });
      }
      own.sort((a, b) => a.tilt - b.tilt);
      for (const x of own.slice(0, 6)) console.log(`m1-own could take hang point ${x.o.at} (${x.o.size} ${x.o.design} in ${x.o.finish}): stem off level ${x.tilt.toFixed(2)}, across ${x.across.toFixed(2)} at the lens ${x.off.toFixed(0)} degrees off the way to the fire, hook ${(x.length * 1000).toFixed(1)} mm`);
      const ownPick = own[0];
      if (!ownPick) throw new Error('dress:views: no real red ball hangs seated on a stem that runs across a clear sight for m1-own');
      console.log(`m1-own: hang point ${ownPick.o.at}, a ${ownPick.o.size} ${ownPick.o.colour} ${ownPick.o.design} ball in ${ownPick.o.finish}, the lens at ${ownPick.az} degrees round it`);
      return { m1, m2: pick.lens, 'm2-back': pick.back, 'm1-own': ownPick.lens, swap, found: { m1: first, m2: pick.o, 'm1-own': ownPick.o } };
    } finally {
      setLook('fraser', false);
      if (LIGHTS) setLook('lights', false);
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
  { id: 'm1-own', key: 'M1', size: [1600, 893], find: 'm1-own', swap: true, note: 'the lens the M1 pair is judged at: M1\'s measures on a red mirror ball whose stem runs across the picture' },
  { id: 'ball-red', key: 'O1', size: [1200, 1200], study: `ball.${RED}.Medium`, note: 'one red mirror ball alone in the grey studio' },
  { id: 'ball-gold', key: 'O1g', size: [1200, 1200], study: `ball.${GOLD}.Medium`, note: 'one gold mirror ball alone in the grey studio' },
  // The three levels: the same ball and lens on pictures small enough that the middle and the far level are drawn.
  { id: 'level-near', key: 'O1g', size: [600, 600], study: `ball.${GOLD}.Medium`, levels: true, note: 'the near level, as drawn' },
  { id: 'level-mid', key: 'O1g', size: [200, 200], study: `ball.${GOLD}.Medium`, levels: true, note: 'the middle level, as drawn' },
  // The cap, the loop and the hook at each size: the ball alone with its hook over a stem that is not drawn, the lens close on the cap.
  ...['Small', 'Medium', 'Large'].map((size) => {
    const top = { Small: 0.025, Medium: 0.0335, Large: 0.045 }[size];
    return { id: `cap-${size.toLowerCase()}`, key: 'M1', size: [900, 900], study: `ball.${GOLD}.${size}.hook`, camera: cam([0.09, top + 0.035, 0.2], [0, top + 0.01, 0], 14, 0), note: `the cap, the loop and the hook of a ${size} ball, alone in the grey studio` };
  }),
  // The plain cup beside M1's: a Small red ball alone, the lens close on the cap, its marks laid by the number 4,
  // which turns the cup's scuffed patch to the lens (63 degrees round, the lens stands at 66).
  { id: 'cap-m1', key: 'M1', size: [900, 900], study: `ball.${RED}.Small.hook.seed4`, camera: cam([0.09, 0.025 + 0.035, 0.2], [0, 0.025 + 0.01, 0], 14, 0), note: 'the plain cup of a Small red ball with its loop and its hook, alone in the grey studio, the scuffed patch turned to the lens' },
  { id: 'level-far', key: 'O1g', size: [48, 48], study: `ball.${GOLD}.Medium`, levels: true, note: 'the far level, as drawn' },
];

const stale = staleDist();
if (stale) {
  console.error(`dress:views: dist/ is older than ${stale}. It would draw the last build, not the code as it is. Run npm run build first.`);
  process.exit(1);
}

if (process.argv.includes('--time')) {
  // What the balls' pictures of the room cost a film frame in time: the same still at the lens of m2, at the tier
  // asked for, five times each a half second on (so all twelve faces are taken anew each time), with the real
  // ornaments and with their stand-ins (no picture is taken). The middle one of each five; this machine's time.
  const mid = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
  const camera = (await foundCameras()).m2;
  const tier = arg('tier', 'preview');
  for (const look of [LOOK, 'fraser,room']) {
    const cap = await openCapture({ query: `format=preview&scene=blockout&look=${look}` });
    try {
      const rows = await cap.page.evaluate(async ({ camera, tier }) => {
        const api = window.__CTB;
        api.setFormat({ width: 1600, height: 893 });
        api.setTheme('classic');
        api.setView({ ...(api.info().view ?? {}), lightsOut: false, turn: 0, tilt: 0, closer: 0 });
        const list = [];
        await api.still({ tier, time: 0, camera });
        for (let i = 1; i <= 5; i += 1) {
          const r = await api.still({ tier, time: i * 0.5, camera });
          const b = api.info().ornaments;
          list.push({ ms: r.ms, draws: r.drawCalls, triangles: r.trianglesDrawn, samples: r.samples, faces: b ? b.frame.faces : 0 });
        }
        return list;
      }, { camera, tier });
      console.log(`look=${look}, tier ${tier}, 1600x893, the lens of m2: ${mid(rows.map((r) => r.ms)).toFixed(0)} ms a frame in the middle (five: ${rows.map((r) => r.ms.toFixed(0)).join(' ')}), ${rows[4].samples} samples, ${rows[4].draws} draw calls and ${rows[4].triangles} triangles in the first sample, ${rows[4].faces} faces of the room taken in the frame; on this machine's software drawing`);
      if (cap.errors.length) console.log('errors on the page:\n' + cap.errors.join('\n'));
    } finally {
      await cap.close();
    }
  }
  process.exit(0);
}

if (process.argv.includes('--alone')) {
  // A film frame's pictures of the room hang on its own time alone: frame B drawn after frame A on one load is,
  // pixel for pixel, frame B drawn first on a fresh load. With the real fir, room and ornaments on.
  const [a, b] = [Number(arg('a', '900')), Number(arg('b', '1200'))];
  const tier = arg('tier', 'preview');
  const load = async (list) => {
    const cap = await openCapture({ query: `format=preview&scene=blockout&${ADDRESS}` });
    try {
      const out = [];
      for (const f of list) {
        out.push(await cap.page.evaluate(async ({ f, tier }) => {
          const api = window.__CTB;
          const r = await api.frame(f, tier);
          const balls = api.info().ornaments;
          return { frame: f, hash: r.hash, draws: r.drawCalls, ms: r.ms, faces: balls ? balls.frame.faces : 0, inSight: balls ? balls.levels.reduce((x, y) => x + y, 0) : 0, own: balls ? balls.own : null };
        }, { f, tier }));
      }
      if (cap.errors.length) throw new Error(cap.errors.join('\n'));
      return out;
    } finally {
      await cap.close();
    }
  };
  const after = await load([a, b]);
  const fresh = await load([b]);
  const same = after[1].hash === fresh[0].hash;
  for (const r of [...after, ...fresh]) console.log(`frame ${r.frame}: hash ${r.hash}, ${r.draws} draw calls, ${r.faces} faces of the room taken, ${r.inSight} real balls in sight, own picture for ball ${r.own}, ${(r.ms / 1000).toFixed(1)} s`);
  console.log(`frame ${b} after frame ${a}, and frame ${b} on a fresh load: ${same ? 'the same picture' : 'DIFFERENT'}${after[1].faces === 0 ? '  (NO FACE WAS TAKEN in that frame: it shows nothing of the balls)' : ''}`);
  process.exit(same && after[1].faces > 0 ? 0 : 1);
}

if (process.argv.includes('--live')) {
  // What a frame of the live app costs with the balls' pictures of the room spread over its frames: a run of
  // frames a sixtieth of a second apart at each level, through api.live. The worst frame's draw calls and
  // triangles stand beside the level's limits; the time is this machine's and is told as such.
  const found = await foundCameras();
  // --levels and --lens: a part of the run alone, where a sitting is too short for all of it.
  const lensAsk = arg('lens', '');
  const lenses = [['the app\'s own first view', null], ['the lens of m2', found.m2]].filter((l, i) => !lensAsk || (lensAsk === 'first') === (i === 0));
  const frames = Number(arg('frames', '20'));
  const mid = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
  const out = [];
  let bad = 0;
  const cap = await openCapture({ query: `format=preview&scene=blockout&${ADDRESS}` });
  try {
    for (const level of arg('levels', 'high,medium,low').split(',')) {
      const limit = config.levels[level];
      for (const [name, camera] of lenses) {
        const rows = await cap.page.evaluate(async ({ camera, level, frames, run }) => {
          const api = window.__CTB;
          api.setTheme('classic');
          api.setLevel(level);
          const list = [];
          // Each run begins ten seconds on from the run before it, so every picture is due at its start.
          const from = 100 + 10 * run;
          for (let i = 0; i < frames; i += 1) {
            const r = await api.live({ time: from + i / 60, ...(camera ? { camera } : {}) });
            const b = api.info().ornaments;
            list.push({ ms: r.ms, draws: r.drawCalls, triangles: r.trianglesDrawn, faces: b ? b.frame.faces : 0, faceDraws: b ? b.frame.draws : 0, faceTriangles: b ? b.frame.triangles : 0, drawn: b ? b.drawn : null, own: b ? b.own : null, taken: b ? [...b.taken] : null, levels: b ? [...b.levels] : null });
          }
          return list;
        }, { camera, level, frames, run: out.length });
        const worst = rows.reduce((a, b) => (b.draws > a.draws ? b : a));
        const worstTriangles = Math.max(...rows.map((r) => r.triangles));
        const plain = rows.filter((r) => r.faces === 0);
        const firstDrawn = rows.findIndex((r) => r.drawn === true);
        const firstOwn = rows.findIndex((r) => r.own !== null && r.own >= 0);
        const over = worst.draws > limit.maxDrawCalls || worstTriangles > limit.maxTriangles;
        if (over) bad += 1;
        const row = {
          level, lens: name, frames, worstDraws: worst.draws, worstFaceDraws: Math.max(...rows.map((r) => r.faceDraws)), mostFacesInAFrame: Math.max(...rows.map((r) => r.faces)),
          drawsWithNoFace: plain.length ? Math.max(...plain.map((r) => r.draws)) : null, trianglesWithNoFace: plain.length ? Math.max(...plain.map((r) => r.triangles)) : null, worstFaceTriangles: Math.max(...rows.map((r) => r.faceTriangles)), perFrame: rows.map((r) => [r.faces, r.draws, r.triangles, r.faceDraws, r.faceTriangles]), framesWithAFace: rows.length - plain.length, worstTriangles, limitDraws: limit.maxDrawCalls, limitTriangles: limit.maxTriangles,
          inside: !over, ballsFirstDrawnAtFrame: firstDrawn, ownPictureFirstShownAtFrame: firstOwn, taken: rows[rows.length - 1].taken, levels: rows[rows.length - 1].levels, msMiddle: mid(rows.map((r) => r.ms)), msWorst: Math.max(...rows.map((r) => r.ms)),
        };
        out.push(row);
        console.log(`${level.padEnd(6)} ${name.padEnd(24)} worst frame ${row.worstDraws} draws (limit ${row.limitDraws}), of them ${row.worstFaceDraws} a face's, ${row.mostFacesInAFrame} face a frame at most; a frame with no face ${row.drawsWithNoFace}; ${row.framesWithAFace} of ${frames} frames took a face; worst ${row.worstTriangles} triangles (limit ${row.limitTriangles}); balls first drawn at frame ${firstDrawn}, own picture first shown at frame ${firstOwn}; pictures made whole [shared, own] ${row.taken}; ${row.msMiddle.toFixed(0)} ms a frame in the middle, ${row.msWorst.toFixed(0)} at worst, on this machine's software drawing${over ? '  OVER' : ''}`);
      }
    }
    if (cap.errors.length) console.log('errors on the page:\n' + cap.errors.join('\n'));
  } finally {
    await cap.close();
  }
  const dir = arg('out', join(root, 'out', 'work', 'dress', 'views'));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `live${TAG ? `.${TAG}` : ''}.json`), JSON.stringify(out, null, 1) + '\n');
  process.exit(bad ? 1 : 0);
}

const only = arg('only', null)?.split(',');
const tier = arg('tier', 'preview');
const scale = Number(arg('scale', '1'));
const dir = arg('out', join(root, 'out', 'work', 'dress', 'views'));
mkdirSync(dir, { recursive: true });
const wanted = VIEWS.filter((v) => (only ? only.includes(v.id) || (v.levels && only.includes('levels')) || (v.id.startsWith('cap-') && only.includes('caps')) : !v.levels));
if (wanted.some((v) => v.find)) {
  const found = await foundCameras();
  for (const v of wanted) if (v.find) {
    v.camera = found[v.find];
    if (v.find === 'm1' || v.find === 'm1-own') v.swap = found.swap;
    console.log(`${v.id} lens at ${v.camera.position.map((x) => x.toFixed(3)).join(',')} looking at ${v.camera.target.map((x) => x.toFixed(3)).join(',')}, ${v.camera.fov} degrees`);
  }
}
const record = [];
const errors = [];
for (const study of [...new Set(wanted.map((v) => v.study ?? ''))]) {
  const cap = await openCapture({ query: `format=preview&scene=${study ? `study&study=${study}` : 'blockout'}&${ADDRESS}` });
  try {
    for (const v of wanted.filter((x) => (x.study ?? '') === study)) {
      const size = { width: Math.round(v.size[0] * scale), height: Math.round(v.size[1] * scale) };
      const started = Date.now();
      const result = await cap.page.evaluate(({ v, size, tier, samples }) => {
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
        return api.still({ tier, time: 0, ...(samples ? { samples } : {}), ...(v.camera ? { camera: v.camera } : {}) }).then((r) => ({ ...r, balls: api.info().ornaments ? JSON.parse(JSON.stringify(api.info().ornaments)) : null }));
      }, { v, size, tier, samples: Number(arg('samples', '0')) });
      const file = join(dir, `${v.id}${TAG ? `.${TAG}` : ''}.png`);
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
writeFileSync(join(dir, `views${TAG ? `.${TAG}` : ''}.json`), JSON.stringify(record, null, 1) + '\n');
if (errors.length) process.exit(1);
