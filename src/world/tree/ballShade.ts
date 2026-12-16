// A shade from the balls on the needles behind them (the look word `ballshade`, decisions (755) and (758), point 6):
// how much of its light, and of a room's light, a hung ball hides from a place in the crown, by closed form. No ball is drawn or moved here:
// the balls' places are the dressing's and are only read (src/world/tree/build.ts hands them on).
// The balls stand on a grid, so a shoot asks only the balls near it (decision (758), point 2).
import * as exact from '../../core/exact';
import { lookSettings } from '../../core/lookSettings';

/** A ball as the fir reads it: its middle in the tree's own space and its radius, in metres. A drop is two. */
export type BallSphere = readonly [x: number, y: number, z: number, radius: number];

/** A drop as two spheres: the lower as wide as the glass, at its foot; the upper narrower, under its top. */
export function dropSpheres(centre: readonly [number, number, number], half: number, width: number): [BallSphere, BallSphere] {
  const low = Math.min(half, width / 2);
  const high = low * lookSettings.fraser.ballShade.drop;
  return [
    [centre[0], centre[1] - half + low, centre[2], low],
    [centre[0], centre[1] + half - high, centre[2], high],
  ];
}

/**
 * The share of its light a place keeps beside one ball, from 1 (all) down to 1 - most. The light a crown's place
 * has comes from outward and upward; a ball there hides it by its radius over its distance, to the power `fall`.
 */
export function skyPast(x: number, y: number, z: number, ball: BallSphere): number {
  const B = lookSettings.fraser.ballShade;
  const dx = ball[0] - x;
  const dy = ball[1] - y;
  const dz = ball[2] - z;
  const r = ball[3];
  const d2 = dx * dx + dy * dy + dz * dz;
  const reach = B.reach * r;
  if (!(r > 0) || d2 >= reach * reach) return 1;
  const d = Math.max(r, Math.sqrt(d2));
  // Where the place's light comes from: outward of the trunk's line and upward.
  const out = Math.sqrt(x * x + z * z);
  let ox = out > 1e-9 ? x / out : 0;
  let oy = B.up;
  let oz = out > 1e-9 ? z / out : 0;
  const ol = Math.sqrt(ox * ox + oy * oy + oz * oz) || 1;
  ox /= ol; oy /= ol; oz /= ol;
  const real = Math.sqrt(d2);
  const facing = real > 1e-9 ? 0.5 + (0.5 * (dx * ox + dy * oy + dz * oz)) / real : 1;
  // Whole to two thirds of the reach, then down to nothing at the reach, so no shoot steps as a ball comes near.
  const t = Math.min(1, Math.max(0, (reach - d) / (reach / 3)));
  const fade = t * t * (3 - 2 * t);
  return 1 - B.most * exact.pow(r / d, B.fall) * facing * facing * fade;
}

/** The share of a light a place keeps beside one ball: the light's line against the sphere, soft at the ball's rim. */
export function lightPast(x: number, y: number, z: number, light: readonly [number, number, number], ball: BallSphere): number {
  const B = lookSettings.fraser.ballShade;
  const r = ball[3];
  if (!(r > 0)) return 1;
  const lx = light[0] - x;
  const ly = light[1] - y;
  const lz = light[2] - z;
  const len = Math.sqrt(lx * lx + ly * ly + lz * lz);
  if (!(len > 1e-9)) return 1;
  const cx = ball[0] - x;
  const cy = ball[1] - y;
  const cz = ball[2] - z;
  const along = (cx * lx + cy * ly + cz * lz) / len;
  // A ball behind the place, or past the light, hides nothing.
  if (along <= 0 || along >= len) return 1;
  const gap2 = Math.max(0, cx * cx + cy * cy + cz * cz - along * along);
  const far = B.edge[1] * r;
  if (gap2 >= far * far) return 1;
  // The shade is thrown `throw` radii and no farther: whole to two thirds of that, then down to nothing.
  const end = B.throw * r;
  if (along >= end) return 1;
  const f = Math.min(1, Math.max(0, (end - along) / (end / 3)));
  const t = Math.min(1, Math.max(0, (Math.sqrt(gap2) - B.edge[0] * r) / ((B.edge[1] - B.edge[0]) * r)));
  return 1 - B.most * (1 - t * t * (3 - 2 * t)) * (f * f * (3 - 2 * f));
}

/** The dark of a shoot as its record's last number holds it: the foot's in steps of 1/255 (the whole part), the tip's in the rest. */
export const BALL_DARK_STEPS = 255;
export const BALL_DARK_TIP = 0.999;

/** The dark at a shoot's foot and at its tip, each from 0 (none) to `most`, read back from the record's number. */
export function ballDark(packed: number): [foot: number, tip: number] {
  const whole = Math.floor(packed);
  return [whole / BALL_DARK_STEPS, (packed - whole) / BALL_DARK_TIP];
}

/** The balls on a grid: for each cell, the balls that can reach a shoot whose middle lies in it, in the balls' own order. */
export interface BallGrid {
  readonly min: readonly [number, number, number];
  readonly max: readonly [number, number, number];
  readonly cell: number;
  readonly cells: readonly [number, number, number];
  /** Where each cell's balls begin in `balls`; one more than the cells, so a cell's end is the next one's start. */
  readonly start: Uint32Array;
  readonly balls: Uint16Array;
}

/**
 * The grid of the balls. A ball acts on a shoot only where the shoot's middle is nearer its own middle than
 * `half` (half the longest shoot) and `widest` radii together; the ball is told to every cell its box of that
 * size touches. A cell is half the widest such size, and no more than 48 stand along a side.
 */
export function ballGrid(balls: readonly BallSphere[], half: number, widest: number): BallGrid {
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  let far = 0;
  for (const ball of balls) {
    const act = half + widest * ball[3];
    far = Math.max(far, act);
    for (let k = 0; k < 3; k += 1) {
      min[k] = Math.min(min[k]!, ball[k]! - act);
      max[k] = Math.max(max[k]!, ball[k]! + act);
    }
  }
  let cell = far > 0 ? far / 2 : 1;
  for (let k = 0; k < 3; k += 1) cell = Math.max(cell, (max[k]! - min[k]!) / 48);
  const cells: [number, number, number] = [1, 1, 1];
  for (let k = 0; k < 3; k += 1) cells[k] = Math.max(1, Math.ceil((max[k]! - min[k]!) / cell));
  const at = (v: number, k: number): number => Math.min(cells[k]! - 1, Math.max(0, Math.floor((v - min[k]!) / cell)));
  const start = new Uint32Array(cells[0] * cells[1] * cells[2] + 1);
  const each = (ball: BallSphere, tell: (c: number) => void): void => {
    const act = half + widest * ball[3];
    const x1 = at(ball[0] + act, 0);
    const y1 = at(ball[1] + act, 1);
    const z1 = at(ball[2] + act, 2);
    for (let z = at(ball[2] - act, 2); z <= z1; z += 1)
      for (let y = at(ball[1] - act, 1); y <= y1; y += 1)
        for (let x = at(ball[0] - act, 0); x <= x1; x += 1) tell((z * cells[1] + y) * cells[0] + x);
  };
  for (const ball of balls) each(ball, (c) => { start[c + 1]! += 1; });
  for (let c = 0; c < start.length - 1; c += 1) start[c + 1]! += start[c]!;
  const list = new Uint16Array(start[start.length - 1]!);
  const next = start.slice(0, start.length - 1);
  // The balls are told in their own order, so a cell holds them rising: a shoot asks them as it would ask them all.
  balls.forEach((ball, b) => each(ball, (c) => { list[next[c]!] = b; next[c]! += 1; }));
  return { min, max, cell, cells, start, balls: list };
}

/**
 * The shoots' shade numbers beside the hung balls. `bare`: six numbers a shoot (four lights, the sky at its foot
 * and at its tip), the crown's own. `into`: the shoots' record, 16 numbers a shoot. Its numbers 8 to 11 are set to
 * the crown's own times what the balls leave of each room light; numbers 12 and 13 to the crown's own; and its
 * last number, which on the tree is 0, to the dark the balls lay on ALL the shoot's light (the bulbs' too), at its
 * foot and at its tip (`ballDark` reads them back). Tells how many shoots a ball reached. With no ball the record
 * holds the crown's own numbers, to the byte. `asked`: `grid` (a shoot asks the balls of its own cell, by
 * `ballGrid`) or `every` (each shoot asks every ball): the record is the same to the byte.
 */
export function shadeShoots(twigs: Float32Array, twigFloats: number, bare: Float32Array, into: Float32Array, lights: readonly (readonly [number, number, number])[], balls: readonly BallSphere[], asked: 'grid' | 'every' = 'grid'): number {
  const B = lookSettings.fraser.ballShade;
  const count = bare.length / 6;
  for (let i = 0; i < count; i += 1) {
    for (let k = 0; k < 6; k += 1) into[i * 16 + 8 + k] = bare[i * 6 + k]!;
    into[i * 16 + 15] = 0;
  }
  if (balls.length === 0) return 0;
  // The farthest a ball acts on a shoot: its dark to `reach` radii, its shade of a light `throw` radii.
  const widest = Math.max(B.reach, B.throw);
  let grid: BallGrid | null = null;
  if (asked === 'grid') {
    let longest = 0;
    for (let i = 0; i < count; i += 1) longest = Math.max(longest, twigs[i * twigFloats + 6]!);
    grid = ballGrid(balls, longest * 0.5, widest);
  }
  let reached = 0;
  const lit = [1, 1, 1, 1];
  for (let i = 0; i < count; i += 1) {
    const o = i * twigFloats;
    const len = twigs[o + 6]!;
    if (!(len > 0)) continue;
    const px = twigs[o]!; const py = twigs[o + 1]!; const pz = twigs[o + 2]!;
    const ax = twigs[o + 3]! * len; const ay = twigs[o + 4]! * len; const az = twigs[o + 5]! * len;
    const cx = px + ax * 0.5; const cy = py + ay * 0.5; const cz = pz + az * 0.5;
    let from = 0;
    let to = balls.length;
    if (grid) {
      // A shoot whose middle lies outside the balls' box is reached by none.
      if (cx < grid.min[0] || cy < grid.min[1] || cz < grid.min[2] || cx > grid.max[0] || cy > grid.max[1] || cz > grid.max[2]) continue;
      const gx = Math.min(grid.cells[0] - 1, Math.floor((cx - grid.min[0]) / grid.cell));
      const gy = Math.min(grid.cells[1] - 1, Math.floor((cy - grid.min[1]) / grid.cell));
      const gz = Math.min(grid.cells[2] - 1, Math.floor((cz - grid.min[2]) / grid.cell));
      const c = (gz * grid.cells[1] + gy) * grid.cells[0] + gx;
      from = grid.start[c]!;
      to = grid.start[c + 1]!;
      if (from === to) continue;
    }
    let foot = 1; let tip = 1;
    lit[0] = 1; lit[1] = 1; lit[2] = 1; lit[3] = 1;
    for (let k = from; k < to; k += 1) {
      const ball = balls[grid ? grid.balls[k]! : k]!;
      // The shoot's middle against the ball: past the shoot's half length and the ball's reach its light is whole.
      const mx = ball[0] - cx; const my = ball[1] - cy; const mz = ball[2] - cz;
      const most = len * 0.5 + widest * ball[3];
      if (mx * mx + my * my + mz * mz >= most * most) continue;
      foot *= skyPast(px + ax * 0.1, py + ay * 0.1, pz + az * 0.1, ball);
      tip *= skyPast(px + ax, py + ay, pz + az, ball);
      for (let l = 0; l < 4; l += 1) {
        const at = lights[l];
        if (at) lit[l]! *= lightPast(px + ax * 0.6, py + ay * 0.6, pz + az * 0.6, at, ball);
      }
    }
    if (foot === 1 && tip === 1 && lit[0] === 1 && lit[1] === 1 && lit[2] === 1 && lit[3] === 1) continue;
    reached += 1;
    for (let l = 0; l < 4; l += 1) into[i * 16 + 8 + l] = bare[i * 6 + l]! * Math.max(1 - B.most, lit[l]!);
    // The dark on all the shoot's light: the foot's in whole steps, the tip's in the rest of the one number.
    const footDark = 1 - Math.max(1 - B.most, foot);
    const tipDark = 1 - Math.max(1 - B.most, tip);
    into[i * 16 + 15] = Math.floor(footDark * BALL_DARK_STEPS) + tipDark * BALL_DARK_TIP;
  }
  return reached;
}
