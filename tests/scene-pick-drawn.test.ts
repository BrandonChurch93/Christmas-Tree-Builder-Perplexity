// Row 169, the second step (kit/REQUESTS.md; the lead's (1590), 2d): the pick of a hung ornament on the page. The
// old pick holds the pointer against the NUMBER's disc (the stand-in's place and width); a real ball is drawn higher,
// so near the lens the top of the ball one sees lay outside that disc and a click there did not mean the ball.
// Asked `drawn`, the pick holds the pointer against the disc the ornament is drawn at (placeDrawn). Without the word
// it is the old pick, bit for bit; and with it too wherever nothing is drawn real.
import { readFileSync } from 'node:fs';
import { afterAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { familyOf } from '../src/app/design';
import { TILT_MAX, TILT_MIN } from '../src/app/view';
import { createBlockout, viewCamera, viewTurn } from '../src/scenes/blockout';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { frameTree } from '../src/scenes/framing';
import { pickAt, placeDrawn, placeOf, type PointedOrnament, type Sight } from '../src/scenes/pointing';
import { seenRule } from '../src/scenes/seenPlace';
import { firstView } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { isReal } from '../src/world/ornaments/build';
import { buildTimeline } from '../src/film/timeline';
import type { ShotsFile } from '../src/film/cut';
import shots from '../cut/shots.json';
import { setLook } from '../src/core/lookSettings';
import { setOrnamentLook } from '../src/world/ornaments/ornamentSettings';

const config = raw as unknown as Config;
const cat = config.catalogue;
const design = firstView(cat, config.defaults, config.seed);
const tree = treeOf(design.species, design.heightFt, config.seed);
const win = { width: 1440, height: 900 };
const hung: PointedOrnament[] = design.ornaments.map((o) => ({ at: o.at, family: familyOf(o.design, cat), size: o.size, design: o.design, finish: o.finish }));
const taken = new Set(hung.map((o) => o.at));
const REACH = ((config.screens as unknown as { minTouchPx?: number }).minTouchPx ?? 44) / 2;
const RULE = seenRule(cat);

const LENSES: [string, Sight['camera']][] = [
  ['level', frameTree(win.width, win.height, tree.height).camera],
  ['tilted up, near', viewCamera(tree.height, { tilt: TILT_MAX, closer: 1 }, win)],
  ['level, near', viewCamera(tree.height, { tilt: 0, closer: 1 }, win)],
  ['tilted down, one notch in', viewCamera(tree.height, { tilt: TILT_MIN, closer: 0.25 }, win)],
];
const TURNS = [0, 0.7, -1.3];
const sights: [string, Sight][] = LENSES.flatMap(([name, camera]) =>
  TURNS.map((turn): [string, Sight] => [`${name}, turn ${turn}`, { tree, ornaments: hung, turn, camera, window: win }]),
);
/** Pointers over the whole window, 97 px apart. */
const GRID: [number, number][] = [];
for (let y = 7; y < win.height; y += 97) for (let x = 5; x < win.width; x += 97) GRID.push([x, y]);

afterAll(() => setOrnamentLook(null));

describe('row 169, the second step: a hung ornament is picked where it is drawn', () => {
  it('without the word the pick is the old one whatever the look word: the same answer at every pointer of twelve sights, with and without the rule', () => {
    for (const [name, s] of sights) {
      for (const rule of [null, RULE]) {
        setOrnamentLook(false);
        const off = GRID.map(([x, y]) => pickAt(s, x, y, REACH, rule, 1));
        setOrnamentLook(true);
        const on = GRID.map(([x, y]) => pickAt(s, x, y, REACH, rule, 1));
        expect(on, `${name}, rule ${rule !== null}`).toEqual(off);
        expect(GRID.map(([x, y]) => pickAt(s, x, y, REACH, rule, 1, false)), name).toEqual(off);
      }
    }
  });

  it('with the look word off the word changes nothing: the same answer at every pointer of twelve sights', () => {
    setOrnamentLook(false);
    let answered = 0;
    for (const [name, s] of sights) {
      for (const [x, y] of GRID) {
        const old = pickAt(s, x, y, REACH, RULE, 1);
        if (pickAt(s, x, y, REACH, RULE, 1, true) !== old) throw new Error(`${name}, pointer ${x}, ${y}`);
        if (old !== null) answered += 1;
      }
    }
    expect(answered).toBeGreaterThan(100);
  });

  it('with the look word on a pointer on a drawn ball means a ball whose drawn disc holds it, the one nearest the lens', () => {
    setOrnamentLook(true);
    let asked = 0, own = 0;
    for (const [name, s] of sights) {
      for (const o of hung) {
        const d = placeDrawn(s, o.at);
        if (!d) continue;
        // The middle of the drawn ball, and a point most of the way to its top.
        for (const [x, y] of [[d.x, d.y], [d.x, d.y - 0.9 * d.r]] as const) {
          const at = pickAt(s, x, y, REACH, RULE, 1, true);
          if (at === null || !taken.has(at)) throw new Error(`${name}, on the ball of ${o.at}: answered ${at}`);
          const p = placeDrawn(s, at)!;
          if (Math.hypot(p.x - x, p.y - y) > p.r) throw new Error(`${name}, on the ball of ${o.at}: the disc of ${at} does not hold the pointer`);
          asked += 1;
          if (at === o.at) own += 1;
        }
      }
    }
    expect(asked).toBeGreaterThan(200);
    // Most of them mean the ball itself; the rest mean a ball that hangs before it.
    expect(own).toBeGreaterThan(asked * 0.8);
  });

  it('near the lens the top of a real ball lies outside the number\'s disc: the old pick does not mean the ball there, the drawn pick does', () => {
    setOrnamentLook(true);
    let cured = 0, seen = 0;
    for (const [name, s] of sights.filter(([n]) => n.includes('near'))) {
      for (const o of hung.filter((h) => isReal(h))) {
        const d = placeDrawn(s, o.at), n = placeOf(s, o.at);
        if (!d || !n) continue;
        const x = d.x, y = d.y - 0.95 * d.r;
        // Only where the number's disc does not hold the pointer and no other ball's drawn disc does.
        if (Math.hypot(n.x - x, n.y - y) <= n.r) continue;
        if (hung.some((h) => h.at !== o.at && ((p) => p !== null && Math.hypot(p.x - x, p.y - y) <= p.r)(placeDrawn(s, h.at)))) continue;
        seen += 1;
        expect(pickAt(s, x, y, REACH, RULE, 1, true), `${name}, the top of the ball of ${o.at}`).toBe(o.at);
        if (pickAt(s, x, y, REACH, RULE, 1) !== o.at) cured += 1;
      }
    }
    expect(seen).toBeGreaterThan(0);
    expect(cured).toBeGreaterThan(0);
  });

  it('a pointer on no drawn ball answers the free places as the old pick does, wherever the old pick answered a free place off every disc', () => {
    setOrnamentLook(true);
    let same = 0;
    for (const [name, s] of sights) {
      const discs = hung.flatMap((h) => [placeDrawn(s, h.at), placeOf(s, h.at)]).filter((p): p is NonNullable<typeof p> => p !== null);
      for (const [x, y] of GRID) {
        // Off every disc, drawn or the number's, by more than the reach: no hung ball can be meant either way.
        if (discs.some((p) => Math.hypot(p.x - x, p.y - y) <= Math.max(p.r, REACH) + 1)) continue;
        if (pickAt(s, x, y, REACH, RULE, 1, true) !== pickAt(s, x, y, REACH, RULE, 1)) throw new Error(`${name}, pointer ${x}, ${y}`);
        same += 1;
      }
    }
    expect(same).toBeGreaterThan(300);
  });

  it('the scene picks by the drawn ball on the page, and its word to the pick is off in a frame of the film', () => {
    setOrnamentLook(true);
    const scene = createBlockout(config, design);
    scene.setWindow(win);
    scene.setView({ ...scene.view, tilt: 0, closer: 1, turn: 0 });
    let met = 0;
    for (const o of design.ornaments) {
      const d = scene.placeDrawn!(o.at);
      if (!d) continue;
      const at = scene.pick!(d.x, d.y - 0.9 * d.r);
      expect(at === null ? null : taken.has(at), `the ball of ${o.at}`).toBe(true);
      const p = scene.placeDrawn!(at!)!;
      expect(Math.hypot(p.x - d.x, p.y - (d.y - 0.9 * d.r)), `the ball of ${o.at}`).toBeLessThanOrEqual(p.r);
      met += 1;
    }
    expect(met).toBeGreaterThan(3);
    const rows = readFileSync(new URL('../src/scenes/blockout.ts', import.meta.url), 'utf8').split('\n').filter((r) => r.includes('pickAt(sight'));
    expect(rows.map((r) => r.trim())).toEqual(["const at = pickAt(sight, x, y, pickReach, pickRule, Math.max(0, cat.ornamentSizes.indexOf(size ?? '')), !(api.film && filmFrame));"]);
  });

  // The lead's (1595), 3: in a frame of the film the number stays. Frames in the film's own count of 30 a second
  // (the count of 60 in brackets): 990 (1980), 1100 (2200), 1830 (3660), 1896 (3792), 1925 (3850), 1943 (3886).
  it('in a frame of the film the scene picks by the number: the old pick at every pointer, where the drawn pick would answer otherwise', () => {
    setOrnamentLook(true);
    const film = { width: 1920, height: 1080 };
    const scene = createBlockout(config, design);
    scene.setWindow(film);
    scene.film = createFilmDriver(config, buildTimeline(shots as unknown as ShotsFile, config));
    let asked = 0, wouldMove = 0, frames = 0;
    for (const frame of [990, 1100, 1830, 1896, 1925, 1943]) {
      scene.setTime(frame / config.film.fps);
      const f = scene.filmFrame;
      if (!f) throw new Error(`frame ${frame}: no frame of the film`);
      // The sight the scene points by in this frame, made anew here: proven below by the scene's own places.
      const s: Sight = {
        tree: treeOf(f.moment.tree.species, f.moment.tree.heightFt, config.seed),
        ornaments: f.moment.ornaments.map((o) => ({ at: o.at, family: familyOf(o.design, cat), size: o.size, design: o.design, finish: o.finish })),
        turn: viewTurn(scene.view!) + (f.moment.turn * Math.PI) / 180,
        camera: f.camera,
        window: film,
      };
      for (let at = 0; at < s.tree.hangCount; at += 1) {
        const a = scene.place!(at), b = placeOf(s, at);
        if (a === null || b === null ? a !== b : !(Object.is(a.x, b.x) && Object.is(a.y, b.y) && Object.is(a.r, b.r))) throw new Error(`frame ${frame}: the sight is not the scene's at point ${at}`);
      }
      if (s.ornaments.length === 0) continue;
      frames += 1;
      const pointers: [number, number][] = [];
      for (let y = 9; y < film.height; y += 61) for (let x = 11; x < film.width; x += 61) pointers.push([x, y]);
      for (const o of s.ornaments) {
        const d = placeDrawn(s, o.at);
        if (d) pointers.push([d.x, d.y - 0.95 * d.r], [d.x, d.y]);
      }
      for (const [x, y] of pointers) {
        const number = pickAt(s, x, y, REACH, RULE, 0);
        if (scene.pick!(x, y) !== number) throw new Error(`frame ${frame}, pointer ${x}, ${y}: not the number's pick`);
        if (pickAt(s, x, y, REACH, RULE, 0, true) !== number) wouldMove += 1;
        asked += 1;
      }
    }
    expect(frames).toBeGreaterThan(2);
    expect(asked).toBeGreaterThan(1500);
    // The word would have changed answers in these frames: so its being off is what the test holds.
    expect(wouldMove).toBeGreaterThan(0);
    // Off the film the same scene picks by the drawn ball again.
    scene.film = null;
    scene.setTime(0);
    expect(scene.filmFrame).toBeNull();
  });

  // What the first pick on a dressed tree costs: it finds the drawn middle of every hung real ball once.
  it('the cost of a pick is told: the first on a dressed tree and every one after it', () => {
    setOrnamentLook(true);
    setLook('fraser', true);
    try {
      const fir = treeOf(design.species, design.heightFt, config.seed + 3);
      const s: Sight = { tree: fir, ornaments: hung.filter((o) => o.at < fir.hangCount), turn: 0, camera: LENSES[0]![1], window: win };
      // The scene has found the tree's drawn twigs when it built the balls: asked once here, outside the measure.
      placeDrawn(s, s.ornaments[0]!.at);
      const t0 = performance.now();
      pickAt(s, 700, 450, REACH, RULE, 1, true);
      const t1 = performance.now();
      // Both ways once round to warm them, then each measured.
      for (let n = 0; n < 50; n += 1) { pickAt(s, 700 + n, 450, REACH, RULE, 1, true); pickAt(s, 700 + n, 450, REACH, RULE, 1); }
      const t1b = performance.now();
      for (let n = 0; n < 200; n += 1) pickAt(s, 700 + n, 450, REACH, RULE, 1, true);
      const t2 = performance.now();
      for (let n = 0; n < 200; n += 1) pickAt(s, 700 + n, 450, REACH, RULE, 1);
      const t3 = performance.now();
      console.info(`ROW 169 PICK COST, fir drawn real, ${fir.hangCount} hang points, ${s.ornaments.length} hung real: first drawn pick ${(t1 - t0).toFixed(2)} ms; a drawn pick after it ${((t2 - t1b) / 200).toFixed(3)} ms; the old pick ${((t3 - t2) / 200).toFixed(3)} ms`);
      expect(Number.isFinite(t1 - t0)).toBe(true);
    } finally {
      setLook('fraser', false);
    }
  });
});
