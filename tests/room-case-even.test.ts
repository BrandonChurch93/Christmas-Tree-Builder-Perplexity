import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The right case's head evenly lit (Decision (1022) point 2; bookcase.mouldedRight.even), behind the
// moulding's own word, on by the lead's ruling (Decision (1039) point 1): every face of the head takes the light as the front beside it does and keeps a
// share of its own turn, and a fine line of shade lies in each inner corner. Constants of the text: no
// uniform, no file, no triangle, no draw call. No picture is drawn here: the drawings are told in the mail.
describe('the right case\'s head, evenly lit', () => {
  const plan = roomPlan('living');
  const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
  const set = roomSettings.living.bookcase.mouldedRight;
  const word = set as { on: boolean };
  const box = plan.boxes.find((b) => b.name === 'bookshelf right')!;
  const high = box.at[1] + box.size[1] / 2;
  const fore = box.at[2] + box.size[2] / 2;
  const materials = (room: ReturnType<typeof buildLivingRoom>): THREE.ShaderMaterial[] => {
    const seen = new Set<THREE.ShaderMaterial>();
    room.group.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (material && material.defines && 'SHELF_SHADE' in material.defines) seen.add(material);
    });
    return [...seen];
  };

  it('is a small share of turn and a fine line that leaves the paint half its value or more', () => {
    expect(set.even.turn).toBeGreaterThanOrEqual(0);
    expect(set.even.turn).toBeLessThanOrEqual(0.5);
    expect(set.even.line[0]).toBeGreaterThan(0);
    expect(set.even.line[0]).toBeLessThanOrEqual(0.005);
    expect(set.even.line[1]).toBeGreaterThan(0);
    expect(set.even.line[1]).toBeLessThanOrEqual(0.7);
  });

  it('stands twice in the text, guarded by a word of the text that follows the moulding\'s, and is no uniform', () => {
    expect(text.split('#if CASE_EVEN_ON\n').length - 1).toBe(2);
    const first = text.indexOf('#if CASE_EVEN_ON\n');
    const second = text.indexOf('#if CASE_EVEN_ON\n', first + 1);
    // The light is turned before any light is taken, and the lines are laid after the front's lift.
    expect(first).toBeLessThan(text.indexOf('  vec3 albedo = uBase;\n'));
    expect(second).toBeGreaterThan(text.indexOf('#if CASE_ROLL\n'));
    const guarded = text.slice(first, text.indexOf('#endif\n', first)) + text.slice(second, text.indexOf('#endif\n', second));
    expect(guarded).toContain('if (inHead) { n = normalize(mix(vec3(0.0, 0.0, 1.0), n, CASE_EVEN.z)); an = abs(n); }');
    expect(guarded).toContain('albedo *= 1.0 - CASE_LINE.y * max(lineOn.x, max(lineOn.y, lineOn.z)) * CASE_LINE.x / lineTall;');
    expect(guarded).not.toMatch(/uTime|gl_FragCoord|texture/);
    expect(text).not.toMatch(/uniform\s+\w+\s+\w*CASE_(EVEN|LINE)/);
    // Outside its two guards its constants are named in no line of the shader.
    const bare = text.slice(0, first) + text.slice(text.indexOf('#endif\n', first), second) + text.slice(text.indexOf('#endif\n', second));
    expect(bare.split('\n').filter((line) => /CASE_(EVEN|LINES|LINE)\./.test(line) && !line.trim().startsWith('//'))).toEqual([]);
    expect(bare.split('\n').filter((line) => /\b(inHead|inCase)\b/.test(line) && !line.trim().startsWith('//'))).toEqual([]);
  });

  it('with the moulding\'s word off it is off on every material, and on with it', () => {
    const was = word.on;
    word.on = false;
    try {
      const off = buildLivingRoom(plan);
      for (const m of materials(off)) expect(m.defines?.CASE_EVEN_ON).toBe('0');
      off.dispose();
    } finally {
      word.on = was;
    }
    word.on = true;
    try {
      const room = buildLivingRoom(plan);
      for (const m of materials(room)) {
        expect(m.defines?.CASE_EVEN_ON).toBe('1');
        expect(m.defines?.CASE_LINE).toBe(`vec2(${set.even.line[0].toFixed(5)}, ${set.even.line[1].toFixed(4)})`);
      }
      room.dispose();
    } finally {
      word.on = was;
    }
  });

  it('lays its three lines at corners the moulding has, and begins the head under the bead', () => {
    const was = word.on;
    word.on = true;
    try {
      const room = buildLivingRoom(plan);
      const m = materials(room)[0]!;
      const j = roomSettings.living.bookcase.joineryRight;
      const lip = high - 2 * roomSettings.living.bookcase.board - j.crown.under;
      const lines = [high - set.fillet[0], high - set.fillet[0] + set.fillet[1] + set.cove[0], lip];
      expect(m.defines?.CASE_LINES).toBe(`vec3(${lines.map((v) => v.toFixed(4)).join(', ')})`);
      expect(m.defines?.CASE_EVEN).toBe(`vec4(${(lip - set.bead[0] + 0.0005).toFixed(4)}, ${(fore - j.stileDeep - 0.001).toFixed(4)}, ${set.even.turn.toFixed(4)}, ${(fore - set.bead[1] - 0.001).toFixed(4)})`);
      // Each line's height is one at which the case's mesh has corners, and a face that looks down ends there.
      const geometry = (room.group.getObjectByName('bookshelf right (stand-in)')!.getObjectByName('darkPaint') as THREE.Mesh).geometry;
      const at = geometry.getAttribute('position');
      const n = geometry.getAttribute('normal');
      for (const line of lines) {
        let corners = 0;
        let down = 0;
        for (let i = 0; i < at.count; i++) {
          if (Math.abs(at.getY(i) - line) < 1e-5) {
            corners += 1;
            if (n.getY(i) < -0.9) down += 1;
          }
        }
        expect(corners, String(line)).toBeGreaterThan(0);
        expect(down, String(line)).toBeGreaterThan(0);
      }
      // The bead's face stands between the two depths the text tells it by; a shelf board's front does not.
      const bead = fore - set.bead[1];
      expect(bead).toBeGreaterThan(fore - set.bead[1] - 0.001);
      expect(bead).toBeLessThan(fore - 0.005);
      expect(fore - 0.01).toBeLessThan(fore - set.bead[1] - 0.001);
      room.dispose();
    } finally {
      word.on = was;
    }
  });

  it('adds no triangle and no draw call to the moulding, whatever its numbers', () => {
    const even = set.even as { turn: number };
    const was = [word.on, even.turn] as const;
    word.on = true;
    try {
      const a = buildLivingRoom(plan);
      even.turn = 1;
      const b = buildLivingRoom(plan);
      expect(b.triangles).toBe(a.triangles);
      expect(b.drawCalls).toBe(a.drawCalls);
      a.dispose();
      b.dispose();
    } finally {
      word.on = was[0];
      even.turn = was[1];
    }
  });
});
