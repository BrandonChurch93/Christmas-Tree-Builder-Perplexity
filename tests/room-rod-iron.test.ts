import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The drapes' rod as iron (Decisions (933) point 6 and (938) points 6 to 8; curtain.iron): at the nearest view by
// the star the rod and its ends were one black shape. Behind a word: the rod's mesh carries a mark, the text gives
// a marked place of the paint an iron's gleam at High and Medium and not at Low, each end is a round ball and a
// clip stands inboard of it. No uniform, no bake, no draw call. No picture is drawn here: the pictures and their
// readings are told in the commit.
describe('the drapes\' rod as iron', () => {
  const plan = roomPlan('living');
  const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
  const word = roomSettings.living.curtain.iron as { on: boolean };
  // The word as this head holds it: on, since the lead's eye took the ball and the bar and the clip's mend stood
  // to the builder's (Decision (948) points 4 to 6).
  const WORD_ON_BY_DEFAULT = true;
  const DEFAULT = WORD_ON_BY_DEFAULT ? '1' : '0';
  const materials = (room: ReturnType<typeof buildLivingRoom>): THREE.ShaderMaterial[] => {
    const seen = new Set<THREE.ShaderMaterial>();
    room.group.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (material && material.defines && 'SHELF_SHADE' in material.defines) seen.add(material);
    });
    return [...seen];
  };
  const rodOf = (room: ReturnType<typeof buildLivingRoom>): THREE.Mesh => {
    let found: THREE.Mesh | undefined;
    room.group.traverse((o) => { if (o.name === 'drape rod and rings') found = o as THREE.Mesh; });
    if (!found) throw new Error('the room has no drape rod');
    return found;
  };
  /** The room built with the word as given: what the test reads of it, and the word put back. */
  const built = (on: boolean): { triangles: number; drawCalls: number; at: number[]; marks: number[]; normal: number[] } => {
    const was = word.on;
    // Restated when the fire irons went on by default (Decision (959) point 6): the counts below are the rod's
    // own, so the room is built with the irons' word off, and tests/room-fire-irons.test.ts holds the irons.
    const irons = roomSettings.living.fireIrons as { on: boolean };
    const ironsWas = irons.on;
    word.on = on;
    irons.on = false;
    try {
      const room = buildLivingRoom(plan);
      const g = rodOf(room).geometry;
      const got = {
        triangles: room.triangles,
        drawCalls: room.drawCalls,
        at: Array.from(g.getAttribute('position').array as Float32Array),
        marks: Array.from(g.getAttribute('uv').array as Float32Array),
        normal: Array.from(g.getAttribute('normal').array as Float32Array),
      };
      room.dispose();
      return got;
    } finally {
      word.on = was;
      irons.on = ironsWas;
    }
  };
  // Counted on this head with the word off (MEASURED by this test's own first run): the room's triangles, the
  // triangles of the rod's mesh, and those of one box at a rod's end as it stood.
  // Restated at Decision (1039) point 1, said aloud to the lead: 47,549 before the right case's moulded head
  // went on by the lead's ruling; the head costs 100 triangles.
  const TRIANGLES_OFF = 47649;
  const ROD_TRIANGLES_OFF = 1216;
  const BOX_TRIANGLES = 588;
  const span = (at: number[], way: number): number => {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = way; i < at.length; i += 3) { lo = Math.min(lo, at[i]!); hi = Math.max(hi, at[i]!); }
    return hi - lo;
  };

  it('stands at the values named before its one drawing, the clip at its one mend of form, its word as the lead ruled it', () => {
    expect(roomSettings.living.curtain.iron).toEqual({ on: WORD_ON_BY_DEFAULT, gleam: 0.1, power: 36, ball: 0.024, plate: [0.018, 0.005], collar: [0.004, 0.012], inboard: 0.072 });
    // The mend (Decision (948) point 4): the plate is no broader than the collar, so that no lobe hangs under it,
    // and the clip stands inboard until the drape's head meets it: the collar ends short of the drape's edge,
    // which stands 0.08 m inboard of the ball's middle.
    const iron = roomSettings.living.curtain.iron;
    expect(iron.plate[0]).toBeLessThanOrEqual(roomSettings.living.curtain.rod[0] + iron.collar[0]);
    expect(iron.inboard + iron.collar[1] / 2).toBeLessThanOrEqual(0.08);
    expect(iron.inboard - iron.collar[1] / 2 - iron.ball).toBeGreaterThan(1.5 * iron.ball);
    // An iron's gleam is stronger and tighter than the paint's, and the paint's own stands where it stood.
    expect(roomSettings.living.surfaces.paintShine).toEqual([0.014, 30]);
  });

  it('is two constants on every material of the surface text, and no uniform', () => {
    const room = buildLivingRoom(plan);
    const all = materials(room);
    expect(all.length).toBeGreaterThan(10);
    for (const m of all) {
      expect(m.defines?.ROD_IRON_ON).toBe(DEFAULT);
      expect(m.defines?.ROD_IRON).toBe('vec2(0.1000, 36.0000)');
    }
    expect(text).not.toMatch(/uniform\s+\w+\s+ROD_IRON/);
    expect(text).not.toMatch(/uniform\s+\w+\s+uRodIron\b/);
    expect(text).not.toMatch(/uniform\s+\w+\s+uIron/);
    room.dispose();
  });

  it('stands whole inside its guard in the text: one place, the paint\'s own line untouched before it', () => {
    expect(text.split('#if ROD_IRON_ON\n').length - 1).toBe(1);
    const from = text.indexOf('#if ROD_IRON_ON\n');
    const guarded = text.slice(from, text.indexOf('#endif\n', from));
    expect(guarded).toContain('    if (vUv.y > 1.5) { gloss = ROD_IRON.x; power = ROD_IRON.y; }\n');
    // The line before the guard is the paint's as it stood, to the letter.
    expect(text.slice(0, from).endsWith('    albedo *= 0.8 + 0.4 * fbm(uv * vec2(3.0, 40.0)); gloss = uPaintShine.x; power = uPaintShine.y;\n')).toBe(true);
    // No line of the text names the iron's numbers outside the guard.
    const shader = text.slice(text.indexOf('precision highp float;'), text.indexOf('const OUTSIDE = '));
    expect(shader.split('ROD_IRON.').length - 1).toBe(2);
  });

  it('off by its word the rod is as it stood: no mark, a box at each end, and the room\'s count of triangles', () => {
    const off = built(false);
    expect(off.marks.every((v) => v === 0)).toBe(true);
    // The ends as they stood are boxes of 0.05 m: the rod's mesh is 0.05 m high.
    expect(span(off.at, 1)).toBeCloseTo(0.05, 6);
    expect(off.drawCalls).toBe(54);
    expect(off.triangles).toBe(TRIANGLES_OFF);
    expect(off.at.length / 9).toBe(ROD_TRIANGLES_OFF);
  });

  it('on by its word every corner of the rod\'s mesh carries the iron\'s mark, in the same one draw', () => {
    const on = built(true);
    expect(on.marks.length).toBe((on.at.length / 3) * 2);
    for (let i = 0; i < on.marks.length; i += 2) {
      expect(on.marks[i]).toBe(0);
      expect(on.marks[i + 1]).toBe(2);
    }
    expect(on.drawCalls).toBe(54);
    // Two balls of 24 round by 16, two plates and two collars of 24 sides, in place of the two boxes.
    const more = 2 * (24 * (2 * 16 - 2) + 4 * 24 + 4 * 24);
    expect(on.at.length / 9).toBe(ROD_TRIANGLES_OFF - 2 * BOX_TRIANGLES + more);
    expect(on.triangles).toBe(TRIANGLES_OFF - 2 * BOX_TRIANGLES + more);
  });

  it('on by its word each end is a round ball of its own radius, and the rod has not moved', () => {
    const off = built(false);
    const on = built(true);
    const c = roomSettings.living.curtain.iron;
    // The mesh is as high as the ball and no higher: the plate and the collar are smaller than it.
    expect(span(on.at, 1)).toBeCloseTo(2 * c.ball, 6);
    expect(c.plate[0]).toBeLessThan(c.ball);
    // The rod's own numbers come first in the mesh (10 sides, 12 corners a side, 3 numbers a corner) and are the
    // same, number for number: the rod is not moved.
    const rodCorners = 10 * 12 * 3;
    expect(on.at.slice(0, rodCorners)).toEqual(off.at.slice(0, rodCorners));
    // Every corner of a ball lies on the ball: the last corners of the mesh's first end, counted from the rod.
    const ballCorners = 24 * (2 * 16 - 2) * 3;
    const ball = on.at.slice(rodCorners, rodCorners + ballCorners * 3);
    const normal = on.normal.slice(rodCorners, rodCorners + ballCorners * 3);
    // A corner less its normal times the radius is the ball's middle, the same for every corner.
    const mid = [ball[0]! - normal[0]! * c.ball, ball[1]! - normal[1]! * c.ball, ball[2]! - normal[2]! * c.ball];
    for (let i = 0; i < ball.length; i += 3) {
      for (let k = 0; k < 3; k++) expect(ball[i + k]! - normal[i + k]! * c.ball).toBeCloseTo(mid[k]!, 5);
      const l = Math.sqrt(normal[i]! * normal[i]! + normal[i + 1]! * normal[i + 1]! + normal[i + 2]! * normal[i + 2]!);
      expect(l).toBeCloseTo(1, 5);
    }
  });

  it('gleams at High and Medium and not at Low, on the paint\'s program alone', () => {
    const steps: ['high' | 'medium' | 'low', string][] = [['high', '1'], ['low', '0'], ['medium', '1'], ['low', '0'], ['low', '0'], ['high', '1']];
    const was = word.on;
    word.on = true;
    try {
      const room = buildLivingRoom(plan);
      const all = materials(room);
      const paint = all.find((m) => m.name === 'room darkPaint');
      if (!paint) throw new Error('the room has no paint material');
      const others = all.filter((m) => m !== paint);
      expect(paint.defines?.ROD_IRON_ON).toBe('1');
      for (const [level, value] of steps) {
        const before = paint.version;
        const stood = paint.defines?.ROD_IRON_ON;
        room.setQuality(level);
        expect(paint.defines?.ROD_IRON_ON, level).toBe(value);
        // The program is made again only when the word changes.
        expect(paint.version - before, level).toBe(stood === value ? 0 : 1);
        for (const m of others) expect(m.defines?.ROD_IRON_ON, level).toBe('1');
      }
      room.dispose();
    } finally {
      word.on = was;
    }
  });

  // Restated when the fire irons went on by default (Decision (959) point 6): the irons wear the same guard, so
  // the sense "no iron, no program made again" needs their word off too.
  it('with its word off, and the fire irons\' word off, no level makes the paint\'s program again', () => {
    const was = word.on;
    const irons = roomSettings.living.fireIrons as { on: boolean };
    const ironsWas = irons.on;
    word.on = false;
    irons.on = false;
    try {
      const room = buildLivingRoom(plan);
      const paint = materials(room).find((m) => m.name === 'room darkPaint');
      if (!paint) throw new Error('the room has no paint material');
      const before = paint.version;
      for (const level of ['high', 'low', 'medium', 'low'] as const) {
        room.setQuality(level);
        expect(paint.defines?.ROD_IRON_ON).toBe('0');
        expect(paint.version).toBe(before);
      }
      room.dispose();
    } finally {
      word.on = was;
      irons.on = ironsWas;
    }
  });
});
