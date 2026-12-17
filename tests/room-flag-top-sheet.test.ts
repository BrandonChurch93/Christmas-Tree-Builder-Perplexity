import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The hearth stone's top under its sheet (Decision (993) point 6; stone.flagSheet.top), on by its word at High
// (Decision (1004) point 3): on the flags' upward faces the sheet's broad read takes a lesser share of the tone,
// so the top is not smudged in patches wider than a flag. One constant of the stones' text: no file, no uniform,
// no draw call and no triangle. The rule's cleft marks stand aside for the sheet as before. No picture is drawn
// here: the drawings and their readings are told in the commits.
describe('the hearth stone\'s top under its sheet', () => {
  const plan = roomPlan('living');
  const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
  const sheet = roomSettings.living.stone.flagSheet as { on: boolean };
  const word = roomSettings.living.stone.flagSheet.top as { on: boolean };
  // The word as this head holds it: on by default (Decision (1004) point 3); off by its word gives the head
  // before it.
  const WORD_ON_BY_DEFAULT = true;
  const stonesOf = (room: ReturnType<typeof buildLivingRoom>): THREE.ShaderMaterial => {
    let found: THREE.ShaderMaterial | undefined;
    room.group.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (material && material.name === 'room fieldstone') found = material;
    });
    if (!found) throw new Error('the room has no fieldstone material');
    return found;
  };
  const read = (sheetOn: boolean, topOn: boolean): { calls: number; triangles: number; uniforms: string[]; top: string } => {
    const was = [sheet.on, word.on];
    sheet.on = sheetOn;
    word.on = topOn;
    try {
      const room = buildLivingRoom(plan);
      const stones = stonesOf(room);
      const got = { calls: room.drawCalls, triangles: room.triangles, uniforms: Object.keys(stones.uniforms).sort(), top: String(stones.defines?.FLAG_TOP) };
      room.dispose();
      return got;
    } finally {
      [sheet.on, word.on] = was;
    }
  };

  it('keeps its settings: its word and the broad read\'s share on the top', () => {
    expect(roomSettings.living.stone.flagSheet.top).toEqual({ on: WORD_ON_BY_DEFAULT, tone: 0.35 });
    // The marks' own measure is not touched, and no mark is drawn.
    expect(roomSettings.living.stone.flag.cleft.share).toBe(0);
  });

  it('with its word off the share is 1, which changes nothing, and it is read in one place, on upward faces of the flags alone', () => {
    expect(read(true, false).top).toBe('1.0000');
    expect(text.split('FLAG_TOP').length - 1).toBe(3);
    expect(text).toContain('mix(1.0, wide, FLAG_LOOK.x * (flag && n.y > 0.5 ? FLAG_TOP : 1.0))');
    // It stands inside the sheet's own guard: where the sheet is not read, at Medium and Low, the top's word
    // draws nothing.
    const from = text.indexOf('#if FLAG_SHEET_ON\n', text.indexOf('#if FLAG_SHEET_ON\n') + 1);
    const guarded = text.slice(from, text.indexOf('#endif\n', from));
    expect(guarded.split('FLAG_TOP').length - 1).toBe(2);
    // The rule's marks stand aside for the sheet as they did.
    expect(text).toContain('if (flag && n.y > 0.5 && !bySheet) {');
    expect(text).not.toContain('FLAG_TOP_ON');
  });

  it('on by its word the constant stands as the settings give it, and only under the sheet', () => {
    expect(read(true, true).top).toBe('0.3500');
    // Without the sheet the top's word draws nothing: the constant stands as with the word off.
    expect(read(false, true).top).toBe('1.0000');
  });

  it('adds no draw call, no triangle and no uniform, on as off', () => {
    const { top: _a, ...on } = read(true, true);
    const { top: _b, ...off } = read(true, false);
    expect(on).toEqual(off);
  });

  it('makes the stones\' program again at a change of level no more often than the sheet does', async () => {
    const was = [sheet.on, word.on];
    sheet.on = true;
    word.on = true;
    try {
      const room = buildLivingRoom(plan);
      const stones = stonesOf(room);
      for (const level of ['medium', 'low', 'high', 'medium'] as const) {
        const before = stones.version;
        const stood = stones.defines?.FLAG_SHEET_ON;
        room.setQuality(level);
        await room.ready();
        expect(stones.version - before, level).toBe(stood === stones.defines?.FLAG_SHEET_ON ? 0 : 1);
        // Off High the sheet's guard is closed, so nothing lies under the sheet.
        expect(stones.defines?.FLAG_SHEET_ON, level).toBe(level === 'high' ? '1' : '0');
        expect(stones.defines?.FLAG_TOP, level).toBe('0.3500');
      }
      room.dispose();
    } finally {
      [sheet.on, word.on] = was;
    }
  });
});
