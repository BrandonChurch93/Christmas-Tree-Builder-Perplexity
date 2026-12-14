// The outline of the real Fraser fir, measured on the grown tree itself: how wide the crown is at three heights
// and where its lower edge stands. A guard on the grown tree. Its three widths are the reach of the form kept on
// Dec 12, 2026: the form whose picture, read beside the approved picture of the tree (references/approved/T1.jpg)
// by npm run look:crown -- --tops, stands at the approved tree's own width in every fifth. They are the mean of
// that form's readings at 6 ft and 7.5 ft. The picture reads the same crown narrower than this measure does (it
// reads rows from one side; this reads the shoots' ends all round, nearly the farthest), so these numbers are not
// the approved picture's own. The lower edge is the approved picture's.
import { afterAll, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import * as exact from '../src/core/exact';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { drawnTwigs } from '../src/world/tree/fraser';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';

/** The kept form: width at 30, 50 and 70 percent of the crown as shares of the crown's height, and the approved tree's lower edge as a share of the tree's height. */
const APPROVED = { widths: [0.52, 0.39, 0.32], lowerEdge: 0.118 } as const;

/** The crown of a grown tree as the picture measure reads it: twig ends, each a needle's reach further out. */
function crownOf(feet: number): { widths: number[]; lowerEdge: number } {
  setLook('fraser', true);
  const tree = growTree('fraser', feet, config.seed);
  const twigs = drawnTwigs(tree);
  setLook('fraser', false);
  const needle = lookSettings.fraser.needleLength[0];
  const points: [number, number][] = [];
  for (let o = 0; o < twigs.length; o += TWIG_FLOATS) {
    const len = twigs[o + 6]!;
    if (!(len > 0)) continue;
    for (const s of [0, 0.5, 1]) {
      const x = twigs[o]! + twigs[o + 3]! * len * s;
      const y = twigs[o + 1]! + twigs[o + 4]! * len * s;
      const z = twigs[o + 2]! + twigs[o + 5]! * len * s;
      points.push([y, exact.hypot(x, z) + needle * 0.7]);
    }
  }
  const bottom = points.reduce((least, p) => Math.min(least, p[0]), Infinity) - needle * 0.7;
  const crown = tree.height - bottom;
  const widths = [0.3, 0.5, 0.7].map((share) => {
    const y = bottom + crown * share;
    // The widest of the twigs within a hand of that height, nine in ten of the way to the farthest: one stray twig is not the outline.
    const near = points.filter((p) => Math.abs(p[0] - y) < crown * 0.025).map((p) => p[1]).sort((a, b) => a - b);
    return (2 * near[Math.floor(near.length * 0.97)]!) / crown;
  });
  return { widths, lowerEdge: bottom / tree.height };
}

describe('the outline of the real Fraser fir', () => {
  afterAll(() => setLook('fraser', false));

  for (const feet of [6, 7.5]) {
    it(`is the approved tree's cone at ${feet} ft: widest low down, narrow at the top`, () => {
      const crown = crownOf(feet);
      console.log('@outline', feet, crown.widths.map((w) => w.toFixed(3)).join(' '), crown.lowerEdge.toFixed(3));
      crown.widths.forEach((w, i) => expect(Math.abs(w - APPROVED.widths[i]!), `width at ${[30, 50, 70][i]} percent: ${w.toFixed(3)}`).toBeLessThanOrEqual(0.06));
      expect(crown.widths[0]!).toBeGreaterThan(crown.widths[1]!);
      expect(crown.widths[1]!).toBeGreaterThan(crown.widths[2]!);
      expect(Math.abs(crown.lowerEdge - APPROVED.lowerEdge), `lower edge ${crown.lowerEdge.toFixed(3)}`).toBeLessThanOrEqual(0.03);
    });
  }
});

/**
 * The same measure with the trial word size on (on the boughs, as it is tried): the crown is the outline's table
 * times 1.095 below the top and comes down to the lower edge ruled for it. The widths are the mean of the readings
 * at 6 ft and 7.5 ft with the words on; the spares are the first block's.
 */
const SIZED = { widths: [0.623, 0.448, 0.319], lowerEdge: 0.09 } as const;

describe('the outline of the real Fraser fir with the word size on', () => {
  afterAll(() => {
    setLook('size', false);
    setLook('boughs', false);
    setLook('fraser', false);
  });

  for (const feet of [6, 7.5]) {
    it(`is the wider cone at ${feet} ft: widest low down, narrow at the top, lower at its edge`, () => {
      setLook('boughs', true);
      setLook('size', true);
      const crown = crownOf(feet);
      setLook('size', false);
      setLook('boughs', false);
      console.log('@outline size', feet, crown.widths.map((w) => w.toFixed(3)).join(' '), crown.lowerEdge.toFixed(3));
      crown.widths.forEach((w, i) => expect(Math.abs(w - SIZED.widths[i]!), `width at ${[30, 50, 70][i]} percent: ${w.toFixed(3)}`).toBeLessThanOrEqual(0.06));
      expect(crown.widths[0]!).toBeGreaterThan(crown.widths[1]!);
      expect(crown.widths[1]!).toBeGreaterThan(crown.widths[2]!);
      expect(Math.abs(crown.lowerEdge - SIZED.lowerEdge), `lower edge ${crown.lowerEdge.toFixed(3)}`).toBeLessThanOrEqual(0.03);
    });
  }
});
