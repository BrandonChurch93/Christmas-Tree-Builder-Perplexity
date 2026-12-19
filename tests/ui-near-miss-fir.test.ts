// Ruling (1726), 4, against the scene's own fir, by the way of ruling (1737), 3: the scene's question (firAt) takes
// the reach, and the page asks it once a press with the band (src/ui/first.ts, noBranchWords; the stand-ins are in
// tests/ui-no-branch.test.ts). Here the fir is the real one as the scene outlines it. The yardstick of (1737), 7:
// every press within 43 px of the outline speaks; every press farther than the band and the scene's stated bound is
// silent; between them either answer, counted. How far a press lies from the outline is measured here from the
// scene's own shapes (firOutline), in this test alone: the interface keeps no outline. Plain numbers in Node: no
// picture is drawn or read.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { setLook } from '../src/core/lookSettings';
import { openingView } from '../src/app/view';
import { createBlockout } from '../src/scenes/blockout';
import { firstView } from '../src/scenes/themes';
import { copy } from '../src/ui/copy';
import { noBranchWords } from '../src/ui/first';
import { setOrnamentLook } from '../src/world/ornaments/ornamentSettings';

const config = raw as unknown as Config;
const cat = config.catalogue;
const near = config.screens.minTouchPx;
/**
 * How far past the band the scene's widened outline may reach, in CSS pixels: the film builder's stated bound
 * (false at every point farther than 45.55 px at a reach of 44; its mail of 5:31 AM MT, Dec 19, head 66864be1).
 */
const BOUND = 1.55;
const figures: string[] = [];

/** How far a point lies from an outline without a dent, given as x, y pairs: 0 inside it. */
function awayFrom(shape: readonly number[], x: number, y: number): number {
  const n = shape.length >> 1;
  if (n < 3) return Infinity;
  let best = Infinity, sign = 0, inside = true;
  for (let i = 0; i < n; i += 1) {
    const j = (i + 1) % n;
    const ax = shape[2 * i]!, ay = shape[2 * i + 1]!, bx = shape[2 * j]!, by = shape[2 * j + 1]!;
    const side = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    if (side !== 0) {
      if (sign === 0) sign = side > 0 ? 1 : -1;
      else if (side > 0 !== sign > 0) inside = false;
    }
    const len = (bx - ax) ** 2 + (by - ay) ** 2;
    const t = len > 0 ? Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / len)) : 0;
    best = Math.min(best, Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t));
  }
  return inside ? 0 : best;
}

/** A plain run of numbers from a seed: the same presses every run. */
function runOf(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

describe('ruling (1726), 4: the near miss against the scene\'s own fir', () => {
  beforeAll(() => {
    setOrnamentLook(true);
    setLook('fraser', true);
  });

  afterAll(() => {
    setOrnamentLook(null);
    setLook('fraser', false);
    console.log(figures.map((l) => 'NEAR ' + l).join('\n'));
  });

  it('a press beside the fir within the band speaks, the leader with it; one beyond the band is silent; by mouse and by touch', () => {
    const scene = createBlockout(config, firstView(cat, config.defaults, config.seed));
    try {
      for (const [width, height, pointer] of [[1280, 720, 'mouse'], [390, 844, 'touch'], [844, 390, 'touch']] as const) {
        scene.setWindow({ width, height });
        scene.setView({ ...openingView(cat), closer: 0, turn: 0 });
        const shapes = scene.firOutline()!.shapes;
        const box = scene.treeBox()!;
        const away = (x: number, y: number): number => shapes.reduce((d, s) => (d === 0 ? 0 : Math.min(d, awayFrom(s, x, y))), Infinity);
        // The tip of the leader: the highest point of the outline. And how wide the fir is a little under it.
        let tipX = 0, tipY = Infinity;
        for (const s of shapes) for (let k = 0; k < s.length; k += 2) if (s[k + 1]! < tipY) [tipX, tipY] = [s[k]!, s[k + 1]!];
        const wide = (y: number): number => {
          let l = Infinity, r = -Infinity;
          for (let x = tipX - 80; x <= tipX + 80; x += 0.25) if (away(x, y) === 0) [l, r] = [Math.min(l, x), Math.max(r, x)];
          return r - l;
        };
        const widths = [3, 6, 12, 24].map((under) => `${wide(tipY + under).toFixed(1)} px at ${under} px under the tip`).join(', ');
        const ask = (x: number, y: number): { said: string | null; asks: number; ms: number } => {
          let asks = 0;
          const began = performance.now();
          const said = noBranchWords({ film: false, step: 'Ornaments', held: false, box, fir: (p, reach) => ((asks += 1), scene.firAt(p, reach)), near, x, y, pointer }, copy.added);
          return { said, asks, ms: performance.now() - began };
        };
        const line = pointer === 'mouse' ? copy.added.noBranch : copy.added.noBranchTouch;
        const next = runOf(width * 1000 + height);
        let spoke = 0, silent = 0, edge = 0, edgeSpoke = 0, over = 0, worstMs = 0, silentMs = 0, spokeMs = 0, farthestSpoke = 0;
        // One ask each way before the clock is read: the scene measures the fir's bands at its first answer.
        scene.firAt({ x: tipX, y: tipY + 60 });
        scene.firAt({ x: tipX, y: tipY + 60 }, near);
        const press = (x: number, y: number): void => {
          const d = away(x, y);
          const got = ask(x, y);
          // One ask a press, wherever it lies.
          expect(got.asks).toBe(1);
          worstMs = Math.max(worstMs, got.ms);
          if (got.said !== null) farthestSpoke = Math.max(farthestSpoke, d);
          if (d === 0) {
            over += 1;
            expect(got.said, `${x}, ${y}`).toBe(line);
          } else if (d <= near - 1) {
            spoke += 1;
            spokeMs += got.ms;
            expect(got.said, `${x.toFixed(1)}, ${y.toFixed(1)}, ${d.toFixed(2)} px from the fir`).toBe(line);
          } else if (d > near + BOUND) {
            silent += 1;
            silentMs += got.ms;
            expect(got.said, `${x.toFixed(1)}, ${y.toFixed(1)}, ${d.toFixed(2)} px from the fir`).toBeNull();
          } else {
            // From 43 px to the band and the bound: either answer; counted.
            edge += 1;
            if (got.said !== null) edgeSpoke += 1;
          }
        };
        // Round the leader: 80 presses within 60 px of its tip.
        for (let i = 0; i < 80; i += 1) press(tipX + (next() - 0.5) * 120, tipY + (next() - 0.4) * 120);
        // Round the whole fir: 140 presses in the box let out by 60 px.
        for (let i = 0; i < 140; i += 1) press(box.left - 60 + next() * (box.right - box.left + 120), box.top - 60 + next() * (box.bottom - box.top + 120));
        // The far corners of the box, where row 174's fault lay: silent.
        let cornerMs = 0;
        for (const [x, y] of [[box.left + 3, box.top + 3], [box.right - 3, box.top + 3]] as const) {
          expect(away(x, y)).toBeGreaterThan(near + BOUND);
          const got = ask(x, y);
          expect(got.said).toBeNull();
          expect(got.asks).toBe(1);
          cornerMs = Math.max(cornerMs, got.ms);
        }
        // Without a reach the scene answers as before: the press alone.
        for (let i = 0; i < 40; i += 1) {
          const x = box.left - 60 + next() * (box.right - box.left + 120), y = box.top - 60 + next() * (box.bottom - box.top + 120);
          const d = away(x, y);
          if (d === 0 || d > 1) expect(scene.firAt({ x, y }), `${x.toFixed(1)}, ${y.toFixed(1)}`).toBe(d === 0);
          expect(scene.firAt({ x, y }, 0)).toBe(scene.firAt({ x, y }));
        }
        expect(spoke).toBeGreaterThan(30);
        expect(silent).toBeGreaterThan(30);
        figures.push(
          `${width} by ${height}, ${pointer}: the fir is ${widths}; of 220 presses, one ask each: ${over} over the fir all spoke, ${spoke} beside it within ${near - 1} px all spoke ` +
            `(${(spokeMs / Math.max(1, spoke)).toFixed(2)} ms each on average), ${silent} beyond ${near + BOUND} px all silent (${(silentMs / Math.max(1, silent)).toFixed(2)} ms each on average), ` +
            `${edge} between (${edgeSpoke} spoke); the farthest press that spoke lay ${farthestSpoke.toFixed(2)} px from the outline; the dearest press took ${worstMs.toFixed(1)} ms here; ` +
            `the silent press in the box's upper corner took ${cornerMs.toFixed(2)} ms`,
        );
      }
    } finally {
      scene.dispose();
    }
  }, 300_000);
});
