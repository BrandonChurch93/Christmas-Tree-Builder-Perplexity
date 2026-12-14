#!/usr/bin/env node
// npm run look:views -- [--only t1c,m1] [--tier preview] [--scale 1] [--out out/work/look/views]
// With --only m1 (or another view that finds the first ball): --lens x,y,z --target x,y,z stands the lens at a told place.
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
// The film frames the bare and the lights only views take (cut/shots.json): the last frame of S02, the bare tree,
// where the crane has settled on the hero framing; and a frame of S05, light colours, in its first beat (warm white).
const BARE_FRAME = 239;
const LIGHTS_FRAME = 425;
/** A frame of S06 (the close ornament): the lens stands near a ball, with lit needles out of focus behind it. */
const CLOSE_FRAME = 599;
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
// What a quality level asks of a tree, in thousandths: its triangles over the best level's (src/scenes/levels.ts, levelAsk).
const LEVELS = JSON.parse(readFileSync(new URL('../config/showcase.json', import.meta.url), 'utf8')).levels;
// The widths, in pixels of a picture 1080 high, at which the views pick-* show a bulb's glass.
const PICK_WIDTHS = [6, 8, 9, 10, 11, 12, 13, 14, 16, 20, 28];
const LEVEL_DETAIL = Object.fromEntries(['high', 'medium', 'low'].map((l) => [l, Math.round(Math.min(1, LEVELS[l].maxTriangles / LEVELS.high.maxTriangles) * 1000)]));
// The most triangles the hero wide may draw: the number is the look's own setting, and this line fails over it.
const HERO_LIMIT = Number(/heroTriangles:\s*([0-9]+)/.exec(readFileSync(new URL('../src/core/lookSettings.ts', import.meta.url), 'utf8'))?.[1] ?? NaN);
// The trial word size draws every shoot of a wider crown: the hero has a second limit for it, held under the words
// fraser,lights,boughs,size and no other. Where the settings name none, those words are told beside the level's limits.
const HERO_LIMIT_SIZE = Number(/heroTrianglesSize:\s*([0-9]+)/.exec(readFileSync(new URL('../src/core/lookSettings.ts', import.meta.url), 'utf8'))?.[1] ?? NaN);
const STUDY_GAIN = /studyTreeGain:\s*([0-9.]+)/.exec(readFileSync(new URL('../src/core/lookSettings.ts', import.meta.url), 'utf8'))?.[1] ?? 'unknown';
/** The tree study's lamps, read from the look settings so a label names them as they stand. */
const STUDY_LAMPS = (() => {
  const text = readFileSync(new URL('../src/core/lookSettings.ts', import.meta.url), 'utf8');
  const study = text.slice(text.indexOf('    study: {'));
  const first = (name) => new RegExp(`name: '${name}'[^\\n]*colour: \\[([0-9.]+)`).exec(study)?.[1] ?? 'unknown';
  const sky = /skyUp: \[([0-9.]+)/.exec(study)?.[1] ?? 'unknown';
  // The whole tree study's key stands in two halves: the label says how far left of the lens each stands, in degrees.
  const halves = /studyTreeKey: \{ at: \[\[([-0-9., ]+)\], \[([-0-9., ]+)\]\]/.exec(text);
  const left = (at) => { const [x, , z] = at.split(',').map(Number); return Math.round((Math.atan2(-x, z) * 180) / Math.PI); };
  // The key's strength against the study's own and the two angles of its fall off, when the settings name them.
  const times = /studyTreeKey: \{[^\n]*times: ([0-9.]+)/.exec(text)?.[1];
  const spread = /studyTreeKey: \{[^\n]*spread: \[([0-9.]+), ([0-9.]+)\]/.exec(text);
  const strength = `${first('key')}${times ? ` x ${times}` : ''}`;
  const edge = spread ? `, full to ${spread[1]} deg, none past ${spread[2]}` : '';
  const key = halves ? `key ${strength} in halves ${left(halves[1])}, ${left(halves[2])} deg left${edge}` : `key ${strength}`;
  return `${key}, fill ${first('fill')}, behind ${first('behind')}, sky ${sky}`;
})();

/** The under study's own lamp (src/world/study/under.ts), read from that file so a label names it as it stands. */
const UNDER_LAMP = (() => {
  const text = readFileSync(new URL('../src/world/study/under.ts', import.meta.url), 'utf8');
  const colour = /colour: \[([0-9., ]+)\]/.exec(text)?.[1] ?? 'unknown';
  const sky = /skyUp: \[([0-9.]+)/.exec(text)?.[1] ?? 'unknown';
  return `the study's own lamp ${colour} a metre off on the lens's side, 15 deg over the twig's level, as a panel half a metre square; sky ${sky}; gain 1`;
})();

// m1, m2 and close find their place by what hangs there (firstBallCamera below), not by a number.
/**
 * The camera of m1: it finds the first red glass ball of the design the page shows, as the film finds its first
 * ornament (src/scenes/filmDriver.ts), but among the red glass balls it takes one whose hang point is under a drawn
 * twig between the skirt and the open top, on the side the room's lens sees: the one with the clearest sight
 * first, then the one whose twig runs most nearly across the view. It frames as M1 does: level with the cap of the ball, the twig across the upper part of the
 * picture, the hook under it, and the upper half of the ball.
 */
/** The lens of m2 before its ball: how far off the ball's middle, its field, its opening and its lift in degrees. */
const M2_LENS = { distance: 0.24, fov: 30, aperture: 0.006, lift: 4 };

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
    const { setLook, lookOn, lookFromAddress } = await load('/src/core/lookSettings.ts');
    // The words the page was opened with are set here too, so that the tree grown here is the tree the page draws
    // and a hang point's number names the same place in both. The design read from the page above already holds
    // each ball where the page hangs it, moved off the strand's wire where the page moves it.
    // The words are read by the page's own reader, so no word is read twice in two ways.
    const off = () => { for (const part of ['fraser', 'room', 'lights']) setLook(part, false); };
    off();
    if (look && look !== 'off') lookFromAddress(`?look=${look}`);
    const on = lookOn('fraser');
    const { growTree, hangPoint } = await load('/src/world/tree/grow.ts');
    const { drawnTwigs } = await load('/src/world/tree/fraser.ts');
    const { ballsOf, pickBall, filmSubjects, FIRST_COLOUR, BALL_FAMILY } = await load('/src/scenes/filmDriver.ts');
    const { ornamentCentre } = await load('/src/world/ornaments/standin.ts');
    const { firstBallChoices, levelCamera, nearestTwig, inTheWay } = await load('/src/world/study/firstBall.ts');
    const tree = growTree(design.species, design.heightFt, config.seed);
    const h = tree.height;
    const twigs = on && design.species === 'fraser' ? drawnTwigs(tree) : tree.twigs;
    const redAll = ballsOf(design, config.catalogue, FIRST_COLOUR, null).filter((o) => o.colour === FIRST_COLOUR);
    // m1 takes only a ball the ornaments draw real: which ones are real is the ornaments' own word (isReal reads
    // the entry real of their settings), so the view follows the dressing as finishes come.
    const { isReal } = await load('/src/world/ornaments/build.ts');
    const redReal = redAll.filter((o) => isReal({ ...o, family: BALL_FAMILY }));
    // The rule itself lives in src/world/study/firstBall.ts, where tests/world-first-ball.test.ts holds it.
    const twigGap = (p) => nearestTwig(twigs, p).gap;
    const level = (p, o) => levelCamera(tree, p, o);
    const underReal = firstBallChoices(tree, twigs, redReal);
    // With no red ball drawn real under a twig by the rule, the tool says so and the rule is not loosened: the
    // view then shows the rule's ball among all the red ones, a stand-in.
    if (!underReal.length) console.log(`m1: no ${FIRST_COLOUR} ball the ornaments draw real passes the rule: the design hangs ${redAll.length} ${FIRST_COLOUR} balls, ${redReal.length} of them drawn real, 0 of those under a twig by the rule; the ball shown is a stand-in`);
    const under = underReal.length ? underReal : firstBallChoices(tree, twigs, redAll);
    for (const x of under) console.log(`m1 could take hang point ${x.o.at}: ${x.o.size}, out ${x.out.toFixed(2)}, across ${x.across.toFixed(2)}, in the way ${x.blocked.toFixed(1)}`);
    const ball = under[0]?.o ?? pickBall(design, config.catalogue, tree, { colour: FIRST_COLOUR, low: h * 0.4, high: h * 0.62 });
    if (!ball) { off(); throw new Error('look:views: the design hangs no ball for m1 to find'); }
    const p = hangPoint(tree, ball.at);
    const centre = ornamentCentre(tree, { at: ball.at, family: 'glass', size: ball.size });
    const camera = level(p, ball);
    console.log(`m1: hang point ${ball.at}, a ${ball.size} ${ball.colour} ${ball.finish} ball at ${(p.y / h).toFixed(2)} of the height, its twig ${(under[0]?.across ?? 0).toFixed(2)} across the view (1 is square across), ${under.length} to choose from, lens at the cap's height ${camera.position[1].toFixed(3)} m aiming at ${camera.target[1].toFixed(3)} m`);
    const gap = twigGap(p);
    // The ball of m2 is the ball of the film's own shot of it (S10): gold and mirror by choice, never the first
    // ornament, and in a room with a fire the one that hangs most toward the fire, so that its face holds the
    // firebox. The film's subjects name it and the level way its lens stands off it; the lens here stands that way
    // at M2's distance, lifted a little.
    const subjects = filmSubjects(design, config);
    const middle = subjects.ball;
    const gold = design.ornaments.find((o) => {
      const c = ornamentCentre(tree, { at: o.at, family: 'glass', size: o.size });
      return Math.hypot(c[0] - middle[0], c[1] - middle[1], c[2] - middle[2]) < 1e-6;
    }) ?? null;
    const l = (M2_LENS.lift * Math.PI) / 180;
    const way = subjects.ballOut;
    const stand = [middle[0] + way[0] * Math.cos(l) * M2_LENS.distance, middle[1] + Math.sin(l) * M2_LENS.distance, middle[2] + way[2] * Math.cos(l) * M2_LENS.distance];
    const second = { camera: cam(stand, middle, M2_LENS.fov, M2_LENS.aperture), found: { at: gold?.at ?? null, design: gold?.design ?? null, colour: gold?.colour ?? null, finish: gold?.finish ?? null, size: gold?.size ?? null, centre: middle, lensWay: way } };
    console.log(gold
      ? `m2: the film's own ball of S10, hang point ${gold.at}, a ${gold.size} ${gold.colour} ${gold.design} ball in ${gold.finish} at ${(middle[1] / h).toFixed(2)} of the height; the lens ${M2_LENS.distance} m off its middle on the film's way, lifted ${M2_LENS.lift} degrees`
      : `m2: the film names no gold mirror ball on this tree; the lens looks at the place its S10 looks at`);
    off();
    return { camera, second, found: { at: ball.at, colour: ball.colour, finish: ball.finish, size: ball.size, hang: [p.x, p.y, p.z], centre, twigGap: gap, outShare: under[0]?.out ?? null, turn: under[0]?.turn ?? null, inTheWay: under[0]?.blocked ?? null, candidates: under.length, underTwig: under.length > 0, redBalls: redAll.length, redBallsReal: redReal.length } };
  });
}
/** The most balls one picture of the hang points carries: the most ornaments a design may hold. */
/** The lens of the seat view: how far beside the shoot it stands, how far over the frame's middle, its angle and opening. */
const SEAT_LENS = { distance: 0.2, lift: -0.035, over: 0.012, fov: 24, aperture: 0.0008 };
const HANG_MOST = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8')).catalogue.ornamentMax;

/**
 * The designs of the views that show the hang points (kit/REQUESTS.md, row 97): on the real fir at the view's
 * height, lights on, no garland, no gifts, a Medium ball like the design's first red glass ball at every hang point
 * the tree marks as free or with at most two shoots before a Medium ball, the freest first and of those the
 * outermost, HANG_MOST at most. A point where the page's own placing rule would not let the ball stay (in the way
 * of the strand's wire, or touching a ball hung before it) is passed over and counted, so every ball in the
 * picture hangs at a marked point. A view with hang 'today' takes the same count of balls evenly through the list
 * from the foot to the top instead: run it with --pick off on a page built with hangPick.on false, and it is the
 * list as it was before the choice. A view with hang 'bands' shares the balls over the three thirds of the height as
 * the fir's surface is shared over them and keeps them a width and a half apart. A view with hang 'near' hangs one ball alone, at a point marked free that the
 * rule of m1 finds, and stands the lens of m1 before it.
 */
async function hangDesigns(look, views) {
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
  await withModules(async (load) => {
    const { setLook, lookSettings, LOOK_TRIALS, LOOK_KEPT, lookAsked, lookLeftOut } = await load('/src/core/lookSettings.ts');
    const { growTree, hangBeforeAt, hangPoint, reachAt, TWIG_FLOATS, HANG_DROP } = await load('/src/world/tree/grow.ts');
    const { ballsOf, FIRST_COLOUR } = await load('/src/scenes/filmDriver.ts');
    const { drawnTwigs } = await load('/src/world/tree/fraser.ts');
    const { firstBallChoices, levelCamera, nearestTwig, inTheWay } = await load('/src/world/study/firstBall.ts');
    const { aroundFor } = await load('/src/scenes/trees.ts');
    const { fitsAt, onWire } = await load('/src/scenes/placing.ts');
    const { ORNAMENT_WIDTH, ORNAMENT_HOOK } = await load('/src/world/ornaments/standin.ts');
    // With the real ornaments asked for (--look ...,ornaments) the ball copied is one in a finish that is drawn real
    // today, so that the view shows the glass with its cap and hook; without them it is the first red ball, as before.
    const { ornamentSettings } = await load('/src/world/ornaments/ornamentSettings.ts');
    // What is drawn real is read off the one list of what is built (design and finish), as the fir reads it.
    const { isReal } = await load('/src/world/ornaments/build.ts');
    const real = look.split(',').some((n) => n === 'ornaments' || n === 'all') ? ornamentSettings.built[0]?.finishes[0] ?? null : null;
    const red = ballsOf(design, config.catalogue, FIRST_COLOUR, real).find((o) => o.colour === FIRST_COLOUR && (real === null || isReal({ family: ornamentSettings.built[0].family, design: o.design, finish: o.finish })));
    if (!red) throw new Error(`look:views: the design hangs no red glass ball${real === null ? '' : ` in the finish ${real}`} to copy`);
    if (real !== null) console.log(`look:views: the ball copied is the ${red.design} in ${red.finish}, drawn real with its cap and hook`);
    const pick = lookSettings.fraser.hangPick;
    const most = pick.rungs[1];
    setLook('fraser', true);
    // A trial word of the look is set here as the page reads it, so the tree grown here is the page's.
    // The word all switches the lights and the kept list on, as on the page (lookAsked). A trial that is on from
    // the start (LOOK_KEPT) is on unless the look names it with a minus before it (-glow), as the page reads it.
    const named = look.split(',').map((w) => w.trim());
    const asked = lookAsked(named);
    const out = lookLeftOut(named);
    setLook('lights', asked.includes('lights') && !out.includes('lights'));
    for (const word of LOOK_TRIALS) setLook(word, (asked.includes(word) || LOOK_KEPT.includes(word)) && !out.includes(word));
    for (const v of views) {
      pick.on = true;
      const tree = growTree('fraser', v.heightFt, config.seed);
      const marked = [];
      for (let at = 0; at < tree.hangCount; at += 1) {
        const before = hangBeforeAt(tree, at, pick.judge);
        const p = hangPoint(tree, at);
        if (before.shoots <= most) marked.push({ at, shoots: before.shoots, out: Math.hypot(p.x, p.z) / Math.max(reachAt(tree, p.y), 1e-3), y: p.y });
      }
      marked.sort((a, b) => a.shoots - b.shoots || b.out - a.out || a.at - b.at);
      // What stands round the tree in the picture: the strand of the design, no garland, no gifts.
      const dressed = { ...design, species: 'fraser', heightFt: v.heightFt, garland: null, gifts: 0, ornaments: [] };
      const around = aroundFor(dressed, config.seed);
      const hung = [];
      let wired = 0;
      let crowded = 0;
      for (const m of marked) {
        if (hung.length >= HANG_MOST) break;
        const o = { ...red, at: m.at, size: 'Medium' };
        if (onWire(tree, around.strand, config.catalogue, o)) wired += 1;
        else if (!fitsAt(tree, around, config.catalogue, hung, o)) crowded += 1;
        else hung.push(o);
      }
      let shown = hung;
      if (v.hang === 'bands') {
        // The pick by bands: the balls shared over the three thirds of the height as the fir's own surface is shared
        // over them (its outline turned about the trunk); within a third the freest first and of those the outermost;
        // no two balls nearer, middle to middle, than one and a half widths of a Medium ball; a place the wire takes
        // is passed over, not moved. A third with too few marked places at that spacing gets fewer balls.
        const low = lookSettings.fraser.limbForks.hangAbove;
        const thirdOf = (y) => Math.min(2, Math.max(0, Math.floor((y / tree.height - low) / ((1 - low) / 3))));
        const skin = [0, 0, 0];
        const steps = 600;
        for (let k = 0; k < steps; k += 1) {
          const y0 = tree.height * (low + ((1 - low) * k) / steps);
          const y1 = tree.height * (low + ((1 - low) * (k + 1)) / steps);
          const r0 = reachAt(tree, y0);
          const r1 = reachAt(tree, y1);
          skin[thirdOf((y0 + y1) / 2)] += Math.PI * (r0 + r1) * Math.hypot(y1 - y0, r1 - r0);
        }
        const whole = skin[0] + skin[1] + skin[2];
        const due = skin.map((a) => Math.floor((HANG_MOST * a) / whole));
        const left = skin.map((a, i) => ({ i, rest: (HANG_MOST * a) / whole - due[i] })).sort((a, b) => b.rest - a.rest);
        for (let k = 0; due[0] + due[1] + due[2] < HANG_MOST; k += 1) due[left[k % 3].i] += 1;
        const apart = 1.5 * ORNAMENT_WIDTH.Medium;
        const held = [0, 0, 0];
        const passed = [0, 0, 0].map(() => ({ wire: 0, near: 0, touch: 0, places: 0 }));
        const picked = [];
        for (let third = 0; third < 3; third += 1) {
          for (const m of marked) {
            if (thirdOf(m.y) !== third) continue;
            passed[third].places += 1;
            if (held[third] >= due[third]) continue;
            const o = { ...red, at: m.at, size: 'Medium' };
            const p = hangPoint(tree, m.at);
            if (onWire(tree, around.strand, config.catalogue, o)) passed[third].wire += 1;
            else if (picked.some((q) => Math.hypot(q.p.x - p.x, q.p.y - p.y, q.p.z - p.z) < apart)) passed[third].near += 1;
            else if (!fitsAt(tree, around, config.catalogue, picked.map((q) => q.o), o)) passed[third].touch += 1;
            else {
              picked.push({ o, p });
              held[third] += 1;
            }
          }
        }
        shown = picked.map((q) => q.o);
        wired = passed[0].wire + passed[1].wire + passed[2].wire;
        crowded = passed[0].touch + passed[1].touch + passed[2].touch;
        const names = ['lowest', 'middle', 'highest'];
        console.log(`${v.id}: the fir's surface over the three thirds of the height from ${low} of it to the top: ${skin.map((a) => (a / whole).toFixed(3)).join(' / ')} (${skin.map((a) => a.toFixed(2)).join(', ')} square metres), so of ${HANG_MOST} balls ${due.join(', ')} are due from the foot up; no two nearer than ${(apart * 1000).toFixed(1)} mm`);
        for (let third = 0; third < 3; third += 1) console.log(`${v.id}: the ${names[third]} third has ${passed[third].places} marked places, held ${held[third]} of ${due[third]} due, lacked ${due[third] - held[third]}; passed over ${passed[third].wire} in the way of the wire, ${passed[third].near} nearer than the spacing to a ball hung, ${passed[third].touch} touching by the page's rule`);
      }
      let ats = shown.map((m) => m.at);
      let list = tree;
      if (v.hang === 'today') {
        if (arg('pick', 'on') !== 'off') throw new Error(`look:views: ${v.id} shows the list as it was: run it with --pick off on a page built with hangPick.on false`);
        pick.on = false;
        list = growTree('fraser', v.heightFt, config.seed);
        pick.on = true;
        ats = shown.map((_, i) => Math.min(list.hangCount - 1, Math.floor(((i + 0.5) * list.hangCount) / shown.length)));
      }
      if (v.hang === 'near') {
        const free = marked.filter((m) => m.shoots === 0).map((m) => ({ ...red, at: m.at, size: 'Medium' }));
        const twigs = drawnTwigs(tree);
        const found = firstBallChoices(tree, twigs, free);
        const ball = found[0]?.o ?? free.find((o) => hangPoint(tree, o.at).y > tree.height * 0.4);
        if (!ball) throw new Error(`look:views: ${v.id} finds no hang point marked free to stand before`);
        const p = hangPoint(tree, ball.at);
        ats = [ball.at];
        v.camera = levelCamera(tree, p, ball);
        console.log(`${v.id}: hang point ${ball.at} of ${free.length} marked free, at ${(p.y / tree.height).toFixed(2)} of the height, ${(Math.hypot(p.x, p.z) / reachAt(tree, p.y)).toFixed(2)} of the smooth outline out, ${(nearestTwig(twigs, p).gap * 1000).toFixed(0)} mm under its shoot; ${found.length} such places the rule of m1 could take; lens at ${v.camera.position.map((x) => x.toFixed(3)).join(',')} looking at ${v.camera.target.map((x) => x.toFixed(3)).join(',')}, ${v.camera.fov} degrees`);
      }
      if (v.hang === 'seat') {
        // The place hangs-near took on the list as it was before a seat stood back from its shoot's end, found
        // again on the list as built: one ball there, and a lens beside the shoot so that the shoot's free end, the
        // hook's curl over it and the ball's upper half stand in the frame. The room's lamps are full for this view.
        const end = pick.end;
        pick.end = 0;
        const was = growTree('fraser', v.heightFt, config.seed);
        pick.end = end;
        const freeWas = [];
        for (let at = 0; at < was.hangCount; at += 1) if (hangBeforeAt(was, at, pick.judge).shoots === 0) freeWas.push({ ...red, at, size: 'Medium' });
        const first = firstBallChoices(was, drawnTwigs(was), freeWas)[0]?.o;
        if (!first) throw new Error(`look:views: ${v.id} finds no hang point marked free on the list as it was`);
        const q = hangPoint(was, first.at);
        let at = 0;
        let off = Infinity;
        for (let i = 0; i < tree.hangCount; i += 1) {
          const p = hangPoint(tree, i);
          const d = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
          if (d < off) [at, off] = [i, d];
        }
        const p = hangPoint(tree, at);
        const twigs = drawnTwigs(tree);
        let shoot = 0;
        let gap = Infinity;
        let along = 0;
        for (let o = 0; o < twigs.length; o += TWIG_FLOATS) {
          const len = twigs[o + 6];
          const r = [p.x - twigs[o], p.y + HANG_DROP - twigs[o + 1], p.z - twigs[o + 2]];
          const t = Math.min(len, Math.max(0, r[0] * twigs[o + 3] + r[1] * twigs[o + 4] + r[2] * twigs[o + 5]));
          const d = Math.hypot(r[0] - twigs[o + 3] * t, r[1] - twigs[o + 4] * t, r[2] - twigs[o + 5] * t);
          if (d < gap - 1e-6 || (Math.abs(d - gap) <= 1e-6 && len - t > twigs[shoot + 6] - along)) [shoot, gap, along] = [o, d, t];
        }
        const dir = [twigs[shoot + 3], twigs[shoot + 4], twigs[shoot + 5]];
        const tip = [0, 1, 2].map((k) => twigs[shoot + k] + dir[k] * twigs[shoot + 6]);
        const top = p.y - ORNAMENT_HOOK;
        // The middle of the frame: between the shoot and the ball's widest ring, a little toward the shoot's end.
        const high = Math.max(tip[1], p.y + HANG_DROP) + SEAT_LENS.over;
        const aim = [p.x + (tip[0] - p.x) * 0.5, (high + top - ORNAMENT_WIDTH.Medium / 2) / 2, p.z + (tip[2] - p.z) * 0.5];
        // The lens stands level beside the shoot, on the side away from the trunk, where the least of the crown is in its way.
        const flat = Math.hypot(dir[0], dir[2]) || 1;
        const outward = Math.atan2(p.x, p.z);
        let best = null;
        for (const side of [1, -1]) {
          for (const swing of [0, 15, -15, 30, -30, 45, -45]) {
            const a = Math.atan2(dir[0] / flat, dir[2] / flat) + (side * Math.PI) / 2 + (swing * Math.PI) / 180;
            const c = cam([aim[0] + Math.sin(a) * SEAT_LENS.distance, aim[1] + SEAT_LENS.lift, aim[2] + Math.cos(a) * SEAT_LENS.distance], aim, SEAT_LENS.fov, SEAT_LENS.aperture);
            const score = inTheWay(twigs, c) + 0.002 * Math.abs(swing) - 0.05 * Math.cos(a - outward);
            if (best === null || score < best.score) best = { c, score, swing, side };
          }
        }
        v.camera = best.c;
        v.lamps = 100;
        ats = [at];
        console.log(`${v.id}: hang point ${first.at} of the list as it was is hang point ${at} of the list as built, ${(off * 1000).toFixed(1)} mm from where it was; it hangs ${(gap * 1000).toFixed(1)} mm from its shoot's line, ${((twigs[shoot + 6] - along) * 1000).toFixed(1)} mm from the shoot's free end (the shoot is ${(twigs[shoot + 6] * 1000).toFixed(0)} mm long); the shoot's end stands ${((tip[1] - p.y - HANG_DROP) * 1000).toFixed(0)} mm over the seat; the lens stands ${SEAT_LENS.distance * 1000} mm beside the shoot (side ${best.side}), ${best.swing} degrees off square to it, ${(inTheWay(twigs, best.c) * 100).toFixed(0)} percent of its sight line near a shoot; the room's lamps full`);
      }
      const thirds = [0, 0, 0];
      const low = lookSettings.fraser.limbForks.hangAbove;
      for (const at of ats) thirds[Math.min(2, Math.max(0, Math.floor((hangPoint(list, at).y / list.height - low) / ((1 - low) / 3))))] += 1;
      v.design = { species: 'fraser', heightFt: v.heightFt, garland: null, gifts: 0, ...(v.lamps === undefined ? {} : { lamps: v.lamps }), ornaments: ats.map((at) => ({ ...red, at, size: 'Medium' })) };
      v.hangs = list.hangCount;
      console.log(`${v.id}: ${list.hangCount} hang points at ${v.heightFt} ft, ${marked.length} marked free or at most ${most} (${marked.filter((m) => m.shoots === 0).length} free); passed over on the way to ${shown.length}: ${wired} in the way of the wire, ${crowded} touching a ball hung before; ${ats.length} balls${v.hang === 'today' ? ' evenly through the list as it was' : v.hang === 'near' ? '' : ', the freest that fit'}, by thirds of the crown ${thirds.join(' / ')}`);
    }
    setLook('fraser', false);
    setLook('lights', false);
    for (const word of LOOK_TRIALS) setLook(word, LOOK_KEPT.includes(word));
  });
}

/** The tree's place in a picture is told in cells of this many pixels, and a twig counts this far round itself in metres (its needles and a bulb on them). */
const MASK = { cell: 4, round: 0.035, steps: [0, 0.25, 0.5, 0.75, 1] };

/**
 * Writes <id>.tree.json beside each room still drawn through the first view's own lens: which cells of the picture
 * the tree stands in. The tree is grown here with the page's own words, and each of its twigs is put in the frame
 * by the film's own sum (placeInFilmFrame) through the first view's lens (heroFrame), as round places
 * along it from its foot to its end. look:sides --lay reads the file and leaves out the points of light that are not
 * on the tree (the fire, the candles, the window, the books).
 */
async function writeTreeMasks(dir, look, list) {
  const config = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
  await withModules(async (load) => {
    const { setLook, lookOn, lookFromAddress } = await load('/src/core/lookSettings.ts');
    const off = () => { for (const part of ['fraser', 'room', 'lights']) setLook(part, false); };
    off();
    if (look && look !== 'off') lookFromAddress(`?look=${look}`);
    const { growTree, TWIG_FLOATS } = await load('/src/world/tree/grow.ts');
    const { drawnTwigs } = await load('/src/world/tree/fraser.ts');
    const { heroFrame } = await load('/src/scenes/blockout.ts');
    const { placeInFilmFrame } = await load('/src/film/cameras.ts');
    for (const m of list) {
      const tree = growTree(m.species, m.heightFt, config.seed);
      const twigs = lookOn('fraser') && m.species === 'fraser' ? drawnTwigs(tree) : tree.twigs;
      const camera = heroFrame(tree.height);
      const { width, height } = m.size;
      const cols = Math.ceil(width / MASK.cell), rows = Math.ceil(height / MASK.cell);
      const grid = new Uint8Array(cols * rows);
      for (let i = 0; i < twigs.length; i += TWIG_FLOATS) for (const along of MASK.steps) {
        const reach = twigs[i + 6] * along;
        const at = placeInFilmFrame(camera, width / height, [twigs[i] + twigs[i + 3] * reach, twigs[i + 1] + twigs[i + 4] * reach, twigs[i + 2] + twigs[i + 5] * reach]);
        if (!at) continue;
        const cx = (at.x * width) / MASK.cell, cy = (at.y * height) / MASK.cell;
        const r = ((MASK.round / (2 * at.away * at.half)) * height) / MASK.cell;
        for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(rows - 1, Math.ceil(cy + r)); y += 1) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(cols - 1, Math.ceil(cx + r)); x += 1) {
          if ((x + 0.5 - cx) * (x + 0.5 - cx) + (y + 0.5 - cy) * (y + 0.5 - cy) <= r * r) grid[y * cols + x] = 1;
        }
      }
      const lines = [];
      for (let y = 0; y < rows; y += 1) lines.push(Array.from(grid.subarray(y * cols, (y + 1) * cols)).join(''));
      writeFileSync(join(dir, `${m.id}.tree.json`), JSON.stringify({ id: m.id, size: [width, height], cell: MASK.cell, round: MASK.round, tree: `${m.species} ${m.heightFt} ft`, look, rows: lines }) + '\n');
      console.log(`${m.id.padEnd(7)} the tree's place: ${grid.reduce((a, b) => a + b, 0)} of ${cols * rows} cells of ${MASK.cell} px (${m.id}.tree.json)`);
    }
    off();
  });
}

/** The fixed views: the approved picture each is set beside, the size of the picture, the design, and the camera. */
export const VIEWS = [
  { id: 'hero', key: 'S1e', size: [1600, 893], note: 'the hero wide, the first view of the scene' },
  // The hang points (hangDesigns above): a Medium red ball at every point the tree marks free or nearly, through the hero's lens. Drawn only when asked for by name.
  { id: 'hangs-6', key: 'S1e', size: [1600, 893], hang: 'marked', asked: true, heightFt: 6, note: 'the 6 ft fir, a Medium red ball at every hang point marked free or at most two shoots before it' },
  { id: 'hangs-75', key: 'S1e', size: [1600, 893], hang: 'marked', asked: true, heightFt: 7.5, note: 'the 7.5 ft fir, a Medium red ball at every hang point marked free or at most two shoots before it' },
  { id: 'hangs-6-bands', key: 'S1e', size: [1600, 893], hang: 'bands', asked: true, heightFt: 6, note: 'the 6 ft fir, Medium red balls at marked hang points shared over the thirds of the height as the surface is, no two nearer than a width and a half' },
  { id: 'hangs-75-bands', key: 'S1e', size: [1600, 893], hang: 'bands', asked: true, heightFt: 7.5, note: 'the 7.5 ft fir, Medium red balls at marked hang points shared over the thirds of the height as the surface is, no two nearer than a width and a half' },
  { id: 'hangs-6-today', key: 'S1e', size: [1600, 893], hang: 'today', asked: true, heightFt: 6, note: 'the 6 ft fir, the same count of Medium red balls evenly through the list as it was' },
  { id: 'hangs-75-today', key: 'S1e', size: [1600, 893], hang: 'today', asked: true, heightFt: 7.5, note: 'the 7.5 ft fir, the same count of Medium red balls evenly through the list as it was' },
  { id: 'hangs-near', key: 'M1', size: [1600, 893], hang: 'near', asked: true, heightFt: 7.5, note: 'one Medium red ball alone at a hang point marked free, the lens of m1 before it' },
  { id: 'hangs-seat', key: 'M1', size: [1600, 893], hang: 'seat', asked: true, heightFt: 7.5, note: 'one Medium red ball at the place hangs-near took before the seats stood back, the lens beside its shoot, the room lamps full' },
  // T1 and T1c are studio pictures, so the study's views stand first for their keys whatever the look words are
  // (the first view a key has in this list is the one set beside its approved picture): the whole tree and the one
  // spray, each under the study's own lamps and through its own lens.
  { id: 'tree', key: 'T1', size: [896, 1200], study: 'tree', note: `6 ft Fraser fir, gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
  { id: 'spray', key: 'T1c', size: [1600, 893], study: 'spray', note: 'one spray on a dark ground' },
  // The same two keys with the room behind, at typed lenses. The walls test (tests/scene-loop-walls.test.ts) holds
  // these two lines by their words, so they stand as they were.
  { id: 't1', key: 'T1', size: [896, 1200], design: BARE, camera: cam([0, 1.18, 6.3], [0, 1.08, 0], 30), note: 'the whole Fraser fir in the room' },
  { id: 't1c', key: 'T1c', size: [1600, 893], design: BARE, camera: outside([0.414, 0.736, 0.449], 0.3, 34, 0.003, 20, 48), note: 'a close branch of the tree in the room, at a typed place' },
  { id: 'm1', key: 'M1', size: [1600, 893], find: 'ball', note: 'the first red glass ball on its twig' },
  // A trial lens for m1, as M1 stands: the same place, distance and field, but 4 degrees over the twig it looks at, so the cap is seen a little from above.
  { id: 'm1-over', key: 'M1', size: [1600, 893], find: 'ball', over: 4, note: 'the first red glass ball, the lens 4 degrees over its twig (a trial lens; m1 itself stands at the cap\'s height)' },
  { id: 'm2', key: 'M2', size: [1600, 893], find: 'gold', note: 'the room in the gold ball of the film\'s own shot of it (S10)' },
  // The lens m2 had, at a typed place on the tree that finds no ball by rule. The walls test holds this line by its words.
  { id: 'm2-typed', key: 'M2', size: [1600, 893], camera: outside([0.228, 0.79, 0.327], 0.24, 30, 0.006, 10, 4), note: 'a typed place on the tree, 0.24 m off (the lens m2 had)' },
  // The lights only and the bare states as the cut shows them: film frames, through the shot's own camera. A still's
  // design always names a topper and a base; the film before they come carries none. They stand first for their keys.
  { id: 'lights-film', key: 'S1-lights', size: [1600, 893], frame: LIGHTS_FRAME, note: `lights only: film frame ${LIGHTS_FRAME}, in S05 (light colours) at its first colour, warm white` },
  { id: 's06-film', key: 'M1', size: [1600, 893], frame: CLOSE_FRAME, asked: true, note: `the close ornament: film frame ${CLOSE_FRAME}, in S06, through the film's own lens and the room's lamps as the film has them there (the study's gain is not in it)` },
  { id: 'bare-film', key: 'S1-bare', size: [1600, 893], frame: BARE_FRAME, note: `the bare tree in the room: film frame ${BARE_FRAME}, the last of S02 (the bare tree), settled on the hero framing` },
  // The same two states as stills of the design, which carry its topper and base. room:views takes the bare design from here.
  { id: 'lights', key: 'S1-lights', size: [1600, 893], design: LIGHTS_ONLY, note: 'lights only, a still of the design (with its topper and base)' },
  // The same with 600 bulbs, the classic theme's amount by decision (100). Drawn only when asked.
  { id: 'lights-600', key: 'S1-lights', size: [1600, 893], asked: true, design: { ...LIGHTS_ONLY, lights: 600 }, note: 'lights only with 600 bulbs, a still of the design (with its topper and base)' },
  { id: 'bare', key: 'S1-bare', size: [1600, 893], design: BARE, note: 'the bare tree in the room, a still of the design (with its topper and base)' },
  // The hero once more, beside the approved picture with the garland added: lights, balls and garland.
  { id: 's1g', key: 'S1-G', size: [1600, 893], note: 'the hero wide with its lights, balls and garland' },
  { id: 'out', key: 'S1-out', size: [1600, 893], show: { lightsOut: true }, note: 'lights out' },
  // The study scene (src/world/study): a part alone on a dark ground, its camera and light fixed in that file.
  { id: 'far', key: 'T1c', size: [1600, 893], study: 'far', note: 'the same spray drawn as far shoots, under the same light' },
  { id: 'twig', key: 'M1', size: [1600, 893], study: 'spray', camera: cam([-0.035, -0.085, 0.095], [-0.065, 0.012, 0.0], 24, 0.002), note: 'a twig of the spray from below, as M1 sees its twig' },
  // The study's plain ground, the lens turned away from the spray so nothing else stands in the frame: once with the
  // finish as the look has it, once with the straight finish a scene may ask for (the study's word straight).
  // look:sides --flat tells how even each is.
  { id: 'ground', size: [1600, 893], study: 'spray', asked: true, camera: cam([0, 0, 3], [0, 0, 9], 30), note: 'the study\'s plain ground, the finish as the look has it' },
  { id: 'ground-straight', size: [1600, 893], study: 'spray.straight', asked: true, camera: cam([0, 0, 3], [0, 0, 9], 30), note: 'the study\'s plain ground, the straight finish asked: no glow, no vignette, no grain' },
  // The under study (src/world/study/under.ts): one twig as the tree draws its shoots, the lens a little under it, its own lamp.
  { id: 'under', key: 'M1', size: [1600, 893], study: 'under', asked: true, note: `one twig from a little under it, ${UNDER_LAMP}` },
  // The 6 ft tree on the study's paper from the height of the app's first view, at the study's own distance.
  { id: 'tree-first', key: 'T1', size: [896, 1200], study: 'tree', camera: cam([0, 1.03, 4.35], [0, 0.856, 0], 30), note: `6 ft from 103 cm over the floor at 4.35 m, gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
  { id: 'tree-tall', key: 'T1', size: [896, 1200], study: 'tree.tall', note: `7.5 ft, gain ${STUDY_GAIN}, lamps 1.25x far, 1.56x ${STUDY_LAMPS}` },
  // The top of the fir from near and a little under it, whole and with the leader cut at the lowest place a
  // topper's sleeve may begin (the study's word seat), at both heights, and once with a strand: what a topper's
  // foot leaves of the leader and how the strand's last turn stands under it. Drawn only when asked for by name.
  { id: 'top-6', key: 'S1e', size: [896, 1200], study: 'tree', asked: true, camera: cam([0, 1.56, 1.3], [0, 1.665, 0], 24), note: `the top of the 6 ft fir, the leader whole; gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
  { id: 'top-6-seat', key: 'S1e', size: [896, 1200], study: 'tree.seat', asked: true, camera: cam([0, 1.56, 1.3], [0, 1.665, 0], 24), note: `the top of the 6 ft fir, the leader cut at the seat; gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
  { id: 'top-75', key: 'S1e', size: [896, 1200], study: 'tree.tall', asked: true, camera: cam([0, 1.95, 1.625], [0, 2.081, 0], 24), note: `the top of the 7.5 ft fir, the leader whole; gain ${STUDY_GAIN}, lamps 1.25x far, 1.56x ${STUDY_LAMPS}` },
  { id: 'top-75-seat', key: 'S1e', size: [896, 1200], study: 'tree.tall.seat', asked: true, camera: cam([0, 1.95, 1.625], [0, 2.081, 0], 24), note: `the top of the 7.5 ft fir, the leader cut at the seat; gain ${STUDY_GAIN}, lamps 1.25x far, 1.56x ${STUDY_LAMPS}` },
  { id: 'top-6-seat-lights', key: 'S1e', size: [896, 1200], study: 'tree.lights.400.night.seat', asked: true, camera: cam([0, 1.56, 1.3], [0, 1.665, 0], 24), note: `the top of the 6 ft fir with 400 micro bulbs, the leader cut at the seat; gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS} at the night share` },
  { id: 'top-75-seat-lights', key: 'S1e', size: [896, 1200], study: 'tree.tall.lights.400.night.seat', asked: true, camera: cam([0, 1.95, 1.625], [0, 2.081, 0], 24), note: `the top of the 7.5 ft fir with 400 micro bulbs, the leader cut at the seat; gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS} at the night share` },
  // The 6 ft tree at the same lens with every shoot drawn with its real needles, and with every one as a far shoot:
  // what the far shoot's rule gives against the needles it stands for. Drawn only when asked for by name.
  { id: 'tree-near', key: 'T1', size: [896, 1200], study: 'tree.near', asked: true, note: `6 ft, every shoot with its real needles, gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
  { id: 'tree-far', key: 'T1', size: [896, 1200], study: 'tree.far', asked: true, note: `6 ft, every shoot a far shoot, gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
  // The two near lenses with every shoot's real needles, however many the near rule would draw as far shoots: they
  // tell whether near-lit and near-mid show real needles in every place the far pictures are held against.
  { id: 'near-lit-real', key: 'T1c', size: [1600, 893], study: 'tree.near', asked: true, camera: cam([-0.75, 1.12, 1.05], [-0.3, 1.05, 0.3], 26), note: `the lens of near-lit, every shoot with its real needles, gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
  { id: 'near-mid-real', key: 'T1c', size: [1600, 893], study: 'tree.near', asked: true, camera: cam([-0.95, 0.8, 1.25], [-0.45, 0.72, 0.45], 26), note: `the lens of near-mid, every shoot with its real needles, gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
  // The lens of near-lit again, with a small picture of the scene taken before every frame by the word that draws
  // every twig as a far shoot for that picture alone (tree.picture): the frame must come out as near-lit does,
  // byte for byte, and its count of triangles tells that the pictures were taken. Drawn only when asked for by name.
  { id: 'near-lit-picture', key: 'T1c', size: [1600, 893], study: 'tree.picture', asked: true, camera: cam([-0.75, 1.12, 1.05], [-0.3, 1.05, 0.3], 26), note: `the lens of near-lit, a far picture taken before each frame, gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
  // The same pair on the 7.5 ft tree.
  { id: 'tree-tall-near', key: 'T1', size: [896, 1200], study: 'tree.tall.near', asked: true, note: `7.5 ft, every shoot with its real needles, gain ${STUDY_GAIN}, lamps 1.25x far, 1.56x ${STUDY_LAMPS}` },
  { id: 'tree-tall-far', key: 'T1', size: [896, 1200], study: 'tree.tall.far', asked: true, note: `7.5 ft, every shoot a far shoot, gain ${STUDY_GAIN}, lamps 1.25x far, 1.56x ${STUDY_LAMPS}` },
  { id: 'close', key: 'M1', size: [1600, 893], study: 'tree', find: 'ball', note: 'the camera of m1 on the bare tree in the study' },
  // The lamp's side of the 6 ft crown from near, in the tree study's lamps: the lens stands 30 degrees toward the key.
  // The strand of lights on the fir (?look=fraser,lights; run with --look fraser,lights). The tall tree study, framed
  // as T1 frames its tree, with its lamps at the night share of the look settings and the gain as it stands: beside
  // the tree of S1-lights cut out at full size, which is about as tall in pixels. With the wire, without it, and
  // the strand by itself on black, where a row or a spiral would be read if there were one.
  { id: 'strand', key: 'S1-lights', size: [896, 1200], study: 'tree.tall.lights.400.night', asked: true, note: `the 7.5 ft fir with 400 micro bulbs, warm white, steady, the wire drawn; gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS} at the night share` },
  { id: 'strand-800', key: 'S1-lights', size: [896, 1200], study: 'tree.tall.lights.800.night', asked: true, note: `the 7.5 ft fir with 800 micro bulbs, warm white, steady, the wire drawn; gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS} at the night share` },
  { id: 'strand-nowire', key: 'S1-lights', size: [896, 1200], study: 'tree.tall.lights.400.night.nowire', asked: true, note: `the same with no wire drawn; gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS} at the night share` },
  { id: 'strand-alone', key: 'S1-lights', size: [896, 1200], study: 'tree.tall.lights.400.alone', asked: true, note: 'the same strand by itself on black: bulbs, sockets and wire, no tree and no lamps' },
  // The fair view: the 7.5 ft fir framed as the tree of S1-lights is in its cut (760 by 1060 from 1280, 170), the
  // leader's tip and the lowest boughs about where the approved's stand, so the two are read at one scale. One for
  // every amount a visitor can pick, each with its twin on black and its twin with no wire drawn:
  // npm run look:views -- --look fraser,lights --only fair-400,fair-400-alone,fair-400-nowire
  ...Array.from({ length: 16 }, (_, i) => (i + 1) * 50).flatMap((amount) => [['', '.night', 'the wire drawn'], ['-alone', '.alone', 'the strand by itself on black, no tree and no lamps'], ['-nowire', '.night.nowire', 'no wire drawn']].map(([name, words, what]) => (
    { id: `fair-${amount}${name}`, key: 'S1-lights', size: [760, 1060], study: `tree.tall.lights.${amount}${words}`, asked: true, camera: cam([0, 1.365, 4.03], [0, 1.225, 0], 30), note: `the 7.5 ft fir at the scale of the approved's cut with ${amount} micro bulbs, warm white, steady, ${what}; gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS} at the night share` }
  ))),
  // The same on the 6 ft fir, the lens as much nearer as the tree is shorter.
  ...[['', '.night', 'the wire drawn'], ['-alone', '.alone', 'the strand by itself on black, no tree and no lamps'], ['-nofar', '.night.nofar', 'the wire drawn, the far light of all the bulbs left out']].map(([name, words, what]) => (
    { id: `fair6-400${name}`, key: 'S1-lights', size: [760, 1060], study: `tree.lights.400${words}`, asked: true, camera: cam([0, 1.092, 3.224], [0, 0.98, 0], 30), note: `the 6 ft fir at the scale of the approved's cut with 400 micro bulbs, warm white, steady, ${what}; gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS} at the night share` }
  )),
  { id: 'fair-750-nofar', key: 'S1-lights', size: [760, 1060], study: 'tree.tall.lights.750.night.nofar', asked: true, camera: cam([0, 1.365, 4.03], [0, 1.225, 0], 30), note: `the 7.5 ft fir with 750 micro bulbs, the far light of all the bulbs left out; gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS} at the night share` },
  // The strand at the two lighter quality levels: the study tells its tree the level's ask (the word detail and the
  // ask in thousandths), and the tree's needles, the bulbs' light and the wire follow it.
  ...['medium', 'low'].map((level) => (
    { id: `fair-400-${level}`, key: 'S1-lights', size: [760, 1060], study: `tree.tall.lights.400.night.detail${LEVEL_DETAIL[level]}`, asked: true, camera: cam([0, 1.365, 4.03], [0, 1.225, 0], 30), note: `the 7.5 ft fir with 400 micro bulbs as the ${level} level draws it (detail ${LEVEL_DETAIL[level] / 1000}); gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS} at the night share` }
  )),
  // The near view with a far picture taken before each frame (takeWithFarFir), as a mirror ball takes one: its
  // bytes must be those of strand-near, and its draws tell that the strand was drawn in the picture too.
  { id: 'strand-near-picture', key: 'L1', size: [1600, 893], study: 'tree.lights.400.night.fine.picture', asked: true, camera: cam([-0.75, 1.12, 1.05], [-0.3, 1.05, 0.3], 26), note: `strand-near with a far picture taken before each frame; gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS} at the night share` },
  { id: 'strand-day', key: 'T1', size: [896, 1200], study: 'tree.tall.lights.400', asked: true, note: `the 7.5 ft fir with 400 micro bulbs under the study's own lamps; gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
  { id: 'strand-near', key: 'L1', size: [1600, 893], study: 'tree.lights.400.night.fine', asked: true, camera: cam([-0.75, 1.12, 1.05], [-0.3, 1.05, 0.3], 26), note: `the lens of near-lit on the 6 ft fir with 400 micro bulbs, the fine shapes; gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS} at the night share` },
  // One bulb of the strand from near. The study's word `bulb` stands its own lens before one bulb, picked by rule, so
  // that glass and socket together are as tall in the picture as M2 shows its micro bulb (about 115 points in a
  // picture 1536 high); `close` stands it as near as L1 shows its bulb. Fine shapes and plain, at night and by day.
  { id: 'bulb-near', key: 'M2', size: [1600, 893], study: 'tree.lights.400.night.fine.bulb', asked: true, note: `one micro bulb of 400 on the 6 ft fir at the size M2 shows its bulb, the fine shapes; gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS} at the night share` },
  { id: 'bulb-near-plain', key: 'M2', size: [1600, 893], study: 'tree.lights.400.night.bulb', asked: true, note: `the same bulb in the shapes made for the whole tree; gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS} at the night share` },
  { id: 'bulb-near-day', key: 'M2', size: [1600, 893], study: 'tree.lights.400.fine.bulb', asked: true, note: `the same bulb under the study's own lamps, the fine shapes; gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
  { id: 'bulb-alone', key: 'M2', size: [1600, 893], study: 'tree.lights.400.alone.fine.bulb', asked: true, note: 'the same bulb with the strand by itself on black: glass, socket, leads and wire, no tree' },
  // The fine bulb's pick (the look word finebulb, lights.micro.pick): one bulb of 400 with its glass so many pixels
  // wide in a picture 1080 high, in the shapes for the whole tree, and with the word `fine` in every bulb's fine
  // shapes. Under --look ...,finebulb the plain ones show what the pick does at that width. Drawn only when asked.
  ...PICK_WIDTHS.flatMap((px) => ['', '.fine'].map((fine) => (
    { id: `pick-${String(px).replace('.', '_')}${fine ? '-fine' : ''}`, key: 'M2', size: [1920, 1080], study: `tree.lights.400.night${fine}.bulb.share${Math.round((px / 1080) * 10000)}`, asked: true, note: `one micro bulb of 400 on the 6 ft fir, its glass ${px} px wide in a picture 1080 high (${Math.round((px / 1080) * 10000)} ten thousandths of the height), ${fine ? 'every bulb in the fine shapes' : 'the shapes for the whole tree, or the pick with the word finebulb'}; gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS} at the night share` }
  ))),
  // The page's nearest view of a tree with 400 micro bulbs at each quality level: what the pick costs a visitor.
  ...[6, 7.5].flatMap((heightFt) => ['high', 'medium', 'low'].map((level) => (
    { id: `nearest-${String(heightFt).replace('.', '')}-${level}`, key: 'S1-lights', size: [1920, 1080], asked: true, level, design: { species: 'fraser', heightFt, bulb: 'micro', lights: 400, ornaments: [], garland: null, gifts: 0 }, show: { closer: 1 }, note: `the page's nearest view of the ${heightFt} ft fir with 400 bulbs, the ${level} level, the room's own lamps (the study's gain is not in it)` }
  ))),
  // The page's first view (the classic theme as it opens, the hero's own lens) and its nearest view at each quality
  // level: what a trial costs a visitor who has touched nothing, and one who has come as near as the page lets him.
  // The same with 600 bulbs, the classic theme's amount by decision (100).
  ...['', '600'].flatMap((amount) => ['high', 'medium', 'low'].flatMap((level) => {
    const more = amount ? { design: { lights: Number(amount) } } : {};
    const with_ = amount ? ` with ${amount} bulbs` : '';
    return [
      { id: `first${amount && '-'}${amount}-${level}`, key: 'S1e', size: [1920, 1080], asked: true, level, ...more, note: `the page's first view${with_}, the ${level} level` },
      { id: `first-near${amount && '-'}${amount}-${level}`, key: 'S1e', size: [1920, 1080], asked: true, level, ...more, show: { closer: 1 }, note: `the page's nearest view of the tree it opens with${with_}, the ${level} level` },
    ];
  })),
  // Frames of the film in which a micro bulb stands near the lens: S04 (its first set-up), S10 and S19.
  ...[367, 900, 950, 1682, 1700].map((frame) => (
    { id: `film-${frame}`, key: 'M2', size: [1920, 1080], frame, asked: true, note: `film frame ${frame}, the shot's own camera, the film room's lamps (the study's gain is not in it)` }
  )),
  { id: 'bulb-close', key: 'L1', size: [1600, 893], study: 'tree.lights.400.night.fine.bulb.close', asked: true, note: `the same bulb as near as L1 shows its bulb, the fine shapes; gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS} at the night share` },
  { id: 'near-lit', key: 'T1c', size: [1600, 893], study: 'tree', camera: cam([-0.75, 1.12, 1.05], [-0.3, 1.05, 0.3], 26), note: `the lamp side of the 6 ft crown from near, gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
  // The same lens and lamps on a picture so small that every shoot is a far shoot: near against far on one part of the crown.
  { id: 'far-lit', key: 'T1c', size: [448, 250], study: 'tree', camera: cam([-0.75, 1.12, 1.05], [-0.3, 1.05, 0.3], 26), note: `the lamp side of the 6 ft crown as far shoots, the lens of near-lit, gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
  // The same pair at mid crown on the lamp's side.
  { id: 'near-mid', key: 'T1c', size: [1600, 893], study: 'tree', camera: cam([-0.95, 0.8, 1.25], [-0.45, 0.72, 0.45], 26), note: `the lamp side of the 6 ft crown at mid height from near, gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
  { id: 'far-mid', key: 'T1c', size: [448, 250], study: 'tree', camera: cam([-0.95, 0.8, 1.25], [-0.45, 0.72, 0.45], 26), note: `the lamp side of the 6 ft crown at mid height as far shoots, the lens of near-mid, gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
  // The top of the 6 ft tree from near: the leader, its bud and the first whorl under it.
  { id: 'top-near', key: 'T1', size: [800, 1000], study: 'tree', camera: cam([0, 1.72, 1.25], [0, 1.66, 0], 24), note: `the top of the 6 ft tree from near, gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
  // The same middle limb seen along its own line from beyond its tip, level with it: how far its side shoots rise out of its flat.
  { id: 'limb-end', key: 'T1c', size: [1200, 900], study: 'limb.forked', camera: cam([-0.82, 0.83, 0.66], [-0.28, 0.83, 0.12], 34), note: `one middle limb seen end on, gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
  // One middle limb alone, at the size it has in the tree view and at three times that.
  ...['even', 'forked'].flatMap((kind) => [
    { id: `limb-${kind}-1`, key: 'T1', size: [400, 300], study: `limb.${kind}`, note: `one middle limb, ${kind}, drawn as far shoots at the tree view's size, gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
    { id: `limb-${kind}-3`, key: 'T1', size: [1200, 900], study: `limb.${kind}`, note: `the same limb at three times the tree view's size, gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
  ]),
  // The same limb for the study of the pale line down a far shoot, drawn only when asked for by name (four times
  // the size with --scale 4): its side shoots held in the fan's plane, and the lens one and two steps to the side.
  ...[['flat', 'its side shoots held in the plane of its fan and shorter toward its tip'], ['step1', 'the lens one step to the side'], ['step2', 'the lens two steps to the side']].map(([word, what]) => (
    { id: `limb-forked-${word}`, key: 'T1', size: [400, 300], study: `limb.forked.${word}`, asked: true, note: `one middle limb, forked, ${what}, drawn as far shoots at the tree view's size, gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` }
  )),
  // The same limb and the whole tree with one part of the needles' light by itself (the study's word only), to
  // tell which part makes one far shoot pale and the next green. Drawn only when asked for by name.
  ...['body', 'shine', 'through', 'silver', 'sky', 'faces'].flatMap((term) => [
    { id: `limb-forked-only-${term}`, key: 'T1', size: [400, 300], study: `limb.forked.only.${term}`, asked: true, note: `one middle limb, forked, as far shoots at the tree view's size, the ${term} alone; gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
    { id: `tree-only-${term}`, key: 'T1', size: [896, 1200], study: `tree.only.${term}`, asked: true, note: `the 6 ft fir, the ${term} alone; gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
    { id: `limb-forked-near-only-${term}`, key: 'T1', size: [400, 300], study: `limb.forked.near.only.${term}`, asked: true, note: `one middle limb, forked, in its real needles at the tree view's size, the ${term} alone; gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
  ]),
  // And one of the far shoot's two cards by itself, whole and by parts of its light.
  ...[['flatcard', 'the flat cards alone'], ['sidecard', 'the upright cards alone']].flatMap(([word, what]) => ['all', 'body', 'through', 'faces'].map((term) => (
    { id: `limb-forked-${word}${term === 'all' ? '' : `-only-${term}`}`, key: 'T1', size: [400, 300], study: `limb.forked.${word}${term === 'all' ? '' : `.only.${term}`}`, asked: true, note: `one middle limb, forked, ${what}${term === 'all' ? '' : `, the ${term} alone`}, as far shoots at the tree view's size; gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` }
  ))),
  { id: 'limb-forked-near', key: 'T1', size: [400, 300], study: 'limb.forked.near', asked: true, note: `one middle limb, forked, in its real needles at the tree view's size, gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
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

/**
 * One shoot as the tree's lens sees a shoot on the lamp's side of the crown (asked for with --only shoot-level): the
 * lens level beside it and 20 degrees over and under it, the lamp above it and past its tip, as a far shoot 45
 * points long and with its real needles at 8 times that. look:nearfar -- --shoot reads the pairs. They are drawn
 * as the scene's own light, before the finish, so that the light adds up: no tone curve, no vignette, no grain.
 */
export const SHOOT_LEVEL_VIEWS = ['above', 'tip'].flatMap((lamp) => [['level', 0, 0.7], ['over20', 0.2394, 0.6578], ['under20', -0.2394, 0.6578]].flatMap(([lens, y, z]) => [
  { id: `shoot-${lamp}-${lens}-far-45`, shoot: true, scene: true, size: [96, 48], study: `shoot.${lamp}.far`, camera: cam([0, y, z], [0, 0, 0], 10), note: `a far shoot, 45 points long, the lens ${lens}` },
  { id: `shoot-${lamp}-${lens}-near-360`, shoot: true, scene: true, size: [768, 384], study: `shoot.${lamp}.near`, camera: cam([0, y, z], [0, 0, 0], 10), note: `real needles at 8 times 45 points, the lens ${lens}` },
]));

/**
 * The same shoot with each part of its light drawn by itself (asked for with --only shoot-level-terms, and a lamp's
 * name beside it draws that lamp's alone: --only shoot-level-terms,tip). look:nearfar -- --shoot reads them too.
 * The last of them is no part of the light: the two faces in two flat colours, the upper face red, the under blue.
 */
export const SHOOT_LEVEL_TERM_VIEWS = ['body', 'shine', 'through', 'silver', 'sky', 'faces'].flatMap((t) => SHOOT_LEVEL_VIEWS.map((v) => {
  const [, lamp, lens, make, size] = v.id.split('-');
  return { ...v, id: `shoot-${lamp}-${lens}-${t}-${make}-${size}`, lamp, study: `${v.study}.only.${t}`, note: `${v.note}, the ${t} alone` };
}));

/**
 * The same shoot from the two ends, as the tree's lens sees a shoot that points toward it or away from it (asked for
 * with --only shoot-round, and its parts with --only shoot-round-terms, a lamp's name beside it as above): the lens
 * level, 30 degrees off the shoot's line, past its tip and behind its foot, on the side the level lens stands on
 * (front) and on the other (back). look:nearfar -- --shoot reads them with the rest.
 */
export const SHOOT_ROUND_VIEWS = ['above', 'tip'].flatMap((lamp) => [['tipfront', 0.6062, 0.35], ['tipback', 0.6062, -0.35], ['footfront', -0.6062, 0.35], ['footback', -0.6062, -0.35]].flatMap(([lens, x, z]) => [
  { id: `shoot-${lamp}-${lens}-far-45`, shoot: true, scene: true, size: [96, 48], study: `shoot.${lamp}.far`, camera: cam([x, 0, z], [0, 0, 0], 10), note: `a far shoot, 45 points long, the lens ${lens}` },
  { id: `shoot-${lamp}-${lens}-near-360`, shoot: true, scene: true, size: [768, 384], study: `shoot.${lamp}.near`, camera: cam([x, 0, z], [0, 0, 0], 10), note: `real needles at 8 times 45 points, the lens ${lens}` },
]));
export const SHOOT_ROUND_TERM_VIEWS = ['body', 'shine', 'through', 'silver', 'sky', 'faces'].flatMap((t) => SHOOT_ROUND_VIEWS.map((v) => {
  const [, lamp, lens, make, size] = v.id.split('-');
  return { ...v, id: `shoot-${lamp}-${lens}-${t}-${make}-${size}`, lamp, study: `${v.study}.only.${t}`, note: `${v.note}, the ${t} alone` };
}));

/**
 * The hand over from one make of needles to the next (asked for with --only shoot-hand): the same shoot through the
 * three lenses of shoot-level, under the lamp above it and the lamp past its tip, at the size where a needle is as
 * wide as the look settings say lighter needles give way to thin ones, drawn as each of the two, and at the size
 * where thin needles give way to the far shoot, drawn as each of those two. The sizes are worked out from the look
 * settings' own numbers, so a moved switch size moves the pictures with it. look:nearfar -- --hand reads the pairs.
 */
const HAND = (() => {
  const text = readFileSync(new URL('../src/core/lookSettings.ts', import.meta.url), 'utf8');
  const num = (name) => Number(new RegExp(`\\b${name}:\\s*([0-9.]+)`).exec(text)?.[1]);
  // Rows of a picture through the shoot-level lens (10 degrees, 0.7 m off) in which a needle is so many points wide.
  const rows = (px) => Math.round((px * 2 * 0.7 * Math.tan((5 * Math.PI) / 180)) / num('needleWidth'));
  return [{ at: num('midAbovePx'), rows: rows(num('midAbovePx')), makes: ['lighter', 'thin'] }, { at: num('cardBelowPx'), rows: rows(num('cardBelowPx')), makes: ['thin', 'far'] }];
})();
export const SHOOT_HAND_VIEWS = ['above', 'tip'].flatMap((lamp) => [['level', 0, 0.7], ['over20', 0.2394, 0.6578], ['under20', -0.2394, 0.6578]].flatMap(([lens, y, z]) => HAND.flatMap((h, k) => h.makes.map((make) => (
  { id: `shoot-${lamp}-${lens}-hand${k + 1}-${make}`, shoot: true, scene: true, hand: h.at, size: [h.rows * 2, h.rows], study: `shoot.${lamp}.${make}`, camera: cam([0, y, z], [0, 0, 0], 10), note: `${make === 'far' ? 'a far shoot' : `${make} needles`} where a needle is ${h.at} points wide, the lens ${lens}` }
)))));

/**
 * The bare tree in the room through the hero lens, at both heights, turned on its stand by nothing, by a tenth of a
 * degree and by one degree (asked for with --only motion; a name given beside it draws only that one, as in
 * --only motion,turn-75-1): look:crown -- --motion reads how far the crown's places
 * change from one to the next, which is what shimmers when the tree turns.
 */
export const MOTION_VIEWS = [[6, '6'], [7.5, '75']].flatMap(([heightFt, name]) => [[0, '0'], [0.1, 'tenth'], [1, '1']].map(([turn, by]) => (
  { id: `turn-${name}-${by}`, size: [1920, 1080], design: { ...BARE, heightFt }, show: { turn }, heightFt, turn, note: `the bare ${heightFt} ft tree in the room, the hero lens, turned ${turn} degrees` }
)));

/** The parts of the needles' light, each drawn by itself on both trees (asked for with --only terms): look:crown reads them. */
export const TERM_VIEWS = ['body', 'shine', 'through', 'silver', 'sky'].flatMap((t) => [
  { id: `tree-${t}`, key: 'T1', size: [896, 1200], study: `tree.only.${t}`, note: `6 ft, the ${t} alone, gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
  { id: `tree-tall-${t}`, key: 'T1', size: [896, 1200], study: `tree.tall.only.${t}`, note: `7.5 ft, the ${t} alone, gain ${STUDY_GAIN}, lamps 1.25x far, 1.56x ${STUDY_LAMPS}` },
]);

/**
 * The same parts with every shoot drawn with its real needles (asked for with --only near-terms): beside the parts
 * above, where every shoot of the tree view is a far shoot, they tell which part the far shoot gives otherwise.
 * look:crown -- --view tree-near (or tree-tall-near) reads them.
 * Each takes 40 to 60 seconds: names given beside near-terms draw only those (--only near-terms,tree-near-sky).
 */
export const NEAR_TERM_VIEWS = ['body', 'shine', 'through', 'silver', 'sky'].flatMap((t) => [
  { id: `tree-near-${t}`, key: 'T1', size: [896, 1200], study: `tree.near.only.${t}`, note: `6 ft, real needles, the ${t} alone, gain ${STUDY_GAIN}, lamps ${STUDY_LAMPS}` },
  { id: `tree-tall-near-${t}`, key: 'T1', size: [896, 1200], study: `tree.tall.near.only.${t}`, note: `7.5 ft, real needles, the ${t} alone, gain ${STUDY_GAIN}, lamps 1.25x far, 1.56x ${STUDY_LAMPS}` },
]);

/**
 * The faces of the needles in two flat colours (asked for with --only faces): the upper face red, the banded under
 * face blue, wood green, with no lamp in it. look:sides -- --drawn counts them, so a needle hidden behind another
 * is not counted. One shoot alone from beside it, level and from 10 degrees under; the lens of m1 on the 7.5 ft
 * tree; the spray from above; the whole tree at both heights. Names beside faces draw only those
 * (--only faces,faces-tree-near). They are drawn as the scene's own light, before the finish, so that a place of one
 * face alone reads full red or full blue alike and a place of two faces reads their shares: the finish's tone curve
 * would draw full blue darker than full red.
 */
export const FACE_VIEWS = [
  { scene: true, id: 'faces-beside', size: [1600, 893], study: 'shoot.above.near.only.faces', camera: cam([0, 0, 0.3], [0, 0, 0], 24), note: 'one shoot from beside it, the lens level with it' },
  { scene: true, id: 'faces-under10', size: [1600, 893], study: 'shoot.above.near.only.faces', camera: cam([0, -0.0521, 0.2954], [0, 0, 0], 24), note: 'one shoot from beside it, the lens 10 degrees under it' },
  { scene: true, id: 'faces-over10', size: [1600, 893], study: 'shoot.above.near.only.faces', camera: cam([0, 0.0521, 0.2954], [0, 0, 0], 24), note: 'one shoot from beside it, the lens 10 degrees over it' },
  { scene: true, id: 'faces-m1', size: [1600, 893], study: 'tree.tall.only.faces', find: 'ball', sharp: true, note: 'the lens of m1 on the bare 7.5 ft tree' },
  { scene: true, id: 'faces-m1-over', size: [1600, 893], study: 'tree.tall.only.faces', find: 'ball', sharp: true, over: 4, note: 'the lens of m1 raised to stand 4 degrees over its twig, on the bare 7.5 ft tree' },
  { scene: true, id: 'faces-above', size: [1600, 893], study: 'spray.only.faces', note: 'the spray from above, as T1c' },
  // The two near and far pairs of the 6 ft crown, to tell whether a far shoot shows the faces its real needles show.
  { scene: true, id: 'faces-near-lit', size: [1600, 893], study: 'tree.only.faces', camera: cam([-0.75, 1.12, 1.05], [-0.3, 1.05, 0.3], 26), note: 'the lens of near-lit' },
  { scene: true, id: 'faces-far-lit', size: [448, 250], study: 'tree.only.faces', camera: cam([-0.75, 1.12, 1.05], [-0.3, 1.05, 0.3], 26), note: 'the lens of far-lit: every shoot a far shoot' },
  { scene: true, id: 'faces-near-mid', size: [1600, 893], study: 'tree.only.faces', camera: cam([-0.95, 0.8, 1.25], [-0.45, 0.72, 0.45], 26), note: 'the lens of near-mid' },
  { scene: true, id: 'faces-far-mid', size: [448, 250], study: 'tree.only.faces', camera: cam([-0.95, 0.8, 1.25], [-0.45, 0.72, 0.45], 26), note: 'the lens of far-mid: every shoot a far shoot' },
  { scene: true, id: 'faces-tree', size: [896, 1200], study: 'tree.only.faces', note: 'the whole 6 ft tree at the lens of the tree view' },
  { scene: true, id: 'faces-tree-tall', size: [896, 1200], study: 'tree.tall.only.faces', note: 'the whole 7.5 ft tree at the lens of the tree view' },
  // The same two with every shoot drawn with its real needles: look:sides -- --split reads them beside tree-near.
  { scene: true, id: 'faces-tree-near', size: [896, 1200], study: 'tree.near.only.faces', note: 'the whole 6 ft tree in real needles at the lens of the tree view' },
  { scene: true, id: 'faces-tree-tall-near', size: [896, 1200], study: 'tree.tall.near.only.faces', note: 'the whole 7.5 ft tree in real needles at the lens of the tree view' },
  // The under study's twig through its own lens: look:sides -- --under reads it beside the lit picture.
  { scene: true, id: 'faces-under', size: [1600, 893], study: 'under.only.faces', note: 'the under study\'s twig through its own lens' },
];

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
  // --times N draws each still N times more and tells the frame's time: the least and the middle, in milliseconds.
  const again = Math.max(0, Math.floor(Number(arg('times', '0'))));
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
  const over = [];
  const masks = [];
  const wanted = only?.includes('motion') ? MOTION_VIEWS.filter((v) => only.length === 1 || only.includes(v.id)) : only?.includes('shoot-hand') ? SHOOT_HAND_VIEWS : only?.includes('shoot-round-terms') ? SHOOT_ROUND_TERM_VIEWS.filter((v) => only.length === 1 || only.includes(v.lamp)) : only?.includes('shoot-round') ? SHOOT_ROUND_VIEWS : only?.includes('shoot-level-terms') ? SHOOT_LEVEL_TERM_VIEWS.filter((v) => only.length === 1 || only.includes(v.lamp)) : only?.includes('shoot-level') ? SHOOT_LEVEL_VIEWS : only?.includes('near-terms') ? NEAR_TERM_VIEWS.filter((v) => only.length === 1 || only.includes(v.id)) : only?.includes('terms') ? TERM_VIEWS : only?.includes('faces') ? FACE_VIEWS.filter((v) => only.length === 1 || only.includes(v.id)) : only?.includes('faces-m1') ? FACE_VIEWS.filter((v) => v.find) : only?.includes('shoot') ? SHOOT_VIEWS : VIEWS.filter((v) => (only ? only.includes(v.id) : !v.asked));
  if (wanted.some((v) => v.find)) {
    const first = await firstBallCamera(arg('look', 'fraser'));
    const found = first.found;
    // --lens x,y,z --target x,y,z stands the lens of these views at a told place instead of the found one (the same
    // field and opening): one lens on two trials of the growth, so that only the tree differs between two pictures.
    const told = arg('lens', '') && arg('target', '') ? cam(arg('lens', '').split(',').map(Number), arg('target', '').split(',').map(Number), first.camera.fov, first.camera.aperture) : null;
    const camera = told ?? first.camera;
    // A view may ask for the lens to stand some degrees over the twig the ball hangs from: the same place over the
    // floor, the same aim and field, only higher. The twig is the hang point's height and its gap to the twig.
    const over = (c, degrees) => {
      const twig = found.hang[1] + found.twigGap;
      const off = Math.hypot(c.position[0] - found.hang[0], c.position[2] - found.hang[2]);
      const position = [c.position[0], twig + off * Math.tan((degrees * Math.PI) / 180), c.position[2]];
      return { ...c, position, focus: Math.hypot(position[0] - c.target[0], position[1] - c.target[1], position[2] - c.target[2]) };
    };
    for (const v of wanted) if (v.find) {
      if (v.find === 'gold') {
        v.camera = first.second.camera;
        console.log(`m2 finds ${JSON.stringify(first.second.found)}`);
        continue;
      }
      v.camera = v.over ? over(camera, v.over) : camera;
      if (v.sharp) v.camera = { ...v.camera, aperture: 0 };
      if (v.over) console.log(`${v.id}: the twig stands at ${(found.hang[1] + found.twigGap).toFixed(3)} m, the cap at ${camera.position[1].toFixed(3)} m; lens at ${v.camera.position.map((x) => x.toFixed(3)).join(',')} looking at ${v.camera.target.map((x) => x.toFixed(3)).join(',')}`);
    }
    console.log(`m1 finds ${JSON.stringify(found)}`);
    console.log(`m1 lens at ${camera.position.map((v) => v.toFixed(3)).join(',')} looking at ${camera.target.map((v) => v.toFixed(3)).join(',')}, ${camera.fov} degrees`);
  }
  if (wanted.some((v) => v.hang)) await hangDesigns(arg('look', 'fraser'), wanted.filter((v) => v.hang));
  // One page for the designed scene and one for each study, opened one after the other.
  const pages = [...new Set(wanted.map((v) => v.study ?? ''))];
  for (const study of pages) {
    // --smooth off: a frame of one sample (--tier look) is drawn without the finish pass's smoothing (row 90).
    const cap = await openCapture({ query: `format=preview&scene=${study ? `study&study=${study}` : 'blockout'}&look=${arg('look', 'fraser')}${arg('smooth', '') === 'off' ? '&smooth=off' : ''}` });
    try {
      for (const v of wanted.filter((x) => (x.study ?? '') === study)) {
        const size = { width: Math.round(v.size[0] * scale), height: Math.round(v.size[1] * scale) };
        const started = Date.now();
        const result = await cap.page.evaluate(async ({ v, size, tier, again }) => {
          const api = window.__CTB;
          api.setFormat(size);
          // A view may be a frame of the film: what the film shows at that frame, through its shot's own camera.
          if (v.frame !== undefined) {
            api.setDiagnostic('final');
            const drawn = await api.frame(v.frame, tier);
            return { ...drawn, moment: api.moment() };
          }
          // A view may ask for the scene's own light, before the finish: no tone curve, no vignette, no grain.
          api.setDiagnostic(v.scene ? 'scene' : 'final');
          if (!v.study) {
            api.setTheme('classic');
            if (v.design) api.setDesign({ ...api.info().design, ...v.design });
            api.setView({ ...(api.info().view ?? {}), lightsOut: false, turn: 0, tilt: 0, closer: 0, ...(v.show ?? {}) });
          }
          // A view may ask for a quality level; the page goes back to its own after the still.
          const levelBefore = api.info().level;
          if (v.level) api.setLevel(v.level);
          const drawn = await api.still({ tier, time: 0, ...(v.camera ? { camera: v.camera } : {}) });
          // --times N: the same still drawn N times more, for the frame's time (the first carries what is built once).
          const times = [];
          for (let i = 0; i < again; i += 1) times.push((await api.still({ tier, time: 0, ...(v.camera ? { camera: v.camera } : {}) })).ms);
          const levelDrawn = api.info().level;
          if (v.level) api.setLevel(levelBefore);
          const shown = api.info().design;
          // A view of the hang points says what the page hung and where, to hold against what was asked.
          const hung = v.hang ? { hung: shown.ornaments.map((o) => o.at), hangs: api.info().counts?.hangs ?? null } : {};
          return { ...drawn, ...hung, times, level: levelDrawn, grown: shown ? { species: shown.species, heightFt: shown.heightFt } : null };
        }, { v, size, tier, again });
        if (v.hang) {
          const asked = v.design.ornaments.map((o) => o.at);
          const kept = asked.filter((at) => result.hung.includes(at)).length;
          console.log(`${v.id}: the page offers ${result.hangs} hang points (${v.hangs} in Node) and hangs ${result.hung.length} of ${asked.length} balls, ${kept} at the point asked`);
          if (result.hangs !== v.hangs) errors.push(`${v.id}: the page offers ${result.hangs} hang points where Node counts ${v.hangs}: the page was built with another choice of hang points`);
        }
        // A still of the room through the first view's own lens: the tree's place in it is written beside it.
        if (!v.study && !v.camera && !v.find && result.grown) masks.push({ id: v.id, size, ...result.grown });
        if (result.moment) console.log(`${v.id}: film frame ${v.frame} shows ${result.moment.tree}, ${result.moment.strands.length} strands, ${result.moment.ornaments.length} ornaments, garland ${result.moment.garland}, topper ${result.moment.topper}, base ${result.moment.base}`);
        const file = join(dir, `${v.id}.png`);
        await savePng(cap.page, file);
        const seconds = (Date.now() - started) / 1000;
        record.push({ id: v.id, key: v.key, note: v.note, file: file.slice(root.length + 1), ...size, tier, seconds, samples: result.samples, drawCalls: result.drawCalls, trianglesDrawn: result.trianglesDrawn });
        console.log(`${v.id.padEnd(7)} beside ${(v.key ?? '').padEnd(9)} ${size.width}x${size.height}  ${seconds.toFixed(1)} s  ${result.drawCalls} draw calls  ${result.trianglesDrawn} triangles`);
        if (result.times?.length) {
          const sorted = [...result.times].sort((x, y) => x - y);
          console.log(`${v.id.padEnd(7)} frame time, ${tier} tier (${result.samples} sample${result.samples === 1 ? '' : 's'}), ${sorted.length} draws: least ${sorted[0].toFixed(1)} ms, middle ${sorted[Math.floor(sorted.length / 2)].toFixed(1)} ms, most ${sorted[sorted.length - 1].toFixed(1)} ms`);
        }
        if (v.id === 'hero') {
          // The fir's own limit holds the fir with its strand alone: the words fraser,lights and no other. Under
          // any other words the hero is told beside the limits of the level the page draws at, and is red over those.
          const words = arg('look', 'fraser').split(',').map((w) => w.trim()).filter(Boolean).sort().join(',');
          if (words === 'fraser,lights') {
            if (!(result.trianglesDrawn <= HERO_LIMIT)) over.push(`the hero draws ${result.trianglesDrawn} triangles, over the fir's limit of ${HERO_LIMIT} (heroTriangles in src/core/lookSettings.ts)`);
            else console.log(`hero    ${result.trianglesDrawn} triangles, ${HERO_LIMIT - result.trianglesDrawn} under the fir's limit of ${HERO_LIMIT} (the words fraser,lights)`);
          } else if (words === 'boughs,fraser,lights,size' && Number.isFinite(HERO_LIMIT_SIZE)) {
            if (!(result.trianglesDrawn <= HERO_LIMIT_SIZE)) over.push(`the hero draws ${result.trianglesDrawn} triangles, over the fir's limit of ${HERO_LIMIT_SIZE} with the word size on (heroTrianglesSize in src/core/lookSettings.ts)`);
            else console.log(`hero    ${result.trianglesDrawn} triangles, ${HERO_LIMIT_SIZE - result.trianglesDrawn} under the fir's limit of ${HERO_LIMIT_SIZE} with the word size on (the words fraser,lights,boughs,size)`);
          } else {
            const most = LEVELS[result.level];
            if (!most) over.push(`the hero is drawn at a level the config does not name: ${result.level}`);
            else {
              console.log(`hero    under ${words === 'off' || !words ? 'no look word' : `the words ${words}`}: ${result.trianglesDrawn} triangles and ${result.drawCalls} draw calls beside the ${result.level} level's ${most.maxTriangles} and ${most.maxDrawCalls}; the fir's own limit of ${HERO_LIMIT} is held under the words fraser,lights alone`);
              if (!(result.trianglesDrawn <= most.maxTriangles)) over.push(`the hero draws ${result.trianglesDrawn} triangles, over the ${result.level} level's ${most.maxTriangles}`);
              if (!(result.drawCalls <= most.maxDrawCalls)) over.push(`the hero draws in ${result.drawCalls} draw calls, over the ${result.level} level's ${most.maxDrawCalls}`);
            }
          }
        }
      }
      errors.push(...cap.errors);
    } finally {
      await cap.close();
    }
  }
  if (errors.length) console.log('errors on the page:\n' + errors.join('\n'));
  if (masks.length) await writeTreeMasks(dir, arg('look', 'fraser'), masks);
  writeFileSync(join(dir, 'views.json'), JSON.stringify(record, null, 1) + '\n');
  for (const line of over) console.error(`look:views: RED. ${line}`);
  if (errors.length || over.length) process.exit(1);
}
