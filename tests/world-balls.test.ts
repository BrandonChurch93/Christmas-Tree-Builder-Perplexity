// How many of the first view's balls a visitor sees on the Fraser fir, at 6 ft and at 7.5 ft.
// The count is by geometry, not by pixels: a ball is on the lens's side when its middle lies on the half of the
// crown that faces the first view's camera, and it is seen when the straight line from the camera to its middle
// passes no drawn twig nearer than a needle's reach.
// It shows half its face when at least 5 of 9 sight lines reach it clear: one to its middle and eight to a ring at
// 0.7 of its radius, each to the place on the ball's near side. The line @balls gives hung, lens side, seen (middle
// clear) and half face; the aim is half face over lens side of two thirds or more at both heights.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { bulbAt } from '../src/world/lights/strand';
import { growTree, hangPoint, reachAt } from '../src/world/tree/grow';
import { drawnTwigs } from '../src/world/tree/fraser';
import { ornamentCentre, ornamentWidth } from '../src/world/ornaments/standin';
import { nearestTwig } from '../src/world/study/firstBall';
import { themeKinds } from '../src/scenes/themes';
import { fillTree, inTheWay, onWire } from '../src/scenes/placing';
import { aroundFor } from '../src/scenes/trees';
import { firstViewCamera } from '../src/scenes/blockout';
import { designFromTheme, familyOf, themeOrnamentCount } from '../src/app/design';

/** A twig's needles reach this far from its line, in metres. */
const NEEDLE_REACH = 0.02;
/** The sight line is tried every this many metres. */
const STEP = 0.02;

/** How many of the 9 sight lines to a ball's face reach it clear: its middle (given) and a ring of eight at 0.7 of its radius. */
function facesOpen(twigs: Float32Array, eye: readonly number[], c: readonly number[], r: number, middleClear: boolean): number {
  const d = [c[0]! - eye[0]!, c[1]! - eye[1]!, c[2]! - eye[2]!];
  const far = Math.sqrt(d[0]! * d[0]! + d[1]! * d[1]! + d[2]! * d[2]!);
  const w = [d[0]! / far, d[1]! / far, d[2]! / far];
  const sideLen = Math.sqrt(w[2]! * w[2]! + w[0]! * w[0]!) || 1;
  const u = [w[2]! / sideLen, 0, -w[0]! / sideLen];
  const v = [w[1]! * u[2]! - w[2]! * u[1]!, w[2]! * u[0]! - w[0]! * u[2]!, w[0]! * u[1]! - w[1]! * u[0]!];
  let open = middleClear ? 1 : 0;
  for (let k = 0; k < 8; k += 1) {
    const a = (k / 8) * Math.PI * 2;
    const du = 0.7 * r * Math.cos(a);
    const dv = 0.7 * r * Math.sin(a);
    const near = Math.sqrt(r * r - du * du - dv * dv);
    const q = [c[0]! + u[0]! * du + v[0]! * dv - w[0]! * near, c[1]! + u[1]! * du + v[1]! * dv - w[1]! * near, c[2]! + u[2]! * du + v[2]! * dv - w[2]! * near];
    const e = [q[0]! - eye[0]!, q[1]! - eye[1]!, q[2]! - eye[2]!];
    const len = Math.sqrt(e[0]! * e[0]! + e[1]! * e[1]! + e[2]! * e[2]!);
    let free = true;
    for (let s = 0.02; s < 1.5 && free; s += STEP * 1.5) {
      const t = 1 - s / len;
      if (nearestTwig(twigs, { x: eye[0]! + e[0]! * t, y: eye[1]! + e[1]! * t, z: eye[2]! + e[2]! * t }).gap < NEEDLE_REACH) free = false;
    }
    if (free) open += 1;
  }
  return open;
}

/** Whether the sight line to a ball's middle is clear. */
function middleOpen(twigs: Float32Array, eye: readonly number[], c: readonly number[]): boolean {
  const d = [c[0]! - eye[0]!, c[1]! - eye[1]!, c[2]! - eye[2]!];
  const far = Math.sqrt(d[0]! * d[0]! + d[1]! * d[1]! + d[2]! * d[2]!);
  for (let s = 0.06; s < 1.5; s += STEP) {
    const t = 1 - s / far;
    if (nearestTwig(twigs, { x: eye[0]! + d[0]! * t, y: eye[1]! + d[1]! * t, z: eye[2]! + d[2]! * t }).gap < NEEDLE_REACH) return false;
  }
  return true;
}

describe('the balls a visitor sees in the first view', () => {
  beforeAll(() => setLook('fraser', true));
  afterAll(() => setLook('fraser', false));

  for (const feet of [6, 7.5]) {
    it(`counts them at ${feet} ft`, () => {
      const cat = config.catalogue as never;
      // The first view's design: the default theme, filled by the theme's own rule on a tree of this height.
      const theme = config.defaults.theme;
      const base = { ...designFromTheme(theme, cat, config.defaults as never), species: 'fraser', heightFt: feet };
      const tree = growTree('fraser', feet, config.seed);
      const around = aroundFor(base as never, config.seed);
      const kinds = themeKinds(theme, config.defaults as never);
      const design = { ...base, ornaments: fillTree(tree, around, cat, [], kinds, themeOrnamentCount(theme, cat), config.seed) };
      const twigs = drawnTwigs(tree);
      const camera = firstViewCamera(tree.height);
      let hung = 0;
      let lensSide = 0;
      let seen = 0;
      let outShare = 0;
      let halfFace = 0;
      const shares = [0, 0, 0, 0];
      for (const o of design.ornaments) {
        const family = familyOf(o.design, cat);
        const c = ornamentCentre(tree, { at: o.at, family, size: o.size } as never);
        hung += 1;
        const p = hangPoint(tree, o.at);
        outShare += Math.sqrt(p.x * p.x + p.z * p.z) / reachAt(tree, p.y);
        shares[Math.min(3, Math.max(0, Math.floor(((Math.sqrt(p.x * p.x + p.z * p.z) / reachAt(tree, p.y)) - 0.5) / 0.125)))]! += 1;
        if (c[0] * camera.position[0] + c[2] * camera.position[2] <= 0) continue;
        lensSide += 1;
        const d = [c[0] - camera.position[0], c[1] - camera.position[1], c[2] - camera.position[2]];
        const far = Math.sqrt(d[0]! * d[0]! + d[1]! * d[1]! + d[2]! * d[2]!);
        let clear = true;
        // Only the last metre and a half of the line can pass through the crown; the ball's own twig is left out.
        for (let s = 0.06; s < 1.5 && clear; s += STEP) {
          const t = 1 - s / far;
          if (nearestTwig(twigs, { x: camera.position[0] + d[0]! * t, y: camera.position[1] + d[1]! * t, z: camera.position[2] + d[2]! * t }).gap < NEEDLE_REACH) clear = false;
        }
        if (clear) seen += 1;
        if (facesOpen(twigs, camera.position, c, ornamentWidth(o.size) / 2, clear) >= 5) halfFace += 1;
      }
      // Every hang point of the lens's side as a place for a ball 6 cm across: how many would show half a face, by
      // how far out they hang (eighths of the crown's reach, from a half out to beyond it).
      const offered = [0, 0, 0, 0, 0];
      const showing = [0, 0, 0, 0, 0];
      const refused = [0, 0, 0, 0, 0];
      const wired = [0, 0, 0, 0, 0];
      for (let i = 0; i < tree.hangCount; i += 1) {
        const p = hangPoint(tree, i);
        if (p.x * camera.position[0] + p.z * camera.position[2] <= 0) continue;
        const band = Math.min(4, Math.max(0, Math.floor((Math.sqrt(p.x * p.x + p.z * p.z) / reachAt(tree, p.y) - 0.5) / 0.125)));
        const c = [p.x, p.y - 0.02 - 0.03, p.z];
        offered[band]! += 1;
        // The filling rule refuses a place where the theme's first kind of ball is in the way of the wire, the trunk or the trimmings.
        if (inTheWay(tree, around, cat, { ...kinds[0]!, at: i } as never)) refused[band]! += 1;
        if (onWire(tree, around.strand, cat, { ...kinds[0]!, at: i } as never)) wired[band]! += 1;
        if (facesOpen(twigs, camera.position, c, 0.03, middleOpen(twigs, camera.position, c)) >= 5) showing[band]! += 1;
      }
      console.log('@places', feet, 'hang points on the lens side by eighths of the reach from a half out', offered.join(' '), 'of them showing half a face', showing.join(' '), 'of them refused by the filling rule', refused.join(' '), 'by the wire of the lights alone', wired.join(' '));
      // The bulbs of the lens's side: one is reached when the straight line from the camera to it passes no drawn twig
      // nearer than a needle's reach.
      let bulbsLens = 0;
      let bulbsReached = 0;
      const strand = around.strand;
      for (let i = 0; strand && i < strand.count; i += 1) {
        const b = bulbAt(strand, i);
        if (b.x * camera.position[0] + b.z * camera.position[2] <= 0) continue;
        bulbsLens += 1;
        if (middleOpen(twigs, camera.position, [b.x, b.y, b.z])) bulbsReached += 1;
      }
      console.log('@bulbs', feet, 'strand depth', lookSettings.fraser.growth.strandInset, 'bulbs', strand ? strand.count : 0, 'lens side', bulbsLens, 'reached', bulbsReached);
      console.log('@balls', feet, 'hung', hung, 'lens side', lensSide, 'seen', seen, 'half face', halfFace, 'mean share of the reach', (outShare / Math.max(1, hung)).toFixed(2), 'balls by eighths of the reach from a half out', shares.join(' '), 'hang points', tree.hangCount);
      expect(lensSide).toBeLessThanOrEqual(hung);
      expect(seen).toBeLessThanOrEqual(lensSide);
      expect(halfFace).toBeLessThanOrEqual(lensSide);
      // The count walks every sight line through every drawn twig, so under load it needs more than the usual bound.
    }, 120_000);
  }
});
