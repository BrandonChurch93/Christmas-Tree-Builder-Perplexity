// Ruling (1726), 4 (c) and (d), against the scene's own fir. The page asks the scene's question (firAt) at a ring of
// points round a press beside the fir (src/ui/first.ts, nearRing; the stand-ins are in tests/ui-no-branch.test.ts).
// Here the fir is the real one as the scene outlines it, and the proof is that no part of it, the leader least of all,
// falls between the ring's points: a press nearer the outline than the band speaks, one farther is silent. How far a
// press lies from the outline is measured here from the scene's own shapes (firOutline), in this test alone: the
// interface keeps no outline. Plain numbers in Node: no picture is drawn or read.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { setLook } from '../src/core/lookSettings';
import { openingView } from '../src/app/view';
import { createBlockout } from '../src/scenes/blockout';
import { firstView } from '../src/scenes/themes';
import { copy } from '../src/ui/copy';
import { nearRing, noBranchWords } from '../src/ui/first';
import { setOrnamentLook } from '../src/world/ornaments/ornamentSettings';

const config = raw as unknown as Config;
const cat = config.catalogue;
const near = config.screens.minTouchPx;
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
          const said = noBranchWords({ film: false, step: 'Ornaments', held: false, box, fir: (p) => ((asks += 1), scene.firAt(p)), near, x, y, pointer }, copy.added);
          return { said, asks, ms: performance.now() - began };
        };
        const line = pointer === 'mouse' ? copy.added.noBranch : copy.added.noBranchTouch;
        const next = runOf(width * 1000 + height);
        let spoke = 0, silent = 0, edge = 0, edgeSpoke = 0, over = 0, worstMs = 0, worstAsks = 0, sumAsks = 0, rings = 0, ringMs = 0;
        // One ask before the clock is read: the scene measures the fir's bands at its first answer.
        scene.firAt({ x: tipX, y: tipY + 60 });
        const press = (x: number, y: number): void => {
          const d = away(x, y);
          const got = ask(x, y);
          if (d === 0) {
            // Over the fir: the scene's answer at the press, one ask.
            over += 1;
            expect(got.said, `${x}, ${y}`).toBe(line);
            expect(got.asks).toBe(1);
            return;
          }
          worstMs = Math.max(worstMs, got.ms);
          worstAsks = Math.max(worstAsks, got.asks);
          if (got.asks > 2) [rings, ringMs] = [rings + (got.said === null ? 1 : 0), ringMs + (got.said === null ? got.ms : 0)];
          if (d <= near - 1) {
            spoke += 1;
            sumAsks += got.asks;
            expect(got.said, `${x.toFixed(1)}, ${y.toFixed(1)}, ${d.toFixed(2)} px from the fir`).toBe(line);
          } else if (d > near) {
            silent += 1;
            expect(got.said, `${x.toFixed(1)}, ${y.toFixed(1)}, ${d.toFixed(2)} px from the fir`).toBeNull();
          } else {
            // The last pixel of the band: either answer; counted.
            edge += 1;
            if (got.said !== null) edgeSpoke += 1;
          }
        };
        // Round the leader: 80 presses within 60 px of its tip.
        for (let i = 0; i < 80; i += 1) press(tipX + (next() - 0.5) * 120, tipY + (next() - 0.4) * 120);
        // Round the whole fir: 140 presses in the box let out by 60 px.
        for (let i = 0; i < 140; i += 1) press(box.left - 60 + next() * (box.right - box.left + 120), box.top - 60 + next() * (box.bottom - box.top + 120));
        // The far corners of the box, where row 174's fault lay: silent.
        for (const [x, y] of [[box.left + 3, box.top + 3], [box.right - 3, box.top + 3]] as const) {
          expect(away(x, y)).toBeGreaterThan(near);
          expect(ask(x, y).said).toBeNull();
        }
        expect(spoke).toBeGreaterThan(30);
        expect(silent).toBeGreaterThan(30);
        expect(worstAsks).toBeLessThanOrEqual(1 + nearRing(0, 0, near).length);
        figures.push(
          `${width} by ${height}, ${pointer}: the fir is ${widths}; of 220 presses ${over} over the fir (one ask each), ${spoke} beside it within ${near - 1} px all spoke ` +
            `(${(sumAsks / Math.max(1, spoke)).toFixed(1)} asks each on average), ${silent} beyond ${near} px all silent, ${edge} in the band's last pixel (${edgeSpoke} spoke); ` +
            `the dearest press took ${worstAsks} asks and ${worstMs.toFixed(1)} ms here; a silent press that asked the whole ring took ${(ringMs / Math.max(1, rings)).toFixed(1)} ms on average over ${rings}`,
        );
      }
    } finally {
      scene.dispose();
    }
  }, 300_000);
});
