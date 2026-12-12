// The rule by which the close study of the first ball (m1) finds its ball and stands its lens
// (src/world/study/firstBall.ts): only balls under a drawn twig, between the skirt and the open top, on the side
// the room's lens sees and out in the crown; a clear sight first, then the twig most nearly across the view; the lens level with the
// cap of the ball, outside the crown, aiming at the hook.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { growTree, hangPoint, reachAt, type GrownTree } from '../src/world/tree/grow';
import { drawnTwigs } from '../src/world/tree/fraser';
import { ornamentCentre, ORNAMENT_WIDTH } from '../src/world/ornaments/standin';
import { firstBallChoices, inTheWay, levelCamera, nearestTwig } from '../src/world/study/firstBall';

describe('how the close study finds its first ball', () => {
  let tree: GrownTree;
  let twigs: Float32Array;
  // Made-up balls: one on every third hang point, of the three sizes in turn.
  let balls: { at: number; size: string }[];
  const R = lookSettings.firstBall;

  beforeAll(() => {
    setLook('fraser', true);
    tree = growTree('fraser', 6, config.seed);
    twigs = drawnTwigs(tree);
    balls = [];
    for (let at = 0; at < tree.hangCount; at += 3) balls.push({ at, size: ['Small', 'Medium', 'Large'][(at / 3) % 3]! });
  });
  afterAll(() => setLook('fraser', false));

  const passes = (o: { at: number }): boolean => {
    const p = hangPoint(tree, o.at);
    const out = Math.sqrt(p.x * p.x + p.z * p.z) / reachAt(tree, p.y);
    return p.y >= tree.height * R.band[0] && p.y <= tree.height * R.band[1] && p.z > 0 && out >= R.outer && nearestTwig(twigs, p).gap <= R.underTwig;
  };

  it('takes every ball that is under a drawn twig, in the band, in front and out in the crown, and no other', () => {
    const choices = firstBallChoices(tree, twigs, balls);
    expect(choices.length).toBeGreaterThan(0);
    const taken = new Set(choices.map((c) => c.o.at));
    for (const o of balls) expect(taken.has(o.at), `hang point ${o.at}`).toBe(passes(o));
    for (const c of choices) {
      expect(c.out).toBeGreaterThanOrEqual(R.outer);
      expect(c.across).toBeGreaterThanOrEqual(0);
      expect(c.across).toBeLessThanOrEqual(1 + 1e-9);
      expect(c.blocked).toBeGreaterThanOrEqual(0);
      expect(c.blocked).toBeLessThanOrEqual(1);
    }
  });

  it('puts a clear sight first, and among equals the twig most nearly across the view', () => {
    const choices = firstBallChoices(tree, twigs, balls);
    for (let i = 1; i < choices.length; i += 1) {
      const before = choices[i - 1]!;
      const now = choices[i]!;
      expect(now.blocked).toBeGreaterThanOrEqual(before.blocked);
      if (now.blocked === before.blocked) expect(now.across).toBeLessThanOrEqual(before.across);
    }
    // The first is never more in the way than any other it could have taken.
    expect(choices[0]!.blocked).toBe(Math.min(...choices.map((c) => c.blocked)));
  });

  it('stands the lens level with the cap, outside the crown from the ball, aiming at the hook and near level', () => {
    for (const c of firstBallChoices(tree, twigs, balls).slice(0, 12)) {
      const camera = levelCamera(tree, c.p, c.o);
      const cap = ornamentCentre(tree, { at: c.o.at, family: 'glass', size: c.o.size })[1] + ORNAMENT_WIDTH[c.o.size]! / 2;
      expect(camera.position[1]).toBeCloseTo(cap, 9);
      const from = Math.sqrt(camera.position[0] ** 2 + camera.position[2] ** 2);
      const ball = Math.sqrt(c.p.x ** 2 + c.p.z ** 2);
      expect(from - ball).toBeCloseTo(R.distance, 6);
      expect(camera.target[0]).toBe(c.p.x);
      expect(camera.target[2]).toBe(c.p.z);
      // It aims between the cap and the hang point, never steeper than the stated angle.
      expect(camera.target[1]).toBeGreaterThanOrEqual(cap - 1e-9);
      expect(camera.target[1]).toBeLessThanOrEqual(c.p.y + 1e-9);
      const degrees = (Math.atan2(camera.target[1] - cap, R.distance) * 180) / Math.PI;
      expect(degrees).toBeLessThanOrEqual(R.offLevel + 1e-6);
      expect(camera.fov).toBe(R.fov);
      expect(c.blocked).toBe(inTheWay(twigs, camera));
    }
  });

  it('chooses the same every time', () => {
    const a = firstBallChoices(tree, twigs, balls).map((c) => [c.o.at, c.across, c.blocked]);
    const b = firstBallChoices(tree, twigs, balls).map((c) => [c.o.at, c.across, c.blocked]);
    expect(a).toEqual(b);
  });
});
