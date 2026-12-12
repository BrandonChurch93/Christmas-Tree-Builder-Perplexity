// The width of the real Fraser fir in metres, printed beside the kit's wish (about 1.3 to 1.5 m at the base):
// a line of the test run that starts @width. Nothing is fitted to it here.
import { expect, it } from 'vitest';
import config from '../config/showcase.json';
import * as exact from '../src/core/exact';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { drawnTwigs } from '../src/world/tree/fraser';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';

it('prints the widest width of the real Fraser fir in metres', () => {
  setLook('fraser', true);
  const needle = lookSettings.fraser.needleLength[0];
  for (const ft of [6, 7.5]) {
    const tree = growTree('fraser', ft, config.seed);
    const twigs = drawnTwigs(tree);
    const pts: [number, number][] = [];
    for (let o = 0; o < twigs.length; o += TWIG_FLOATS) {
      const len = twigs[o + 6]!;
      if (!(len > 0)) continue;
      for (const s of [0, 0.5, 1]) pts.push([twigs[o + 1]! + twigs[o + 4]! * len * s, exact.hypot(twigs[o]! + twigs[o + 3]! * len * s, twigs[o + 2]! + twigs[o + 5]! * len * s) + needle * 0.7]);
    }
    let best = 0;
    let at = 0;
    for (let share = 0.1; share < 0.6; share += 0.02) {
      const y = tree.height * share;
      const near = pts.filter((p) => Math.abs(p[0] - y) < tree.height * 0.025).map((p) => p[1]).sort((a, b) => a - b);
      if (near.length < 20) continue;
      const w = 2 * near[Math.floor(near.length * 0.97)]!;
      if (w > best) { best = w; at = share; }
    }
    const far = pts.reduce((m, p) => Math.max(m, p[1]), 0) * 2;
    expect(best).toBeGreaterThan(0);
    expect(far).toBeGreaterThanOrEqual(best * 0.5);
    console.log('@width', ft, 'height', tree.height.toFixed(3), 'widest', best.toFixed(3), 'm at', at.toFixed(2), 'of the height; farthest twig end', far.toFixed(3), 'm across');
  }
  setLook('fraser', false);
});
