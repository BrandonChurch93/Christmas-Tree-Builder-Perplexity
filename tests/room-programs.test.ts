import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { OWN_SIX, ROOM_PROGRAMS, ownProgram, roomPrograms, roomProgramsFromAddress, roomSettings, setRoomPrograms, type RoomPrograms } from '../src/world/rooms/roomSettings';

afterEach(() => setRoomPrograms(null));

/** The room's materials that run the one surface text, each with the kind it draws and the kind its text holds. */
function surfaces(which: RoomPrograms | null): { name: string; kind: number; held: number | null; text: string }[] {
  setRoomPrograms(which);
  const room = buildLivingRoom(roomPlan('living'));
  const seen = new Map<string, { name: string; kind: number; held: number | null; text: string }>();
  room.group.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
    if (!m || Array.isArray(m) || !m.uniforms || !m.uniforms.uKind) return;
    const held = m.defines && typeof m.defines.ROOM_KIND === 'number' ? (m.defines.ROOM_KIND as number) : null;
    seen.set(m.uuid, { name: m.name, kind: m.uniforms.uKind.value as number, held, text: m.fragmentShader });
  });
  room.dispose();
  return [...seen.values()];
}

describe('which of the room\'s surface kinds are drawn by a program of their own', () => {
  it('is one constant with three values, all by default, and the other two are reached by a word', () => {
    expect(ROOM_PROGRAMS).toEqual(['all', 'six', 'none']);
    expect(roomSettings.living.programs).toBe('all');
    expect(roomPrograms()).toBe('all');
    expect(roomProgramsFromAddress('')).toBe(null);
    expect(roomProgramsFromAddress('?look=all')).toBe(null);
    expect(roomProgramsFromAddress('?look=all&roomPrograms=six')).toBe('six');
    expect(roomProgramsFromAddress('?roomPrograms=none')).toBe('none');
    expect(roomProgramsFromAddress('?roomPrograms=all')).toBe('all');
    expect(roomProgramsFromAddress('?roomPrograms=seven')).toBe(null);
    setRoomPrograms('none');
    expect(roomPrograms()).toBe('none');
    setRoomPrograms(null);
    expect(roomPrograms()).toBe('all');
    expect(OWN_SIX).toEqual(['plaster', 'darkPaint', 'floor', 'book', 'fieldstone', 'linen']);
    expect(ownProgram('timber', 'six')).toBe(false);
    expect(ownProgram('book', 'six')).toBe(true);
    expect(ownProgram('book', 'none')).toBe(false);
    expect(ownProgram('timber', 'all')).toBe(true);
  });

  it('gives each of the twenty kinds its own program at the default: its kind stands in its text as a constant', () => {
    const all = surfaces(null);
    expect(all.length).toBe(20);
    // The text is one for all; a program is made of the text and what is defined before it, so twenty different
    // constants are twenty programs, and each holds the kind its material draws.
    expect(new Set(all.map((m) => m.text)).size).toBe(1);
    expect(all[0]!.text).toContain('#ifdef ROOM_KIND\nconst int uKind = ROOM_KIND;\n#else\nuniform int uKind;\n#endif');
    for (const m of all) expect(m.held, m.name).toBe(m.kind);
    expect(new Set(all.map((m) => m.held)).size).toBe(20);
  });

  it('gives the six that weigh most their own at six and leaves the other fourteen on the shared one', () => {
    const six = surfaces('six');
    expect(six.length).toBe(20);
    const own = six.filter((m) => m.held !== null);
    expect(own.map((m) => m.name).sort()).toEqual(OWN_SIX.map((k) => `room ${k}`).sort());
    for (const m of own) expect(m.held, m.name).toBe(m.kind);
    expect(six.filter((m) => m.held === null).length).toBe(14);
  });

  it('leaves every kind on the one shared program at none, as the room was before', () => {
    const none = surfaces('none');
    expect(none.length).toBe(20);
    expect(none.every((m) => m.held === null)).toBe(true);
    expect(new Set(none.map((m) => m.kind)).size).toBe(20);
  });
});
