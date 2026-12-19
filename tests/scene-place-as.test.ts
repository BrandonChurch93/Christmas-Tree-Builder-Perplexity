// Row 167 (kit/REQUESTS.md): the place of a FREE hang point, asked with the ball that would hang there, is the
// middle and the radius of that ball on screen: the very answer the scene gives once the ball hangs. With no
// third argument the answer is today's, bit for bit; on a taken point the argument is not read; nothing is decided.
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { familyOf } from '../src/app/design';
import { TILT_MAX, TILT_MIN } from '../src/app/view';
import { viewCamera } from '../src/scenes/blockout';
import { frameTree } from '../src/scenes/framing';
import { placeOf, type Placed, type Sight } from '../src/scenes/pointing';
import { firstView } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { ORNAMENT_HOOK, ornamentShape, ornamentWidth } from '../src/world/ornaments/standin';

const config = raw as unknown as Config;
const cat = config.catalogue;
const design = firstView(cat, config.defaults, config.seed);
const tree = treeOf(design.species, design.heightFt, config.seed);
const win = { width: 1440, height: 900 };
const hung = design.ornaments.map((o) => ({ at: o.at, family: familyOf(o.design, cat), size: o.size }));
const taken = new Set(hung.map((o) => o.at));
const all = Array.from({ length: tree.hangCount }, (_, i) => i);
const SIZES = ['Small', 'Medium', 'Large'];
const FAMILIES = ['glass', 'shaped', 'figures', 'natural', 'vintage', 'personal'];

const level = frameTree(win.width, win.height, tree.height).camera;
// The lens as the page turns it: level, tilted all the way up and down, far and near.
const LENSES: [string, Sight['camera']][] = [
  ['level', level],
  ['tilted up, far', viewCamera(tree.height, { tilt: TILT_MAX, closer: 0 }, win)],
  ['tilted up, near', viewCamera(tree.height, { tilt: TILT_MAX, closer: 1 }, win)],
  ['tilted down, one notch in', viewCamera(tree.height, { tilt: TILT_MIN, closer: 0.25 }, win)],
];
const TURNS = [0, 0.7, -1.3];
const sights: [string, Sight][] = LENSES.flatMap(([name, camera]) =>
  TURNS.map((turn): [string, Sight] => [`${name}, turn ${turn}`, { tree, ornaments: hung, turn, camera, window: win }]),
);

const same = (a: Placed | null, b: Placed | null): boolean =>
  a === null || b === null ? a === b : Object.is(a.x, b.x) && Object.is(a.y, b.y) && Object.is(a.r, b.r);

/** Every answer of a sight with no third argument, as the bytes of its numbers. */
function print(list: readonly Sight[]): string {
  const h = createHash('sha256');
  for (const s of list) {
    for (const at of all) {
      const p = placeOf(s, at);
      h.update(p ? new Uint8Array(new Float64Array([at, p.x, p.y, p.r]).buffer) : new Uint8Array([255]));
    }
  }
  return h.digest('hex');
}

describe('row 167: the place of a free hang point, asked with the ball that would hang', () => {
  it('with no third argument answers as before the row, bit for bit, free and taken, in twelve sights', () => {
    const bare = sights.map(([, s]) => ({ ...s, ornaments: [] }));
    // Both sums were taken from origin/main at 50500e29, before this row touched the file.
    expect(print(sights.map(([, s]) => s))).toBe('e48a4b69b330b0487f11817c84de3937bd859fa11db621e03893b900b426a17c');
    expect(print(bare)).toBe('d098829ded7ab143c29646ebc78c8ab1190c6e6520fb690a4e95c64c748c005b');
    for (const [, s] of sights) for (const at of all.slice(0, 60)) expect(same(placeOf(s, at, undefined), placeOf(s, at))).toBe(true);
  });

  it('on a free point that has a place is the very answer the scene gives once that ball hangs there', () => {
    let asked = 0, placed = 0, edge = 0;
    for (const [name, s] of sights) {
      for (const at of all) {
        if (taken.has(at)) continue;
        const size = SIZES[at % 3]!, family = FAMILIES[at % 6]!;
        const then: Sight = { ...s, ornaments: [...hung, { at, family, size }] };
        const now = placeOf(s, at, { family, size });
        if (placeOf(s, at) === null) {
          // The row's own word: null where today's answer is null. A point just over the window's top edge whose
          // ball would reach into the window is the one case where the hung ball has a place and this has none.
          if (now !== null) throw new Error(`${name}: point ${at} has no place of its own, yet one as ${size} ${family}`);
          if (placeOf(then, at) !== null) edge++;
          continue;
        }
        asked++;
        if (now) placed++;
        else {
          // The point is in the window and the ball's middle is not: as once it hangs, there is no place. Only at an edge.
          const p = placeOf(s, at)!;
          if (Math.min(p.x, p.y, win.width - p.x, win.height - p.y) > 40) throw new Error(`${name}: point ${at} is ${p.x}, ${p.y}, far from an edge, yet its ball has no place`);
        }
        if (!same(now, placeOf(then, at))) throw new Error(`${name}: point ${at} as ${size} ${family} is not where it hangs`);
      }
    }
    expect(asked).toBeGreaterThan(1000);
    expect(placed).toBeGreaterThan(asked * 0.9);
    // MEASURED when written (origin/main 50500e29): 1441 asked, 1377 placed, 64 at the lower edge of the lens tilted down, 8 just over the upper edge.
    expect(edge).toBeLessThan(asked * 0.02);
  });

  it('is null wherever the free point has no place: far side, no such point, no window', () => {
    const ball = { family: 'glass', size: 'Large' };
    let far = 0;
    for (const [, s] of sights) {
      for (const at of all) {
        if (taken.has(at) || placeOf(s, at) !== null) continue;
        far++;
        expect(placeOf(s, at, ball)).toBeNull();
      }
    }
    expect(far).toBeGreaterThan(300);
    const s = sights[0]![1];
    for (const at of [-1, tree.hangCount, 1.5, Number.NaN]) expect(placeOf(s, at, ball)).toBeNull();
    expect(placeOf({ ...s, window: { width: 0, height: 900 } }, all.find((i) => !taken.has(i))!, ball)).toBeNull();
  });

  it('does not read the argument on a taken point: the ball that hangs there answers', () => {
    let seen = 0;
    for (const [, s] of sights) {
      for (const o of hung) {
        const as = placeOf(s, o.at, { family: o.family === 'glass' ? 'shaped' : 'glass', size: o.size === 'Large' ? 'Small' : 'Large' });
        expect(same(as, placeOf(s, o.at))).toBe(true);
        if (as) seen++;
      }
    }
    expect(seen).toBeGreaterThan(10);
  });

  it('puts the ball below its point by the hook and half its height, and draws it as wide as its size', () => {
    const s = sights[0]![1];
    const free = all.filter((i) => !taken.has(i) && placeOf(s, i) !== null).slice(0, 40);
    expect(free.length).toBe(40);
    for (const at of free) {
      const point = placeOf(s, at)!;
      for (const size of SIZES) {
        const ball = placeOf(s, at, { family: 'glass', size });
        if (!ball) continue;
        // Level lens: the middle hangs straight under the point, lower in the window.
        expect(ball.y).toBeGreaterThan(point.y);
        expect(Math.abs(ball.x - point.x)).toBeLessThan(0.5);
        // The drop in metres at the ball's own scale (its radius on screen over its radius in metres).
        const scale = ball.r / (ornamentWidth(size) / 2);
        const drop = ORNAMENT_HOOK + (ornamentWidth(size) * ornamentShape('glass').size[1]) / 2;
        expect(Math.abs(ball.y - point.y - drop * scale)).toBeLessThan(0.75);
      }
    }
  });

  it('under a tilt the ball is not where the free point moved down by the drop would be: only the scene knows', () => {
    const s = sights.find(([name]) => name.startsWith('tilted up, near'))![1];
    let most = 0;
    for (const at of all) {
      if (taken.has(at)) continue;
      const point = placeOf(s, at), ball = placeOf(s, at, { family: 'shaped', size: 'Large' });
      if (!point || !ball) continue;
      const drop = ORNAMENT_HOOK + (ornamentWidth('Large') * ornamentShape('shaped').size[1]) / 2;
      const guess = point.y + drop * (point.r / (ornamentWidth('Small') / 2));
      most = Math.max(most, Math.hypot(ball.x - point.x, ball.y - guess));
    }
    expect(most).toBeGreaterThan(1);
  });

  it('decides nothing: the sight is not written to, and asking twice gives the same answer', () => {
    const s = sights[4]![1];
    const frozen: Sight = Object.freeze({ ...s, ornaments: Object.freeze(s.ornaments.map((o) => Object.freeze({ ...o }))), window: Object.freeze({ ...s.window }) });
    const ball = Object.freeze({ family: 'figures', size: 'Medium' });
    const before = JSON.stringify(frozen.ornaments);
    for (const at of all.slice(0, 200)) expect(same(placeOf(frozen, at, ball), placeOf(frozen, at, ball))).toBe(true);
    expect(JSON.stringify(frozen.ornaments)).toBe(before);
    expect(frozen.ornaments.length).toBe(hung.length);
  });
});
