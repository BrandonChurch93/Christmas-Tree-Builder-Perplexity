import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { lampsRule, roomSettings } from '../src/world/rooms/roomSettings';
import { LAMP_LEVELS } from '../src/app/design';
import { pow } from '../src/core/exact';

// The right case's head as one moulding (Decisions (901) point 5 and (913) point 5): a head board, a lower
// fillet, a hollow and an upper fillet in place of the crown's three flat steps, eased arrises and a bead round
// the opening, all in the case's one mesh of paint, a trial behind the word bookcase.mouldedRight, off as pushed.
// No picture is drawn here: that the head reads as one moulding with a roll of light is judged by eye on the sheet.
describe('the right case\'s head as one moulding', () => {
  const plan = roomPlan('living');
  const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
  const set = roomSettings.living.bookcase.mouldedRight;
  const word = set as { on: boolean };
  const materials = (room: ReturnType<typeof buildLivingRoom>): THREE.ShaderMaterial[] => {
    const seen = new Set<THREE.ShaderMaterial>();
    room.group.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (material && material.defines && 'SHELF_SHADE' in material.defines) seen.add(material);
    });
    return [...seen];
  };
  // A mesh in numbers: its corners, a sum over where they stand, its highest and its foremost corner, how many
  // normals it has that differ, and how far its longest and shortest normal are from one.
  const read = (room: ReturnType<typeof buildLivingRoom>, name: string, kid: string): { corners: number; where: number; top: number; fore: number; ways: number; off: number } => {
    const geometry = (room.group.getObjectByName(`${name} (stand-in)`)!.getObjectByName(kid) as THREE.Mesh).geometry;
    const at = geometry.getAttribute('position');
    const n = geometry.getAttribute('normal');
    let where = 0;
    let top = -Infinity;
    let fore = -Infinity;
    let off = 0;
    const ways = new Set<string>();
    for (let i = 0; i < at.count; i++) {
      where += at.getX(i) * 3 + at.getY(i) * 5 + at.getZ(i) * 7;
      top = Math.max(top, at.getY(i));
      fore = Math.max(fore, at.getZ(i));
      ways.add(`${n.getX(i).toFixed(5)} ${n.getY(i).toFixed(5)} ${n.getZ(i).toFixed(5)}`);
      off = Math.max(off, Math.abs(Math.sqrt(n.getX(i) * n.getX(i) + n.getY(i) * n.getY(i) + n.getZ(i) * n.getZ(i)) - 1));
    }
    return { corners: at.count, where, top, fore, ways: ways.size, off };
  };
  const OLD = '  if (uKind == 4 && an.z > 0.6 && p.x > uCaseRight.x && p.x < uCaseRight.y && p.z > SHELF_SHADE.y && p.z < uCaseRight.z) albedo *= mix(1.0, p.z < CASE_BOARDS.x ? CASE_FRONT.z * CASE_BOARDS.y : CASE_FRONT.z, smoothstep(CASE_FRONT.x, CASE_FRONT.y, p.y));\n';

  it('is a trial behind its word, off as pushed, with the head as it stood', () => {
    expect(set).toEqual({ on: false, arrisOut: 0, arrisFull: 0.62, ease: 0.004, fillet: [0.03, 0.012, 0.02], cove: [0.05, 0.03, 8], cap: [0.028, 0.006], bead: [0.012, 0.008] });
    const room = buildLivingRoom(plan);
    const all = materials(room);
    expect(all.length).toBeGreaterThan(10);
    for (const m of all) expect(m.defines?.CASE_ROLL).toBe('0');
    expect(read(room, 'bookshelf right', 'darkPaint').corners).toBe(648 + 9 * 36);
    expect(room.drawCalls).toBe(54);
    room.dispose();
  });

  it('keeps the old rule of the front\'s lift whole in the text, for the word off', () => {
    expect(text.split(OLD).length - 1).toBe(1);
    const from = text.indexOf('#if CASE_ROLL\n');
    const other = text.indexOf('#else\n' + OLD + '#endif\n');
    expect(from).toBeGreaterThan(0);
    expect(other).toBeGreaterThan(from);
    // Two guarded places: the arris that follows the lamps (drawing two, kept safe behind the same word) and the
    // front's lift.
    expect(text.split('#if CASE_ROLL').length - 1).toBe(2);
    // CASE_ROLL is a constant of the text and no uniform: the room's surface text rows stand.
    expect(text).not.toMatch(/uniform\s+\w+\s+\w*CASE_ROLL/);
  });

  it('keeps drawing two in the text behind the same word: an eased arris follows the lamps, the hollow its own', () => {
    // Decisions (919) point 3 and (928) point 3: with the word on an eased arris is lit by its own turn from
    // the Evening setting up and as the front beside it with the lamps out; the hollow is bound out by height.
    // Kept, not judged on: the word is off and the head rests as it stood.
    const ARRIS = '  if (uKind == 4 && p.x > uCaseRight.x && p.x < uCaseRight.y && p.z < uCaseRight.z && abs(n.z - 0.70711) < 0.002 && abs(max(abs(n.x), abs(n.y)) - 0.70711) < 0.002 && (n.y > -0.5 || p.y < CASE_ARRIS.y || p.y > CASE_ARRIS.z)) n = normalize(mix(vec3(0.0, 0.0, 1.0), n, mix(CASE_ARRIS.x, 1.0, clamp(uLamps / CASE_ARRIS.w, 0.0, 1.0))));\n#endif\n';
    expect(text.split(ARRIS).length - 1).toBe(1);
    const from = text.indexOf('#if CASE_ROLL\n');
    expect(text.indexOf(ARRIS)).toBeGreaterThan(from);
    expect(text.slice(from, text.indexOf(ARRIS))).not.toContain('#endif');
    expect(text).not.toMatch(/uniform\s+\w+\s+\w*CASE_ARRIS/);
    const room = buildLivingRoom(plan);
    // The share an arris keeps with the lamps out; the hollow's foot and a height just under its top, metres;
    // the lamps' level at the Evening setting (0.62 to the power 1.4, cut short at its fourth place).
    for (const m of materials(room)) expect(m.defines?.CASE_ARRIS).toBe('vec4(0.0000, 2.5820, 2.6300, 0.5120)');
    expect(pow(set.arrisFull, lampsRule.curve)).toBeGreaterThanOrEqual(0.512);
    expect(pow(set.arrisFull, lampsRule.curve)).toBeLessThan(0.5121);
    expect(set.arrisFull * 100).toBeCloseTo(LAMP_LEVELS.Evening!, 9);
    room.dispose();
  });

  it('with the word on adds under 400 triangles to the case\'s one mesh of paint, and no draw', () => {
    const before = buildLivingRoom(plan);
    const was = word.on;
    word.on = true;
    try {
      const room = buildLivingRoom(plan);
      for (const m of materials(room)) expect(m.defines?.CASE_ROLL).toBe('1');
      const a = read(before, 'bookshelf right', 'darkPaint');
      const b = read(room, 'bookshelf right', 'darkPaint');
      expect(b.corners % 3).toBe(0);
      expect(b.corners).toBeGreaterThan(a.corners);
      expect((b.corners - a.corners) / 3).toBeLessThan(400);
      expect(room.drawCalls).toBe(54);
      // The moulding ends at the height the crown had, and stands 0.006 m further out than the crown's last
      // step did (0.056 against 0.05), inside the case's own bound in the text (its front and 0.06 m).
      const j = roomSettings.living.bookcase.joineryRight;
      const out = set.fillet[2] + set.cove[1] + set.cap[1];
      expect(out).toBeLessThan(0.06);
      expect(b.top).toBeCloseTo(a.top, 6);
      expect(b.fore - a.fore).toBeCloseTo(out - j.crown.steps[j.crown.steps.length - 1]![1], 6);
      expect(-set.fillet[0] + set.fillet[1] + set.cove[0] + set.cap[0]).toBeCloseTo(j.crown.steps[j.crown.steps.length - 1]![0], 9);
      // Every normal is one long, and the hollow brings its own: a normal for each of its faces' edges.
      expect(b.off).toBeLessThan(1e-6);
      expect(b.ways - a.ways).toBeGreaterThanOrEqual(set.cove[2]);
      // The left case and the right case's books are not touched.
      for (const [name, kid] of [['bookshelf left', 'darkPaint'], ['bookshelf left', 'books'], ['bookshelf right', 'books']] as const) {
        expect(read(room, name, kid)).toEqual(read(before, name, kid));
      }
      room.dispose();
    } finally {
      word.on = was;
    }
    before.dispose();
  });

  it('off again after a forced build gives the case as it stood, corner for corner', () => {
    const a = buildLivingRoom(plan);
    const was = word.on;
    word.on = true;
    try {
      buildLivingRoom(plan).dispose();
    } finally {
      word.on = was;
    }
    const b = buildLivingRoom(plan);
    expect(read(b, 'bookshelf right', 'darkPaint')).toEqual(read(a, 'bookshelf right', 'darkPaint'));
    a.dispose();
    b.dispose();
  });
});
