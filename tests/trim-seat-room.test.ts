// The cloth knowing its room (decision (1066), point 3): src/world/trim/seatRoom.ts reads the rooms' plan and the
// room's group in the scene, and changes neither. Every field it reads is named in SEAT_ROOM_READS; each test here
// fails by that field's name when the field is missing or renamed where it is kept.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import * as planFile from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { buildStandInRoom } from '../src/world/rooms/standin';
import { SEAT_ROOM_READS, freeFloor, readsMissing, roomAbout } from '../src/world/trim/seatRoom';

const R = SEAT_ROOM_READS;
const plans = planFile.ROOM_PLANS;
const rooms = Object.keys(plans);
/** A plan with one field of its first thing kept under another name, as a rename in the rooms' plan would leave it. */
const renamed = (field: string): unknown => {
  const plan = plans.living!;
  const [first, ...rest] = plan.boxes as unknown as Record<string, unknown>[];
  const { [field]: value, ...others } = first!;
  return { ...plan, boxes: [{ ...others, [`${field}Renamed`]: value }, ...rest] };
};

describe('the fields the cloth reads of its room', () => {
  it('names them, and no more than it reads', () => {
    expect(R).toEqual({
      file: ['ROOM_PLANS', 'inPlan'],
      plan: ['boxes'],
      box: ['name', 'size', 'at'],
      lying: ['flat'],
      names: ['snowfall'],
      scene: ['part', 'room'],
    });
  });

  it('finds each of the file\'s own names in src/world/rooms/plan.ts', () => {
    for (const name of R.file) {
      expect((planFile as Record<string, unknown>)[name], `${name} is not told by src/world/rooms/plan.ts`).toBeDefined();
    }
    expect(typeof planFile.inPlan, 'inPlan').toBe('function');
    expect(rooms.length, 'ROOM_PLANS holds no room').toBeGreaterThan(0);
  });

  it('finds every field on every thing of every room, by the field\'s name', () => {
    for (const room of rooms) {
      const plan = plans[room]! as unknown as Record<string, unknown>;
      for (const field of R.plan) expect(plan[field], `${field} is missing on the plan of ${room}`).toBeDefined();
      expect(readsMissing(plan), `fields missing in ${room}`).toEqual([]);
      for (const box of plans[room]!.boxes as unknown as Record<string, unknown>[]) {
        for (const field of R.box) {
          expect(box[field], `${field} is missing on ${String(box.name)} of ${room}`).toBeDefined();
        }
      }
      expect(freeFloor(room), `no free floor read for ${room}`).not.toBeNull();
    }
  });

  it('tells a missing or renamed field by its name, and then bounds nothing', () => {
    expect(readsMissing(null)).toEqual(['boxes']);
    expect(readsMissing({ things: [] })).toEqual(['boxes']);
    const called = String(plans.living!.boxes[0]!.name);
    expect(readsMissing(renamed('size'))).toEqual([`size (${called})`]);
    expect(readsMissing(renamed('at'))).toEqual([`at (${called})`]);
    expect(readsMissing(renamed('name'))).toEqual(['name (thing 0)']);
    expect(readsMissing({ boxes: [{ name: 'rug', size: [1, 1, 1], at: [0, 0, 0], flat: 'yes' }] })).toEqual(['flat (rug)']);
    expect(freeFloor('no such room')).toBeNull();
  });

  it('finds a lying thing told by flat and a snowfall told by its name, as the reading takes them', () => {
    const [flat] = R.lying;
    const [snow] = R.names;
    const rug = plans.living!.boxes.find((b) => b.name === 'rug') as unknown as Record<string, unknown> | undefined;
    expect(rug, 'the living room keeps no thing named rug').toBeDefined();
    expect(rug![flat], `${flat} is not true on the living room's rug: the cloth would stop at the rug`).toBe(true);
    const snows = rooms.filter((room) => plans[room]!.boxes.some((b) => b.name === snow));
    expect(snows.length, `no room keeps a thing named ${snow}: the name is no longer read for anything`).toBeGreaterThan(0);
  });

  it('finds the room\'s name on the room\'s group in the scene, real and stand-in', () => {
    const [part, name] = R.scene;
    for (const [how, group] of [
      ['buildLivingRoom', buildLivingRoom(plans.living!).group],
      ['buildStandInRoom', buildStandInRoom(plans.living!).group],
    ] as const) {
      const u = group.userData as Record<string, unknown>;
      expect(u[part], `userData.${part} of ${how}'s group`).toBe('room');
      expect(u[name], `userData.${name} of ${how}'s group`).toBe('living');
      const scene = new THREE.Scene();
      const turned = new THREE.Group();
      const piece = new THREE.Group();
      turned.add(piece);
      scene.add(group, turned);
      expect(roomAbout(piece), `the room read from the scene with ${how}`).toBe('living');
    }
  });
});
