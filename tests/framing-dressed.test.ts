// The hero's size and what the tree carries (the lead's ruling of 10:46 AM MT, Dec 14; src/scenes/framing.ts):
// beside a panel the tree's named height takes HERO_TREE_SHARE of the frame where its topper and the floor its
// dressing covers both fit, and the room over the tip is that of the topper that is on. Held here for every topper,
// size, base and count of gifts of the catalogue, on both heights, with the stand-ins and with the real units on.
// Nothing is drawn.
import { afterEach, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { setLook, type LookPart } from '../src/core/lookSettings';
import { createBlockout, heroFrame } from '../src/scenes/blockout';
import { FLOOR_RADIUS, FRAME_MARGIN, FREE_GLIDE_SECONDS, HERO_ASPECT, HERO_RAISE_MOST, HERO_TOP_MARGIN, HERO_TREE_SHARE, STAND_TREE_SHARE, TOPPER_ROOM, frameTree, heroShare, placeInFrame, type FramedCamera, type PhotoWhole } from '../src/scenes/framing';
import { firstView } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { photoWholeOf } from '../src/scenes/whole';
import { setTrimLook } from '../src/world/trim/trimSettings';
import { freeArea } from '../src/ui/layout';

const config = raw as unknown as Config;
const cat = config.catalogue;
const first = firstView(cat, config.defaults, config.seed);
/** The words of the look every sitting of the film builder asks: all,boughs,size,whorl,lowseat,tuft. */
const REAL: readonly LookPart[] = ['fraser', 'room', 'lights', 'boughs', 'size', 'whorl', 'lowseat', 'tuft'];
const look = (on: boolean): void => {
  for (const part of REAL) setLook(part, on);
  setTrimLook(on ? true : null);
};
afterEach(() => look(false));

/** The windows with the panel at the left: the kit's desktop, laptop and landscape tablet, a wide one and a low one. */
const PANEL: readonly (readonly [number, number])[] = [[1920, 1080], [1440, 900], [1194, 834], [3440, 1440], [844, 390]];
const GIFTS = [cat.gifts.min, cat.gifts.default, cat.gifts.max];

interface Dressed { name: string; height: number; reach: number; whole: PhotoWhole }
/** Every dressing of the catalogue on a tree: each topper at each size, over each base with no, four and eight gifts. */
function dressings(heightFt: number): Dressed[] {
  const tree = treeOf(first.species, heightFt, config.seed);
  const out: Dressed[] = [];
  for (const topper of cat.toppers) {
    for (const topperSize of cat.topperSizes) {
      for (const base of cat.bases) {
        for (const gifts of GIFTS) {
          out.push({ name: `${heightFt} ft, ${topper} ${topperSize}, ${base}, ${gifts} gifts`, height: tree.height, reach: tree.reach, whole: photoWholeOf(tree, { topper, topperSize }, { base, gifts }, config.seed) });
        }
      }
    }
  }
  return out;
}

describe('the hero frame and what the tree carries', () => {
  it('cuts no topper and no gift in any window beside a panel, with the stand-ins and with the real units on', () => {
    expect(HERO_TREE_SHARE).toBe(0.755);
    expect(HERO_TOP_MARGIN).toBe(0.03);
    for (const real of [false, true]) {
      look(real);
      for (const heightFt of cat.heightsFt) {
        const all = dressings(heightFt);
        expect(all.length).toBe(8 * 3 * 6 * 3);
        let least = Infinity;
        let most = 0;
        for (const d of all) {
          const share = heroShare(d.height, d.whole);
          least = Math.min(least, share);
          most = Math.max(most, share);
          for (const [width, height] of PANEL) {
            const what = `${real ? 'real' : 'stand-in'}, ${d.name}, ${width} by ${height}`;
            const aspect = width / height;
            const free = freeArea(width, height);
            const c = frameTree(width, height, d.height, undefined, d.whole).camera;
            const at = (p: [number, number, number]) => placeInFrame(c, aspect, p);
            // The top of the topper that is on keeps its margin under the top edge.
            expect(at([0, d.height + d.whole.above, 0]).y, what).toBeGreaterThanOrEqual(HERO_TOP_MARGIN - 1e-9);
            // The cloth and the farthest gift, at their nearest to the lens, keep theirs over the bottom edge.
            expect(at([0, 0, Math.max(FLOOR_RADIUS, d.whole.floor)]).y, what).toBeLessThanOrEqual(1 - FRAME_MARGIN + 1e-9);
            // The picture is never raised by more than the approved pictures show.
            expect(-c.shift[1], what).toBeLessThanOrEqual(HERO_RAISE_MOST + 1e-9);
            // No part of the tree's outline stands under the panel or past the right edge.
            expect(at([-d.reach, 0, 0]).x, what).toBeGreaterThanOrEqual(free.left - 1e-9);
            expect(at([d.reach, 0, 0]).x, what).toBeLessThanOrEqual(1 + 1e-9);
            // Level and square: the camera looks straight at the back wall from the one eye.
            expect(c.position[1]).toBe(c.target[1]);
            expect(c.position[0]).toBe(c.target[0]);
          }
          // The hero wide of the cut, by the same rule.
          const hero = heroFrame(d.height, d.whole);
          const at = (p: [number, number, number]) => placeInFrame(hero, HERO_ASPECT, p);
          expect(at([0, d.height + d.whole.above, 0]).y, d.name).toBeGreaterThanOrEqual(HERO_TOP_MARGIN - 1e-9);
          expect(at([0, 0, Math.max(FLOOR_RADIUS, d.whole.floor)]).y, d.name).toBeLessThanOrEqual(1 - FRAME_MARGIN + 1e-9);
          expect(at([0, 0, 0]).y - at([0, d.height, 0]).y, d.name).toBeCloseTo(share, 9);
        }
        // The kit's band for the hero wide (kit/02-SUBJECT.md, Framing checks): 62 to 78 per cent of the height.
        expect(least, `${real} ${heightFt}`).toBeGreaterThanOrEqual(0.62);
        expect(most, `${real} ${heightFt}`).toBeLessThanOrEqual(0.78);
        expect(most, `${real} ${heightFt}`).toBeLessThanOrEqual(HERO_TREE_SHARE);
        // The taller tree reaches the hero's share under most toppers; the shorter stands a little smaller, its floor
        // being what stops it from the one eye. MEASURED: 7.5 ft 0.7526 to 0.755 with the stand-ins (414 dressings of
        // 432 at 0.755) and 0.7236 to 0.755 with the real units (348 of 432), whose gifts reach to 1.37 m from the
        // trunk; 6 ft 0.6992 to 0.7433 and 0.6706 to 0.7433. The least is the Large Glass Spire each time.
        if (heightFt === 7.5) expect(most).toBe(HERO_TREE_SHARE);
        expect(least).toBeGreaterThan(real ? 0.67 : 0.699);
      }
    }
  });

  it('shows the first view larger than the stand of a sheet and of photo mode, its topper under the margin and its gifts over theirs', () => {
    for (const real of [false, true]) {
      look(real);
      const tree = treeOf(first.species, first.heightFt, config.seed);
      const whole = photoWholeOf(tree, { topper: first.topper, topperSize: first.topperSize }, { base: first.base, gifts: first.gifts }, config.seed);
      const c = frameTree(1920, 1080, tree.height, undefined, whole).camera;
      const at = (p: [number, number, number]) => placeInFrame(c, 1920 / 1080, p);
      const share = heroShare(tree.height, whole);
      expect(at([0, 0, 0]).y - at([0, tree.height, 0]).y).toBeCloseTo(share, 9);
      const top = at([0, tree.height + whole.above, 0]).y;
      const floor = at([0, 0, Math.max(FLOOR_RADIUS, whole.floor)]).y;
      if (!real) {
        // The stand-ins (the star 0.15 m over the tip, the gifts 0.87 m out): the hero's share, and nothing would be
        // cut at it, so the picture stays where the level lens puts it.
        expect(share).toBe(HERO_TREE_SHARE);
        expect(c.shift[1]).toBeCloseTo(0, 12);
        expect(top).toBeCloseTo(0.0356, 3);
        expect(floor).toBeLessThan(1 - FRAME_MARGIN);
      } else {
        // The real units (the star 0.22 m over the tip, the gifts 1.31 m out): the two ends take the whole height
        // between the margins, so the tree stands a hair smaller and the picture is lowered by 0.016 of the height.
        // MEASURED: 0.7529 and 0.0162. Held loosely here: the gifts and the star are other units' to resize.
        expect(share).toBeGreaterThan(0.74);
        expect(share).toBeLessThan(HERO_TREE_SHARE);
        expect(c.shift[1]).toBeGreaterThan(0);
        expect(c.shift[1]).toBeLessThan(0.03);
        expect(top).toBeCloseTo(HERO_TOP_MARGIN, 9);
        expect(floor).toBeCloseTo(1 - FRAME_MARGIN, 9);
      }
      // The camera stands nearer than the stand a sheet and photo mode keep, by the two shares.
      const sheet = frameTree(390, 844, tree.height).camera;
      expect(c.position[2] / sheet.position[2]).toBeCloseTo(STAND_TREE_SHARE / share, 9);
    }
  });

  it('leaves a sheet\'s frame as it was: it keeps the tallest topper\'s room whatever is on the tree', () => {
    const tree = treeOf(first.species, first.heightFt, config.seed);
    for (const [width, height] of [[390, 844], [834, 1194]] as const) {
      const bare = frameTree(width, height, tree.height).camera;
      for (const whole of [{ above: 0, floor: 0.4 }, { above: TOPPER_ROOM, floor: 1.4 }]) expect(frameTree(width, height, tree.height, undefined, whole).camera).toEqual(bare);
    }
  });

  it('glides the scene\'s frame when a played design changes the topper; a design that is set, and reduced motion, switch at once', () => {
    const win = { width: 1920, height: 1080 };
    const tree = treeOf(first.species, first.heightFt, config.seed);
    const wholeOf = (topper: string, topperSize: string): PhotoWhole => photoWholeOf(tree, { topper, topperSize }, { base: first.base, gifts: first.gifts }, config.seed);
    const tall = { ...first, topper: 'Glass Spire', topperSize: 'Large' };
    const from = frameTree(win.width, win.height, tree.height, undefined, wholeOf(first.topper, first.topperSize)).camera;
    const to = frameTree(win.width, win.height, tree.height, undefined, wholeOf(tall.topper, tall.topperSize)).camera;
    // The tallest topper asks for the picture to be lowered and the camera to stand a little farther back.
    const travel = to.shift[1] - from.shift[1];
    expect(travel).toBeGreaterThan(0.03);
    expect(to.position[2]).toBeGreaterThan(from.position[2]);
    const shiftOf = (sc: ReturnType<typeof createBlockout>): number => (sc.lens().shift ?? [0, 0])[1];
    const same = (sc: ReturnType<typeof createBlockout>, c: FramedCamera): void => {
      expect(shiftOf(sc)).toBeCloseTo(c.shift[1], 9);
      expect(sc.camera.position.z).toBeCloseTo(c.position[2], 9);
      expect(sc.camera.position.x).toBeCloseTo(c.position[0], 9);
    };
    // Played, as the page's own edits are: frame by frame at 60 a second the picture only ever goes down, by small
    // steps, from the old frame to the new one.
    const scene = createBlockout(config, first);
    scene.setWindow(win);
    scene.setTime(1);
    same(scene, from);
    scene.play!(tall, 'edit', 1);
    scene.setTime(1);
    same(scene, from);
    let last = shiftOf(scene);
    let began = -1;
    let ended = -1;
    for (let i = 1; i <= 600 && ended < 0; i += 1) {
      scene.setTime(1 + i / 60);
      const now = shiftOf(scene);
      expect(now, `frame ${i}`).toBeGreaterThanOrEqual(last - 1e-12);
      expect(now - last, `frame ${i}`).toBeLessThan(travel * 0.12);
      if (began < 0 && now > from.shift[1] + 1e-12) began = i;
      if (Math.abs(now - to.shift[1]) < 1e-9) ended = i;
      last = now;
    }
    expect(began).toBeGreaterThan(0);
    // From its first step the glide takes its own time and no more.
    expect(ended - began).toBeLessThanOrEqual(Math.round(FREE_GLIDE_SECONDS * 60));
    same(scene, to);
    scene.dispose();
    // Set, as a still, a frame of the film and a link do: the new frame at once, at the same moment of the clock.
    const still = createBlockout(config, first);
    still.setWindow(win);
    still.setTime(0);
    same(still, from);
    still.setDesign!(tall);
    still.setTime(0);
    same(still, to);
    still.setDesign!(first);
    still.setTime(0);
    same(still, from);
    still.dispose();
    // Reduced motion: a played design switches at once too.
    const calm = createBlockout(config, first);
    calm.setWindow(win);
    calm.setReduced!(true);
    calm.setTime(1);
    same(calm, from);
    calm.play!(tall, 'edit', 1);
    for (let i = 0; i <= 600; i += 1) {
      calm.setTime(1 + i / 60);
      const now = shiftOf(calm);
      // Either frame, never one between.
      expect(Math.min(Math.abs(now - from.shift[1]), Math.abs(now - to.shift[1])), `frame ${i}`).toBeLessThan(1e-9);
    }
    same(calm, to);
    calm.dispose();
  });
});
