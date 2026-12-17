import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The drapes' thread for a near lens (Decisions (951) point 7 and (954) point 8; curtain.threadNear), behind a
// word that is off: a thread of the linen drawn only where it stands broad enough on the screen, whole at 2
// pixels and gone at 1, at High only. A constant of the text: no uniform, no texture, no draw call. No picture
// is drawn here: the pictures and their readings are told in the commit.
describe('the drapes\' thread for a near lens', () => {
  const plan = roomPlan('living');
  const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
  const word = roomSettings.living.curtain.threadNear as { on: boolean };
  // The word as this head holds it: off, until the lead's eye has passed the sheet.
  const WORD_ON_BY_DEFAULT = false;
  const materials = (room: ReturnType<typeof buildLivingRoom>): THREE.ShaderMaterial[] => {
    const seen = new Set<THREE.ShaderMaterial>();
    room.group.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (material && material.defines && 'SHELF_SHADE' in material.defines) seen.add(material);
    });
    return [...seen];
  };
  const linenOf = (all: THREE.ShaderMaterial[]): THREE.ShaderMaterial => {
    const linen = all.find((m) => m.name === 'room linen');
    if (!linen) throw new Error('the room has no linen material');
    return linen;
  };

  it('keeps its settings: off, a yarn of 1.2 mm in the old mark\'s shares, the old thread\'s strength', () => {
    const c = roomSettings.living.curtain;
    expect(c.threadNear).toEqual({ on: WORD_ON_BY_DEFAULT, mark: [0.0012, 0.0056, 0.02], strength: 0.14 });
    // The old thread is not touched: off, its mark and its strength as they stood.
    expect(c.thread).toEqual({ on: false, mark: [0.003, 0.014, 0.05], strength: 0.14 });
    expect(c.threadNear.strength).toBeLessThanOrEqual(c.thread.strength);
    // The shares are the old mark's own, 3 to 14 to 50.
    expect(c.threadNear.mark[1] / c.threadNear.mark[0]).toBeCloseTo(c.thread.mark[1] / c.thread.mark[0], 6);
    expect(c.threadNear.mark[2] / c.threadNear.mark[0]).toBeCloseTo(c.thread.mark[2] / c.thread.mark[0], 6);
  });

  it('stands once in the text, guarded, a constant and no uniform, before the old thread which stays as it was', () => {
    expect(text.split('#if DRAPE_THREAD_NEAR\n').length - 1).toBe(1);
    const from = text.indexOf('#if DRAPE_THREAD_NEAR\n');
    const guarded = text.slice(from, text.indexOf('#endif\n', from));
    // The fade as the lead named it: whole where a thread is 2 steps of the screen broad, gone at 1 step.
    expect(guarded).toContain('float nearWeft = clamp(DRAPE_THREAD.x / max(fwidth(p.y), 0.00001) - 1.0, 0.0, 1.0);');
    // Across the cloth the step is taken over the floor, so a fold's flank cannot make a stretched mark count
    // as broad (the one mend of the first drawing: 1,457 pixels of one flank stood over 2 levels at the first view).
    expect(guarded).toContain('float nearWarp = clamp(DRAPE_THREAD.x / max(length(vec2(fwidth(p.x), fwidth(p.z))), 0.00001) - 1.0, 0.0, 1.0);');
    expect(guarded).not.toContain('fwidth(along)');
    // Where both are gone the cloth's light is not touched at all.
    expect(guarded).toContain('if (nearWeft + nearWarp > 0.0) {');
    expect(guarded).not.toMatch(/gl_FragCoord|uThread/);
    expect(text).not.toMatch(/uniform\s+\w+\s+(uThreadNear|uDrapeThread|DRAPE_THREAD)/);
    // The old thread's own lines follow, as they stood.
    expect(text.indexOf('    if (uThread.w > 0.0) {\n')).toBeGreaterThan(from);
    expect(text).toContain('float seenWeft = clamp(2.0 * uThread.x / max(fwidth(p.y), 0.00001) - 1.0, 0.0, 1.0);');
  });

  it('is whole at 2 pixels a thread and gone at 1: gone at the hero lens and a 4K first view, whole at the nearest', () => {
    const mark = roomSettings.living.curtain.threadNear.mark[0];
    // The text's own fade, by how much of the cloth one pixel covers (metres).
    const seen = (step: number): number => Math.min(1, Math.max(0, mark / Math.max(step, 0.00001) - 1));
    expect(seen(mark / 2)).toBe(1);
    expect(seen(mark)).toBe(0);
    expect(seen(mark * 0.75)).toBeCloseTo(1 / 3, 6);
    // REASONED from the builder's own frames: about 4 mm a pixel at the hero lens 1600 across, about 1.7 mm at
    // a 4K first view, about 0.6 mm at the nearest view.
    expect(seen(0.004)).toBe(0);
    expect(seen(0.0017)).toBe(0);
    expect(seen(0.0006)).toBe(1);
  });

  it('with its word off no level makes the cloth\'s program again, and the word stands at 0', () => {
    const was = word.on;
    word.on = false;
    try {
      const room = buildLivingRoom(plan);
      const all = materials(room);
      const linen = linenOf(all);
      const made = all.map((m) => m.version);
      expect(linen.defines?.DRAPE_THREAD).toBe('vec4(0.00120, 0.00560, 0.02000, 0.1400)');
      for (const level of ['high', 'low', 'medium', 'low', 'high'] as const) {
        const before = linen.version;
        room.setQuality(level);
        expect(linen.defines?.DRAPE_THREAD_NEAR, level).toBe('0');
        expect(linen.version, level).toBe(before);
      }
      // No other material was made again for the thread either: only what the levels already made again.
      const after = all.map((m) => m.version);
      expect(after[all.indexOf(linen)]).toBe(made[all.indexOf(linen)]);
      room.dispose();
    } finally {
      word.on = was;
    }
  });

  it('on by its word it is drawn at High only, and the cloth\'s program is made again only when that changes', () => {
    const steps: ['high' | 'medium' | 'low', string][] = [['high', '1'], ['medium', '0'], ['low', '0'], ['high', '1'], ['low', '0'], ['medium', '0']];
    const was = word.on;
    word.on = true;
    try {
      const room = buildLivingRoom(plan);
      const linen = linenOf(materials(room));
      for (const [level, value] of steps) {
        const before = linen.version;
        const stood = linen.defines?.DRAPE_THREAD_NEAR;
        room.setQuality(level);
        expect(linen.defines?.DRAPE_THREAD_NEAR, level).toBe(value);
        expect(linen.version - before, level).toBe(stood === value ? 0 : 1);
      }
      room.dispose();
    } finally {
      word.on = was;
    }
  });

  it('adds no draw call, no triangle and no uniform to the cloth', () => {
    const read = (on: boolean): { calls: number; triangles: number; uniforms: string[] } => {
      const was = word.on;
      word.on = on;
      try {
        const room = buildLivingRoom(plan);
        const got = { calls: room.drawCalls, triangles: room.triangles, uniforms: Object.keys(linenOf(materials(room)).uniforms).sort() };
        room.dispose();
        return got;
      } finally {
        word.on = was;
      }
    };
    expect(read(true)).toEqual(read(false));
  });
});
