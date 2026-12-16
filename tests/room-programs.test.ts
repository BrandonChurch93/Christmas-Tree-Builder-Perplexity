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

/** One declared uniform of a shader text: its type, its name and its length (1 where it is no array). */
interface Declared { type: string; name: string; length: number }

/** Every uniform a shader text declares, whether a program would keep it active or not. */
function declared(text: string): Declared[] {
  const found: Declared[] = [];
  for (const line of text.split('\n')) {
    const m = /^\s*uniform\s+(?:(?:lowp|mediump|highp)\s+)?(\w+)\s+([^;]+);/.exec(line);
    if (!m) continue;
    for (const part of m[2]!.split(',')) {
      const n = /^\s*(\w+)\s*(?:\[\s*(\d+)\s*\])?\s*$/.exec(part);
      if (!n) throw new Error(`a uniform declaration this test cannot read: ${line.trim()}`);
      found.push({ type: m[1]!, name: n[1]!, length: n[2] ? Number(n[2]) : 1 });
    }
  }
  return found;
}

/**
 * The rows of four numbers a set of uniforms takes when packed, by the rule the lead measures the live programs
 * by (decision (335)): a vec4, a vec3 and a matrix's row take a row each, two vec2 share one, and a single number
 * fills a free column (beside a vec3, beside a matrix's row of three, in the half row an odd vec2 leaves) before
 * it opens a row of its own, four to a row. An array counts by its length. A sampler takes no row.
 */
function rowsOf(list: readonly Declared[]): number {
  let fours = 0;
  let threes = 0;
  let twos = 0;
  let ones = 0;
  for (const d of list) {
    if (/^sampler/.test(d.type)) continue;
    else if (d.type === 'mat4') fours += 4 * d.length;
    else if (d.type === 'mat3') threes += 3 * d.length;
    else if (d.type === 'mat2') twos += 2 * d.length;
    else if (/^[ib]?vec4$/.test(d.type)) fours += d.length;
    else if (/^[ib]?vec3$/.test(d.type)) threes += d.length;
    else if (/^[ib]?vec2$/.test(d.type)) twos += d.length;
    else if (d.type === 'float' || d.type === 'int' || d.type === 'bool') ones += d.length;
    else throw new Error(`a uniform type this test cannot pack: ${d.type} ${d.name}`);
  }
  const free = threes + (twos % 2 === 1 ? 2 : 0);
  return fours + threes + Math.ceil(twos / 2) + Math.ceil(Math.max(0, ones - free) / 4);
}

describe("the uniform rows of the room's one surface text", () => {
  // The least a browser must give a fragment program is 224 rows of uniforms; over it a program does not link and
  // its surfaces do not draw. A kind's own program keeps active only what its kind's lines read (167 to 178 rows
  // by the lead's measure of the 40th batch), so the whole text's count is no row count of any program: it is
  // the measure of the text's growth. A setting that never changes while the page runs belongs in the text as a
  // constant set where the material is made; a uniform is for what moves while the page runs.
  // On this head: 220 names; 51 vec4, 159 vec3, one mat3, 74 vec2, 49 single numbers and 15 samplers, arrays by
  // their length. 100 of the 250 rows are the six arrays of the baked sheets' places, 20 long each.
  const ROWS_ON_THIS_HEAD = 250;
  const ROWS_CEILING = ROWS_ON_THIS_HEAD + 16;

  it('packs by the rule: a vec3 leaves a column for one number, two vec2 share a row, an array counts by its length', () => {
    const of = (text: string): number => rowsOf(declared(text));
    expect(of('uniform vec4 a;')).toBe(1);
    expect(of('uniform vec3 a;\nuniform float b;')).toBe(1);
    expect(of('uniform vec3 a;\nuniform float b, c;')).toBe(2);
    expect(of('uniform vec2 a, b;')).toBe(1);
    expect(of('uniform vec2 a, b, c;\nuniform float d, e;')).toBe(2);
    expect(of('uniform float a, b, c, d, e;')).toBe(2);
    expect(of('uniform mat3 a;\nuniform float b, c, d;')).toBe(3);
    expect(of('uniform mat4 a;')).toBe(4);
    expect(of('uniform vec3 a[20];')).toBe(20);
    expect(of('uniform vec2 a[20];')).toBe(10);
    expect(of('uniform sampler2D a, b;')).toBe(0);
    expect(of('  uniform highp vec4 a[ 2 ], b;')).toBe(3);
  });

  it('holds the whole text, every uniform counted as if active, under its count on this head and 16 more', () => {
    const list = declared(surfaces('all')[0]!.text);
    // The reader found the text's uniforms and did not pass by finding none.
    expect(list.length).toBeGreaterThan(190);
    expect(list.find((d) => d.name === 'uRegAt')).toEqual({ type: 'vec3', name: 'uRegAt', length: 20 });
    expect(list.find((d) => d.name === 'uTree')).toEqual({ type: 'float', name: 'uTree', length: 1 });
    expect(new Set(list.map((d) => d.name)).size).toBe(list.length);
    const rows = rowsOf(list);
    // A growth past the ceiling goes to the lead as one line before it reaches a batch (decision (335), point 5).
    expect(rows).toBeLessThanOrEqual(ROWS_CEILING);
    // And the count named above is the text's own: a text that has shrunk by 16 rows restates it, so the ceiling
    // does not come to stand far over the text.
    expect(rows).toBeGreaterThan(ROWS_ON_THIS_HEAD - 16);
  });

  it('is one text for every kind, so the one count holds for all twenty programs', () => {
    for (const which of ROOM_PROGRAMS) {
      const texts = new Set(surfaces(which).map((m) => m.text));
      expect(texts.size, which).toBe(1);
    }
  });
});

