import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import { TILT_MAX, TILT_MIN } from '../src/app/view';
import type { Config } from '../src/core/config';
import { placeInFilmFrame } from '../src/film/cameras';
import { familyOf } from '../src/app/design';
import { createBlockout, viewCamera } from '../src/scenes/blockout';
import { HERO_ASPECT, frameTree, type FramedCamera } from '../src/scenes/framing';
import { pickAt, placeOf, type Sight } from '../src/scenes/pointing';
import { firstView } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { photoWholeOf } from '../src/scenes/whole';
import { LENS_INSIDE_LEFT_WALL, insideLeftWall, stepInsideLeftWall } from '../src/scenes/walls';
import { ROOM_SIZE, inPlan, roomPlan, roomTurn } from '../src/world/rooms/plan';

const config = raw as unknown as Config;
const cat = config.catalogue;

// The windows the page is looked at in: the five sizes of the framing checks, the wide and the very wide screens, the
// laptops, the tablets both ways, the phones both ways, and no window at all (the still's hero frame).
const WINDOWS: readonly (readonly [number, number] | null)[] = [
  null, [1920, 1080], [2560, 1080], [3440, 1440], [3840, 1080], [1440, 900], [1280, 800], [1728, 1117], [1680, 1050], [1920, 1200],
  [1620, 1080], [1194, 834], [1024, 768], [844, 390], [1000, 400], [834, 1194], [768, 1024], [390, 844], [360, 640], [600, 900],
];
const HEIGHTS = [1.8288, 2.286] as const;
const CLOSER = [0, 0.25, 0.5, 0.75, 1] as const;
const ROOMS = ['living', 'cabin', 'studio'] as const;

interface View { name: string; width: number; aspect: number; height: number; camera: FramedCamera }
const views = (): View[] => {
  const out: View[] = [];
  for (const h of HEIGHTS) {
    for (const w of WINDOWS) {
      for (let tilt = TILT_MIN; tilt <= TILT_MAX; tilt += 1) {
        for (const closer of CLOSER) {
          out.push({
            name: `${w ? w.join('x') : 'no window'} tree ${h} tilt ${tilt} closer ${closer}`,
            width: w ? w[0] : 1920,
            aspect: w ? w[0] / w[1] : HERO_ASPECT,
            height: h,
            camera: viewCamera(h, { tilt, closer }, w ? { width: w[0], height: w[1] } : null),
          });
        }
      }
    }
  }
  return out;
};
const ALL = views();
/**
 * The same views with the lens 0.46 m to the left, as level and as square as they were. Since the hero's share
 * was raised (the lead's ruling of 10:46 AM MT, Dec 14) the page's lens stands nearer the tree and so farther from the
 * left wall, and none of its frames comes within 0.05 m of the wall's line: at the share of 0.7, 161 of them did, 44
 * of them behind it. The rule is kept for a frame that would, and is tried here on these.
 */
const LEFT = 0.46;
const OUT: View[] = ALL.map((v) => ({
  ...v,
  name: `${v.name}, ${LEFT} m left`,
  camera: { ...v.camera, position: [v.camera.position[0] - LEFT, v.camera.position[1], v.camera.position[2]], target: [v.camera.target[0] - LEFT, v.camera.target[1], v.camera.target[2]] },
}));

describe('the page\'s lens and the left wall', () => {
  it('stands 0.05 m inside the left wall\'s line in each of the 5,200 views of each room, the film\'s own number', () => {
    expect(LENS_INSIDE_LEFT_WALL).toBe(0.05);
    expect(ALL.length).toBe(5200);
    // The page's own frames: every one stands inside by more than the rule asks, in every room, and none is moved.
    for (const room of ROOMS) {
      const plan = roomPlan(room);
      let least = Infinity;
      for (const v of ALL) {
        least = Math.min(least, inPlan(plan, v.camera.position)[0]);
        expect(stepInsideLeftWall(plan, v.camera, v.aspect), `${room} ${v.name}`).toBe(v.camera);
      }
      // Living room: the nearest is the 7.5 ft tree at 844 by 390, level and not closer, 0.288 m inside.
      if (room === 'living') expect(least).toBeCloseTo(0.2881, 3);
      else expect(least, room).toBeGreaterThan(2);
    }
    const before: Record<string, { behind: number; near: number; least: number; step: number }> = {};
    for (const room of ROOMS) {
      const plan = roomPlan(room);
      const tally = { behind: 0, near: 0, least: Infinity, step: 0 };
      for (const v of OUT) {
        const was = inPlan(plan, v.camera.position)[0];
        if (was < 0) tally.behind += 1;
        if (was < LENS_INSIDE_LEFT_WALL) tally.near += 1;
        tally.least = Math.min(tally.least, was);
        const held = stepInsideLeftWall(plan, v.camera, v.aspect);
        const now = inPlan(plan, held.position);
        expect(now[0], `${room} ${v.name}`).toBeGreaterThanOrEqual(LENS_INSIDE_LEFT_WALL - 1e-12);
        // And the step takes it out of the room nowhere else: off the right wall, before the back wall, under the ceiling.
        expect(now[0], `${room} ${v.name}`).toBeLessThan(ROOM_SIZE.width - 1);
        expect(now[2], `${room} ${v.name}`).toBeGreaterThan(1);
        expect(now[1], `${room} ${v.name}`).toBeLessThan(ROOM_SIZE.height);
        if (was >= LENS_INSIDE_LEFT_WALL) expect(held, `${room} ${v.name}`).toBe(v.camera);
        else {
          expect(now[0]).toBeCloseTo(LENS_INSIDE_LEFT_WALL, 12);
          tally.step = Math.max(tally.step, Math.hypot(held.position[0] - v.camera.position[0], held.position[2] - v.camera.position[2]));
        }
      }
      before[room] = tally;
    }
    // What the frames set 0.46 m left ask for before the step. Living room: 48 views stand behind the
    // wall's line (the lens in the wall's body), 172 nearer than 0.05 m, the least 2.3 cm behind it, and the longest
    // step is 10.8 cm. The other two rooms are not turned as far and their lenses stand metres inside: nothing is moved there.
    expect(before.living!.behind).toBe(48);
    expect(before.living!.near).toBe(172);
    expect(before.living!.least).toBeCloseTo(-0.0226, 3);
    expect(before.living!.step).toBeCloseTo(0.1075, 3);
    expect(before.living!.step).toBeCloseTo((LENS_INSIDE_LEFT_WALL - before.living!.least) / roomTurn(roomPlan('living')).cos, 9);
    for (const room of ['cabin', 'studio'] as const) {
      expect(before[room]!.near, room).toBe(0);
      expect(before[room]!.least, room).toBeGreaterThan(1.5);
    }
  });

  it('keeps the trunk\'s line, the tree\'s foot and its tip where the frame put them, within 1 pixel, and turns nothing', () => {
    const plan = roomPlan('living');
    let across = 0;
    let down = 0;
    let moved = 0;
    for (const v of OUT) {
      const held = stepInsideLeftWall(plan, v.camera, v.aspect);
      if (held === v.camera) continue;
      moved += 1;
      // Level across and square to the back wall, as the framing's first lines say of the page's camera: the line of
      // sight is the same line, moved to the side. The height, the lens and the shift down are as they were.
      for (const k of [0, 1, 2] as const) expect(held.target[k] - held.position[k], v.name).toBeCloseTo(v.camera.target[k] - v.camera.position[k], 12);
      expect(held.target[0], v.name).toBeCloseTo(held.position[0], 12);
      expect(held.position[1]).toBe(v.camera.position[1]);
      expect(held.position[2]).toBe(v.camera.position[2]);
      expect(held.fov).toBe(v.camera.fov);
      expect(held.shift[1]).toBe(v.camera.shift[1]);
      expect(held.shift[0]).toBeGreaterThan(v.camera.shift[0]);
      // The point looked at keeps its place in the picture to the last digit, and with it all that stands as far off.
      const aim = [placeInFilmFrame(v.camera, v.aspect, v.camera.target as [number, number, number])!, placeInFilmFrame(held, v.aspect, held.target as [number, number, number])!];
      expect(aim[1]!.x + (v.camera.target[0] - held.target[0]) / (2 * aim[1]!.away * aim[1]!.half * v.aspect), v.name).toBeCloseTo(aim[0]!.x, 12);
      for (const y of [0, v.height / 2, v.height]) {
        const a = placeInFilmFrame(v.camera, v.aspect, [0, y, 0])!;
        const b = placeInFilmFrame(held, v.aspect, [0, y, 0])!;
        across = Math.max(across, Math.abs(b.x - a.x) * v.width);
        down = Math.max(down, Math.abs(b.y - a.y) * (v.width / v.aspect));
        // As far off as it was: the tree is the size it was.
        expect(b.away, v.name).toBeCloseTo(a.away, 12);
      }
    }
    expect(moved).toBe(172);
    // The most across is 0.74 px (MEASURED).
    expect(across).toBeCloseTo(0.74, 2);
    expect(across).toBeLessThan(1);
    expect(down).toBeLessThan(1e-9);
  });

  it('is the scene\'s own lens on the page: every window\'s frame stands inside by itself now, and the scene draws from the frame\'s own place', () => {
    const plan = roomPlan('living');
    const design = firstView(cat, config.defaults, config.seed);
    const tree = treeOf(design.species, design.heightFt, config.seed);
    // The frame beside a panel is made for what the tree carries (its topper, its base and gifts).
    const whole = photoWholeOf(tree, { topper: design.topper, topperSize: design.topperSize }, { base: design.base, gifts: design.gifts }, config.seed);
    const b = createBlockout(config, design);
    for (const [width, height] of [[3840, 1080], [1920, 1080], [844, 390], [390, 844]] as const) {
      b.setWindow({ width, height });
      b.setTime(0);
      const framed = frameTree(width, height, tree.height, undefined, whole).camera;
      // At the share of 0.7 the three landscape frames stood behind the wall's line and were stepped to 0.05 m.
      expect(inPlan(plan, framed.position)[0], `${width}`).toBeGreaterThan(0.25);
      expect(stepInsideLeftWall(plan, framed, width / height)).toBe(framed);
      expect(b.camera.position.toArray()).toEqual(framed.position);
      expect(b.lens().shift).toEqual(framed.shift);
    }
    b.dispose();
  });

  it('is the one lens the place and the pick of a hang point read: the lens that draws the picture, as the wall\'s rule hands it back', () => {
    const plan = roomPlan('living');
    const design = firstView(cat, config.defaults, config.seed);
    const tree = treeOf(design.species, design.heightFt, config.seed);
    const hung = design.ornaments.map((o) => ({ at: o.at, family: familyOf(o.design, cat), size: o.size }));
    for (const win of [{ width: 1920, height: 1080 }, { width: 1440, height: 900 }]) {
      const scene = createBlockout(config, design);
      scene.setWindow(win);
      scene.setTime(0);
      const frame = frameTree(win.width, win.height, tree.height, undefined, photoWholeOf(tree, { topper: design.topper, topperSize: design.topperSize }, { base: design.base, gifts: design.gifts }, config.seed)).camera;
      // The scene hands its frame to the wall's rule, which leaves it where it is: no frame of the page stands near
      // the wall since the hero's share was raised (the step itself is tried in the tests above and below).
      const stepped = stepInsideLeftWall(plan, frame, win.width / win.height);
      expect(stepped).toBe(frame);
      // The lens that draws.
      expect(scene.camera.position.toArray()).toEqual(stepped.position);
      expect(scene.lens().shift).toEqual(stepped.shift);
      // The lens that places and picks: every ornament seen stands where the drawn lens puts it, and a touch there picks it.
      const drawn: Sight = { tree, ornaments: hung, turn: 0, camera: stepped, window: win };
      const framed: Sight = { ...drawn, camera: frame };
      let seen = 0;
      let moved = 0;
      for (const o of hung) {
        const p = scene.place!(o.at);
        expect(p, `${win.width} hang ${o.at}`).toEqual(placeOf(drawn, o.at));
        if (!p) continue;
        seen += 1;
        expect(scene.pick!(p.x, p.y), `${win.width} hang ${o.at}`).toBe(pickAt(drawn, p.x, p.y, 22));
        const was = placeOf(framed, o.at);
        if (was) moved = Math.max(moved, Math.abs(was.x - p.x));
        if (was) expect(was.y).toBeCloseTo(p.y, 9);
      }
      expect(seen, `${win.width}`).toBeGreaterThan(3);
      // The frame's own camera now: nothing stands anywhere else than it puts it.
      expect(moved, `${win.width}`).toBe(0);
      scene.dispose();
    }
  });

  it('takes the film\'s rule for a lens that looks along the wall, where a step to its right would gain nothing', () => {
    const plan = roomPlan('living');
    const { cos, sin } = roomTurn(plan);
    // A lens outside the wall's line that looks along the wall's normal into the room.
    const at = [-3 * cos, 1, 3 * sin + 4] as [number, number, number];
    const f = { position: at, target: [at[0] + cos, 1, at[2] - sin] as [number, number, number], fov: 30, shift: [0, 0] as [number, number] };
    expect(inPlan(plan, f.position)[0]).toBeLessThan(LENS_INSIDE_LEFT_WALL);
    const held = stepInsideLeftWall(plan, f, 16 / 9);
    expect(held).toEqual(insideLeftWall(plan, f));
    expect(inPlan(plan, held.position)[0]).toBeCloseTo(LENS_INSIDE_LEFT_WALL, 12);
    expect(held.shift).toEqual([0, 0]);
  });
});
