import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import type { FilmFraming } from '../src/film/cameras';
import { heroFrame, inFrame } from '../src/scenes/blockout';
import { LENS_INSIDE_LEFT_WALL, insideLeftWall } from '../src/scenes/filmDriver';
import { frameTree } from '../src/scenes/framing';
import { inPlan, roomPlan, roomTurn } from '../src/world/rooms/plan';

const config = raw as unknown as Config;
const plan = roomPlan('living');
const fov = heroFrame(2.286).fov;
const [W, H] = [config.formats.hd.width, config.formats.hd.height];
// Where a point stands across the picture, as a share of its width, through a real lens set at the framing (it may
// be turned, which the framing rule's own sum does not take); the shift moves the picture by its share.
const across = (f: FilmFraming, point: readonly [number, number, number]): number =>
  inFrame({ position: f.position, target: f.target, fov, aperture: 0, focus: 1 }, W / H, point).x + f.shift[0];
/** A framing slid along the left wall's normal until its lens stands `inside` metres inside the wall's line (under zero, outside it). */
const slidTo = (f: FilmFraming, inside: number): FilmFraming => {
  const by = inside - inPlan(plan, f.position)[0];
  const { cos: c, sin: s } = roomTurn(plan);
  return { position: [f.position[0] + by * c, f.position[1], f.position[2] - by * s], target: [f.target[0] + by * c, f.target[1], f.target[2] - by * s], shift: f.shift };
};
/**
 * The film's two framings of a tree, and with them the panel frame as it stood before the hero's share was raised
 * (the lead's ruling of 10:46 AM MT, Dec 14): that frame of the 7.5 ft tree stood 5 mm outside the left wall's line,
 * and no frame of the film stands near it now. `outside` is today's panel frame slid out to that place, so the
 * step is still tried on a lens that needs it.
 */
const framings = (h: number): Record<'hero' | 'panel' | 'outside', FilmFraming> => {
  const hero = heroFrame(h);
  const c = frameTree(W, H, h).camera;
  const panel: FilmFraming = { position: c.position, target: c.target, shift: c.shift };
  return { hero: { position: hero.position, target: hero.target, shift: hero.shift }, panel, outside: slidTo(panel, -0.005) };
};

describe('the film\'s lens and the left wall', () => {
  it('stands 0.05 m inside the left wall\'s line where the frame would put it nearer or outside, and nowhere else is moved', () => {
    expect(LENS_INSIDE_LEFT_WALL).toBe(0.05);
    const inside: Record<string, [number, number]> = {};
    for (const h of [1.8288, 2.286]) {
      for (const [name, f] of Object.entries(framings(h))) {
        const before = inPlan(plan, f.position)[0];
        const capped = insideLeftWall(plan, f);
        const after = inPlan(plan, capped.position)[0];
        inside[`${name} ${h}`] = [before, after];
        expect(after, `${name} ${h}`).toBeGreaterThanOrEqual(LENS_INSIDE_LEFT_WALL - 1e-12);
        if (before >= LENS_INSIDE_LEFT_WALL) expect(capped).toBe(f);
        else {
          // Along the wall's normal and no other way: the plan's z, the height and the shift are as they were.
          expect(after).toBeCloseTo(LENS_INSIDE_LEFT_WALL, 12);
          expect(inPlan(plan, capped.position)[2]).toBeCloseTo(inPlan(plan, f.position)[2], 12);
          expect(capped.position[1]).toBe(f.position[1]);
          expect(capped.target[1]).toBe(f.target[1]);
          expect(capped.target[2]).toBe(f.target[2]);
          expect(capped.shift).toEqual(f.shift);
        }
      }
    }
    // The lens's distance inside the left wall in the living room, in metres, before and after. At a share of 0.7
    // the panel frame of the 7.5 ft tree at 1920 by 1080 stood outside, by 5 mm. With the hero's share raised the
    // lens stands nearer the tree and so farther from the wall: all four of the film's framings stand well inside
    // and are not moved (measured, with no dressing handed in: the hero 1.076 m and 0.524 m, the panel frame 0.886 m
    // and 0.303 m, the 6 ft tree first). The frame slid out to the old place is stepped to 0.05 m.
    for (const name of ['hero 1.8288', 'panel 1.8288', 'hero 2.286', 'panel 2.286']) {
      expect(inside[name]![0], name).toBeGreaterThan(0.2);
      expect(inside[name]![1], name).toBe(inside[name]![0]);
    }
    expect(inside['panel 2.286']![0]).toBeCloseTo(0.3, 2);
    for (const h of [1.8288, 2.286]) {
      expect(inside[`outside ${h}`]![0]).toBeCloseTo(-0.005, 12);
      expect(inside[`outside ${h}`]![1]).toBeCloseTo(0.05, 12);
    }
  });

  it('keeps the trunk\'s place across the picture within 1 cm, and turns the lens by under half a degree', () => {
    for (const h of [1.8288, 2.286]) {
      for (const [name, f] of Object.entries(framings(h))) {
        const capped = insideLeftWall(plan, f);
        const far = Math.hypot(capped.position[0], capped.position[2]);
        // A share of the frame's width is this many metres at the trunk.
        const metres = 2 * Math.tan((fov * Math.PI) / 360) * (W / H) * far;
        for (const y of [0, h / 2, h]) {
          const moved = Math.abs(across(capped, [0, y, 0]) - across(f, [0, y, 0])) * metres;
          expect(moved, `${name} ${h} at ${y}`).toBeLessThan(0.01);
          // In fact it does not move at all.
          expect(moved, `${name} ${h} at ${y}`).toBeLessThan(1e-6);
        }
        const turn = Math.atan2(capped.target[0] - capped.position[0], capped.position[2] - capped.target[2]) - Math.atan2(f.target[0] - f.position[0], f.position[2] - f.target[2]);
        expect(Math.abs(turn) * (180 / Math.PI), `${name} ${h}`).toBeLessThan(0.5);
      }
    }
  });

  it('would move the trunk by more than 1 cm if the point looked at went with the lens step for step, which is why it turns', () => {
    const f = framings(2.286).outside;
    const short = LENS_INSIDE_LEFT_WALL - inPlan(plan, f.position)[0];
    const slid = slidTo(f, LENS_INSIDE_LEFT_WALL);
    const metres = 2 * Math.tan((fov * Math.PI) / 360) * (W / H) * Math.hypot(slid.position[0], slid.position[2]);
    // 0.055 m along the normal, of which cos 47.5 degrees = 0.676 lies across the picture: 3.7 cm at the lens, and
    // 2.9 cm at the trunk as this sum takes it (it was over 3 cm from the farther lens of the share of 0.7).
    expect(short).toBeCloseTo(0.055, 12);
    expect(Math.abs(across(slid, [0, 0, 0]) - across(f, [0, 0, 0])) * metres).toBeGreaterThan(0.025);
  });
});
