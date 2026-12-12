import { describe, expect, it } from 'vitest';
import type * as THREE from 'three';
import config from '../config/showcase.json';
import { ROOM_PLANS, ROOM_SIZE, roomPlan, TREE_CLEARANCE, wallPieces } from '../src/world/rooms/plan';
import { buildStandInRoom } from '../src/world/rooms/standin';

const rooms = config.catalogue.rooms;

describe('the room plans', () => {
  it('has a plan for every room in the catalogue, and no other', () => {
    expect(Object.keys(ROOM_PLANS).sort()).toEqual(rooms.map((r) => r.id).sort());
    for (const r of rooms) {
      const plan = roomPlan(r.id);
      expect(plan.id).toBe(r.id);
      expect(plan.standIn).toBe(true);
      expect(plan.switches).toHaveLength(r.switches.length);
      expect(plan.treeLift).toHaveLength(r.switches.length);
      for (const lift of plan.treeLift) expect(lift >= 0 && lift <= 1).toBe(true);
    }
    expect(roomPlan('no such room').id).toBe(config.defaults.room);
  });

  it('keeps every box inside the room', () => {
    for (const plan of Object.values(ROOM_PLANS)) {
      for (const b of plan.boxes) {
        const outside = b.name === 'snowfall';
        // The snowfall sheet stands outside the wall that holds a window, whichever wall the plan gives it, and
        // inside the room on the other two axes.
        const beyond = { back: b.at[2] < 0, left: b.at[0] < 0, right: b.at[0] > ROOM_SIZE.width };
        const wall = outside ? plan.openings.map((o) => o.wall).find((w) => beyond[w]) : undefined;
        if (outside) expect(wall, `${plan.id} ${b.name}`).toBeDefined();
        if (wall !== 'left' && wall !== 'right') {
          expect(b.at[0] - b.size[0] / 2, `${plan.id} ${b.name}`).toBeGreaterThanOrEqual(-1e-9);
          expect(b.at[0] + b.size[0] / 2, `${plan.id} ${b.name}`).toBeLessThanOrEqual(ROOM_SIZE.width + 1e-9);
        }
        expect(b.at[1] - b.size[1] / 2, `${plan.id} ${b.name}`).toBeGreaterThanOrEqual(-1e-9);
        expect(b.at[1] + b.size[1] / 2, `${plan.id} ${b.name}`).toBeLessThanOrEqual(ROOM_SIZE.height + 1e-9);
        if (wall !== 'back') {
          expect(b.at[2] - b.size[2] / 2, `${plan.id} ${b.name}`).toBeGreaterThanOrEqual(-1e-9);
          expect(b.at[2] + b.size[2] / 2, `${plan.id} ${b.name}`).toBeLessThanOrEqual(ROOM_SIZE.depth + 1e-9);
        }
      }
    }
  });

  it('leaves the tree its floor: nothing that stands up comes near the trunk, and the walls are clear of the widest tree', () => {
    for (const plan of Object.values(ROOM_PLANS)) {
      const [tx, tz] = plan.tree;
      expect(tx).toBeGreaterThan(TREE_CLEARANCE);
      expect(ROOM_SIZE.width - tx).toBeGreaterThan(TREE_CLEARANCE);
      expect(tz).toBeGreaterThan(TREE_CLEARANCE);
      expect(ROOM_SIZE.depth - tz).toBeGreaterThan(TREE_CLEARANCE);
      for (const b of plan.boxes) {
        if (b.flat || b.name === 'snowfall') continue;
        // The nearest point of the box to the trunk, on the floor plan.
        const nx = Math.min(Math.max(tx, b.at[0] - b.size[0] / 2), b.at[0] + b.size[0] / 2);
        const nz = Math.min(Math.max(tz, b.at[2] - b.size[2] / 2), b.at[2] + b.size[2] / 2);
        expect(Math.hypot(nx - tx, nz - tz), `${plan.id} ${b.name}`).toBeGreaterThanOrEqual(TREE_CLEARANCE);
      }
    }
  });

  it('keeps flat things flat and standing things on the floor or on something', () => {
    for (const plan of Object.values(ROOM_PLANS)) {
      for (const b of plan.boxes) {
        if (b.flat) {
          expect(b.size[1], `${plan.id} ${b.name}`).toBeLessThanOrEqual(0.03);
          expect(b.at[1] - b.size[1] / 2, `${plan.id} ${b.name}`).toBeCloseTo(0, 6);
        }
        if (b.onSwitch !== undefined) expect([0, 1]).toContain(b.onSwitch);
      }
    }
  });

  it('cuts each opening inside its wall, and builds the walls round it with no gap and no overlap', () => {
    for (const plan of Object.values(ROOM_PLANS)) {
      for (const o of plan.openings) {
        const length = o.wall === 'back' ? ROOM_SIZE.width : ROOM_SIZE.depth;
        expect(o.from, `${plan.id} ${o.name}`).toBeGreaterThan(0);
        expect(o.to, `${plan.id} ${o.name}`).toBeLessThan(length);
        expect(o.to).toBeGreaterThan(o.from);
        expect(o.sill).toBeGreaterThanOrEqual(0);
        expect(o.head).toBeGreaterThan(o.sill);
        expect(o.head).toBeLessThanOrEqual(ROOM_SIZE.height);
      }
      // The area of each wall's pieces plus its openings is the area of the wall.
      const pieces = wallPieces(plan);
      for (const wall of ['back', 'left', 'right'] as const) {
        const length = wall === 'back' ? ROOM_SIZE.width : ROOM_SIZE.depth;
        const along = wall === 'back' ? 0 : 2;
        const solid = pieces.filter((p) => p.name.startsWith(`${wall} wall`)).reduce((sum, p) => sum + p.size[along]! * p.size[1]!, 0);
        const holes = plan.openings.filter((o) => o.wall === wall).reduce((sum, o) => sum + (o.to - o.from) * (o.head - o.sill), 0);
        expect(solid + holes, `${plan.id} ${wall}`).toBeCloseTo(length * ROOM_SIZE.height, 6);
      }
      expect(pieces.filter((p) => p.name === 'floor')).toHaveLength(1);
      expect(pieces.find((p) => p.name === 'floor')!.size).toEqual([ROOM_SIZE.width, expect.any(Number), ROOM_SIZE.depth]);
    }
  });

  it('builds each room as flagged stand-in boxes, with its switches working', () => {
    for (const plan of Object.values(ROOM_PLANS)) {
      const room = buildStandInRoom(plan);
      expect(room.group.userData.standIn).toBe(true);
      expect(room.group.userData.room).toBe(plan.id);
      expect(room.triangles).toBe(room.group.children.length * 12);
      const switched = plan.boxes.filter((b) => b.onSwitch !== undefined);
      room.setSwitches([false, false]);
      for (const b of switched) expect(room.group.getObjectByName(`${b.name} (stand-in)`)!.visible).toBe(false);
      room.setSwitches([true, false]);
      for (const b of switched) expect(room.group.getObjectByName(`${b.name} (stand-in)`)!.visible).toBe(b.onSwitch === 0);
      // Dimming the room darkens its surfaces and leaves what glows alone.
      const colourOf = (name: string): number[] => ((room.group.getObjectByName(`${name} (stand-in)`) as THREE.Mesh).material as THREE.MeshBasicMaterial).color.toArray();
      const floorLit = colourOf('floor');
      const glower = plan.boxes.find((b) => b.glow);
      const glowLit = glower ? colourOf(glower.name) : null;
      room.setLevel(0.25);
      colourOf('floor').forEach((v, i) => expect(v).toBeCloseTo(floorLit[i]! * 0.25, 6));
      if (glower) expect(colourOf(glower.name)).toEqual(glowLit);
      room.dispose();
    }
  });
});
