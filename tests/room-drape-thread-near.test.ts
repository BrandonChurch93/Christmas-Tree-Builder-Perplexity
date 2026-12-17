import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The drapes' thread for a near lens (Decisions (951) point 7 and (954) point 8; curtain.threadNear), on by its
// word at High (Decision (968) point 4): an even thread of the linen drawn only where it stands broad enough on the screen, whole at
// 3 pixels and gone at 2, at High only (the second drawing, Decision (964) point 3), each thread with a little
// wander and a tone of its own (the third and last, Decision (966) point 3). A constant of the text: no uniform, no texture, no draw call. No picture
// is drawn here: the pictures and their readings are told in the commit.
describe('the drapes\' thread for a near lens', () => {
  const plan = roomPlan('living');
  const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
  const word = roomSettings.living.curtain.threadNear as { on: boolean };
  // The word as this head holds it: on by default at High (Decision (968) point 4); off by its word gives the head before it.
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

  it('keeps its settings: its word, a thread of 1.4 mm, the old slubs\' lengths, its strength, its slub, its wander and its tone', () => {
    const c = roomSettings.living.curtain;
    expect(c.threadNear).toEqual({ on: WORD_ON_BY_DEFAULT, mark: [0.0014, 0.0056, 0.02], strength: 0.16, slub: 0.35, wander: [1.1, 6, 0.014, 0.05], tone: 0.6, down: 0.8 });
    // The old thread is not touched: off, its mark and its strength as they stood.
    expect(c.thread).toEqual({ on: false, mark: [0.003, 0.014, 0.05], strength: 0.14 });
    // The thick places keep the old mark's own shares of each other, 14 to 50, at four tenths of their size.
    expect(c.threadNear.mark[2] / c.threadNear.mark[1]).toBeCloseTo(c.thread.mark[2] / c.thread.mark[1], 6);
    expect(c.threadNear.mark[1] / c.thread.mark[1]).toBeCloseTo(0.4, 6);
    // A slub is an unevenness of the thread: under half its weight, so no thread is ever turned over or gone.
    expect(c.threadNear.slub).toBeGreaterThan(0);
    expect(c.threadNear.slub).toBeLessThan(0.5);
    // Two threads at their crowns and both slubs at their most: the cloth's light is never taken under a half.
    expect(2 * c.threadNear.strength * (1 + c.threadNear.slub)).toBeLessThan(0.5);
    // The tone lies on the crown alone, so it takes nothing more in the gap; at the crown it adds at most this.
    expect(2 * c.threadNear.strength * (1 + c.threadNear.slub + c.threadNear.tone)).toBeLessThan(0.7);
    // The wander: the threads beside one another never cross. The noise climbs at most 1.5 a cell, twice the
    // wander over its cell of threads: under 1 keeps every thread in its order, 0.55 keeps it over 4 tenths broad.
    const [by, over, across, down] = c.threadNear.wander;
    expect((3 * by) / over).toBeLessThanOrEqual(0.55 + 1e-9);
    // Its lengths are the old thread's own two, and a thread leans by a third at the very most.
    expect([across, down]).toEqual([c.thread.mark[1], c.thread.mark[2]]);
    expect((3 * by * c.threadNear.mark[0]) / across).toBeLessThanOrEqual(0.33 + 1e-9);
  });

  it('stands once in the text, guarded, a constant and no uniform, before the old thread which stays as it was', () => {
    expect(text.split('#if DRAPE_THREAD_NEAR\n').length - 1).toBe(1);
    const from = text.indexOf('#if DRAPE_THREAD_NEAR\n');
    const guarded = text.slice(from, text.indexOf('#endif\n', from));
    // The fade: gone where a thread is 2 steps of the screen broad or less, as the lead named it, and whole at
    // 3 steps, since an even thread under 2 steps would show as false bands.
    expect(guarded).toContain('float nearWeft = clamp(DRAPE_THREAD.x / max(fwidth(p.y), 0.00001) - 2.0, 0.0, 1.0);');
    // Across the cloth the step is taken over the floor, so a fold's flank cannot make a stretched mark count
    // as broad (the one mend of the first drawing: 1,457 pixels of one flank stood over 2 levels at the first view).
    expect(guarded).toContain('float nearWarp = clamp(DRAPE_THREAD.x / max(length(vec2(fwidth(p.x), fwidth(p.z))), 0.00001) - 2.0, 0.0, 1.0);');
    expect(guarded).not.toContain('fwidth(along)');
    // Where both are gone the cloth's light is not touched at all.
    expect(guarded).toContain('if (nearWeft + nearWarp > 0.0) {');
    expect(guarded).not.toMatch(/gl_FragCoord|uThread/);
    // The thread is even: a crown and a gap to a thread, as much over the cloth's tone as under it, so the
    // cloth's light is not moved on the whole.
    expect(guarded).toContain('float crownWeft = abs(fract(runWeft) - 0.5) * 2.0;');
    expect(guarded).toContain('crownWeft = 2.0 * crownWeft * crownWeft * (3.0 - 2.0 * crownWeft) - 1.0;');
    expect(guarded).toContain('crownWarp = 2.0 * crownWarp * crownWarp * (3.0 - 2.0 * crownWarp) - 1.0;');
    // A slub is one thread's own weight: each thread is told apart a quarter past its crown, where it adds
    // nothing, and takes one row of the noise and no share of its neighbour's.
    expect(guarded).toContain('floor(runWeft + 0.25)');
    expect(guarded).toContain('floor(runWarp + 0.25) + 31.0');
    // The wander moves a thread's place before its crown is taken, by the cloth's own place and no other.
    expect(guarded).toContain('runWeft += DRAPE_WANDER.x * (2.0 * vnoise(vec2(along / DRAPE_WANDER.z, runWeft / DRAPE_WANDER.y + 11.0)) - 1.0);');
    expect(guarded).toContain('runWarp += DRAPE_WANDER.x * (2.0 * vnoise(vec2(runWarp / DRAPE_WANDER.y + 57.0, p.y / DRAPE_WANDER.w)) - 1.0);');
    expect(guarded.indexOf('runWarp += DRAPE_WANDER.x')).toBeLessThan(guarded.indexOf('float crownWeft ='));
    // A thread's own tone: told apart in the gap, where it is nothing, and laid on the crown.
    expect(guarded).toContain('floor(runWeft + 0.5) + 71.0)) - 1.0) * (0.5 + 0.5 * crownWeft);');
    expect(guarded).toContain('floor(runWarp + 0.5) + 113.0, p.y / DRAPE_THREAD.z + 2.7)) - 1.0) * (0.5 + 0.5 * crownWarp);');
    expect(guarded.split('vnoise(').length - 1).toBe(6);
    expect(guarded).not.toMatch(/uTime|uClock|gl_FragCoord/);
    expect(guarded).toContain('lit *= 1.0 + DRAPE_THREAD.w * ((crownWeft * slubWeft + toneWeft) * nearWeft + DRAPE_DOWN * (crownWarp * slubWarp + toneWarp) * nearWarp);');
    expect(text).not.toMatch(/uniform\s+\w+\s+(uThreadNear|uDrapeThread|DRAPE_THREAD)/);
    // The old thread's own lines follow, as they stood.
    expect(text.indexOf('    if (uThread.w > 0.0) {\n')).toBeGreaterThan(from);
    expect(text).toContain('float seenWeft = clamp(2.0 * uThread.x / max(fwidth(p.y), 0.00001) - 1.0, 0.0, 1.0);');
  });

  it('is whole at 3 pixels a thread and gone at 2: gone at the hero lens and a 4K first view, whole at the nearest', () => {
    const mark = roomSettings.living.curtain.threadNear.mark[0];
    // The text's own fade, by how much of the cloth one pixel covers (metres).
    const seen = (step: number): number => Math.min(1, Math.max(0, mark / Math.max(step, 0.00001) - 2));
    expect(seen(mark / 3)).toBeCloseTo(1, 9);
    expect(seen(mark / 2)).toBeCloseTo(0, 9);
    expect(seen(mark)).toBe(0);
    expect(seen(mark / 2.5)).toBeCloseTo(0.5, 6);
    // The builder's own frames: about 4 mm a pixel at the hero lens 1600 across, 1.0 mm or more at a 4K first
    // view (REASONED), about 0.45 mm at the nearest frame (MEASURED off the first drawing).
    expect(seen(0.004)).toBe(0);
    expect(seen(0.001)).toBe(0);
    expect(seen(0.00045)).toBe(1);
  });

  it('the even thread adds as much as it takes: its crown and its gap are a like share over and under the tone', () => {
    // The text's own crown, read here over one thread in 1000 steps: 1 at the crown, -1 at the gap, nothing a
    // quarter either side, and nothing on the whole.
    const crown = (run: number): number => {
      const t = Math.abs((run - Math.floor(run)) - 0.5) * 2;
      return 2 * t * t * (3 - 2 * t) - 1;
    };
    expect(crown(0)).toBe(1);
    expect(crown(0.5)).toBe(-1);
    expect(crown(0.25)).toBeCloseTo(0, 12);
    expect(crown(0.75)).toBeCloseTo(0, 12);
    let sum = 0;
    for (let i = 0; i < 1000; i += 1) sum += crown((i + 0.5) / 1000);
    expect(Math.abs(sum / 1000)).toBeLessThan(1e-9);
  });

  it('with its word off no level makes the cloth\'s program again, and the word stands at 0', () => {
    const was = word.on;
    // Restated when the drapes' hem went on by default (Decision (972) point 5): the hem's word makes the same
    // program again at the same change of level (tests/room-drape-hem.test.ts holds that rule), so it is taken
    // off here too.
    const hem = roomSettings.living.curtain.hem as { on: boolean };
    const hemWas = hem.on;
    word.on = false;
    hem.on = false;
    try {
      const room = buildLivingRoom(plan);
      const all = materials(room);
      const linen = linenOf(all);
      const made = all.map((m) => m.version);
      expect(linen.defines?.DRAPE_THREAD).toBe('vec4(0.00140, 0.00560, 0.02000, 0.1600)');
      expect(linen.defines?.DRAPE_SLUB).toBe('0.3500');
      expect(linen.defines?.DRAPE_WANDER).toBe('vec4(1.1000, 6.0000, 0.01400, 0.05000)');
      expect(linen.defines?.DRAPE_TONE).toBe('0.6000');
      expect(linen.defines?.DRAPE_DOWN).toBe('0.8000');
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
      hem.on = hemWas;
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
