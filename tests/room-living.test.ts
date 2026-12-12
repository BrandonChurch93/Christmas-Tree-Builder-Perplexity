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

describe('the four names the scene calls on any room', () => {
  const colours = (room: { group: THREE.Group }): string =>
    room.group.children.map((c) => `${c.name}:${c.visible}:${((c as THREE.Mesh).material as THREE.MeshBasicMaterial).color?.getHexString() ?? ''}`).join('|');

  it('are safe on the stand-in of every room and leave it as it was', () => {
    for (const id of ['living', 'cabin', 'studio']) {
      const plan = roomPlan(id);
      const room = buildStandInRoom(plan);
      const untouched = buildStandInRoom(plan);
      room.setLevel(0.5);
      untouched.setLevel(0.5);
      room.setTime(12.5);
      room.setTreeGlow(0.8, [1, 0.7, 0.4]);
      room.setTreeGlow(0);
      expect(colours(room)).toBe(colours(untouched));
      expect(room.triangles).toBe(untouched.triangles);
      room.dispose();
      untouched.dispose();
    }
  });

  it('set the lamps of the stand-in as the scene sets its level today', () => {
    const plan = roomPlan('living');
    const byShare = buildStandInRoom(plan);
    const byLevel = buildStandInRoom(plan);
    for (const lamps of [0, 15, 50, 100]) {
      byShare.setLamps(lamps / 100);
      byLevel.setLevel(0.12 + 0.88 * Math.pow(lamps / 100, 1.4));
      expect(colours(byShare)).toBe(colours(byLevel));
    }
    byShare.setLamps(-1);
    byLevel.setLevel(0.12);
    expect(colours(byShare)).toBe(colours(byLevel));
    byShare.dispose();
    byLevel.dispose();
  });

  it('find a piece by its name in the plan, in both rooms, and say so when there is none', () => {
    const plan = roomPlan('living');
    for (const real of [false, true]) {
      setRoomLook(real);
      const room = buildStandInRoom(plan);
      for (const name of ['floor', 'ceiling', 'back wall', 'left wall', 'right wall', 'hearth', 'armchair', 'rug']) {
        const piece = room.piece(name);
        expect(piece, `${name} in the ${real ? 'real room' : 'stand-in'}`).toBeDefined();
        expect(piece!.name).toBe(`${name} (stand-in)`);
      }
      expect(room.piece('no such thing')).toBeUndefined();
      room.dispose();
    }
  });

  it('move the layers of the real room: the clock, the glow of the tree, the lamps by share and by level alike', () => {
    const room = buildLivingRoom(roomPlan('living'));
    room.setTime(3.25);
    room.setTreeGlow(0.6, [1, 0.8, 0.5]);
    expect(room.layers().tree).toBe(0.6);
    for (const lamps of [0, 30, 100]) {
      room.setLamps(lamps / 100);
      const byShare = room.layers().lamps;
      room.setLevel(0.12 + 0.88 * Math.pow(lamps / 100, 1.4));
      expect(room.layers().lamps).toBeCloseTo(byShare, 10);
    }
    room.setLamps(2);
    expect(room.layers().lamps).toBe(1);
    room.dispose();
  });
});
