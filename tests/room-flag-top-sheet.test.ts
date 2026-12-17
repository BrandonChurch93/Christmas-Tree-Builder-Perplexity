import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The hearth stone's top under its sheet (Decision (993) point 6; stone.flagSheet.top), behind a word of its own
// that is off: on the flags' upward faces the sheet's broad read takes a lesser share of the tone, and the rule's
// cleft marks can be drawn there by a share of their own, which is 0. Two constants of the stones' text: no file, no uniform, no
// draw call and no triangle. No picture is drawn here: the drawings and their readings are told in the commit.
describe('the hearth stone\'s top under its sheet', () => {
  const plan = roomPlan('living');
  const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
  const sheet = roomSettings.living.stone.flagSheet as { on: boolean };
  const word = roomSettings.living.stone.flagSheet.top as { on: boolean };
  // The word as this head holds it: off until it is ruled on.
  const WORD_ON_BY_DEFAULT = false;
  const stonesOf = (room: ReturnType<typeof buildLivingRoom>): THREE.ShaderMaterial => {
    let found: THREE.ShaderMaterial | undefined;
    room.group.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (material && material.name === 'room fieldstone') found = material;
    });
    if (!found) throw new Error('the room has no fieldstone material');
    return found;
  };
  const read = (sheetOn: boolean, topOn: boolean): { calls: number; triangles: number; uniforms: string[]; on: string; top: string } => {
    const was = [sheet.on, word.on];
    sheet.on = sheetOn;
    word.on = topOn;
    try {
      const room = buildLivingRoom(plan);
      const stones = stonesOf(room);
      const got = {
        calls: room.drawCalls, triangles: room.triangles, uniforms: Object.keys(stones.uniforms).sort(),
        on: String(stones.defines?.FLAG_TOP_ON), top: String(stones.defines?.FLAG_TOP),
      };
      room.dispose();
      return got;
    } finally {
      [sheet.on, word.on] = was;
    }
  };

  it('keeps its settings: its word, the broad read\'s share on the top and the share of the marks\' cells', () => {
    expect(roomSettings.living.stone.flagSheet.top).toEqual({ on: WORD_ON_BY_DEFAULT, tone: 0.35, marks: 0 });
    // The marks' own measure is not touched, and off the sheet no mark is drawn as before.
    expect(roomSettings.living.stone.flag.cleft.share).toBe(0);
  });

  it('with its word off the text is the head\'s: the broad read keeps its whole share and the marks stand aside for the sheet', () => {
    const off = read(true, false);
    expect(off.on).toBe('0');
    expect(off.top).toBe('vec2(1.0000, 0.0000)');
    // The one guard: with the word at 0 the marks are asked for exactly as the head asks for them.
    expect(text.split('#if FLAG_TOP_ON\n').length - 1).toBe(1);
    const from = text.indexOf('#if FLAG_TOP_ON\n');
    const guard = text.slice(from, text.indexOf('#endif\n', from));
    const [on, without] = guard.split('#else\n');
    expect(on).toContain('float markShare = bySheet ? FLAG_TOP.y : uCleft.z;');
    expect(on).toContain('if (flag && n.y > 0.5) {');
    expect(without).toBe('    float markShare = uCleft.z;\n    if (flag && n.y > 0.5 && !bySheet) {\n');
    // The share is read in one place more, on upward faces of the flags alone, and by 1 it changes nothing.
    expect(text.split('FLAG_TOP.x').length - 1).toBe(2);
    expect(text).toContain('mix(1.0, wide, FLAG_LOOK.x * (flag && n.y > 0.5 ? FLAG_TOP.x : 1.0))');
    expect(text.split('FLAG_TOP.y').length - 1).toBe(2);
  });

  it('on by its word the two constants stand as the settings give them, and only under the sheet', () => {
    expect(read(true, true)).toMatchObject({ on: '1', top: 'vec2(0.3500, 0.0000)' });
    // Without the sheet the top's word draws nothing: the constants stand as with the word off.
    expect(read(false, true)).toMatchObject({ on: '0', top: 'vec2(1.0000, 0.0000)' });
  });

  it('adds no draw call, no triangle and no uniform, on as off', () => {
    const { on: _a, top: _b, ...on } = read(true, true);
    const { on: _c, top: _d, ...off } = read(true, false);
    expect(on).toEqual(off);
  });

  it('makes the stones\' program again at a change of level no more often than the sheet does', async () => {
    const was = [sheet.on, word.on];
    sheet.on = true;
    word.on = true;
    try {
      const room = buildLivingRoom(plan);
      const stones = stonesOf(room);
      for (const level of ['medium', 'low'] as const) {
        const before = stones.version;
        const stood = stones.defines?.FLAG_SHEET_ON;
        room.setQuality(level);
        await room.ready();
        expect(stones.version - before, level).toBe(stood === stones.defines?.FLAG_SHEET_ON ? 0 : 1);
        // Off High the sheet's guard is closed, so nothing lies under the sheet and no mark is drawn.
        expect(stones.defines?.FLAG_SHEET_ON, level).toBe('0');
      }
      room.dispose();
    } finally {
      [sheet.on, word.on] = was;
    }
  });
});
