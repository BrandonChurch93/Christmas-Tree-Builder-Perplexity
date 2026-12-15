import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { familyOf } from '../src/app/design';
import { createBlockout, viewCamera } from '../src/scenes/blockout';
import { frameTree, placeInFrame } from '../src/scenes/framing';
import { FREE_RADIUS, pickAt, placeOf, type Sight } from '../src/scenes/pointing';
import { seatOf, seatsOf, sideAt } from '../src/scenes/pointing';
import { firstView } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { photoWholeOf } from '../src/scenes/whole';
import { stepInsideLeftWall } from '../src/scenes/walls';
import { roomPlan } from '../src/world/rooms/plan';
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
    // The scene's lens at this window is the frame function's camera for what the tree carries (its topper, its base
    // and gifts), handed to the left wall's rule (stepInsideLeftWall, src/scenes/walls.ts), which leaves it where it
    // is: since the hero's share was raised no frame of the page stands within 0.05 m of the wall's line.
    const whole = photoWholeOf(tree, { topper: design.topper, topperSize: design.topperSize }, { base: design.base, gifts: design.gifts }, config.seed);
    const framed = frameTree(win.width, win.height, tree.height, undefined, whole).camera;
    expect(stepInsideLeftWall(roomPlan('living'), framed, win.width / win.height)).toBe(framed);
    expect(p).toEqual(placeOf({ ...dressed, camera: framed }, first.at));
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

describe('the seat of a hang point on the tree (row 72)', () => {
  // The scene's own turning rule (src/scenes/pointing.ts, `seen`): a point of the tree turned by `deg` about the up axis.
  const turned = (at: number, deg: number): [number, number, number] => {
    const h = hangPoint(tree, at);
    const t = (deg * Math.PI) / 180;
    return [h.x * Math.cos(t) + h.z * Math.sin(t), h.y, h.z * Math.cos(t) - h.x * Math.sin(t)];
  };

  it('gives each point its height as a share of the tree, from the floor to the leader\'s tip', () => {
    const seats = seatsOf(tree);
    expect(seats.length).toBe(tree.hangCount);
    for (const at of all) {
      const seat = seats[at]!;
      expect(seat).toEqual(seatOf(tree, at));
      expect(seat.height * tree.height).toBeCloseTo(hangPoint(tree, at).y, 12);
      expect(seat.height).toBeGreaterThan(0);
      expect(seat.height).toBeLessThan(1);
    }
    // No such point, no seat.
    expect(seatOf(tree, -1)).toBeNull();
    expect(seatOf(tree, tree.hangCount)).toBeNull();
    expect(seatOf(tree, 1.5)).toBeNull();
  });

  it('gives each point its bearing in the degrees of the view\'s turn: turned to it, the point faces the lens', () => {
    for (const at of all) {
      const { bearing } = seatOf(tree, at)!;
      expect(bearing).toBeGreaterThanOrEqual(0);
      expect(bearing).toBeLessThan(360);
      const h = hangPoint(tree, at);
      const out = Math.hypot(h.x, h.z);
      // On the trunk's line as the lens looks down the z axis, and on the lens' side of the trunk, as far out as it grew.
      const facing = turned(at, bearing);
      expect(facing[0]).toBeCloseTo(0, 9);
      expect(facing[2]).toBeCloseTo(out, 9);
      // Thirty degrees past its bearing it has gone to the right, as view.turn counts; thirty short of it, to the left.
      expect(turned(at, bearing + 30)[0]).toBeCloseTo(out / 2, 9);
      expect(turned(at, bearing - 30)[0]).toBeCloseTo(-out / 2, 9);
    }
  });

  it('says how far round from the middle of the near side a bearing stands at a turn', () => {
    expect(sideAt(40, 40)).toBe(0);
    expect(sideAt(40, 70)).toBe(30);
    expect(sideAt(40, 10)).toBe(-30);
    // Across the round's seam: a bearing of 350 at a turn of 20 is 30 to the right, and the other way 30 to the left.
    expect(sideAt(350, 20)).toBe(30);
    expect(sideAt(20, 350)).toBe(-30);
    // Half a round away is the far side, counted as -180, never 180.
    expect(sideAt(40, 220)).toBe(-180);
    expect(sideAt(220, 40)).toBe(-180);
    // The sine of the side times how far out the point grew is how far right of the trunk it stands.
    for (const at of all.filter((i) => i % 7 === 0)) {
      const h = hangPoint(tree, at);
      const { bearing } = seatOf(tree, at)!;
      for (const turn of [0, 45, 133, 270, 359]) {
        expect(turned(at, turn)[0]).toBeCloseTo(Math.hypot(h.x, h.z) * Math.sin((sideAt(bearing, turn) * Math.PI) / 180), 9);
      }
    }
  });

  it('is placed in the window on the rule\'s own sight when the tree is turned to its bearing, and not half a round on', () => {
    for (const at of all) {
      const { bearing } = seatOf(tree, at)!;
      expect(placeOf({ ...bare, turn: (bearing * Math.PI) / 180 }, at), `hang point ${at}`).not.toBeNull();
      expect(placeOf({ ...bare, turn: ((bearing + 180) * Math.PI) / 180 }, at), `hang point ${at}`).toBeNull();
    }
  });

  it('is given by the scene for the tree that stands, with place and pick as they were', () => {
    const scene = createBlockout(config, design);
    // No window is needed for the seats.
    const seats = scene.seats();
    expect(seats.length).toBe(scene.counts.hangs);
    expect(seats).toEqual(seatsOf(tree));
    expect(scene.seats()).toBe(seats);
    expect(scene.place!(0)).toBeNull();
    scene.setWindow(win);
    for (const at of all.filter((i) => i % 45 === 0)) {
      scene.setView({ ...scene.view, turn: seats[at]!.bearing });
      expect(scene.place!(at), `hang point ${at}`).not.toBeNull();
      scene.setView({ ...scene.view, turn: (seats[at]!.bearing + 180) % 360 });
      expect(scene.place!(at), `hang point ${at}`).toBeNull();
    }
    // Another tree has its own list, as long as its own count.
    const other = cat.species.find((s) => s.id !== design.species)!;
    scene.setDesign({ ...design, species: other.id, ornaments: [] });
    const next = scene.seats();
    expect(next).not.toBe(seats);
    expect(next.length).toBe(scene.counts.hangs);
    expect(next).toEqual(seatsOf(treeOf(other.id, design.heightFt, config.seed)));
    scene.dispose();
  });
});
