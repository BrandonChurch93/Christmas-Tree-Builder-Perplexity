// Decision (1566), Dec 18. At 1440 by 900 by mouse the ring that shows where a click would hang stood above the ball
// it tells of: its middle 17.4 to 17.7 px, about 0.8 of a ball's width, above the middle of the ball that then
// hung, and 19.6 px after one notch of the wheel. Cause, read: the scene gives a free hang point as the point on the
// twig, at the smallest ball's radius (src/scenes/pointing.ts), and a ball hangs below its point by its hook and
// half its height (src/world/ornaments/standin.ts). Now the ring is drawn on the ball that will hang and as wide as
// it (src/ui/land.ts, landBall; src/ui/actions.ts, hangDrop). Held here to the scene's own answer for the same
// point once the ball hangs: with the lens level exactly, at each size and each shape, at every zoom; with the lens
// tilted, near (the rows below say how near, and what is not held).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import { defaultOrnament, familyOf } from '../src/app/design';
import { WHEEL_FULL } from '../src/app/gestures';
import { TILT_MAX, TILT_MIN } from '../src/app/view';
import type { Config } from '../src/core/config';
import { viewCamera } from '../src/scenes/blockout';
import { FREE_RADIUS, placeOf, type Sight } from '../src/scenes/pointing';
import { firstView } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { ORNAMENT_HOOK, ORNAMENT_WIDTH, ornamentShape } from '../src/world/ornaments/standin';
import { hangDrop, type Ctx } from '../src/ui/actions';
import { landBall, landLook } from '../src/ui/land';

const config = raw as unknown as Config;
const cat = config.catalogue;
const ctx: Ctx = { cat, defaults: config.defaults, seed: config.seed };
const design = { ...firstView(cat, config.defaults, config.seed), ornaments: [] };
const tree = treeOf(design.species, design.heightFt, config.seed);
const win = { width: 1440, height: 900 };
/** One notch of a mouse wheel: 100 CSS pixels of the 1000 that bring the nearest view (src/app/gestures.ts). */
const NOTCH = 100 / WHEEL_FULL;
const sight = (closer: number, tilt = 0): Sight => ({ tree, ornaments: [], turn: 0, camera: viewCamera(tree.height, { tilt, closer }, win), window: win });
const all = Array.from({ length: tree.hangCount }, (_, i) => i);
/** One design of each family: the shapes differ in height, so each hangs its middle at its own depth below the point. */
const designs = cat.ornamentFamilies.map((f) => f.designs[0]!);
const sizes = cat.ornamentSizes;

/** The worst gap, over every hang point in sight, between the ring's middle and radius and the scene's for the ball once hung. */
function worst(s: Sight, name: string, size: string): { n: number; middle: number; radius: number; lift: number } {
  const family = familyOf(name, cat);
  const out = { n: 0, middle: 0, radius: 0, lift: Infinity };
  for (const at of all) {
    const free = placeOf(s, at);
    const hung = placeOf({ ...s, ornaments: [{ at, family, size }] }, at);
    if (!free || !hung) continue;
    const ball = hangDrop(design, at, { design: name, size }, ctx);
    const ring = landBall(free, FREE_RADIUS, ball.drop, ball.width);
    out.n++;
    out.middle = Math.max(out.middle, Math.hypot(ring.x - hung.x, ring.y - hung.y));
    out.radius = Math.max(out.radius, Math.abs(ring.r - hung.r));
    out.lift = Math.min(out.lift, hung.y - free.y);
  }
  return out;
}

describe('the ball a click would hang, as the world hangs it', () => {
  it('lies below its point by the hook and half its own height, and is as wide as its size', () => {
    for (const name of designs) for (const size of sizes) {
      const got = hangDrop(design, 12, { design: name, size }, ctx);
      const wide = ORNAMENT_WIDTH[size]!;
      expect(got.width, `${name} ${size}`).toBe(wide);
      expect(got.drop, `${name} ${size}`).toBeCloseTo(ORNAMENT_HOOK + (wide * ornamentShape(familyOf(name, cat)).size[1]) / 2, 12);
    }
  });
  it('is the fault that was measured: a Medium glass ball hangs 0.8 of its width below the point', () => {
    const got = hangDrop(design, 12, defaultOrnament(cat), ctx);
    expect(defaultOrnament(cat).size).toBe('Medium');
    expect(got.drop / got.width).toBeCloseTo(0.8, 1);
    // At the whole tree in a window 1440 by 900 that is the 17.4 to 17.7 px the rooms builder measured.
    const w = worst(sight(0), defaultOrnament(cat).design, 'Medium');
    expect(w.lift).toBeGreaterThan(15);
  });
});

describe('the ring on the ball that will hang', () => {
  it('goes down by the drop and takes the ball\'s radius, at the scale the free point was drawn at', () => {
    const free = { x: 700, y: 400, r: 8 };
    const ring = landBall(free, 0.025, 0.0535, 0.067);
    expect(ring.x).toBe(700);
    expect(ring.y).toBeCloseTo(400 + 0.0535 * (8 / 0.025), 9);
    expect(ring.r).toBeCloseTo((0.067 / 2) * (8 / 0.025), 9);
    // Twice as near, twice the drop and twice the ring.
    const near = landBall({ ...free, r: 16 }, 0.025, 0.0535, 0.067);
    expect(near.y - 400).toBeCloseTo(2 * (ring.y - 400), 9);
    expect(near.r).toBeCloseTo(2 * ring.r, 9);
  });
  it('leaves the place as it is when it has nothing to go by', () => {
    const free = { x: 1, y: 2, r: 3 };
    expect(landBall({ ...free, r: 0 }, 0.025, 0.05, 0.067)).toEqual({ ...free, r: 0 });
    expect(landBall(free, 0, 0.05, 0.067)).toBe(free);
    expect(landBall(free, 0.025, NaN, 0.067)).toBe(free);
    expect(landBall(free, 0.025, 0.05, 0)).toBe(free);
  });
  it('is drawn round that middle: the ring\'s box is centred on the ball', () => {
    const ring = landBall({ x: 700, y: 400, r: 8 }, 0.025, 0.0535, 0.09);
    const look = landLook(ring, { x: 700, y: 400 }, 16);
    expect(look.left + look.size / 2).toBeCloseTo(ring.x, 9);
    expect(look.top + look.size / 2).toBeCloseTo(ring.y, 9);
    expect(look.size).toBeCloseTo(2 * (ring.r + 1.5), 9);
  });

  // The lens level, as a page opens and as the fault was measured: the rule is the scene's own answer.
  const level: [string, number][] = [
    ['the whole tree (1.0x)', 0],
    ['one notch of the wheel', NOTCH],
    ['two notches', 2 * NOTCH],
    ['half way in', 0.5],
    ['the nearest view', 1],
  ];
  for (const [what, closer] of level) {
    it(`lies on the ball the scene then shows, within half a pixel, at each size and each shape: ${what}`, () => {
      const s = sight(closer);
      for (const name of designs) for (const size of sizes) {
        const w = worst(s, name, size);
        expect(w.n, `${name} ${size}: points in sight`).toBeGreaterThan(10);
        expect(w.middle, `${name} ${size}: the ring's middle from the ball's`).toBeLessThan(0.5);
        expect(w.radius, `${name} ${size}: the ring's radius from the ball's`).toBeLessThan(0.5);
      }
    });
  }

  // The lens tilted all the way: the rule does not know the lens, so it is near, not exact. What is held is what
  // was measured on Dec 18, no more: a round ball within 3 px, every shape within 4 px, at the whole tree and after
  // one notch. NOT held: nearer views under a tilt (at the nearest view tilted all the way up the ring's middle is
  // 9 to 17 px off; before this mend it was 52 to 109 px off there). The exact answer is the scene's to give.
  const tilted: [string, number, number][] = [
    ['the whole tree, tilted up all the way', 0, TILT_MAX],
    ['the whole tree, tilted down all the way', 0, TILT_MIN],
    ['one notch, tilted up all the way', NOTCH, TILT_MAX],
    ['one notch, tilted down all the way', NOTCH, TILT_MIN],
  ];
  for (const [what, closer, tilt] of tilted) {
    it(`stays near under a tilt, a round ball within 3 px and every shape within 4 px: ${what}`, () => {
      const s = sight(closer, tilt);
      for (const size of sizes) {
        expect(worst(s, defaultOrnament(cat).design, size).middle, `a round ball, ${size}`).toBeLessThan(3);
        for (const name of designs) {
          const w = worst(s, name, size);
          expect(w.n, `${name} ${size}: points in sight`).toBeGreaterThan(10);
          expect(w.middle, `${name} ${size}: the ring's middle from the ball's`).toBeLessThan(4);
          expect(w.radius, `${name} ${size}: the ring's radius from the ball's`).toBeLessThan(0.5);
        }
      }
    });
  }
  it('is far better than the ring on the twig at every view, tilted or not', () => {
    for (const [closer, tilt] of [[0, 0], [NOTCH, 0], [1, 0], [0, TILT_MAX], [NOTCH, TILT_MAX], [1, TILT_MAX]] as [number, number][]) {
      for (const size of sizes) {
        const w = worst(sight(closer, tilt), defaultOrnament(cat).design, size);
        expect(w.n).toBeGreaterThan(10);
        expect(w.middle, `closer ${closer}, tilt ${tilt}, ${size}`).toBeLessThan(w.lift / 4);
      }
    }
  });
});

describe('the page draws the ring by it', () => {
  const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
  const a = mount.indexOf('function drawLand(');
  const draw = mount.slice(a, mount.indexOf('\n  }\n', a));
  it('asks the scene for the free point, then moves the ring onto the ball that will hang', () => {
    expect(a).toBeGreaterThan(-1);
    expect(draw).toContain('const free = landAt === null ? null : host.place(landAt);');
    expect(draw).toContain('const ball = hangDrop(d, landAt, will, ctx);');
    expect(draw).toContain('p = landBall(free, FREE_RADIUS, ball.drop, ball.width);');
    expect(draw.indexOf('p = landBall(')).toBeLessThan(draw.indexOf('landLook(p, landPointer'));
  });
  it('takes the carried ball for a move, the copied one for a copy and the chosen tile otherwise', () => {
    expect(draw).toContain("const kind = armed?.kind === 'move' ? null : armed ? armed.like : brush;");
    expect(draw).toContain('const will = kind ?? d.ornaments.find((o) => o.at === from) ?? null;');
  });
  it('gives a taken point no rule of its own: the scene places the ball that hangs there', () => {
    expect(draw).toContain('!d.ornaments.some((o) => o.at === landAt)');
    // Row 169: a taken point is asked for the place its ball is DRAWN at, where the host has that answer.
    expect(draw).toContain('} else p = free && landAt !== null ? drawnPlace(host, landAt) : free;');
  });
  it('still asks the scene alone where the ball goes', () => {
    expect(draw).toContain('landAt = at === null ? null : landingOf(d, at, kind,');
    const land = readFileSync(new URL('../src/ui/land.ts', import.meta.url), 'utf8');
    expect(land).not.toMatch(/^import /m);
  });
});
