import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The drapes' hem (Decisions (966) point 7 and (968) point 6; curtain.hem), on by its word at High (Decision
// (972) point 5): the foot of a
// drape is sewn, a light line where the cloth turned up behind ends, and near one row of stitches under it. At
// High only. Constants of the text: no uniform, no texture, no draw call, no triangle. No picture is drawn here:
// the one drawing and its readings are told in the commit.
describe('the drapes\' hem', () => {
  const plan = roomPlan('living');
  const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
  const word = roomSettings.living.curtain.hem as { on: boolean };
  const thread = roomSettings.living.curtain.threadNear as { on: boolean };
  // The word as this head holds it: on by default at High (Decision (972) point 5); off by its word gives the
  // head before it.
  const WORD_ON_BY_DEFAULT = true;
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

  it('keeps its settings: its word, the hem\'s height, the line\'s two widths, its strength and the stitch', () => {
    expect(roomSettings.living.curtain.hem).toEqual({ on: WORD_ON_BY_DEFAULT, high: 0.068, ridge: [0.0015, 0.006], strength: 0.2, stitch: [0.003, 0.004, 0.0012, 0.15] });
  });

  it('stands once in the text, guarded, constants and no uniform, before the near thread', () => {
    expect(text.split('#if DRAPE_HEM_ON\n').length - 1).toBe(1);
    const from = text.indexOf('#if DRAPE_HEM_ON\n');
    const guarded = text.slice(from, text.indexOf('#endif\n', from));
    expect(text.indexOf('#if DRAPE_THREAD_NEAR\n')).toBeGreaterThan(from);
    expect(guarded).toContain('float over = p.y - DRAPE_HEM.x;');
    // Over the line and under the stitches' row the cloth's light is not touched.
    expect(guarded).toContain('if (over < sharp && over > -soft - DRAPE_STITCH.y - DRAPE_STITCH.z) {');
    expect(guarded).toContain('lit *= 1.0 + hem;');
    // By the cloth's own place: no time and no place on the screen in it.
    expect(guarded).not.toMatch(/uTime|gl_FragCoord/);
    expect(text).not.toMatch(/uniform [a-z0-9]+ u(Hem|Stitch)/);
    const room = buildLivingRoom(plan);
    const linen = linenOf(materials(room));
    // The hem's top over the floor: the drape's foot at 0.015 m and the hem 0.068 m over it.
    expect(linen.defines?.DRAPE_HEM).toBe('vec4(0.0830, 0.00150, 0.00600, 0.2000)');
    expect(linen.defines?.DRAPE_STITCH).toBe('vec4(0.00300, 0.00400, 0.00120, 0.1500)');
    room.dispose();
  });

  it('adds the same light at every lens: a line narrower than a step and a half is so much broader and as much weaker', () => {
    const [up, down] = roomSettings.living.curtain.hem.ridge;
    const strength = roomSettings.living.curtain.hem.strength;
    const smooth = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    // The text's own line, summed up the cloth in steps of a hundredth of a millimetre, for a pixel so large.
    const sum = (step: number): number => {
      const sharp = Math.max(up, 0.75 * step);
      const soft = Math.max(down, 0.75 * step);
      let all = 0;
      for (let over = -soft; over < sharp; over += 0.00001) {
        const line = over > 0 ? 1 - smooth(0, sharp, over) : 1 - smooth(0, soft, -over);
        all += strength * line * (up + down) / (sharp + soft) * 0.00001;
      }
      return all;
    };
    const near = sum(0.0005);
    expect(near).toBeCloseTo(strength * (up + down) / 2, 5);
    for (const step of [0.0015, 0.004, 0.01, 0.02]) expect(sum(step) / near, String(step)).toBeCloseTo(1, 2);
    // At the farthest of those the line reaches 15 mm over the hem's top: still within the drape's lowest 0.10 m.
    expect(0.015 + roomSettings.living.curtain.hem.high + 0.75 * 0.02).toBeLessThan(0.1);
  });

  it('a stitch is whole at 3 pixels long and gone at 2: gone at the hero lens of a 4K window, whole at the low frame', () => {
    const long = roomSettings.living.curtain.hem.stitch[0];
    const seen = (step: number): number => Math.min(1, Math.max(0, long / Math.max(step, 0.00001) - 2));
    expect(seen(long / 3)).toBeCloseTo(1, 9);
    expect(seen(long / 2)).toBeCloseTo(0, 9);
    // The builder's own frames: about 4 mm a pixel at the hero lens 1600 across and so about 1.5 mm at a 4K
    // window (REASONED); about 0.65 mm at the low frame of a 4K window (MEASURED off the drawing: the hem's 0.068 m
    // stands about 105 pixels).
    expect(seen(0.004)).toBe(0);
    expect(seen(0.0015)).toBe(0);
    expect(seen(0.00065)).toBe(1);
  });

  it('with its word off no level makes the cloth\'s program again for it, and the word stands at 0', () => {
    const was = [word.on, thread.on];
    word.on = false;
    thread.on = false;
    try {
      const room = buildLivingRoom(plan);
      const linen = linenOf(materials(room));
      for (const level of ['high', 'low', 'medium', 'low', 'high'] as const) {
        const before = linen.version;
        room.setQuality(level);
        expect(linen.defines?.DRAPE_HEM_ON, level).toBe('0');
        expect(linen.version, level).toBe(before);
      }
      room.dispose();
    } finally {
      word.on = was[0]!;
      thread.on = was[1]!;
    }
  });

  it('on by its word it is drawn at High only, and with the near thread on too the program is still made again once', () => {
    const steps: ['high' | 'medium' | 'low', string][] = [['high', '1'], ['medium', '0'], ['low', '0'], ['high', '1'], ['low', '0'], ['medium', '0']];
    const was = [word.on, thread.on];
    try {
      for (const withThread of [false, true]) {
        word.on = true;
        thread.on = withThread;
        const room = buildLivingRoom(plan);
        const linen = linenOf(materials(room));
        for (const [level, value] of steps) {
          const before = linen.version;
          const stood = linen.defines?.DRAPE_HEM_ON;
          room.setQuality(level);
          expect(linen.defines?.DRAPE_HEM_ON, level).toBe(value);
          expect(linen.defines?.DRAPE_THREAD_NEAR, level).toBe(withThread ? value : '0');
          expect(linen.version - before, level).toBe(stood === value ? 0 : 1);
        }
        room.dispose();
      }
    } finally {
      word.on = was[0]!;
      thread.on = was[1]!;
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
