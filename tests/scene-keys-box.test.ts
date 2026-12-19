// Row 173: a hang by the keys can land outside the part of the window the interface leaves free. The scene's side
// of the cure, two calls and no second telling of the box:
//   `outside(at, would?)` on the scene, handed to the page by src/main.ts: whether a free place lies outside the box,
//       by outsideFree of src/scenes/pointing.ts (the pick's question with no ball named, the tap's with one);
//   `out`, the last word of placeOrnament (and of landingOf): the question the rule asks of each place a hang that
//       follows no tap would take, so a neighbour outside the box is passed over.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { setLook } from '../src/core/lookSettings';
import { defaultOrnament, familyOf, type Design, type Ornament } from '../src/app/design';
import { fitKind } from '../src/app/release';
import { openingView } from '../src/app/view';
import { createBlockout } from '../src/scenes/blockout';
import { landingOf } from '../src/scenes/landing';
import { placeOrnament } from '../src/scenes/placing';
import { outOfFree } from '../src/scenes/pointing';
import type { OutAsk } from '../src/scenes/seenTap';
import { firstView } from '../src/scenes/themes';
import { aroundFor, treeOf } from '../src/scenes/trees';
import { freeArea } from '../src/ui/layout';
import { setOrnamentLook } from '../src/world/ornaments/ornamentSettings';
import type { GrownTree } from '../src/world/tree/grow';

const config = raw as unknown as Config;
const cat = config.catalogue;
const figures: string[] = [];

describe('row 173: the keys\' marker and the keys\' hang keep to the part of the window left free', () => {
  let design: Design;
  let kind: Omit<Ornament, 'at'>;
  let scene: ReturnType<typeof createBlockout>;
  let tree: GrownTree;
  let would: { family: string; size: string; design: string | null; finish: string };

  beforeAll(() => {
    setOrnamentLook(true);
    setLook('fraser', true);
    design = firstView(cat, config.defaults, config.seed);
    kind = fitKind(defaultOrnament(cat), cat);
    would = { family: familyOf(kind.design, cat), size: kind.size, design: kind.design, finish: kind.finish };
    scene = createBlockout(config, design);
    tree = treeOf(design.species, design.heightFt, config.seed);
  }, 120_000);

  afterAll(() => {
    scene?.dispose();
    setOrnamentLook(null);
    setLook('fraser', false);
    console.log(figures.map((l) => 'ROW173 ' + l).join('\n'));
  });

  const show = (width: number, height: number, closer: number, turn: number): { free: ReturnType<typeof freeArea>; window: { width: number; height: number } } => {
    scene.setWindow({ width, height });
    scene.setView({ ...openingView(cat), closer, turn });
    return { free: freeArea(width, height), window: { width, height } };
  };

  it('the scene\'s `outside`: a free place the window shows is outside where its own point lies outside the box, a taken place never is, and with a ball named the ball\'s drawn middle is asked', () => {
    const taken = new Set(design.ornaments.map((o) => o.at));
    let shown = 0, out = 0, hungShown = 0, hungUnder = 0, byBall = 0, unlikeByBall = 0;
    for (const [width, height] of [[1440, 900], [1024, 640]] as const) for (const turn of [0, 72, 144, 216, 288]) {
      const box = show(width, height, 1, turn);
      for (let at = 0; at < tree.hangCount; at += 1) {
        const p = scene.place!(at);
        if (taken.has(at)) {
          expect(scene.outside!(at), `taken place ${at}`).toBe(false);
          expect(scene.outside!(at, would), `taken place ${at}, a ball named`).toBe(false);
          if (p) { hungShown += 1; if (outOfFree(box, p.x, p.y)) hungUnder += 1; }
          continue;
        }
        // A free place the window does not show is outside as well: the marker never stood there.
        expect(scene.outside!(at), `free place ${at} at ${width} by ${height}, turn ${turn}`).toBe(p === null || outOfFree(box, p.x, p.y));
        const d = scene.placeDrawn!(at, would);
        const ball = d === null || outOfFree(box, d.x, d.y);
        expect(scene.outside!(at, would), `free place ${at}, the ball named`).toBe(ball);
        if (!p) continue;
        shown += 1;
        if (outOfFree(box, p.x, p.y)) out += 1;
        byBall += 1;
        if (ball !== outOfFree(box, p.x, p.y)) unlikeByBall += 1;
      }
    }
    figures.push(`outside: two windows, the nearest view, five turns: ${shown} free places shown, ${out} of them outside the box (the marker leaves them out); ${hungShown} hung balls shown, ${hungUnder} of them under the panel and none called outside; at ${unlikeByBall} of ${byBall} free places the ball's drawn middle answers otherwise than the point`);
    expect(out).toBeGreaterThanOrEqual(100);
    expect(shown - out).toBeGreaterThanOrEqual(100);
  }, 300_000);

  it('and so at the whole tree: a free place shown is outside where its point is, and not else', () => {
    const box = show(1440, 900, 0, 0);
    let shown = 0, out = 0;
    for (let at = 0; at < tree.hangCount; at += 1) {
      const p = scene.place!(at);
      if (!p || design.ornaments.some((o) => o.at === at)) continue;
      shown += 1;
      if (scene.outside!(at)) out += 1;
      expect(scene.outside!(at)).toBe(outOfFree(box, p.x, p.y));
    }
    figures.push(`outside: 1440 by 900, the whole tree: ${shown} free places shown, ${out} outside the box`);
    expect(shown).toBeGreaterThanOrEqual(100);
  }, 120_000);

  it('the keys\' hang: from every free place inside the box, the place the rule takes with the question handed in is never outside; where the old answer was inside it is the old answer; the old rule did land outside', () => {
    const around = aroundFor(design, config.seed);
    let asks = 0, wasOut = 0, same = 0, moved = 0, none = 0;
    // Where the old answer lay, of those the question calls outside.
    const where = { 'on a place the window does not show': 0, 'under the panel': 0, 'behind the top': 0, 'elsewhere outside': 0 };
    const box = { free: freeArea(1440, 900), window: { width: 1440, height: 900 } };
    for (const turn of [0, 72, 144, 216, 288]) {
      show(1440, 900, 1, turn);
      const out: OutAsk = (place, ball) => scene.outside!(place, ball);
      for (let at = 0; at < tree.hangCount; at += 1) {
        // Where the marker may stand on a free place: shown, and not outside.
        if (design.ornaments.some((o) => o.at === at) || !scene.place!(at) || scene.outside!(at)) continue;
        asks += 1;
        const was = landingOf(design, at, kind, -1, cat, config.seed);
        const now = landingOf(design, at, kind, -1, cat, config.seed, out);
        // The hang itself is the same call (src/ui/actions.ts, applyHang): its place is the mark's.
        expect(placeOrnament(design, tree, around, cat, at, kind, true, out).at, `place ${at}, turn ${turn}`).toBe(now ?? -1);
        if (now !== null) expect(out(now, would), `place ${at}, turn ${turn}: lands on ${now}`).toBe(false);
        if (was !== null && !out(was, would)) { expect(now).toBe(was); same += 1; continue; }
        if (was !== null) {
          wasOut += 1;
          const d = scene.placeDrawn!(was, would);
          where[d === null ? 'on a place the window does not show' : d.x < box.free.left * box.window.width ? 'under the panel' : d.y < box.free.top * box.window.height ? 'behind the top' : 'elsewhere outside'] += 1;
        }
        if (now === null) none += 1; else moved += 1;
      }
    }
    figures.push(`the keys' hang: 1440 by 900, the nearest view, five turns: ${asks} asks from a free place inside the box; ${same} answer as before; ${wasOut} landed outside the box before (${Object.entries(where).map(([k, v]) => `${v} ${k}`).join(', ')}); of those and the ones with no place before, ${moved} now take a place inside and ${none} hang nothing; none lands outside`);
    expect(asks).toBeGreaterThanOrEqual(200);
    expect(same).toBeGreaterThanOrEqual(50);
    // The fault of the row is met: the old rule did land under the panel.
    expect(where['under the panel']).toBeGreaterThanOrEqual(10);
  }, 300_000);

  it('with no question handed in the rule is as it was: a hang that follows no tap answers alike with the word left out and with a question that calls nothing outside', () => {
    show(1440, 900, 1, 0);
    let asks = 0;
    for (let at = 0; at < tree.hangCount; at += 3) {
      if (design.ornaments.some((o) => o.at === at)) continue;
      expect(landingOf(design, at, kind, -1, cat, config.seed, () => false)).toBe(landingOf(design, at, kind, -1, cat, config.seed));
      asks += 1;
    }
    figures.push(`no question: ${asks} asks answer alike`);
  }, 120_000);

  it('the page is handed the scene\'s call by src/main.ts, and the scene tells the box in one place', () => {
    const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
    expect(main).toContain('scene.outside?.(at, would) ?? false');
    const scenes = ['blockout.ts', 'placing.ts', 'landing.ts', 'seenTap.ts'].map((f) => readFileSync(new URL('../src/scenes/' + f, import.meta.url), 'utf8')).join('\n');
    // The box is read by outOfFree in src/scenes/pointing.ts and nowhere else in these files.
    expect(scenes.includes('outOfFree(')).toBe(false);
  });
});
