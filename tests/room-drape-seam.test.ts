import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { drapesOf } from '../src/world/rooms/drapes';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The seam of the drapes' head (Decision (1004) point 7; curtain.seam), behind a word of its own that is off:
// the head of a drape is a sewn band, a line of shade where the cloth is sewn through at the band's foot, and
// near one row of stitches on it. At High only. Constants of the text: no uniform, no file, no draw call, no
// triangle. No picture is drawn here: the drawings and their readings are told in the commit.
describe('the seam of the drapes\' head', () => {
  const plan = roomPlan('living');
  const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
  const word = roomSettings.living.curtain.seam as { on: boolean };
  const head = roomSettings.living.curtain.folds.head as { on: boolean };
  // The word as this head holds it: off until it is ruled on.
  const WORD_ON_BY_DEFAULT = false;
  const linenOf = (room: ReturnType<typeof buildLivingRoom>): THREE.ShaderMaterial => {
    let found: THREE.ShaderMaterial | undefined;
    room.group.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (material && material.name === 'room linen') found = material;
    });
    if (!found) throw new Error('the room has no linen material');
    return found;
  };

  it('keeps its word off', () => {
    expect(roomSettings.living.curtain.seam.on).toBe(WORD_ON_BY_DEFAULT);
  });

  it('is a seam and no stripe: a groove of millimetres, a shade that leaves most of the cloth\'s tone, a small stitch', () => {
    const s = roomSettings.living.curtain.seam;
    expect(s.groove[0]).toBeGreaterThanOrEqual(0.0005);
    expect(s.groove[0]).toBeLessThanOrEqual(0.003);
    expect(s.groove[1]).toBeLessThanOrEqual(0.008);
    expect(s.strength).toBeGreaterThan(0);
    expect(s.strength).toBeLessThanOrEqual(0.3);
    expect(s.stitch[0]).toBeLessThanOrEqual(0.006);
    expect(s.stitch[1]).toBeLessThanOrEqual(2 * s.groove[0] + s.groove[1]);
    // With the stitch's dint on the shade the cloth still keeps over half its light.
    expect(s.strength + s.stitch[2]).toBeLessThan(0.5);
  });

  it('stands once in the text, guarded, constants and no uniform, after the hem and before the near thread', () => {
    expect(text.split('#if DRAPE_SEAM_ON\n').length - 1).toBe(1);
    const from = text.indexOf('#if DRAPE_SEAM_ON\n');
    const guarded = text.slice(from, text.indexOf('#endif\n', from));
    expect(from).toBeGreaterThan(text.indexOf('#if DRAPE_HEM_ON\n'));
    expect(text.indexOf('#if DRAPE_THREAD_NEAR\n')).toBeGreaterThan(from);
    expect(guarded).toContain('float offSeam = abs(p.y - DRAPE_SEAM.x);');
    // Past the shade's reach the cloth's light is not touched.
    expect(guarded).toContain('if (offSeam < whole + falls) {');
    expect(guarded).toContain('lit *= 1.0 - shade;');
    // By the cloth's own place: no time, no place on the screen and no file in it.
    expect(guarded).not.toMatch(/uTime|gl_FragCoord|texture/);
    expect(text).not.toMatch(/uniform [a-z0-9]+ u(Seam|Sewn)/);
    // Outside the guard its constants are not named in the shader's text at all.
    const bare = text.slice(0, from) + text.slice(text.indexOf('#endif\n', from));
    expect(bare.split('\n').filter((line) => /DRAPE_SEAM(_SEWN)?\./.test(line) && !line.trim().startsWith('//'))).toEqual([]);
  });

  it('lies at the foot of the head\'s band, by the drape\'s own top, and takes its numbers from the settings', () => {
    const was = word.on;
    word.on = true;
    try {
      const room = buildLivingRoom(plan);
      const linen = linenOf(room);
      const s = roomSettings.living.curtain.seam;
      const top = drapesOf(plan, roomSettings.living.curtain)[0]!.top;
      for (const d of drapesOf(plan, roomSettings.living.curtain)) expect(d.top).toBe(top);
      const high = top - roomSettings.living.curtain.folds.head.band;
      expect(linen.defines?.DRAPE_SEAM).toBe(`vec4(${high.toFixed(4)}, ${s.groove[0].toFixed(5)}, ${s.groove[1].toFixed(5)}, ${s.strength.toFixed(4)})`);
      expect(linen.defines?.DRAPE_SEAM_SEWN).toBe(`vec3(${s.stitch[0].toFixed(5)}, ${s.stitch[1].toFixed(5)}, ${s.stitch[2].toFixed(4)})`);
      room.dispose();
    } finally {
      word.on = was;
    }
  });

  it('takes the same light at every lens: a line narrower than a step and a half is so much broader and as much weaker', () => {
    const [core, side] = roomSettings.living.curtain.seam.groove;
    const strength = roomSettings.living.curtain.seam.strength;
    const smooth = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    // The text's own line, summed up the cloth in steps of a hundredth of a millimetre, for a pixel so large.
    const sum = (step: number): number => {
      const whole = Math.max(core, 0.75 * step);
      const falls = Math.max(side, 0.75 * step);
      let all = 0;
      for (let off = -whole - falls; off < whole + falls; off += 0.00001) {
        all += strength * (1 - smooth(whole, whole + falls, Math.abs(off))) * (2 * core + side) / (2 * whole + falls) * 0.00001;
      }
      return all;
    };
    const near = sum(0.0005);
    expect(near).toBeCloseTo(strength * (2 * core + side), 5);
    for (const step of [0.0015, 0.004, 0.01, 0.02]) expect(sum(step) / near, String(step)).toBeCloseTo(1, 2);
    // At the farthest of those the shade reaches 30 mm to each side: still within the band over it.
    expect(2 * 0.75 * 0.02).toBeLessThan(roomSettings.living.curtain.folds.head.band);
  });

  it('a stitch is whole at 3 steps of the screen long and gone at 2', () => {
    const long = roomSettings.living.curtain.seam.stitch[0];
    const seen = (step: number): number => Math.min(1, Math.max(0, long / Math.max(step, 0.00001) - 2));
    expect(seen(long / 3)).toBeCloseTo(1, 9);
    expect(seen(long / 2)).toBeCloseTo(0, 9);
    // About 1.5 mm a pixel at the hero lens of a 4K window (REASONED, as the hem's test has it): gone there.
    expect(seen(0.0015)).toBe(0);
  });

  it('with its word off, or with the head off, the word stands at 0 at every level and the program is not made again', () => {
    const was = [word.on, head.on];
    try {
      for (const [seamOn, headOn] of [[false, true], [true, false]] as const) {
        word.on = seamOn;
        head.on = headOn;
        const room = buildLivingRoom(plan);
        const linen = linenOf(room);
        for (const level of ['high', 'low', 'medium', 'low', 'high'] as const) {
          const stood = [linen.defines?.DRAPE_THREAD_NEAR, linen.defines?.DRAPE_HEM_ON];
          const before = linen.version;
          room.setQuality(level);
          expect(linen.defines?.DRAPE_SEAM_ON, level).toBe('0');
          // Only the thread's and the hem's own words may make it again.
          const moved = stood[0] !== linen.defines?.DRAPE_THREAD_NEAR || stood[1] !== linen.defines?.DRAPE_HEM_ON;
          expect(linen.version - before, level).toBe(moved ? 1 : 0);
        }
        room.dispose();
      }
    } finally {
      [word.on, head.on] = was as [boolean, boolean];
    }
  });

  it('on by its word it is drawn at High only', () => {
    const was = word.on;
    word.on = true;
    try {
      const room = buildLivingRoom(plan);
      const linen = linenOf(room);
      for (const [level, value] of [['high', '1'], ['medium', '0'], ['low', '0'], ['high', '1']] as const) {
        room.setQuality(level);
        expect(linen.defines?.DRAPE_SEAM_ON, level).toBe(value);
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
        const got = { calls: room.drawCalls, triangles: room.triangles, uniforms: Object.keys(linenOf(room).uniforms).sort() };
        room.dispose();
        return got;
      } finally {
        word.on = was;
      }
    };
    expect(read(true)).toEqual(read(false));
  });
});
