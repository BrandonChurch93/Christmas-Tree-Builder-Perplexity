// Try 2 of the ring under the mouse (decisions (1566) and (1579); row 167 of kit/REQUESTS.md). Try 1 (landBall) moved
// the ring from the twig onto the ball by a rule that does not know the lens: exact with the lens level, off by up
// to 3.5 px after one notch tilted all the way and by 9 to 17 px at the nearest view tilted up. The scene's owner now
// places the ball that WOULD hang on a free point (src/scenes/pointing.ts, placeOf asked with the ball). The ring
// takes that answer where a host gives it, and keeps try 1 where it gives none, so no place is worse than it was.
// Held here to the scene's own answer for the same point once the ball hangs: level and tilted, at the whole tree,
// after one notch and at the nearest view, three sizes, six shapes. No browser.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import { familyOf } from '../src/app/design';
import { WHEEL_FULL } from '../src/app/gestures';
import { TILT_MAX, TILT_MIN } from '../src/app/view';
import type { Config } from '../src/core/config';
import { viewCamera } from '../src/scenes/blockout';
import { FREE_RADIUS, placeOf, type Sight } from '../src/scenes/pointing';
import { firstView } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { hangDrop, wouldHang, type Ctx } from '../src/ui/actions';
import { landBall, landRing } from '../src/ui/land';

type Place = { x: number; y: number; r: number };
type Host = (at: number, would?: { family: string; size: string }) => Place | null;

const config = raw as unknown as Config;
const cat = config.catalogue;
const ctx: Ctx = { cat, defaults: config.defaults, seed: config.seed };
const design = { ...firstView(cat, config.defaults, config.seed), ornaments: [] };
const tree = treeOf(design.species, design.heightFt, config.seed);
const win = { width: 1440, height: 900 };
const NOTCH = 100 / WHEEL_FULL;
const sight = (closer: number, tilt = 0): Sight => ({ tree, ornaments: [], turn: 0, camera: viewCamera(tree.height, { tilt, closer }, win), window: win });
const all = Array.from({ length: tree.hangCount }, (_, i) => i);
const designs = cat.ornamentFamilies.map((f) => f.designs[0]!);
const sizes = cat.ornamentSizes;

/** A host whose place reads the ball, as the scene's will once its owner passes the argument on. */
const reads = (s: Sight): Host => (at, would) => placeOf(s, at, would);
/** A host as the page has it today: its place takes the point alone. */
const today = (s: Sight): Host => (at) => placeOf(s, at);

/** The three rows of the page (src/ui/mount.ts, drawLand): the bare place, try 1, then the scene's answer over it. */
function ring(host: Host, at: number, name: string, size: string): { free: Place; rule: Place; ring: Place; would: Place | null } | null {
  const free = host(at);
  if (!free) return null;
  const ball = hangDrop(design, at, { design: name, size }, ctx);
  const rule = landBall(free, FREE_RADIUS, ball.drop, ball.width);
  const would = host(at, wouldHang({ design: name, size }, ctx));
  return { free, rule, ring: landRing(free, would, rule), would };
}

/** Over every hang point in sight: the worst gap of the ring from the ball once hung, and how the points fell out. */
function worst(s: Sight, host: Host, name: string, size: string): { n: number; middle: number; radius: number; rule: number; kept: number; noBall: number } {
  const family = familyOf(name, cat);
  const out = { n: 0, middle: 0, radius: 0, rule: 0, kept: 0, noBall: 0 };
  for (const at of all) {
    const got = ring(host, at, name, size);
    if (!got) continue;
    const hung = placeOf({ ...s, ornaments: [{ at, family, size }] }, at);
    if (!hung) {
      // The point is in the window, the ball's middle is not (ruling (1578), the first null): try 1 is kept.
      out.noBall++;
      expect(got.would, `point ${at}`).toBeNull();
      expect(got.ring, `point ${at}`).toBe(got.rule);
      continue;
    }
    out.n++;
    if (got.ring === got.rule) out.kept++;
    out.middle = Math.max(out.middle, Math.hypot(got.ring.x - hung.x, got.ring.y - hung.y));
    out.radius = Math.max(out.radius, Math.abs(got.ring.r - hung.r));
    out.rule = Math.max(out.rule, Math.hypot(got.rule.x - hung.x, got.rule.y - hung.y));
  }
  return out;
}

describe('which place the ring takes', () => {
  const free = { x: 700, y: 400, r: 8 };
  const rule = { x: 700, y: 417.12, r: 10.72 };
  it('the scene\'s place of the ball that would hang, where it gives one', () => {
    const would = { x: 700.4, y: 418.9, r: 10.9 };
    expect(landRing(free, would, rule)).toBe(would);
  });
  it('try 1 where the scene has no place for the ball on a point it still places bare', () => {
    expect(landRing(free, null, rule)).toBe(rule);
  });
  it('try 1 where the host did not read the ball: the bare place again, number for number', () => {
    expect(landRing(free, { ...free }, rule)).toBe(rule);
    // One number differs: it was read.
    const read = { ...free, y: free.y + 0.001 };
    expect(landRing(free, read, rule)).toBe(read);
  });
  it('try 1 where the answer is no place at all', () => {
    expect(landRing(free, { x: NaN, y: 400, r: 8 }, rule)).toBe(rule);
    expect(landRing(free, { x: 700, y: Infinity, r: 8 }, rule)).toBe(rule);
    expect(landRing(free, { x: 700, y: 410, r: 0 }, rule)).toBe(rule);
  });
  it('a place read with the ball is never the bare one: every ball hangs below its point', () => {
    const s = sight(0);
    for (const name of designs) for (const size of sizes) {
      let n = 0;
      for (const at of all) {
        const bare = placeOf(s, at);
        const would = placeOf(s, at, wouldHang({ design: name, size }, ctx));
        if (!bare || !would) continue;
        n++;
        expect(would.y, `${name} ${size}, point ${at}`).toBeGreaterThan(bare.y);
      }
      expect(n).toBeGreaterThan(10);
    }
  });
  it('the ball asked for is the brush\'s: its family and its size by name', () => {
    const name = designs[1]!;
    expect(wouldHang({ design: name, size: 'Large' }, ctx)).toEqual({ family: familyOf(name, cat), size: 'Large' });
  });
});

// Every view try 1 was measured at, and the ones it did not hold.
const views: [string, number, number][] = [
  ['the whole tree (1.0x), level', 0, 0],
  ['one notch, level', NOTCH, 0],
  ['the nearest view, level', 1, 0],
  ['the whole tree, tilted up all the way', 0, TILT_MAX],
  ['the whole tree, tilted down all the way', 0, TILT_MIN],
  ['one notch, tilted up all the way', NOTCH, TILT_MAX],
  ['one notch, tilted down all the way', NOTCH, TILT_MIN],
  ['half way in, tilted up all the way', 0.5, TILT_MAX],
  ['half way in, tilted down all the way', 0.5, TILT_MIN],
  ['the nearest view, tilted up all the way', 1, TILT_MAX],
];
// At the nearest view tilted down all the way no hang point is in the window at this turn: nothing to draw a ring on.
const NONE: [string, number, number] = ['the nearest view, tilted down all the way', 1, TILT_MIN];

describe('the ring on the scene\'s own answer (a host that reads the ball)', () => {
  it(`has no point to stand on: ${NONE[0]}`, () => {
    const s = sight(NONE[1], NONE[2]);
    expect(all.filter((at) => placeOf(s, at) !== null).length).toBe(0);
  });
  for (const [what, closer, tilt] of views) {
    it(`is the ball the scene then shows, to a thousandth of a pixel, each size, each shape: ${what}`, () => {
      const s = sight(closer, tilt);
      for (const name of designs) for (const size of sizes) {
        const w = worst(s, reads(s), name, size);
        expect(w.n, `${name} ${size}: points in sight`).toBeGreaterThan(10);
        expect(w.middle, `${name} ${size}: the ring's middle from the ball's`).toBeLessThan(0.001);
        expect(w.radius, `${name} ${size}: the ring's radius from the ball's`).toBeLessThan(0.001);
        // No point with a ball in the window fell back to try 1.
        expect(w.kept, `${name} ${size}: points left to try 1`).toBe(0);
      }
    });
  }
  it('holds the 3 px of decision (1566) where try 1 did not: the tallest shape at Large after a notch, and the nearest view tilted up', () => {
    let over = 0;
    for (const [, closer, tilt] of views) {
      const s = sight(closer, tilt);
      for (const name of designs) {
        const w = worst(s, reads(s), name, 'Large');
        if (w.rule > 3) over++;
        expect(w.middle).toBeLessThan(0.001);
      }
    }
    // Try 1 was over 3 px in some of these; try 2 in none.
    expect(over).toBeGreaterThan(0);
  });
  it('keeps try 1 on the points whose ball would lie under the window\'s edge, and only there', () => {
    let noBall = 0;
    for (const [, closer, tilt] of views) {
      const s = sight(closer, tilt);
      for (const size of sizes) noBall += worst(s, reads(s), designs[0]!, size).noBall;
    }
    // There are such points (at the nearest view, at the window's lower edge), and each was checked in worst().
    expect(noBall).toBeGreaterThan(0);
  });
});

describe('the ring with a host as the page has it today (its place takes the point alone)', () => {
  for (const [what, closer, tilt] of views) {
    it(`is try 1, number for number, on every point: ${what}`, () => {
      const s = sight(closer, tilt);
      for (const name of [designs[0]!, designs[designs.length - 1]!]) for (const size of sizes) {
        let n = 0;
        for (const at of all) {
          const got = ring(today(s), at, name, size);
          if (!got) continue;
          n++;
          expect(got.would).toEqual(got.free);
          expect(got.ring).toBe(got.rule);
        }
        expect(n).toBeGreaterThan(10);
      }
    });
  }
});

describe('the page draws the ring by it', () => {
  const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
  const a = mount.indexOf('function drawLand(');
  const draw = mount.slice(a, mount.indexOf('\n  }\n', a));
  it('asks the scene with the ball after try 1, and draws what landRing answers', () => {
    expect(draw).toContain('p = landBall(free, FREE_RADIUS, ball.drop, ball.width);');
    // Row 169 (ruling (1590), point 5): the same ask, of the scene's drawn place where the host has it, else of
    // `place` as before (land.ts, drawnPlace; tests/ui-place-drawn.test.ts).
    expect(draw).toContain('p = landRing(free, drawnPlace(host, landAt, wouldDraw(will, ctx)), p);');
    expect(draw.indexOf('p = landBall(')).toBeLessThan(draw.indexOf('p = landRing('));
    expect(draw.indexOf('p = landRing(')).toBeLessThan(draw.indexOf('landLook(p, landPointer'));
  });
  it('asks only for a free point: a taken one keeps the scene\'s place of the ball that hangs there', () => {
    expect(draw).toContain('!d.ornaments.some((o) => o.at === landAt)');
    expect(draw).toContain('} else p = free && landAt !== null ? drawnPlace(host, landAt) : free;');
  });
  it('the host\'s place may take the ball, and need not', () => {
    expect(mount).toContain('  place?(at: number, would?: { family: string; size: string }): { x: number; y: number; r: number } | null;');
  });
  it('decides nothing: where the ball goes is still the scene\'s, and land.ts imports nothing', () => {
    expect(draw).toContain('landAt = at === null ? null : landingOf(d, at, kind,');
    expect(readFileSync(new URL('../src/ui/land.ts', import.meta.url), 'utf8')).not.toMatch(/^import /m);
  });
  it('never in the film: the film\'s host keeps its place of one argument', () => {
    const film = readFileSync(new URL('../src/ui/film.ts', import.meta.url), 'utf8');
    expect(film).toContain('  place?(at: number): { x: number; y: number; r: number } | null;');
    expect(draw).toContain('film: !!host.film');
  });
});
