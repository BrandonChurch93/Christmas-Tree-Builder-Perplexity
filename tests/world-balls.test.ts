// How many of the first view's balls a visitor sees on the Fraser fir, at 6 ft and at 7.5 ft.
// The count is by geometry, not by pixels: a ball is on the lens's side when its middle lies on the half of the
// crown that faces the first view's camera, and it is seen when the straight line from the camera to its middle
// passes no drawn twig nearer than a needle's reach.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { setLook } from '../src/core/lookSettings';
import { growTree, hangPoint, reachAt } from '../src/world/tree/grow';
import { drawnTwigs } from '../src/world/tree/fraser';
import { ornamentCentre } from '../src/world/ornaments/standin';
import { nearestTwig } from '../src/world/study/firstBall';
import { themeKinds } from '../src/scenes/themes';
import { fillTree } from '../src/scenes/placing';
import { aroundFor } from '../src/scenes/trees';
import { firstViewCamera } from '../src/scenes/blockout';
import { designFromTheme, familyOf, themeOrnamentCount } from '../src/app/design';

/** A twig's needles reach this far from its line, in metres. */
const NEEDLE_REACH = 0.02;
/** The sight line is tried every this many metres. */
const STEP = 0.02;

describe('the balls a visitor sees in the first view', () => {
  beforeAll(() => setLook('fraser', true));
  afterAll(() => setLook('fraser', false));

  for (const feet of [6, 7.5]) {
    it(`counts them at ${feet} ft`, () => {
      const cat = config.catalogue as never;
      // The first view's design: the default theme, filled by the theme's own rule on a tree of this height.
      const theme = config.defaults.theme;
      const base = { ...designFromTheme(theme, cat, config.defaults as never), species: 'fraser', heightFt: feet };
      const tree = growTree('fraser', feet, config.seed);
      const design = { ...base, ornaments: fillTree(tree, aroundFor(base as never, config.seed), cat, [], themeKinds(theme, config.defaults as never), themeOrnamentCount(theme, cat), config.seed) };
      const twigs = drawnTwigs(tree);
      const camera = firstViewCamera(tree.height);
      let hung = 0;
      let lensSide = 0;
      let seen = 0;
      let outShare = 0;
      for (const o of design.ornaments) {
        const family = familyOf(o.design, cat);
        const c = ornamentCentre(tree, { at: o.at, family, size: o.size } as never);
        hung += 1;
        const p = hangPoint(tree, o.at);
        outShare += Math.sqrt(p.x * p.x + p.z * p.z) / reachAt(tree, p.y);
        if (c[0] * camera.position[0] + c[2] * camera.position[2] <= 0) continue;
        lensSide += 1;
        const d = [c[0] - camera.position[0], c[1] - camera.position[1], c[2] - camera.position[2]];
        const far = Math.sqrt(d[0]! * d[0]! + d[1]! * d[1]! + d[2]! * d[2]!);
        let clear = true;
        // Only the last metre and a half of the line can pass through the crown; the ball's own twig is left out.
        for (let s = 0.06; s < 1.5 && clear; s += STEP) {
          const t = 1 - s / far;
          if (nearestTwig(twigs, { x: camera.position[0] + d[0]! * t, y: camera.position[1] + d[1]! * t, z: camera.position[2] + d[2]! * t }).gap < NEEDLE_REACH) clear = false;
        }
        if (clear) seen += 1;
      }
      console.log('@balls', feet, 'hung', hung, 'lens side', lensSide, 'seen', seen, 'mean share of the reach', (outShare / Math.max(1, hung)).toFixed(2), 'hang points', tree.hangCount);
      expect(lensSide).toBeLessThanOrEqual(hung);
      expect(seen).toBeLessThanOrEqual(lensSide);
    });
  }
});
