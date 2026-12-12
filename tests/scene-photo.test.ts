import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/core/config';
import type { Design } from '../src/app/design';
import {
  EYE_ABOVE_MIDDLE, FLOOR_RADIUS, FRAME_MARGIN, HERO_EYE, HERO_TREE_SHARE, HERO_TRUNK_AT, PHOTO_TREE_SHARE, PHOTO_WHOLE_ROOM, TOPPER_ROOM,
  framePhoto, photoGuide, placeInFrame, type PhotoRect, type PhotoWhole,
} from '../src/scenes/framing';
import { createBlockout, viewCamera } from '../src/scenes/blockout';
import { firstView, themeDesign } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { photoWholeOf } from '../src/scenes/whole';
import { pickLayout } from '../src/ui/layout';
import { STAND, baseEdge, baseProfile, packGifts, topperBox } from '../src/world/trim/standin';

const config = loadConfig();
const shapeOf = (f: { width: number; height: number }): number => f.width / f.height;
const H = 2.286;
/** A window where the view stands above a sheet: the layout's own call says so. */
const upright = (win: { width: number; height: number }): boolean => pickLayout(win.width, win.height).layout === 'sheet';
const windows = [{ width: 1920, height: 1080 }, { width: 390, height: 844 }, { width: 834, height: 1194 }, { width: 1440, height: 900 }];

/** Where a point of the world stands in the rectangle, as shares of its width and height. */
function inRect(win: { width: number; height: number }, rect: PhotoRect, cam: ReturnType<typeof framePhoto>, p: [number, number, number]): { x: number; y: number } {
  const w = placeInFrame(cam, win.width / win.height, p);
  return { x: (w.x * win.width - rect.x) / rect.width, y: (w.y * win.height - rect.y) / rect.height };
}

describe('photo mode framing', () => {
  it('gives the largest rectangle of the frame shape inside the safe area, centred', () => {
    const win = { width: 1920, height: 1080 };
    expect(photoGuide(win, shapeOf(config.formats.hd))).toEqual({ x: 0, y: 0, width: 1920, height: 1080 });
    expect(photoGuide(win, shapeOf(config.formats.square))).toEqual({ x: 420, y: 0, width: 1080, height: 1080 });
    const tall = photoGuide(win, shapeOf(config.formats.tall));
    expect(tall.height).toBe(1080);
    expect(tall.width).toBeCloseTo(607.5, 6);
    expect(tall.x + tall.width / 2).toBeCloseTo(960, 6);
    const phone = photoGuide({ width: 390, height: 844 }, shapeOf(config.formats.hd), { top: 47, right: 0, bottom: 34, left: 0 });
    expect(phone.width).toBe(390);
    expect(phone.height).toBeCloseTo(390 / (16 / 9), 6);
    expect(phone.y + phone.height / 2).toBeCloseTo(47 + (844 - 47 - 34) / 2, 6);
  });

  it('frames a wide rectangle with the tree as large as the approved pictures draw it: at its share of the height, the trunk at its share of the width', () => {
    // Row 25 of kit/REQUESTS.md: larger than the hero's share, read off references/approved/UI-D12.jpg.
    expect(PHOTO_TREE_SHARE).toBeGreaterThan(HERO_TREE_SHARE);
    expect(PHOTO_TREE_SHARE).toBeCloseTo((1700 - 265) / (1910 - 177), 2);
    // A tree that carries little stands at the share itself.
    const little: PhotoWhole = { above: 0, floor: STAND.radius };
    for (const height of [1.829, H]) {
      for (const win of windows) {
        const rect = photoGuide(win, shapeOf(config.formats.hd));
        const cam = framePhoto(win, rect, height, little);
        const foot = inRect(win, rect, cam, [0, 0, 0]);
        const tip = inRect(win, rect, cam, [0, height, 0]);
        expect(foot.y - tip.y).toBeCloseTo(PHOTO_TREE_SHARE, 6);
        expect(foot.x).toBeCloseTo(HERO_TRUNK_AT, 6);
        expect(tip.x).toBeCloseTo(HERO_TRUNK_AT, 6);
        expect(tip.y).toBeGreaterThan(FRAME_MARGIN);
        expect(inRect(win, rect, cam, [0, 0, little.floor]).y).toBeLessThan(1 - FRAME_MARGIN);
        // The camera stands where the hero's stands: only its lens is longer.
        expect(cam.position[2]).toBeCloseTo(framePhoto(win, photoGuide(win, shapeOf(config.formats.square)), height).position[2], 9);
        // One eye a window: above a sheet the view's own, 0.107 m over the tree's middle; in landscape the one eye.
        expect(cam.target[1]).toBeCloseTo(upright(win) ? height / 2 + EYE_ABOVE_MIDDLE : HERO_EYE, 9);
      }
    }
  });

  it('holds every design of the catalogue whole in a wide rectangle, from the top of its topper to its last gift, and as large as that allows', () => {
    const cat = config.catalogue;
    let smallest = 1;
    for (const theme of cat.themes) {
      const d = themeDesign(theme.id, cat, config.defaults, config.seed);
      for (const heightFt of cat.heightsFt) {
        const tree = treeOf(d.species, heightFt, config.seed);
        const whole = photoWholeOf(tree, d, d, config.seed);
        for (const win of windows) {
          const rect = photoGuide(win, shapeOf(config.formats.hd));
          const cam = framePhoto(win, rect, tree.height, whole);
          const foot = inRect(win, rect, cam, [0, 0, 0]);
          const tip = inRect(win, rect, cam, [0, tree.height, 0]);
          const top = inRect(win, rect, cam, [0, tree.height + whole.above, 0]);
          const front = inRect(win, rect, cam, [0, 0, whole.floor]);
          const share = foot.y - tip.y;
          smallest = Math.min(smallest, share);
          expect(share, theme.id).toBeLessThanOrEqual(PHOTO_TREE_SHARE + 1e-9);
          expect(foot.x).toBeCloseTo(HERO_TRUNK_AT, 6);
          // Nothing is cut: the margin is kept above the topper and below the gifts, and both are equal.
          expect(top.y, theme.id).toBeGreaterThanOrEqual(FRAME_MARGIN - 1e-9);
          expect(front.y, theme.id).toBeLessThanOrEqual(1 - FRAME_MARGIN + 1e-9);
          expect(top.y).toBeCloseTo(1 - front.y, 6);
          // As large as that allows: the tree is at its share, or the margin is all that is left over.
          if (share < PHOTO_TREE_SHARE - 1e-6) expect(top.y, theme.id).toBeCloseTo(FRAME_MARGIN, 6);
          // The floor the tree stands on is inside the sides.
          expect(inRect(win, rect, cam, [-whole.floor, 0, 0]).x).toBeGreaterThan(0);
          expect(inRect(win, rect, cam, [whole.floor, 0, 0]).x).toBeLessThan(1);
        }
      }
    }
    // Every theme stands larger than in the hero's frame, on either height of tree.
    expect(smallest).toBeGreaterThan(0.75);
    // The tallest topper and the most gifts the catalogue has are whole too, on the short tree, where they weigh most.
    const tree = treeOf(config.defaults.species, Math.min(...cat.heightsFt), config.seed);
    const win = { width: 1920, height: 1080 };
    const rect = photoGuide(win, shapeOf(config.formats.hd));
    for (const topper of cat.toppers) {
      for (const topperSize of cat.topperSizes) {
        for (const base of cat.bases) {
          const whole = photoWholeOf(tree, { topper, topperSize }, { base, gifts: cat.gifts.max }, config.seed);
          const cam = framePhoto(win, rect, tree.height, whole);
          expect(inRect(win, rect, cam, [0, tree.height + whole.above, 0]).y, `${topper} ${topperSize}`).toBeGreaterThanOrEqual(FRAME_MARGIN - 1e-9);
          expect(inRect(win, rect, cam, [0, 0, whole.floor]).y, base).toBeLessThanOrEqual(1 - FRAME_MARGIN + 1e-9);
        }
      }
    }
    // With nothing said of the tree, room is kept for the most a tree can carry.
    expect(framePhoto(win, rect, tree.height)).toEqual(framePhoto(win, rect, tree.height, PHOTO_WHOLE_ROOM));
    expect(framePhoto(win, rect, tree.height, { above: Number.NaN, floor: -3 })).toEqual(framePhoto(win, rect, tree.height, { above: TOPPER_ROOM, floor: 0 }));
  });

  it('measures what a tree carries: its topper above the leader, its base and gifts along the floor', () => {
    const cat = config.catalogue;
    for (const heightFt of cat.heightsFt) {
      const tree = treeOf(config.defaults.species, heightFt, config.seed);
      expect(photoWholeOf(tree, null, null, config.seed)).toEqual({ above: 0, floor: STAND.radius });
      for (const topper of cat.toppers) {
        for (const topperSize of cat.topperSizes) {
          const whole = photoWholeOf(tree, { topper, topperSize }, null, config.seed);
          expect(whole.above).toBeCloseTo(topperBox(tree, topper, topperSize).top - tree.height, 9);
          expect(whole.above).toBeGreaterThan(0);
          // The room the frames keep for a topper holds the tallest of them.
          expect(whole.above, `${topper} ${topperSize}`).toBeLessThanOrEqual(TOPPER_ROOM);
          expect(whole.floor).toBe(STAND.radius);
        }
      }
      for (const base of cat.bases) {
        const edge = baseEdge(baseProfile(base, tree));
        let last = photoWholeOf(tree, null, { base, gifts: 0 }, config.seed).floor;
        expect(last).toBeCloseTo(Math.max(STAND.radius, edge), 9);
        for (let gifts = 1; gifts <= cat.gifts.max; gifts += 1) {
          const whole = photoWholeOf(tree, null, { base, gifts }, config.seed);
          // A gift more never moves the ones there, so the reach never shrinks; every corner of every gift is inside it.
          expect(whole.floor).toBeGreaterThanOrEqual(last);
          for (const g of packGifts(tree, edge, gifts, config.seed)) {
            for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
              const cx = (sx * g.width) / 2, cz = (sz * g.depth) / 2;
              const x = g.x + cx * Math.cos(g.turn) + cz * Math.sin(g.turn);
              const z = g.z - cx * Math.sin(g.turn) + cz * Math.cos(g.turn);
              expect(Math.sqrt(x * x + z * z)).toBeLessThanOrEqual(whole.floor + 1e-9);
            }
          }
          last = whole.floor;
        }
        // The floor the rooms keep clear holds the widest of them.
        expect(last, base).toBeLessThanOrEqual(FLOOR_RADIUS);
      }
    }
  });

  it('frames the scene in photo mode by the design it shows, and again when the design changes', () => {
    const first = firstView(config.catalogue, config.defaults, config.seed);
    const scene = createBlockout(config, first);
    const win = { width: 1440, height: 900 };
    const rect = photoGuide(win, shapeOf(config.formats.hd));
    const tree = treeOf(first.species, first.heightFt, config.seed);
    scene.setWindow(win);
    scene.setTime(0);
    const hero = scene.camera.fov;
    scene.setPhotoFrame(rect);
    scene.setTime(0);
    const want = framePhoto(win, rect, tree.height, photoWholeOf(tree, first, first, config.seed));
    expect(scene.camera.fov).toBeCloseTo(want.fov, 9);
    expect(scene.camera.position.toArray()).toEqual(want.position);
    // The lens is longer than the hero's from the same place: the tree is larger in the guide.
    expect(scene.camera.fov).toBeLessThan(hero);
    // A taller topper asks for more room above: the lens opens for it once the change has played.
    const tallest = config.catalogue.toppers.map((topper) => ({ topper, top: topperBox(tree, topper, 'Large').top })).sort((p, q) => q.top - p.top)[0]!.topper;
    const next: Design = { ...first, topper: tallest, topperSize: 'Large' };
    scene.play(next, 'edit', 0);
    scene.setTime(60);
    const wider = framePhoto(win, rect, tree.height, photoWholeOf(tree, next, next, config.seed));
    expect(wider.fov).toBeGreaterThan(want.fov);
    expect(scene.camera.fov).toBeCloseTo(wider.fov, 9);
    // Out of photo mode the frame is the hero's again.
    scene.setPhotoFrame(null);
    scene.setTime(60);
    expect(scene.camera.fov).toBeCloseTo(hero, 9);
  });

  it('frames a narrower rectangle with the whole tree in its middle, from the topper to the floor round it', () => {
    for (const win of [{ width: 1920, height: 1080 }, { width: 390, height: 844 }, { width: 1194, height: 834 }]) {
      for (const f of [config.formats.square, config.formats.tall]) {
        const rect = photoGuide(win, shapeOf(f));
        const cam = framePhoto(win, rect, H);
        const back = cam.position[2];
        const top = inRect(win, rect, cam, [0, H + TOPPER_ROOM, 0]);
        const floor = inRect(win, rect, cam, [0, 0, FLOOR_RADIUS]);
        const left = inRect(win, rect, cam, [-FLOOR_RADIUS, 0, 0]);
        const right = inRect(win, rect, cam, [FLOOR_RADIUS, 0, 0]);
        expect(top.x).toBeCloseTo(0.5, 6);
        expect(top.y).toBeGreaterThanOrEqual(FRAME_MARGIN - 1e-6);
        expect(floor.y).toBeLessThanOrEqual(1 - FRAME_MARGIN + 1e-6);
        // The margins above and below are equal, and one pair of limits is met: top and bottom, or the sides.
        expect(top.y).toBeCloseTo(1 - floor.y, 6);
        expect(left.x).toBeGreaterThan(0);
        expect(right.x).toBeLessThan(1);
        expect(cam.target[1]).toBeCloseTo(upright(win) ? H / 2 + EYE_ABOVE_MIDDLE : HERO_EYE, 9);
        expect(back).toBeGreaterThan(FLOOR_RADIUS);
      }
    }
  });

  it('shows in the guide what a picture of the guide alone shows, and keeps the visitor\'s tilt and closeness', () => {
    // In a landscape window and in an upright one: the picture of the guide alone is drawn in a window that is the
    // guide, and is told the window the visitor stands in, so it is seen from that window's eye.
    for (const win of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) for (const f of [config.formats.hd, config.formats.square, config.formats.tall]) {
      const rect = photoGuide(win, shapeOf(f));
      const inWindow = framePhoto(win, rect, H);
      const alone = framePhoto({ width: f.width, height: f.height }, { x: 0, y: 0, width: f.width, height: f.height, standing: win }, H);
      expect(alone.position).toEqual(inWindow.position);
      expect(alone.target).toEqual(inWindow.target);
      expect(alone.target[1]).toBeCloseTo(upright(win) ? H / 2 + EYE_ABOVE_MIDDLE : HERO_EYE, 9);
      for (const p of [[0, 0, 0], [0.4, 1.2, 0.3], [-0.6, H, -0.2]] as [number, number, number][]) {
        const a = inRect(win, rect, inWindow, p);
        const b = placeInFrame(alone, shapeOf(f), p);
        expect(a.x).toBeCloseTo(b.x, 6);
        expect(a.y).toBeCloseTo(b.y, 6);
      }
      const still = viewCamera(H, { tilt: 0, closer: 0 }, win, rect);
      expect(still).toEqual(inWindow);
      // What the tree carries goes through to the frame, and the guide alone is still the same picture.
      const whole: PhotoWhole = { above: 0.15, floor: 0.87 };
      const dressed = viewCamera(H, { tilt: 0, closer: 0 }, win, rect, whole);
      expect(dressed).toEqual(framePhoto(win, rect, H, whole));
      const dressedAlone = framePhoto({ width: f.width, height: f.height }, { x: 0, y: 0, width: f.width, height: f.height, standing: win }, H, whole);
      const c = inRect(win, rect, dressed, [0.4, 1.2, 0.3]);
      const e = placeInFrame(dressedAlone, shapeOf(f), [0.4, 1.2, 0.3]);
      expect(c.x).toBeCloseTo(e.x, 6);
      expect(c.y).toBeCloseTo(e.y, 6);
      const near = viewCamera(H, { tilt: -10, closer: 0.5 }, win, rect);
      expect(near.fov).toBe(inWindow.fov);
      expect(near.shift).toEqual(inWindow.shift);
      expect(near.position[2]).toBeLessThan(inWindow.position[2]);
    }
    // With no window to stand in, a picture is seen from the eye of its own shape: an upright one from the sheet's.
    const eyeOf = (f: { width: number; height: number }): number => framePhoto(f, { x: 0, y: 0, width: f.width, height: f.height }, H).target[1];
    expect(eyeOf(config.formats.hd)).toBe(HERO_EYE);
    expect(eyeOf(config.formats.tall)).toBeCloseTo(H / 2 + EYE_ABOVE_MIDDLE, 9);
  });
});
