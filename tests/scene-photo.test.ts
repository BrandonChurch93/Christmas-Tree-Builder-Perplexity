import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/core/config';
import {
  EYE_ABOVE_MIDDLE, FLOOR_RADIUS, FRAME_MARGIN, HERO_TREE_SHARE, HERO_TRUNK_AT, TOPPER_ROOM,
  framePhoto, photoGuide, placeInFrame, type PhotoRect,
} from '../src/scenes/framing';
import { viewCamera } from '../src/scenes/blockout';

const config = loadConfig();
const shapeOf = (f: { width: number; height: number }): number => f.width / f.height;
const H = 2.286;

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

  it('frames a wide rectangle as the hero: the tree at its share of the height, the trunk at its share of the width', () => {
    for (const win of [{ width: 1920, height: 1080 }, { width: 390, height: 844 }, { width: 834, height: 1194 }]) {
      const rect = photoGuide(win, shapeOf(config.formats.hd));
      const cam = framePhoto(win, rect, H);
      const foot = inRect(win, rect, cam, [0, 0, 0]);
      const tip = inRect(win, rect, cam, [0, H, 0]);
      expect(foot.y - tip.y).toBeCloseTo(HERO_TREE_SHARE, 6);
      expect(foot.x).toBeCloseTo(HERO_TRUNK_AT, 6);
      expect(tip.x).toBeCloseTo(HERO_TRUNK_AT, 6);
    }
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
        expect(cam.target[1]).toBeCloseTo(H / 2 + EYE_ABOVE_MIDDLE, 9);
        expect(back).toBeGreaterThan(FLOOR_RADIUS);
      }
    }
  });

  it('shows in the guide what a picture of the guide alone shows, and keeps the visitor\'s tilt and closeness', () => {
    const win = { width: 1440, height: 900 };
    for (const f of [config.formats.hd, config.formats.square, config.formats.tall]) {
      const rect = photoGuide(win, shapeOf(f));
      const inWindow = framePhoto(win, rect, H);
      const alone = framePhoto({ width: f.width, height: f.height }, { x: 0, y: 0, width: f.width, height: f.height }, H);
      expect(alone.position).toEqual(inWindow.position);
      expect(alone.target).toEqual(inWindow.target);
      for (const p of [[0, 0, 0], [0.4, 1.2, 0.3], [-0.6, H, -0.2]] as [number, number, number][]) {
        const a = inRect(win, rect, inWindow, p);
        const b = placeInFrame(alone, shapeOf(f), p);
        expect(a.x).toBeCloseTo(b.x, 6);
        expect(a.y).toBeCloseTo(b.y, 6);
      }
      const still = viewCamera(H, { tilt: 0, closer: 0 }, win, rect);
      expect(still).toEqual(inWindow);
      const near = viewCamera(H, { tilt: -10, closer: 0.5 }, win, rect);
      expect(near.fov).toBe(inWindow.fov);
      expect(near.shift).toEqual(inWindow.shift);
      expect(near.position[2]).toBeLessThan(inWindow.position[2]);
    }
  });
});
