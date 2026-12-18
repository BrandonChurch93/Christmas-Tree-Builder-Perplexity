// The view: the part of the screen's state that is not the design (src/app/view.ts), and what the blockout makes of it.
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { firstDesign, hangOrnament, defaultOrnament, type Design } from '../src/app/design';
import { TILT_MAX, TILT_MIN, changeView, openingView, repairView, sameView, viewFor, wrapTurn, type View } from '../src/app/view';
import type * as THREE from 'three';
import { VIEW_AIM_LOW, VIEW_NEAREST, VIEW_UNDER_CEILING, createBlockout, firstViewCamera, heroFrame, inFrame, lampsShown, roomLevel, viewAim, viewCamera, viewNearest, viewTurn } from '../src/scenes/blockout';
import { FLOOR_RADIUS, HERO_TRUNK_AT, TOPPER_ROOM, frameTree, placeInFrame, type FramedCamera } from '../src/scenes/framing';
import { firstView } from '../src/scenes/themes';
import { stepInsideLeftWall } from '../src/scenes/walls';
import { treeOf } from '../src/scenes/trees';
import { lookTopOf, photoWholeOf } from '../src/scenes/whole';
import { ROOM_SIZE, roomPlan, roomTurn } from '../src/world/rooms/plan';
import { topperBoxOf } from '../src/world/trim/build';
import { reachAt } from '../src/world/tree/grow';

const config = raw as unknown as Config;
const cat = config.catalogue;
const bare: Design = firstDesign(cat, config.defaults);
/** How far a design's dressing reaches: what the scene hands its frame (src/scenes/whole.ts). */
const wholeOf = (d: Design) => photoWholeOf(treeOf(d.species, d.heightFt, config.seed), { topper: d.topper, topperSize: d.topperSize }, { base: d.base, gifts: d.gifts }, config.seed);
const hung: Design = hangOrnament(hangOrnament(bare, { ...defaultOrnament(cat), at: 7 }, cat), { ...defaultOrnament(cat), at: 40 }, cat);

describe('the view', () => {
  it('opens on the first step with nothing selected, the lamps on and the tree as the first view has it', () => {
    const v = openingView(cat);
    expect(v).toEqual({ step: cat.steps[0], selected: null, lightsOut: false, photo: false, photoFrame: cat.photoFrames[0], turn: 0, tilt: 0, closer: 0 });
    expect(Object.keys(v).sort()).toEqual(['closer', 'lightsOut', 'photo', 'photoFrame', 'selected', 'step', 'tilt', 'turn']);
  });

  it('repairs anything it is given and never refuses', () => {
    const open = openingView(cat);
    for (const bad of [undefined, null, 7, 'Tree', [], [1, 2], true, () => 1]) expect(repairView(bad, cat)).toEqual(open);
    expect(repairView({}, cat)).toEqual(open);
    const odd = repairView({ step: 'Baubles', photoFrame: 'Round', lightsOut: 'yes', photo: 1, turn: 'far', tilt: NaN, closer: Infinity, selected: 2.5, extra: 1 }, cat);
    expect(odd).toEqual(open);
    expect('extra' in odd).toBe(false);
  });

  it('keeps every good value as it came, and a repaired view is repaired already', () => {
    for (const step of cat.steps) expect(repairView({ step }, cat).step).toBe(step);
    for (const photoFrame of cat.photoFrames) expect(repairView({ photoFrame }, cat).photoFrame).toBe(photoFrame);
    expect(repairView({ step: 'ornaments', photoFrame: ' TALL ' }, cat)).toMatchObject({ step: 'Ornaments', photoFrame: 'Tall' });
    const good: View = { step: 'Room', selected: 40, lightsOut: true, photo: false, photoFrame: 'Square', turn: 212.5, tilt: -4, closer: 0.35 };
    expect(repairView(good, cat, hung)).toEqual(good);
    const once = repairView({ step: 'x', turn: 1000, tilt: 90, closer: -3, selected: 7, photo: true }, cat, hung);
    expect(repairView(once, cat, hung)).toEqual(once);
    expect(sameView(once, repairView(once, cat, hung))).toBe(true);
  });

  it('brings a turn into one round and holds tilt and closeness inside their limits', () => {
    expect(wrapTurn(0)).toBe(0);
    expect(wrapTurn(360)).toBe(0);
    expect(wrapTurn(370)).toBe(10);
    expect(wrapTurn(-10)).toBe(350);
    expect(wrapTurn(-720)).toBe(0);
    expect(wrapTurn(725.5)).toBe(5.5);
    expect(Object.is(wrapTurn(-0), 0)).toBe(true);
    expect(wrapTurn(-1e-20)).toBe(0);
    for (const t of [-1e9, -359.999, -0.001, 0.001, 179, 359.999, 1e9, 12345.678]) {
      const w = repairView({ turn: t }, cat).turn;
      expect(w).toBeGreaterThanOrEqual(0);
      expect(w).toBeLessThan(360);
    }
    expect(repairView({ tilt: 400 }, cat).tilt).toBe(TILT_MAX);
    expect(repairView({ tilt: -400 }, cat).tilt).toBe(TILT_MIN);
    expect(repairView({ tilt: 3.25 }, cat).tilt).toBe(3.25);
    expect(repairView({ closer: 2 }, cat).closer).toBe(1);
    expect(repairView({ closer: -2 }, cat).closer).toBe(0);
    expect(Object.is(repairView({ closer: -0, tilt: -0 }, cat).closer, 0)).toBe(true);
    expect(Object.is(repairView({ closer: -0, tilt: -0 }, cat).tilt, 0)).toBe(true);
    expect(TILT_MIN).toBeLessThan(0);
    expect(TILT_MAX).toBeGreaterThan(0);
  });

  it('keeps a selection only on an ornament the design carries, and never in photo mode', () => {
    expect(repairView({ selected: 7 }, cat, hung).selected).toBe(7);
    expect(repairView({ selected: 40 }, cat, hung).selected).toBe(40);
    expect(repairView({ selected: 8 }, cat, hung).selected).toBe(null);
    expect(repairView({ selected: 7 }, cat, bare).selected).toBe(null);
    expect(repairView({ selected: -1 }, cat).selected).toBe(null);
    expect(repairView({ selected: 1e9 }, cat).selected).toBe(null);
    expect(repairView({ selected: 7 }, cat).selected).toBe(7);
    expect(repairView({ selected: 7, photo: true }, cat, hung)).toMatchObject({ selected: null, photo: true });
    // Taking the ornament off the tree drops the selection; everything else stays.
    const v = repairView({ selected: 7, step: 'Ornaments', lightsOut: true, turn: 90 }, cat, hung);
    expect(viewFor(v, bare, cat)).toEqual({ ...v, selected: null });
    expect(viewFor(v, hung, cat)).toEqual(v);
  });

  it('changes a view without touching the one it came from', () => {
    const a = openingView(cat);
    const b = changeView(a, { lightsOut: true, turn: -90 }, cat);
    expect(a).toEqual(openingView(cat));
    expect(b).toEqual({ ...a, lightsOut: true, turn: 270 });
    expect(sameView(a, b)).toBe(false);
    expect(sameView(changeView(b, { lightsOut: false, turn: 0 }, cat), a)).toBe(true);
    expect(changeView(b, { photo: true, selected: 7 }, cat, hung).selected).toBe(null);
  });
});

describe('the view in the blockout', () => {
  const heights = [1.8288, 2.286];

  it('stands where the first view stands until the camera is tilted or brought closer', () => {
    for (const h of heights) {
      expect(viewCamera(h, openingView(cat))).toEqual(heroFrame(h));
      expect(viewCamera(h, { tilt: 0, closer: 0 })).toEqual(heroFrame(h));
    }
  });

  it('turns the tree and not the camera', () => {
    expect(viewTurn({ turn: 0 })).toBe(0);
    expect(viewTurn({ turn: 90 })).toBeCloseTo(Math.PI / 2, 12);
    expect(viewTurn({ turn: 270 })).toBeCloseTo((3 * Math.PI) / 2, 12);
    for (const h of heights) expect(viewCamera(h, repairView({ turn: 123 }, cat))).toEqual(heroFrame(h));
  });

  it('comes closer along a straight line to the trunk line, ends at the nearest distance and keeps the trunk where the first view has it', () => {
    for (const h of heights) {
      const first = firstViewCamera(h);
      const at = inFrame(first, 16 / 9, [0, h / 2, 0]).x;
      expect(at).toBeCloseTo(HERO_TRUNK_AT, 9);
      let last = first.position[2];
      for (const closer of [0.1, 0.25, 0.5, 0.75, 0.9, 1]) {
        const c = viewCamera(h, { tilt: 0, closer });
        expect(c.position[2]).toBeLessThan(last);
        last = c.position[2];
        expect(c.position[1]).toBe(first.position[1]);
        expect(c.target[1]).toBe(first.target[1]);
        expect(c.position[0]).toBe(c.target[0]);
        expect(c.fov).toBe(first.fov);
        expect(c.focus).toBeCloseTo(c.position[2], 12);
        // The trunk line keeps its place across the picture at every closeness: the camera looks at the tree, not past it.
        expect(inFrame(c, 16 / 9, [0, h / 2, 0]).x).toBeCloseTo(at, 9);
      }
      const near = viewCamera(h, { tilt: 0, closer: 1 });
      expect(near.position[2]).toBeCloseTo(VIEW_NEAREST, 12);
      expect(near.target[0]).toBeCloseTo((first.target[0] * VIEW_NEAREST) / first.position[2], 12);
      expect(Math.abs(near.target[0])).toBeGreaterThan(0.05);
    }
  });

  it('looks up at the topper and down at the foot of the tree as it comes closer, and from afar looks where the first view looks', () => {
    for (const h of heights) {
      const eye = firstViewCamera(h).target[1];
      for (const tilt of [TILT_MIN, -5, 0, 5, TILT_MAX]) expect(viewAim(h, { tilt, closer: 0 })).toBe(eye);
      for (const closer of [0, 0.3, 1]) expect(viewAim(h, { tilt: 0, closer })).toBe(eye);
      expect(viewAim(h, { tilt: TILT_MIN, closer: 1 })).toBeCloseTo(h + TOPPER_ROOM / 2, 12);
      expect(viewAim(h, { tilt: TILT_MAX, closer: 1 })).toBeCloseTo(VIEW_AIM_LOW, 12);
      // Higher the more it looks up, lower the more it looks down, and farther from the first view's height the closer it comes.
      for (const closer of [0.25, 0.5, 1]) {
        let last = Infinity;
        for (let tilt = TILT_MIN; tilt <= TILT_MAX; tilt += 1) {
          const a = viewAim(h, { tilt, closer });
          expect(a).toBeLessThan(last);
          last = a;
        }
        expect(viewAim(h, { tilt: TILT_MIN, closer }) - eye).toBeCloseTo(closer * (h + TOPPER_ROOM / 2 - eye), 12);
        expect(eye - viewAim(h, { tilt: TILT_MAX, closer })).toBeCloseTo(closer * (eye - VIEW_AIM_LOW), 12);
      }
      // The nearest distance: VIEW_NEAREST at the first view's height and above it; below it more, by the cone from the floor disc's edge to the tip.
      expect(viewNearest(h, eye)).toBe(VIEW_NEAREST);
      expect(viewNearest(h, h + TOPPER_ROOM)).toBe(VIEW_NEAREST);
      expect(viewNearest(h, 0)).toBeCloseTo(VIEW_NEAREST + (eye * FLOOR_RADIUS) / h, 12);
      expect(viewNearest(h, eye / 2)).toBeCloseTo((VIEW_NEAREST + viewNearest(h, 0)) / 2, 12);
    }
  });

  it('comes in under the ceiling without a jump, and by 3 percent of its distance at the very most', () => {
    // The share of the asked distance the cap takes: every whole degree of tilt, every twentieth of closeness, both
    // heights, with no window and in five windows. The ceiling is the one of every room's plan (ROOM_SIZE.height).
    const windows = [null, { width: 1920, height: 1080 }, { width: 1440, height: 900 }, { width: 1194, height: 834 }, { width: 834, height: 1194 }, { width: 390, height: 844 }];
    let most = { share: 0, what: 'nowhere' };
    // How far the cap moves the point looked at sideways: the trunk line keeps its place, so the aim goes with the camera.
    let aside = 0;
    for (const h of heights) {
      for (const size of windows) {
        const first = viewCamera(h, { tilt: 0, closer: 0 }, size);
        for (let step = 0; step <= 20; step++) {
          const closer = step / 20;
          for (let tilt = TILT_MIN; tilt <= TILT_MAX; tilt += 1) {
            const c = viewCamera(h, { tilt, closer }, size);
            const d = Math.hypot(c.position[0] - c.target[0], c.position[1] - c.target[1], c.position[2] - c.target[2]);
            const asked = first.position[2] + (viewNearest(h, c.target[1], first.target[1]) - first.position[2]) * closer;
            expect(d).toBeLessThanOrEqual(asked + 1e-9);
            expect(c.position[1]).toBeLessThanOrEqual(ROOM_SIZE.height - VIEW_UNDER_CEILING + 1e-9);
            const share = 1 - d / asked;
            aside = Math.max(aside, Math.abs(c.target[0] - first.target[0] * (asked / first.position[2])));
            if (share > most.share) most = { share, what: `${h} m, ${size ? `${size.width} by ${size.height}` : 'no window'}, tilt ${tilt}, closer ${closer}` };
          }
        }
      }
    }
    // The most it takes is above a sheet, on the taller tree, far out, at the top of the tilt, where the arc is longest
    // and starts highest: 1 - (ceiling - 0.1 - eye) / sin(TILT_MAX) / the frame's distance. Above a sheet the eye is the
    // sheet's own, 0.107 m over the tree's middle, 1.25 m, and with the 32.6 mm lens the sum is
    // 1 - (2.7 - 0.1 - 1.25) / sin(15 degrees) / 5.257 = 0.008, 4 cm of 5.26 m. The lead's limit is 3 percent.
    // In landscape, from the one eye at 1.03 m, under the tallest topper's room (4.898 m back since the hero's share
    // was raised), the same sum is 1 - (2.7 - 0.1 - 1.03) / sin(15 degrees) / 4.898 = -0.239, under nothing: the arc
    // tops out at 1.03 + 4.898 * sin(15 degrees) = 2.30 m, 0.30 m under the cap.
    const top = Math.sin((TILT_MAX * Math.PI) / 180);
    const sum = (c: FramedCamera): number => 1 - (ROOM_SIZE.height - VIEW_UNDER_CEILING - c.target[1]) / top / c.position[2];
    const tall = firstViewCamera(2.286);
    const sheet = viewCamera(2.286, { tilt: 0, closer: 0 }, { width: 834, height: 1194 });
    const worked = sum(sheet);
    expect(sum({ ...tall, shift: [0, 0] })).toBeCloseTo(-0.239, 3);
    expect(tall.target[1] + tall.position[2] * top).toBeCloseTo(2.3, 2);
    expect(most.share, most.what).toBeCloseTo(worked, 9);
    expect(most.share, most.what).toBeGreaterThan(0);
    expect(most.share, most.what).toBeLessThan(0.03);
    // The departure from a camera that slides along its own line of sight (accepted by the lead): the point looked at
    // moves sideways by the same share of how far the frame stands to the side. The cap takes only above a sheet now,
    // where the camera stands in the middle, so the point does not move sideways at all (it was 7.3 mm at the most).
    expect(sheet.target[0]).toBe(0);
    expect(aside).toBeCloseTo(0, 9);
    expect(aside).toBeLessThan(0.01);
    // No jump as the tilt passes the cap, above the sheet where it is reached: a hundredth of a degree moves the camera
    // by under 5 mm of distance (the steepest the cap runs is (ceiling - 0.1 - eye) cos / sin squared = 19.5 m a radian,
    // 3.4 mm a hundredth).
    const upright = { width: 834, height: 1194 };
    let was = Math.hypot(...viewCamera(2.286, { tilt: TILT_MAX - 2, closer: 0 }, upright).position.map((v, i) => v - viewCamera(2.286, { tilt: TILT_MAX - 2, closer: 0 }, upright).target[i]!));
    for (let tilt = TILT_MAX - 2 + 0.01; tilt <= TILT_MAX; tilt += 0.01) {
      const c = viewCamera(2.286, { tilt, closer: 0 }, upright);
      const d = Math.hypot(c.position[0] - c.target[0], c.position[1] - c.target[1], c.position[2] - c.target[2]);
      expect(Math.abs(d - was)).toBeLessThan(0.005);
      was = d;
    }
    expect(was).toBeLessThan(sheet.position[2] - 0.03);
    // And in landscape, where no tree of the catalogue reaches the cap from the one eye, it is held on a tree that
    // does: 3 m, whose first view stands 6.397 m back (the hero's share of 0.755) and passes the cap at
    // asin((2.7 - 0.1 - 1.03) / 6.397) = 14.2 degrees. A hundredth of a degree moves the camera by under 5 mm of
    // distance (the steepest the cap runs is (ceiling - 0.1 - eye) cos / sin squared = 25.6 m a radian there, 4.5 mm
    // a hundredth), the camera stays under the cap, and at the top of the tilt it has come in to 1.57 / sin 15 = 6.066 m.
    const high = 3;
    const far = (c: FramedCamera): number => Math.hypot(c.position[0] - c.target[0], c.position[1] - c.target[1], c.position[2] - c.target[2]);
    let before = far(viewCamera(high, { tilt: TILT_MAX - 2, closer: 0 }));
    expect(before).toBeCloseTo(firstViewCamera(high).position[2], 9);
    expect(before).toBeCloseTo(6.397, 3);
    for (let tilt = TILT_MAX - 2 + 0.01; tilt <= TILT_MAX + 1e-9; tilt += 0.01) {
      const c = viewCamera(high, { tilt: Math.min(TILT_MAX, tilt), closer: 0 });
      const d = far(c);
      expect(Math.abs(d - before)).toBeLessThan(0.005);
      expect(c.position[1]).toBeLessThanOrEqual(ROOM_SIZE.height - VIEW_UNDER_CEILING + 1e-9);
      before = d;
    }
    expect(before).toBeCloseTo((ROOM_SIZE.height - VIEW_UNDER_CEILING - tall.target[1]) / Math.sin((TILT_MAX * Math.PI) / 180), 6);
    expect(before).toBeLessThan((tall.position[2] * high) / 2.286 - 0.3);
  });

  it('tilts on an arc over the point it looks at, and stays under the ceiling and over the floor at every tilt and closeness', () => {
    for (const h of heights) {
      const first = firstViewCamera(h);
      for (const closer of [0, 0.25, 0.5, 0.75, 1]) {
        const level = viewCamera(h, { tilt: 0, closer });
        for (const tilt of [TILT_MIN, -5, 5, TILT_MAX]) {
          const c = viewCamera(h, { tilt, closer });
          const d = Math.hypot(c.position[0] - c.target[0], c.position[1] - c.target[1], c.position[2] - c.target[2]);
          // It looks down by the tilt, from the distance its closeness and the height it looks at give it.
          expect((Math.asin((c.position[1] - c.target[1]) / d) * 180) / Math.PI).toBeCloseTo(tilt, 9);
          expect(c.position[0]).toBe(c.target[0]);
          expect(c.target[2]).toBe(0);
          expect(c.target[1]).toBeCloseTo(viewAim(h, { tilt, closer }), 12);
          // The distance its closeness and the height it looks at ask for, and the cap: where the arc would pass
          // VIEW_UNDER_CEILING under the ceiling of the room's plan, the camera comes in toward the height it looks
          // at until it stands at that height: (ceiling - 0.1 - the height looked at) / sin(tilt). The trunk line
          // keeps its place across the picture, so the point looked at moves sideways with the camera.
          const asked = first.position[2] + (viewNearest(h, c.target[1]) - first.position[2]) * closer;
          const cap = tilt > 0 ? (ROOM_SIZE.height - VIEW_UNDER_CEILING - c.target[1]) / Math.sin((tilt * Math.PI) / 180) : Infinity;
          expect(d).toBeCloseTo(Math.min(asked, cap), 9);
          expect(c.focus).toBeCloseTo(d, 12);
          expect(c.fov).toBe(first.fov);
          // Under the ceiling less 0.1 m, or on that line where the cap holds it (to a billionth of a metre).
          expect(VIEW_UNDER_CEILING).toBe(0.1);
          expect(c.position[1]).toBeLessThanOrEqual(ROOM_SIZE.height - 0.1 + 1e-9);
          expect(c.position[1]).toBeGreaterThan(0.1);
          if (closer === 0) {
            // From afar the tilt is an arc over the point the first view looks at.
            expect(d).toBeCloseTo(Math.min(level.position[2], cap), 9);
            // The point looked at keeps its height; where the cap holds the camera in, the trunk line keeps its
            // place across the picture as it does for a closer view, so the point's place across goes with the distance.
            expect([c.target[1], c.target[2]]).toEqual([level.target[1], level.target[2]]);
            expect(c.target[0]).toBeCloseTo(level.target[0] * (Math.min(level.position[2], cap) / level.position[2]), 12);
            if (cap >= level.position[2]) expect(c.target).toEqual(level.target);
            expect(Math.sign(c.position[1] - first.position[1])).toBe(Math.sign(tilt));
          }
        }
      }
    }
  });

  it('keeps clear of every tree at the closest view, at every tilt', () => {
    let least = Infinity;
    for (const sp of cat.species) {
      for (const ft of cat.heightsFt) {
        const tree = treeOf(sp.id, ft, config.seed);
        for (let tilt = TILT_MIN; tilt <= TILT_MAX; tilt += 0.5) {
          const c = viewCamera(tree.height, { tilt, closer: 1 });
          const from = Math.hypot(c.position[0], c.position[2]);
          // Clear of the tree's own outline at the camera's height, and of the cone from the floor disc's edge to the tip.
          least = Math.min(least, from - reachAt(tree, c.position[1]));
          expect(from - FLOOR_RADIUS * Math.max(0, 1 - c.position[1] / tree.height)).toBeGreaterThan(0.25);
        }
      }
    }
    expect(least).toBeGreaterThan(0.25);
    expect(least).toBeLessThan(VIEW_NEAREST);
  });

  it('draws the room at its darkest with the lights out and leaves the design its lamps', () => {
    for (const lamps of [0, 8, 62, 100]) {
      const d = { ...bare, lamps };
      expect(lampsShown(d, { lightsOut: false })).toBe(lamps);
      expect(lampsShown(d, { lightsOut: true })).toBe(0);
      expect(d.lamps).toBe(lamps);
    }
    expect(roomLevel(lampsShown({ lamps: 62 }, { lightsOut: true }))).toBe(roomLevel(0));
    expect(roomLevel(lampsShown({ lamps: 62 }, { lightsOut: true }))).toBeLessThan(roomLevel(62));
    expect(roomLevel(0)).toBeGreaterThan(0);
  });

  it('shows a view in the scene: the tree and all that hangs on it turn, the room, the base and the gifts stay', () => {
    const b = createBlockout(config, firstView(cat, config.defaults, config.seed));
    const turned = b.scene.children.find((o) => o.name === 'turned with the tree')!;
    const partsUnder = (o: THREE.Object3D): string[] => o.children.map((c) => String(c.userData.part)).filter((p) => p !== 'undefined').sort();
    expect(sameView(b.view, openingView(cat))).toBe(true);
    expect(turned.rotation.y).toBe(0);
    expect(partsUnder(turned)).toEqual(['bulbs', 'garland', 'ornaments', 'topper', 'tree']);
    expect(partsUnder(b.scene)).toEqual(['base', 'gifts', 'room']);
    const v = repairView({ turn: 90, tilt: 5, closer: 0.5, lightsOut: true, selected: b.design.ornaments[3]!.at, step: 'Ornaments' }, cat, b.design);
    b.setView(v);
    expect(b.view).toBe(v);
    expect(turned.rotation.y).toBeCloseTo(Math.PI / 2, 12);
    // A point on the near side of the tree goes to the right of the picture: the turn carries +z to +x.
    turned.updateMatrixWorld(true);
    const near = turned.localToWorld(new (turned.position.constructor as typeof THREE.Vector3)(0, 1, 1));
    expect(near.x).toBeCloseTo(1, 9);
    expect(near.z).toBeCloseTo(0, 9);
    for (const part of ['base', 'gifts']) expect(b.scene.children.find((o) => o.userData.part === part)!.rotation.y).toBe(0);
    // The room keeps the turn its plan gives it about the trunk (row 37), whatever the view's turn: the scene leaves it alone.
    expect(b.scene.children.find((o) => o.userData.part === 'room')!.rotation.y).toBeCloseTo(roomTurn(roomPlan(config.defaults.room)).angle, 12);
    // The camera follows the view's tilt and closeness, and a still's own camera still wins.
    b.setTime(0);
    const want = viewCamera(treeOf(b.design.species, b.design.heightFt, config.seed).height, v, null, null, wholeOf(b.design));
    expect(want.position[2]).toBeLessThan(firstViewCamera(2.286).position[2]);
    expect(b.camera.position.z).toBeCloseTo(want.position[2], 6);
    expect(b.camera.position.y).toBeCloseTo(want.position[1], 6);
    b.fixedCamera = { position: [1, 1, 3], target: [0, 1, 0], fov: 30, aperture: 0 };
    b.setTime(0);
    expect(b.camera.position.toArray()).toEqual([1, 1, 3]);
    b.fixedCamera = null;
    // A new design keeps the turn: the rebuilt tree stays under the group that turns.
    b.setDesign({ ...b.design, species: cat.species[1]!.id });
    expect(partsUnder(turned)).toEqual(['bulbs', 'garland', 'ornaments', 'topper', 'tree']);
    expect(turned.rotation.y).toBeCloseTo(Math.PI / 2, 12);
    b.setView(openingView(cat));
    expect(turned.rotation.y).toBe(0);
    b.dispose();
  });

  it('dims the room, the base and the gifts with the lights out, keeps the lit tree brighter than the room, and gives it all back', () => {
    const b = createBlockout(config, firstView(cat, config.defaults, config.seed));
    const all = (): THREE.Object3D[] => [...b.scene.children, ...b.scene.children.find((o) => o.name === 'turned with the tree')!.children];
    const level = (part: string): number => ((all().find((o) => o.userData.part === part)!.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).color.r;
    const on = { base: level('base'), gifts: level('gifts'), ornaments: level('ornaments') };
    const lamps = b.design.lamps;
    b.setView(changeView(b.view, { lightsOut: true }, cat, b.design));
    expect(b.design.lamps).toBe(lamps);
    expect(level('base')).toBeLessThan(on.base);
    expect(level('gifts')).toBeLessThan(on.gifts);
    expect(level('ornaments')).toBeLessThan(on.ornaments);
    expect(level('ornaments')).toBeGreaterThan(level('base'));
    // The same picture as the design with its lamps all the way down.
    const out = { base: level('base'), ornaments: level('ornaments') };
    b.setView(changeView(b.view, { lightsOut: false }, cat, b.design));
    expect(level('base')).toBe(on.base);
    expect(level('ornaments')).toBe(on.ornaments);
    b.setDesign({ ...b.design, lamps: 0 });
    expect(level('base')).toBe(out.base);
    expect(level('ornaments')).toBe(out.ornaments);
    b.dispose();
  });
});

describe('the view framed for a window', () => {
  const heights = [1.8288, 2.286];
  const windows: [number, number][] = [[1920, 1080], [1440, 900], [1194, 834], [834, 1194], [390, 844]];

  it('stands where the framing rule puts the camera for that window, until it is tilted or brought closer', () => {
    const s = config.screens;
    expect(windows).toEqual([s.desktop, s.laptop, s.tabletLandscape, s.tabletPortrait, s.phone]);
    for (const h of heights) {
      for (const [width, height] of windows) expect(viewCamera(h, { tilt: 0, closer: 0 }, { width, height })).toEqual(frameTree(width, height, h).camera);
      // No window is the first view's frame, which is the framing rule's own on the desktop screen.
      expect(viewCamera(h, { tilt: 0, closer: 0 }, null)).toEqual(viewCamera(h, { tilt: 0, closer: 0 }));
      // Brief 8, ruling 1: with no window it stays the film's hero camera; the desktop window's frame is taken in the free area.
      expect(viewCamera(h, { tilt: 0, closer: 0 })).toEqual(heroFrame(h));
    }
  });

  it('keeps the lens and the shift of the frame when the camera is tilted or brought closer', () => {
    for (const h of heights) {
      for (const [width, height] of windows) {
        const framed = frameTree(width, height, h).camera;
        for (const v of [{ tilt: 0, closer: 0.5 }, { tilt: 12, closer: 0 }, { tilt: -5, closer: 1 }, { tilt: 15, closer: 1 }]) {
          const c = viewCamera(h, v, { width, height });
          expect(c.fov).toBe(framed.fov);
          expect(c.shift).toEqual(framed.shift);
          // It looks at the first view's height until it is both tilted and closer, then where the tilt carries it.
          if (v.tilt === 0 || v.closer === 0) expect(c.target[1]).toBe(framed.target[1]);
          expect(c.target[1]).toBeCloseTo(viewAim(h, v, framed.target[1]), 12);
          // It comes closer from where that frame's camera stands, to the nearest distance of the height it looks at.
          const dist = Math.hypot(c.position[1] - c.target[1], c.position[2]);
          expect(dist).toBeCloseTo(framed.position[2] + (viewNearest(h, c.target[1], framed.target[1]) - framed.position[2]) * v.closer, 9);
        }
      }
    }
  });

  it('keeps the topper in the picture when it looks up and the base when it looks down, at every closeness and in every window', () => {
    const place = (c: FramedCamera, aspect: number, p: readonly [number, number, number]): { x: number; y: number } => {
      const q = inFrame(c, aspect, p);
      return { x: q.x + c.shift[0], y: q.y + c.shift[1] };
    };
    for (const h of heights) {
      for (const [width, height] of windows) {
        const aspect = width / height;
        const framed = frameTree(width, height, h);
        // A point's place through a tilted camera is measured as the framing rule measures it through a level one.
        const rest = place(framed.camera, aspect, [0, h, 0]);
        expect(rest.x).toBeCloseTo(placeInFrame(framed.camera, aspect, [0, h, 0]).x, 9);
        expect(rest.y).toBeCloseTo(placeInFrame(framed.camera, aspect, [0, h, 0]).y, 9);
        for (const closer of [0, 0.25, 0.5, 0.75, 1]) {
          for (const tilt of [TILT_MIN, -4, 0, 6, TILT_MAX]) {
            // The trunk line, at the height looked at, keeps its place across the picture.
            const c = viewCamera(h, { tilt, closer }, { width, height });
            expect(place(c, aspect, [0, c.target[1], 0]).x).toBeCloseTo(rest.x, 9);
          }
          // Looking up as far as it goes: the tip of the tree and the top of the room kept for a topper.
          const up = viewCamera(h, { tilt: TILT_MIN, closer }, { width, height });
          for (const y of [h, h + TOPPER_ROOM]) {
            const at = place(up, aspect, [0, y, 0]);
            expect(at.y).toBeGreaterThan(0);
            expect(at.y).toBeLessThan(framed.free.bottom);
          }
          // Looking down as far as it goes: the foot of the tree, and the front edge of the widest base, 0.6 m before the trunk.
          const down = viewCamera(h, { tilt: TILT_MAX, closer }, { width, height });
          for (const z of [0, 0.6]) {
            const at = place(down, aspect, [0, 0, z]);
            expect(at.y).toBeGreaterThan(0);
            expect(at.y).toBeLessThan(framed.free.bottom);
            expect(at.x).toBeGreaterThan(framed.free.left);
            expect(at.x).toBeLessThan(framed.free.right);
          }
        }
      }
    }
  });

  it('looks, closest and as far up as it goes, at the middle of the topper as it is drawn, and at the tip of the leader with none', () => {
    // Decision (358): the room kept for the tallest topper is not what is drawn. The closest view looking up ends at
    // the middle of the topper's own box, so a star stands in the middle of a wide window and not at its foot.
    const place = (c: FramedCamera, aspect: number, p: readonly [number, number, number]): { x: number; y: number } => {
      const q = inFrame(c, aspect, p);
      return { x: q.x + c.shift[0], y: q.y + c.shift[1] };
    };
    const up = { tilt: TILT_MIN, closer: 1 };
    for (const heightFt of [6, 7.5]) {
      const tree = treeOf('fraser', heightFt, config.seed);
      const h = tree.height;
      // No topper: the tip of the leader.
      expect(lookTopOf(tree, null)).toBe(h);
      expect(viewCamera(h, up, { width: 1440, height: 900 }, null, photoWholeOf(tree, null, null, config.seed), undefined, lookTopOf(tree, null)).target[1]).toBeCloseTo(h, 12);
      for (const topper of cat.toppers) {
        for (const topperSize of cat.topperSizes) {
          const on = { topper, topperSize };
          const box = topperBoxOf(tree, topper, topperSize);
          const top = lookTopOf(tree, on);
          expect(top).toBe((box.bottom + box.top) / 2);
          const whole = photoWholeOf(tree, on, null, config.seed);
          for (const [width, height] of [[1440, 900], [1600, 900], [1920, 1080], [834, 1194], [390, 844]] as const) {
            const framed = frameTree(width, height, h, undefined, whole);
            const eye = framed.camera.target[1];
            const c = viewCamera(h, up, { width, height }, null, whole, undefined, top);
            expect(c.target[1]).toBeCloseTo(top, 12);
            const free = framed.free;
            const down = (y: number): number => (place(c, width / height, [0, y, 0]).y - free.top) / (free.bottom - free.top);
            if (framed.layout !== 'sheet') {
              // Bar (a): beside a panel the topper's middle stands between 0.40 and 0.60 down the free part.
              expect(down(top)).toBeGreaterThan(0.4);
              expect(down(top)).toBeLessThan(0.6);
            } else if (topper === 'Gold Star') {
              // Bar (b): above a sheet the star stays whole in the free part, under the pills and over the sheet.
              expect(down(box.top)).toBeGreaterThan(0);
              expect(down(box.bottom)).toBeLessThan(1);
              for (const side of [-1, 1]) {
                const x = place(c, width / height, [(side * box.width) / 2, top, 0]).x;
                expect(x).toBeGreaterThan(free.left);
                expect(x).toBeLessThan(free.right);
              }
            }
            // Bar (c): from afar every tilt looks where it looked, the look down does not read the topper, and a
            // view that is not told the topper looks at the middle of the room kept for one, as before.
            for (let tilt = TILT_MIN; tilt <= TILT_MAX; tilt += 1) {
              expect(viewAim(h, { tilt, closer: 0 }, eye, top)).toBe(eye);
              if (tilt >= 0) for (const closer of [0.25, 0.5, 1]) expect(viewAim(h, { tilt, closer }, eye, top)).toBe(viewAim(h, { tilt, closer }, eye));
              expect(viewCamera(h, { tilt, closer: 0 }, { width, height }, null, whole, undefined, top)).toEqual(viewCamera(h, { tilt, closer: 0 }, { width, height }, null, whole));
            }
            expect(viewAim(h, up, eye, h + TOPPER_ROOM / 2)).toBe(viewAim(h, up, eye));
            // Higher at every degree it looks up, and never over the topper's middle: the bend does not turn back.
            for (const closer of [0.5, 1]) {
              let last = Infinity;
              for (let tilt = TILT_MIN; tilt <= 0; tilt += 0.5) {
                const a = viewAim(h, { tilt, closer }, eye, top);
                expect(a).toBeLessThan(last);
                expect(a).toBeLessThanOrEqual(eye + closer * (top - eye) + 1e-12);
                last = a;
              }
            }
            // Looking up, the camera stands under the height it looks at, so under the ceiling as before.
            expect(c.position[1]).toBeLessThan(top);
            expect(c.position[1]).toBeLessThan(ROOM_SIZE.height - VIEW_UNDER_CEILING);
          }
        }
      }
    }
    // The scene hands its own topper in: the page's camera looks at the star it carries, and at the tip when it is taken off.
    const design = firstView(cat, config.defaults, config.seed);
    const b = createBlockout(config, design);
    const tree = treeOf(design.species, design.heightFt, config.seed);
    b.setView({ ...b.view, ...up });
    b.setTime(0);
    const whole = photoWholeOf(tree, { topper: design.topper, topperSize: design.topperSize }, { base: design.base, gifts: design.gifts }, config.seed);
    const want = viewCamera(tree.height, up, null, null, whole, undefined, lookTopOf(tree, { topper: design.topper, topperSize: design.topperSize }));
    expect(b.camera.position.y).toBeCloseTo(want.position[1], 6);
    expect(b.camera.position.z).toBeCloseTo(want.position[2], 6);
    b.dispose();
  });

  it('shows above a sheet about as much of the tree as the first view shows on a desktop, so a close view keeps the lens of its frame', () => {
    const hero = Math.tan((frameTree(1920, 1080, 2.286).camera.fov * Math.PI) / 360);
    for (const h of heights) {
      for (const [width, height] of [[834, 1194], [390, 844]] as const) {
        const framed = frameTree(width, height, h);
        expect(framed.layout).toBe('sheet');
        // At one distance: the height of the picture from the top of the window down to the sheet, against the first view's whole frame.
        const share = (framed.free.bottom * Math.tan((framed.camera.fov * Math.PI) / 360)) / hero;
        expect(share).toBeGreaterThan(0.95);
        expect(share).toBeLessThan(1.1);
      }
    }
  });

  it('frames the scene for the window it is given, and a still keeps its own camera unshifted', () => {
    const b = createBlockout(config, firstView(cat, config.defaults, config.seed));
    const h = treeOf(b.design.species, b.design.heightFt, config.seed).height;
    expect(b.window).toBeNull();
    b.setTime(0);
    // With no window the still is the hero frame for what the tree carries, and that carries the move the one eye
    // asks for and no other.
    const whole = wholeOf(b.design);
    expect(b.lens().shift).toEqual(heroFrame(h, whole).shift);
    expect(b.lens().shift?.[0]).toBe(0);
    expect(b.camera.fov).toBe(firstViewCamera(h).fov);
    // The frame function's camera for what the tree carries, handed to the living room's left wall's rule, which
    // would step a lens nearer than 0.05 m to the wall's line to the side (stepInsideLeftWall, src/scenes/walls.ts;
    // tests/scene-lens-inside.test.ts). Since the hero's share was raised none of these five windows is stepped: at
    // the share of 0.7 the three with the panel at the left were, by 8.2, 4.3 and 4.3 cm.
    const stepped: number[] = [];
    for (const [width, height] of windows) {
      const frame = frameTree(width, height, h, undefined, whole).camera;
      const framed = stepInsideLeftWall(roomPlan('living'), frame, width / height);
      stepped.push(Math.round((framed.position[0] - frame.position[0]) * 1000));
      b.setWindow({ width, height });
      expect(b.window).toEqual({ width, height });
      b.setTime(0);
      expect(b.camera.position.toArray()).toEqual(framed.position);
      expect(b.camera.fov).toBe(framed.fov);
      expect(b.lens().shift).toEqual(framed.shift);
      expect(framed.position.slice(1)).toEqual(frame.position.slice(1));
      expect(framed.shift[1]).toBe(frame.shift[1]);
    }
    expect(stepped).toEqual([0, 0, 0, 0, 0]);
    // On a phone the picture is moved up, so the lens looks at a point above the frame's middle.
    b.setWindow({ width: 390, height: 844 });
    b.setTime(0);
    expect((b.lens().shift ?? [0, 0])[1]).toBeLessThan(-0.1);
    // A still's own camera is drawn as it is given, with no shift.
    b.fixedCamera = { position: [1, 1, 3], target: [0, 1, 0], fov: 30, aperture: 0 };
    b.setTime(0);
    expect(b.lens().shift).toEqual([0, 0]);
    b.fixedCamera = null;
    b.setWindow(null);
    b.setTime(0);
    expect(b.window).toBeNull();
    expect(b.lens().shift).toEqual(heroFrame(h, whole).shift);
    expect(b.camera.position.toArray()).toEqual(firstViewCamera(h, whole).position);
    b.dispose();
  });
});
