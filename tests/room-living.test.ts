import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import config from '../config/showcase.json';
import { roomPlan, wallPieces } from '../src/world/rooms/plan';
import { buildStandInRoom } from '../src/world/rooms/standin';
import { buildLivingRoom, LEVEL_LAMPS_OUT } from '../src/world/rooms/living';
import { realRoomOn, roomFromAddress, setRoomLook } from '../src/world/rooms/roomSettings';
import livingText from '../src/world/rooms/living.ts?raw';
import settingsText from '../src/world/rooms/roomSettings.ts?raw';

afterEach(() => setRoomLook(null));

describe('the switch of the real room', () => {
  it('is off unless the address asks for the room or for all', () => {
    expect(realRoomOn()).toBe(false);
    expect(roomFromAddress('')).toBe(false);
    expect(roomFromAddress('?look=fraser')).toBe(false);
    expect(roomFromAddress('?look=room')).toBe(true);
    expect(roomFromAddress('?look=fraser,room')).toBe(true);
    expect(roomFromAddress('?look=all')).toBe(true);
  });

  it('leaves the stand-in room as it was while it is off', () => {
    const plan = roomPlan('living');
    const room = buildStandInRoom(plan);
    expect(room.group.name).toBe('room living (stand-in)');
    expect(room.group.userData.standIn).toBe(true);
    expect(room.triangles).toBe(12 * (wallPieces(plan).length + plan.openings.length + plan.boxes.length));
    room.dispose();
  });

  it('hands the scene the real living room while it is on, and the stand-in for the other rooms', () => {
    setRoomLook(true);
    const real = buildStandInRoom(roomPlan('living'));
    expect(real.group.name).toBe('room living');
    expect(real.group.userData.standIn).toBeUndefined();
    real.dispose();
    for (const id of ['cabin', 'studio']) {
      const other = buildStandInRoom(roomPlan(id));
      expect(other.group.userData.standIn).toBe(true);
      other.dispose();
    }
  });
});

describe('the real living room', () => {
  const plan = roomPlan('living');

  it('has every piece of the plan under the name the scene looks for', () => {
    const room = buildLivingRoom(plan);
    const names = room.group.children.map((c) => c.name);
    for (const p of wallPieces(plan)) expect(names, p.name).toContain(`${p.name} (stand-in)`);
    for (const o of plan.openings) expect(names, o.name).toContain(`${o.name} view (stand-in)`);
    for (const b of plan.boxes) expect(names, b.name).toContain(`${b.name} (stand-in)`);
    room.dispose();
  });

  it('stays far inside the limits of every level', () => {
    const room = buildLivingRoom(plan);
    let meshes = 0;
    room.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes += 1; });
    expect(room.drawCalls).toBe(meshes);
    expect(Number.isInteger(room.triangles)).toBe(true);
    expect(room.triangles).toBeLessThan(config.levels.low.maxTriangles * 0.01);
    expect(room.drawCalls).toBeLessThan(config.levels.low.maxDrawCalls * 0.5);
    room.dispose();
  });

  it('switches the fire and the snowfall, and dims the lamps alone', () => {
    const room = buildLivingRoom(plan);
    const shown = (name: string): boolean => room.group.getObjectByName(`${name} (stand-in)`)!.visible;
    room.setSwitches([false, false]);
    expect(shown('fire')).toBe(false);
    expect(shown('snowfall')).toBe(false);
    expect(room.layers().fire).toBe(0);
    room.setSwitches([true, true]);
    expect(shown('fire')).toBe(true);
    expect(shown('snowfall')).toBe(true);
    expect(room.layers().fire).toBe(1);
    room.setLevel(LEVEL_LAMPS_OUT);
    expect(room.layers()).toEqual({ lamps: 0, fire: 1, window: 1, tree: 1 });
    room.setLevel(1);
    expect(room.layers().lamps).toBe(1);
    room.dispose();
  });

  it('reads no clock and no random number', () => {
    for (const text of [livingText, settingsText]) {
      expect(text).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date/);
    }
  });
});
