import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import config from '../config/showcase.json';
import { lookOn, setLook } from '../src/core/lookSettings';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The fire irons on the hearth (Decisions (948) point 7 and (951) point 5; fireIrons): at the low frame the stand
// was a flat box on a stick, a drum and six sided stems on a twelve sided base, one black shape in the paint.
// Behind a word that is off: turned and wrought iron inside the plan's same box, in the same one draw, wearing
// a mark of their own beside the rod's, with a gleam eased for the fire a step away (Decision (954) point 5):
// one line of the surface text inside the rod's guard and one constant. No uniform, no texture, no draw call
// more. No picture is drawn here: the pictures and their readings are told in the commit.
describe('the fire irons on the hearth', () => {
  const plan = roomPlan('living');
  const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
  const word = roomSettings.living.fireIrons as { on: boolean };
  const rodWord = roomSettings.living.curtain.iron as { on: boolean };
  // The word as this head holds it: on (Decision (959) point 6). The lead's eye took the form, the gleam's one
  // mend held its bar, and the trimmed make stands under the room's bound of triangles at each level.
  const WORD_ON_BY_DEFAULT = true;
  const ironsOf = (room: ReturnType<typeof buildLivingRoom>): THREE.Mesh => {
    let found: THREE.Mesh | undefined;
    room.group.traverse((o) => { if (o.name === 'fire irons') found = o as THREE.Mesh; });
    if (!found) throw new Error('the room has no fire irons');
    return found;
  };
  /** The room built with the two words as given: what the test reads of it, and the words put back. */
  const built = (on: boolean, rod = rodWord.on): { triangles: number; drawCalls: number; at: number[]; marks: number[]; normal: number[]; word: string; material: string } => {
    const was = [word.on, rodWord.on];
    word.on = on;
    rodWord.on = rod;
    try {
      const room = buildLivingRoom(plan);
      const m = ironsOf(room);
      const g = m.geometry;
      const got = {
        triangles: room.triangles,
        drawCalls: room.drawCalls,
        at: Array.from(g.getAttribute('position').array as Float32Array),
        marks: Array.from(g.getAttribute('uv').array as Float32Array),
        normal: Array.from(g.getAttribute('normal').array as Float32Array),
        word: String((m.material as THREE.ShaderMaterial).defines?.ROD_IRON_ON),
        material: (m.material as THREE.ShaderMaterial).name,
      };
      room.dispose();
      return got;
    } finally {
      word.on = was[0]!;
      rodWord.on = was[1]!;
    }
  };
  // Counted on this head with the word off (MEASURED by this test's own first run): the room's triangles and
  // those of the irons' mesh; the shovel's box stood in the piece's gathered boxes, 12 triangles more.
  // Restated at Decision (1039) point 1, said aloud to the lead: 48,197 before the right case's moulded head
  // went on by the lead's ruling; the head costs 100 triangles.
  const TRIANGLES_OFF = 48297;
  const IRONS_TRIANGLES_OFF = 200;
  // Restated at the trim of the make (Decision (959) points 2 and 3): it was 2,256. The foot has no underside,
  // a rod's end buried in another piece is left open, a small knob is 10 by 5, a stem 8 sides, the foot 24 and
  // the brush 16.
  const IRONS_TRIANGLES_ON = 1376;
  // The room's triangles at each level with the word on and the fir's shoots on the mantel (MEASURED by this
  // test's own first run): 335 under the bound of 260,000 at High.
  // Restated at Decision (1039) point 1, said aloud to the lead as Decision (1022) point 2 (i) ruled: the right
  // case's moulded head is on and costs 100 triangles at each level (they stood at 259,665, 93,832 and 43,795),
  // so the room stands 235 under the bound at High, and the line below reads 200 and more under where it read
  // 300. The bound itself is not moved.
  const [HIGH_ON, MEDIUM_ON, LOW_ON] = [259765, 93932, 43895];
  const box = plan.boxes.find((b) => b.name === 'fire tools')!;

  it('stands at the values named before its one drawing, its word as the lead ruled it', () => {
    expect(roomSettings.living.fireIrons).toEqual({
      on: WORD_ON_BY_DEFAULT,
      gleam: 0.016,
      power: 36,
      round: { foot: 24, stem: 8, brush: 16, top: [16, 10], knob: [10, 5] },
      foot: [0.9, 0.008, 0.016, 0.03, 0.03],
      knob: [0.012, 0.008],
      peg: 0.003,
      pan: [0.06, 0.05, 0.08, 0.012, 0.002],
      socket: [0.008, 0.04],
      brush: [0.021, 0.009, 0.07, 0.02],
      poker: [0.04, 0.016, 0.008, 0.003],
    });
    // Restated at the gleam's one mend (Decision (954) point 5): the irons' gleam is their own, eased under the
    // rod's and over the paint's, as tight as the rod's; the rod keeps its 0.10 and 36.
    expect(roomSettings.living.fireIrons.gleam).toBeLessThan(roomSettings.living.curtain.iron.gleam);
    expect(roomSettings.living.fireIrons.gleam).toBeGreaterThan(roomSettings.living.surfaces.paintShine[0]);
    expect(roomSettings.living.fireIrons.power).toBe(roomSettings.living.curtain.iron.power);
    expect(roomSettings.living.curtain.iron.gleam).toBe(0.1);
    expect(roomSettings.living.curtain.iron.power).toBe(36);
  });

  // Restated at the gleam's one mend: it was "adds no line to the surface text". The mend is one line inside
  // the rod's guard and one constant, said aloud to the lead; the rod's own line and its count stand.
  it('adds one line to the surface text, inside the rod\'s guard, and one constant; no uniform', () => {
    expect(text.split('#if ROD_IRON_ON\n').length - 1).toBe(1);
    const shader = text.slice(text.indexOf('precision highp float;'), text.indexOf('const OUTSIDE = '));
    expect(shader.split('ROD_IRON.').length - 1).toBe(2);
    expect(shader.split('FIRE_IRONS.').length - 1).toBe(2);
    const from = text.indexOf('#if ROD_IRON_ON\n');
    const guarded = text.slice(from, text.indexOf('#endif\n', from));
    expect(guarded).toContain('    if (vUv.y > 1.5) { gloss = ROD_IRON.x; power = ROD_IRON.y; }\n');
    expect(guarded).toContain('    if (vUv.y > 2.5) { gloss = FIRE_IRONS.x; power = FIRE_IRONS.y; }\n');
    expect(guarded.indexOf('ROD_IRON.x')).toBeLessThan(guarded.indexOf('FIRE_IRONS.x'));
    expect(text).not.toMatch(/uniform\s+\w+\s+(uFireIron|FIRE_IRONS)/);
    const room = buildLivingRoom(plan);
    expect((ironsOf(room).material as THREE.ShaderMaterial).defines?.FIRE_IRONS).toBe('vec2(0.0160, 36.0000)');
    room.dispose();
  });

  it('off by its word the irons are as they stood: no mark, the same corners, the room\'s count of triangles', () => {
    const off = built(false);
    expect(off.marks.every((v) => v === 0)).toBe(true);
    expect(off.drawCalls).toBe(54);
    expect(off.triangles).toBe(TRIANGLES_OFF);
    expect(off.at.length / 9).toBe(IRONS_TRIANGLES_OFF);
    expect(off.material).toBe('room darkPaint');
  });

  it('on by its word every corner carries the irons\' own mark, in one draw the fewer, under 2,500 triangles more', () => {
    const on = built(true);
    expect(on.marks.length).toBe((on.at.length / 3) * 2);
    for (let i = 0; i < on.marks.length; i += 2) {
      expect(on.marks[i]).toBe(0);
      expect(on.marks[i + 1]).toBe(3);
    }
    // One draw fewer than off: the shovel's box was the only box of the paint in its piece, and it now stands
    // in the irons' own mesh. Never one more.
    expect(on.drawCalls).toBe(53);
    expect(on.material).toBe('room darkPaint');
    expect(on.at.length / 9).toBe(IRONS_TRIANGLES_ON);
    // The shovel's box leaves the gathered boxes: 12 triangles.
    const more = IRONS_TRIANGLES_ON - IRONS_TRIANGLES_OFF - 12;
    expect(on.triangles).toBe(TRIANGLES_OFF + more);
    expect(more).toBeLessThan(2500);
  });

  // Decision (959) point 7: before a word of the room goes on by default its counts at the three levels are
  // read against their bounds with that word on. Counted with the fir's shoots on the mantel, as
  // tests/room-greens.test.ts counts the room; the bound is a tenth of the level's triangles, and it is not this
  // test's to move.
  it('with the word on the room stands under its bound of triangles at each level, 200 and more under at High', () => {
    const was = word.on;
    const fir = lookOn('fraser');
    word.on = true;
    setLook('fraser', true);
    try {
      const room = buildLivingRoom(plan);
      const counted: Record<string, number> = {};
      for (const q of ['high', 'medium', 'low'] as const) {
        room.setQuality(q);
        counted[q] = room.triangles;
        expect(room.triangles, q).toBeLessThan(config.levels[q].maxTriangles / 10);
      }
      room.dispose();
      expect(counted).toEqual({ high: HIGH_ON, medium: MEDIUM_ON, low: LOW_ON });
      expect(config.levels.high.maxTriangles / 10 - counted.high!).toBeGreaterThanOrEqual(200);
    } finally {
      word.on = was;
      setLook('fraser', fir);
    }
  });

  it('on by its word every corner lies inside the plan\'s own box, and the plan has not moved', () => {
    expect(box.size).toEqual([0.16, 0.7, 0.16]);
    expect(box.at).toEqual([4.05, 0.45, 0.62]);
    const on = built(true);
    const tree = plan.tree;
    const from = [tree[0], 0, tree[1]];
    for (let i = 0; i < on.at.length; i += 3) {
      for (let w = 0; w < 3; w++) {
        const p = on.at[i + w]! + from[w]!;
        expect(p).toBeGreaterThanOrEqual(box.at[w]! - box.size[w]! / 2 - 1e-5);
        expect(p).toBeLessThanOrEqual(box.at[w]! + box.size[w]! / 2 + 1e-5);
      }
    }
    // It fills its box as the stand-in did: it stands on the box's foot and reaches its head.
    let [low, high] = [Infinity, -Infinity];
    for (let i = 1; i < on.at.length; i += 3) { low = Math.min(low, on.at[i]!); high = Math.max(high, on.at[i]!); }
    expect(low).toBeCloseTo(box.at[1]! - box.size[1]! / 2, 5);
    expect(high).toBeCloseTo(box.at[1]! + box.size[1]! / 2, 5);
  });

  it('on by its word every normal is of length one and every triangle faces the way its normals say', () => {
    const on = built(true);
    let turned = 0;
    for (let i = 0; i < on.at.length; i += 9) {
      const p = [0, 1, 2].map((k) => [on.at[i + 3 * k]!, on.at[i + 3 * k + 1]!, on.at[i + 3 * k + 2]!]);
      const a = [p[1]![0]! - p[0]![0]!, p[1]![1]! - p[0]![1]!, p[1]![2]! - p[0]![2]!];
      const b = [p[2]![0]! - p[0]![0]!, p[2]![1]! - p[0]![1]!, p[2]![2]! - p[0]![2]!];
      const face = [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
      for (let k = 0; k < 3; k++) {
        const n = [on.normal[i + 3 * k]!, on.normal[i + 3 * k + 1]!, on.normal[i + 3 * k + 2]!];
        expect(Math.sqrt(n[0]! * n[0]! + n[1]! * n[1]! + n[2]! * n[2]!)).toBeCloseTo(1, 4);
        if (face[0]! * n[0]! + face[1]! * n[1]! + face[2]! * n[2]! < -1e-12) turned += 1;
      }
    }
    expect(turned).toBe(0);
  });

  it('the gleam is the rod\'s own word in the text: drawn with either word on, the paint\'s with both off', () => {
    expect(built(false, false).word).toBe('0');
    expect(built(true, false).word).toBe('1');
    expect(built(false, true).word).toBe('1');
    // With the rod's word off and the irons' on, the rod wears no mark: the gleam is the irons' alone.
    const was = [word.on, rodWord.on];
    word.on = true;
    rodWord.on = false;
    try {
      const room = buildLivingRoom(plan);
      let rod: THREE.Mesh | undefined;
      room.group.traverse((o) => { if (o.name === 'drape rod and rings') rod = o as THREE.Mesh; });
      expect(Array.from(rod!.geometry.getAttribute('uv').array as Float32Array).every((v) => v === 0)).toBe(true);
      room.dispose();
    } finally {
      word.on = was[0]!;
      rodWord.on = was[1]!;
    }
  });

  it('Low takes the triangles and wears the paint: the word of the text goes off at Low and comes back', () => {
    const was = word.on;
    const rodWas = rodWord.on;
    word.on = true;
    rodWord.on = false;
    try {
      const room = buildLivingRoom(plan);
      const material = ironsOf(room).material as THREE.ShaderMaterial;
      expect(material.defines?.ROD_IRON_ON).toBe('1');
      room.setQuality('low');
      expect(material.defines?.ROD_IRON_ON).toBe('0');
      room.setQuality('medium');
      expect(material.defines?.ROD_IRON_ON).toBe('1');
      room.dispose();
    } finally {
      word.on = was;
      rodWord.on = rodWas;
    }
  });
});
