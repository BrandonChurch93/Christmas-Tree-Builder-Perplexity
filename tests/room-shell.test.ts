// The shell's reach (row 50 of kit/REQUESTS.md): the floor, the ceiling and the walls run on past the room itself,
// so that a lens that stands where the cut puts it, outside the room, does not see the shell end.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { inWorld, NO_REACH, ROOM_PLANS, ROOM_SIZE, SHELL_REACH, WALL_THICKNESS, wallPieces, type WallPiece } from '../src/world/rooms/plan';
import { buildStandInRoom } from '../src/world/rooms/standin';
import { between, openedFor } from '../src/scenes/walls';
import { buildLivingRoom } from '../src/world/rooms/living';
import { lightSheet } from '../src/world/rooms/lightSheet';
import { roomSettings } from '../src/world/rooms/roomSettings';

// What the film builder measured for every lens on the plan: the farthest past the open front (8.02 m deep, S03
// frame 359), the farthest outside the left wall's line (S03 frame 252), how deep the farthest lens of each room
// stands (S03 frame 359, S16 frame 1560, S15 frame 1470), and the room to spare the row asks for.
// Row 66: the loop's still lens was left out of that measure. It stands in the living room only, 7.79 m before
// the trunk and square to the open front: 1.65 + 7.79 = 9.44 m deep, 4.94 m past the open front, and no lens
// stands farther.
const LOOP_LENS_BEFORE_TRUNK = 7.79;
const FARTHEST_PAST_FRONT = 4.94;
const FARTHEST_OUTSIDE_LEFT = 1.87;
const DEEPEST_LENS = { living: 9.44, cabin: 7.29, studio: 6.69 } as const;
const SPARE = 0.5;

const lo = (p: WallPiece, i: number): number => p.at[i]! - p.size[i]! / 2;
const hi = (p: WallPiece, i: number): number => p.at[i]! + p.size[i]! / 2;

describe("the shell's reach past the room", () => {
  const { width, depth, height } = ROOM_SIZE;
  const end = depth + SHELL_REACH.front;

  it('runs on 5.5 m past the open front, to 10 m deep, and 2.4 m under the left wall\'s line', () => {
    expect(SHELL_REACH.front).toBe(5.5);
    expect(end).toBeCloseTo(10, 9);
    // The loop's lens by the plan: before the trunk by its own measure, and so far past the open front.
    const loop = ROOM_PLANS.living!.tree[1] + LOOP_LENS_BEFORE_TRUNK;
    expect(loop).toBeCloseTo(DEEPEST_LENS.living, 9);
    expect(loop - depth).toBeCloseTo(FARTHEST_PAST_FRONT, 9);
    expect(end - loop).toBeGreaterThanOrEqual(SPARE);
    expect(SHELL_REACH.left).toBe(2.4);
    expect(SHELL_REACH.front).toBeGreaterThanOrEqual(FARTHEST_PAST_FRONT + SPARE);
    expect(SHELL_REACH.left).toBeGreaterThanOrEqual(FARTHEST_OUTSIDE_LEFT + SPARE);
  });

  it('reaches half a metre past the deepest lens of each of the three rooms', () => {
    expect(Object.keys(ROOM_PLANS).sort()).toEqual(Object.keys(DEEPEST_LENS).sort());
    for (const plan of Object.values(ROOM_PLANS)) {
      const need = DEEPEST_LENS[plan.id as keyof typeof DEEPEST_LENS] + SPARE;
      for (const p of wallPieces(plan).filter((q) => q.name === 'floor' || q.name === 'ceiling' || /^(left|right) wall/.test(q.name))) {
        if (/ wall/.test(p.name) && hi(p, 2) < depth) continue;
        expect(hi(p, 2), `${plan.id} ${p.name}`).toBeGreaterThanOrEqual(need);
      }
    }
  });

  it('makes the same pieces longer: no piece more, no name changed', () => {
    for (const plan of Object.values(ROOM_PLANS)) {
      const own = wallPieces(plan, NO_REACH);
      const long = wallPieces(plan);
      expect(long.map((p) => p.name), plan.id).toEqual(own.map((p) => p.name));
      // And every piece holds all of the room's own piece inside it.
      for (const [n, p] of long.entries()) {
        for (let i = 0; i < 3; i++) {
          expect(lo(p, i), `${plan.id} ${p.name}`).toBeLessThanOrEqual(lo(own[n]!, i) + 1e-9);
          expect(hi(p, i), `${plan.id} ${p.name}`).toBeGreaterThanOrEqual(hi(own[n]!, i) - 1e-9);
        }
      }
    }
  });

  it('lays the floor and the ceiling from under the left wall\'s line to the right wall and from the back wall to the shell\'s end', () => {
    for (const plan of Object.values(ROOM_PLANS)) {
      for (const name of ['floor', 'ceiling']) {
        const p = wallPieces(plan).find((q) => q.name === name)!;
        expect(lo(p, 0), `${plan.id} ${name}`).toBeCloseTo(-SHELL_REACH.left, 9);
        expect(hi(p, 0), `${plan.id} ${name}`).toBeCloseTo(width, 9);
        expect(lo(p, 2), `${plan.id} ${name}`).toBeCloseTo(0, 9);
        expect(hi(p, 2), `${plan.id} ${name}`).toBeCloseTo(end, 9);
      }
      const floor = wallPieces(plan).find((q) => q.name === 'floor')!;
      const ceiling = wallPieces(plan).find((q) => q.name === 'ceiling')!;
      expect(hi(floor, 1)).toBeCloseTo(0, 9);
      expect(lo(ceiling, 1)).toBeCloseTo(height, 9);
    }
  });

  it('runs both side walls to the shell\'s end and the back wall out under the left wall\'s line, with their openings where they were', () => {
    for (const plan of Object.values(ROOM_PLANS)) {
      const pieces = wallPieces(plan);
      for (const side of ['left', 'right'] as const) {
        const mine = pieces.filter((p) => p.name.startsWith(`${side} wall`));
        expect(Math.min(...mine.map((p) => lo(p, 2))), `${plan.id} ${side}`).toBeCloseTo(0, 9);
        expect(Math.max(...mine.map((p) => hi(p, 2))), `${plan.id} ${side}`).toBeCloseTo(end, 9);
        // Solid wall and openings together are the whole long wall.
        const solid = mine.reduce((sum, p) => sum + p.size[2] * p.size[1], 0);
        const holes = plan.openings.filter((o) => o.wall === side).reduce((sum, o) => sum + (o.to - o.from) * (o.head - o.sill), 0);
        expect(solid + holes, `${plan.id} ${side}`).toBeCloseTo(end * height, 6);
        // Each stands on its own line, the inner face on the room's edge.
        for (const p of mine) expect(side === 'left' ? hi(p, 0) : lo(p, 0), `${plan.id} ${p.name}`).toBeCloseTo(side === 'left' ? 0 : width, 9);
      }
      const back = pieces.filter((p) => p.name.startsWith('back wall'));
      expect(Math.min(...back.map((p) => lo(p, 0))), plan.id).toBeCloseTo(-SHELL_REACH.left, 9);
      expect(Math.max(...back.map((p) => hi(p, 0))), plan.id).toBeCloseTo(width, 9);
      const solid = back.reduce((sum, p) => sum + p.size[0] * p.size[1], 0);
      const holes = plan.openings.filter((o) => o.wall === 'back').reduce((sum, o) => sum + (o.to - o.from) * (o.head - o.sill), 0);
      expect(solid + holes, `${plan.id} back`).toBeCloseTo((width + SHELL_REACH.left) * height, 6);
      for (const p of back) expect(hi(p, 2), `${plan.id} ${p.name}`).toBeCloseTo(0, 9);
      for (const p of back) expect(p.size[2]).toBe(WALL_THICKNESS);
    }
  });

  it('is what the blockout room draws, box for box', () => {
    for (const plan of Object.values(ROOM_PLANS)) {
      const room = buildStandInRoom(plan);
      for (const p of wallPieces(plan)) {
        const drawn = room.group.children.filter((c) => c.name === `${p.name} (stand-in)`);
        expect(drawn.length, `${plan.id} ${p.name}`).toBeGreaterThan(0);
        expect(drawn.some((c) => Math.abs(c.scale.x - p.size[0]) < 1e-9 && Math.abs(c.scale.y - p.size[1]) < 1e-9 && Math.abs(c.scale.z - p.size[2]) < 1e-9), `${plan.id} ${p.name}`).toBe(true);
      }
    }
  });

  it('keeps a lens that stands half a metre short of the farthest place inside the shell, and leaves the left wall out whole for a lens outside its line', () => {
    const plan = ROOM_PLANS.living!;
    const tree: [number, number, number] = [plan.tree[0], 1.2, plan.tree[1]];
    // Past the open front, inside the side walls' lines: nothing of the shell stands between the lens and the tree.
    const front = inWorld(plan, [width / 2, 1.4, depth + FARTHEST_PAST_FRONT]);
    expect(openedFor(plan, front)).toEqual([]);
    expect(between(plan, front, inWorld(plan, tree)).filter((n) => /wall|floor|ceiling/.test(n))).toEqual([]);
    // Outside the left wall's line and past the open front: the long left wall would stand in the way, and goes.
    const left = inWorld(plan, [-FARTHEST_OUTSIDE_LEFT, 1.4, depth + 1]);
    const opened = openedFor(plan, left);
    for (const p of wallPieces(plan).filter((q) => q.name.startsWith('left wall'))) expect(opened).toContain(p.name);
    expect(opened).not.toContain('floor');
    expect(opened).not.toContain('ceiling');
    // And the floor lies under that lens, with the half metre to spare on both ways.
    const floor = wallPieces(plan).find((q) => q.name === 'floor')!;
    expect(-FARTHEST_OUTSIDE_LEFT - lo(floor, 0)).toBeGreaterThanOrEqual(SPARE - 1e-9);
    expect(hi(floor, 2) - (depth + FARTHEST_PAST_FRONT)).toBeGreaterThanOrEqual(SPARE);
  });

  it('holds in the built room too: the same names, the floor, the ceiling and the back wall under the left wall\'s line, all of it past every lens', () => {
    const plan = ROOM_PLANS.living;
    const room = buildLivingRoom(plan);
    const far = roomSettings.living.beyondFront;
    expect(far).toBeGreaterThanOrEqual(SHELL_REACH.front);
    // A piece's reach in the plan's own measure: the corners of its meshes as they are built (from the trunk, before
    // the room is turned about it), set back to the plan's corner.
    const trunk = [plan.tree[0], 0, plan.tree[1]];
    const reachOf = (name: string): { lo: number[]; hi: number[] } => {
      const g = room.group.getObjectByName(`${name} (stand-in)`);
      expect(g, name).toBeDefined();
      const lo = [Infinity, Infinity, Infinity];
      const hi = [-Infinity, -Infinity, -Infinity];
      g!.traverse((o) => {
        const at = (o as THREE.Mesh).geometry?.getAttribute('position');
        if (!at) return;
        for (let i = 0; i < at.count; i++) for (let k = 0; k < 3; k++) {
          const v = at.array[i * 3 + k]! + trunk[k]!;
          if (v < lo[k]!) lo[k] = v;
          if (v > hi[k]!) hi[k] = v;
        }
      });
      return { lo, hi };
    };
    for (const p of wallPieces(plan)) expect(room.group.getObjectByName(`${p.name} (stand-in)`), p.name).toBeDefined();
    for (const name of ['floor', 'ceiling']) {
      const r = reachOf(name);
      expect(r.lo[0], name).toBeCloseTo(-SHELL_REACH.left, 5);
      expect(r.hi[0], name).toBeCloseTo(width, 5);
      expect(r.lo[2], name).toBeCloseTo(0, 5);
      expect(r.hi[2], name).toBeCloseTo(depth + far, 5);
      expect(r.hi[2], name).toBeGreaterThanOrEqual(DEEPEST_LENS.living + SPARE);
      expect(-r.lo[0]!, name).toBeGreaterThanOrEqual(FARTHEST_OUTSIDE_LEFT + SPARE);
    }
    for (const name of ['left wall', 'right wall']) {
      const r = reachOf(name);
      expect(r.hi[2], name).toBeCloseTo(depth + far, 5);
      expect(r.hi[1], name).toBeCloseTo(height, 5);
    }
    // The back wall goes on under the left wall's line, and so does the wall that closes the room behind the lenses.
    const back = wallPieces(plan).filter((p) => p.name.startsWith('back wall'));
    expect(Math.min(...back.map((p) => reachOf(p.name).lo[0]!))).toBeCloseTo(-SHELL_REACH.left, 5);
    const front = reachOf('front wall');
    expect(front.lo[0]).toBeCloseTo(-SHELL_REACH.left, 5);
    expect(front.lo[2]).toBeCloseTo(depth + far, 5);
    // What is added lies outside the room's own size, so it has no place on the light sheets and none is made for it.
    expect(lightSheet(plan).regions.length).toBe(20);
    room.dispose();
  });
});
