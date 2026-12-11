import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { familyOf } from '../src/app/design';
import { createBlockout, viewCamera } from '../src/scenes/blockout';
import { frameTree, placeInFrame } from '../src/scenes/framing';
import { FREE_RADIUS, pickAt, placeOf, type Sight } from '../src/scenes/pointing';
import { firstView } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { hangPoint } from '../src/world/tree/grow';
import { ornamentCentre, ornamentWidth } from '../src/world/ornaments/standin';

const config = raw as unknown as Config;
const cat = config.catalogue;
const design = firstView(cat, config.defaults, config.seed);
const tree = treeOf(design.species, design.heightFt, config.seed);
const win = { width: 1440, height: 900 };
const REACH = 22;
const bare: Sight = { tree, ornaments: [], turn: 0, camera: frameTree(win.width, win.height, tree.height).camera, window: win };
const hung = design.ornaments.map((o) => ({ at: o.at, family: familyOf(o.design, cat), size: o.size }));
const dressed: Sight = { ...bare, ornaments: hung };
const all = Array.from({ length: tree.hangCount }, (_, i) => i);
const nearSide = (s: Sight): number[] => all.filter((i) => placeOf(s, i) !== null);

describe('the place of a hang point in the window', () => {
  it('is where the framing rule puts the point, in CSS pixels, with the radius of the smallest ornament for a free one', () => {
    const near = nearSide(bare);
    expect(near.length).toBeGreaterThan(20);
    for (const i of near.slice(0, 40)) {
      const h = hangPoint(tree, i);
      const want = placeInFrame(bare.camera as never, win.width / win.height, [h.x, h.y, h.z]);
      const got = placeOf(bare, i)!;
      expect(got.x).toBeCloseTo(want.x * win.width, 6);
      expect(got.y).toBeCloseTo(want.y * win.height, 6);
      const away = bare.camera.position[2] - h.z;
      expect(got.r).toBeCloseTo((FREE_RADIUS / (2 * away * Math.tan((bare.camera.fov * Math.PI) / 360))) * win.height, 6);
    }
  });

  it('puts a taken point at the middle of its ornament, as wide as the ornament', () => {
    const near = hung.filter((o) => placeOf(dressed, o.at) !== null);
    expect(near.length).toBeGreaterThan(3);
    for (const o of near) {
      const c = ornamentCentre(tree, o);
      const want = placeInFrame(dressed.camera as never, win.width / win.height, c);
      const got = placeOf(dressed, o.at)!;
      expect(got.x).toBeCloseTo(want.x * win.width, 6);
      expect(got.y).toBeCloseTo(want.y * win.height, 6);
      expect(got.r).toBeGreaterThan(placeOf(bare, o.at)!.r * (ornamentWidth(o.size) / 2 / FREE_RADIUS) * 0.999);
      expect(got.y).toBeGreaterThan(placeOf(bare, o.at)!.y);
    }
  });

  it('gives nothing for the far side, and the far side comes round with the tree', () => {
    const near = new Set(nearSide(bare));
    const far = all.filter((i) => !near.has(i));
    expect(far.length).toBeGreaterThan(20);
    for (const i of far) { const h = hangPoint(tree, i); expect(h.z, `point ${i}`).toBeLessThan(0.3); }
    const round = new Set(nearSide({ ...bare, turn: Math.PI }));
    // Half a turn: what faced away faces the lens, and what faced the lens faces away, but for the few on the edge.
    expect(far.filter((i) => round.has(i)).length).toBeGreaterThan(far.length * 0.9);
    expect([...near].filter((i) => !round.has(i)).length).toBeGreaterThan(near.size * 0.9);
  });

  it('gives nothing outside the window, for a number that is no hang point, or without a window', () => {
    const close = { ...bare, camera: viewCamera(tree.height, { tilt: 0, closer: 1 }, win) };
    expect(nearSide(close).length).toBeLessThan(nearSide(bare).length);
    for (const i of nearSide(close)) { const p = placeOf(close, i)!; expect(p.x >= 0 && p.x <= win.width && p.y >= 0 && p.y <= win.height).toBe(true); }
    for (const at of [-1, tree.hangCount, 1.5, NaN]) expect(placeOf(bare, at)).toBeNull();
    expect(placeOf({ ...bare, window: { width: 0, height: 0 } }, nearSide(bare)[0]!)).toBeNull();
  });
});

describe('the pick', () => {
  it('finds the hang point under the pointer on a bare tree: the point itself, or one drawn on the same spot', () => {
    for (const i of nearSide(bare)) {
      const p = placeOf(bare, i)!;
      const got = pickAt(bare, p.x, p.y, REACH)!;
      const q = placeOf(bare, got)!;
      expect(Math.hypot(q.x - p.x, q.y - p.y), `point ${i} gave ${got}`).toBeLessThan(1e-6);
    }
  });

  it('finds an ornament anywhere on its disc, the nearest to the lens where two overlap', () => {
    const near = hung.filter((o) => placeOf(dressed, o.at) !== null);
    for (const o of near) {
      const p = placeOf(dressed, o.at)!;
      for (const [dx, dy] of [[0, 0], [p.r * 0.6, 0], [0, -p.r * 0.6]] as const) {
        const got = pickAt(dressed, p.x + dx, p.y + dy, REACH)!;
        const q = placeOf(dressed, got)!;
        expect(dressed.ornaments.some((x) => x.at === got), `ornament at ${o.at} gave the free point ${got}`).toBe(true);
        expect(Math.hypot(q.x - p.x - dx, q.y - p.y - dy)).toBeLessThanOrEqual(q.r + 1e-9);
      }
    }
  });

  it('reaches as far as it is told and no farther, and never the far side', () => {
    const near = nearSide(bare);
    const top = near.reduce((a, b) => (placeOf(bare, a)!.y < placeOf(bare, b)!.y ? a : b));
    const p = placeOf(bare, top)!;
    expect(pickAt(bare, p.x, p.y - REACH + 0.5, REACH)).toBe(top);
    expect(pickAt(bare, p.x, p.y - REACH - 0.5, REACH)).toBeNull();
    expect(pickAt(bare, 2, 2, REACH)).toBeNull();
    expect(pickAt(bare, NaN, 10, REACH)).toBeNull();
    const seen = new Set(near);
    for (let x = 0; x <= win.width; x += 60) for (let y = 0; y <= win.height; y += 60) {
      const got = pickAt(bare, x, y, REACH);
      if (got !== null) expect(seen.has(got)).toBe(true);
    }
  });
});

describe('pointing on the live side of the scene', () => {
  it('answers from the scene\'s window, view and design, and says nothing without a window', () => {
    const scene = createBlockout(config, design);
    expect(scene.place!(hung[0]!.at)).toBeNull();
    expect(scene.pick!(700, 400)).toBeNull();
    scene.setWindow(win);
    const near = hung.filter((o) => scene.place!(o.at) !== null);
    expect(near.length).toBeGreaterThan(3);
    const first = near[0]!;
    const p = scene.place!(first.at)!;
    expect(p).toEqual(placeOf(dressed, first.at));
    const got = scene.pick!(p.x, p.y)!;
    expect(design.ornaments.some((o) => o.at === got)).toBe(true);
    // The tree turned half round: the ornament goes to the far side and is neither placed nor picked.
    scene.setView({ ...scene.view, turn: 180 });
    const gone = near.filter((o) => scene.place!(o.at) === null);
    expect(gone.length).toBeGreaterThan(near.length * 0.8);
    for (const o of gone) expect(scene.pick!(p.x, p.y)).not.toBe(o.at);
    scene.dispose();
  });
});
