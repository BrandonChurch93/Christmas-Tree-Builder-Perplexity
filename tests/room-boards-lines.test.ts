import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The grain that stays a line (Decisions (891) point 3 and (901) points 1 and 2): long dark lines along each board,
// behind the word surfaces.boardsMap.lines, on on this head. Each line's edge is one pixel of the picture soft, a line is never drawn
// thinner than half a pixel, a size is drawn by how far apart its lines lie on the screen, and Low draws none. No
// picture is drawn here: that the lines read as lines and do not crawl is judged by eye on the sheets.
describe('the boards\' grain that stays a line', () => {
  const plan = roomPlan('living');
  const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
  const word = roomSettings.living.surfaces.boardsMap.lines as { on: boolean };
  const materials = (room: ReturnType<typeof buildLivingRoom>): THREE.ShaderMaterial[] => {
    const seen = new Set<THREE.ShaderMaterial>();
    room.group.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (material && material.defines && 'SHELF_SHADE' in material.defines) seen.add(material);
    });
    return [...seen];
  };
  const DRAWN = 'vec4(100.0000, 0.3000, 1.2000, 0.0040)';
  const OFF = 'vec4(100.0000, 0.0000, 1.2000, 0.0040)';
  const LOOK = 'vec4(0.0600, 0.1600, 0.5000, 0.0689)';
  const FEW = 'vec2(0.0000, 0.3000)';

  it('stands on, at the numbers of its drawing', () => {
    expect(roomSettings.living.surfaces.boardsMap.lines).toEqual({ on: true, count: 100, dark: 0.3, few: 0, stray: 0.3, lasts: 1.2, sway: 0.004, thin: [0.06, 0.16], dull: 0.5, mean: 0.0689 });
  });

  it('is off by its word on every material of the surface text: it takes no light, and the text draws nothing of it', () => {
    const was = word.on;
    word.on = false;
    try {
      const all = materials(buildLivingRoom(plan));
      expect(all.length).toBeGreaterThan(10);
      for (const m of all) {
        expect(m.defines?.BOARDS_LINES).toBe(OFF);
        expect(m.defines?.BOARDS_LINES_LOOK).toBe(LOOK);
        expect(m.defines?.BOARDS_LINES_FEW).toBe(FEW);
      }
    } finally {
      word.on = was;
    }
    // Everything the lines do lies inside this one test of their dark, which is 0 with the word off.
    expect(text.split('if (BOARDS_LINES.y > 0.0) {').length - 1).toBe(1);
    expect(text.split('BOARDS_LINES.y').length - 1).toBe(2);
    expect(text.split('BOARDS_LINES.y * streak').length - 1).toBe(1);
    expect(text.split('BOARDS_LINES_LOOK.z * max(streak, 0.0)').length - 1).toBe(2);
  });

  it('is three constants of the text and no uniform', () => {
    expect(text).not.toMatch(/uniform\s+\w+\s+(BOARDS_LINES|BOARDS_LINES_LOOK|BOARDS_LINES_FEW|uBoardsLines)\b/);
    const was = word.on;
    word.on = true;
    try {
      for (const m of materials(buildLivingRoom(plan))) expect(m.defines?.BOARDS_LINES).toBe(DRAWN);
    } finally {
      word.on = was;
    }
  });

  it('draws a size by how far apart its lines lie on the screen, a line with an edge one pixel soft and never thinner than half a pixel', () => {
    // None where the lines lie two pixels of the picture apart or less, whole at four; three sizes, each half the count of the last.
    expect(text).toContain('float across = max(length(vec2(dFdx(p.x), dFdy(p.x))), 0.0000001);');
    expect(text).toContain('for (int size = 0; size < 3; size++) {\n          float drawn = smoothstep(2.0, 4.0, 1.0 / (count * across));');
    expect(text).toContain('          count *= 0.5;\n');
    // The line is as wide as a pixel can hold, and its dark is thinned by as much as it was widened.
    expect(text).toContain('float held = max(thin, 0.5 * across);');
    expect(text).toContain('float cover = clamp((held - abs(fract(t) - 0.5 - BOARDS_LINES_FEW.y * (fract(own.x * 37.0) - 0.5)) / count) / across + 0.5, 0.0, 1.0) * thin / held;');
    // A line strays from the middle of its step no further than leaves its widest whole inside the step with its soft edge
    // at four pixels apart: half the stray, the widest half width and an eighth of the step come to under a half.
    const set = roomSettings.living.surfaces.boardsMap.lines;
    expect(set.stray / 2 + set.thin[0] + set.thin[1] + 0.125).toBeLessThan(0.5);
    // The mean of the lines is given back, so the board's level does not move; no normal is read or written.
    expect(text).toContain('streak += drawn * (strong * lasts * cover - BOARDS_LINES_LOOK.w);');
    expect(text).toContain('        albedo *= 1.0 - BOARDS_LINES.y * streak;\n        gloss *= 1.0 - BOARDS_LINES_LOOK.z * max(streak, 0.0);\n        sheen *= 1.0 - BOARDS_LINES_LOOK.z * max(streak, 0.0);\n');
  });

  it('gives back the mean of its own lines, worked again here by the rule\'s arithmetic', () => {
    const set = roomSettings.living.surfaces.boardsMap.lines;
    const fract = (x: number): number => x - Math.floor(x);
    const h21 = (x: number, y: number): number => {
      let a = fract(x * 123.34);
      let b = fract(y * 456.21);
      const d = a * (a + 45.32) + b * (b + 45.32);
      a += d;
      b += d;
      return fract(a * b);
    };
    const smooth = (a: number, b: number, x: number): number => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const vnoise = (x: number, y: number): number => {
      const ix = Math.floor(x), iy = Math.floor(y);
      const fx = smooth(0, 1, x - ix), fy = smooth(0, 1, y - iy);
      return (h21(ix, iy) * (1 - fx) + h21(ix + 1, iy) * fx) * (1 - fy) + (h21(ix, iy + 1) * (1 - fx) + h21(ix + 1, iy + 1) * fx) * fy;
    };
    // A plain count over places spread evenly by a fixed step: across the lines, along the board, from board to board.
    let sum = 0;
    let n = 0;
    for (let k = 0; k < 400000; k++) {
      const t = fract(k * 0.6180339887) * 3000;
      const own = fract(k * 0.7548776662) * 97;
      const ownY = 3 + 61 * fract(k * 0.5698402910);
      const along = fract(k * 0.4142135624) * 10 - 5;
      const i = Math.floor(t);
      const a = h21(i, ownY), b = h21(i + 57, ownY);
      const strong = smooth(set.few, 1, a);
      const lasts = smooth(0.25, 0.6, vnoise(along * set.lasts + 31 * b, i * 7.3 + own));
      sum += strong * lasts * (Math.abs(fract(t) - 0.5) < set.thin[0] + set.thin[1] * b * b ? 1 : 0);
      n++;
    }
    expect(Math.abs(sum / n - set.mean)).toBeLessThan(0.003);
  });

  it('is not drawn at Low, and with its word off no level makes the floor\'s program again for it', () => {
    const steps: ['high' | 'medium' | 'low', string][] = [['high', DRAWN], ['low', OFF], ['medium', DRAWN], ['low', OFF]];
    const was = word.on;
    word.on = true;
    try {
      const room = buildLivingRoom(plan);
      const floor = materials(room).find((m) => m.name === 'room floor');
      if (!floor) throw new Error('the room has no floor material');
      for (const [level, value] of steps) {
        room.setQuality(level);
        expect(floor.defines?.BOARDS_LINES).toBe(value);
      }
    } finally {
      word.on = was;
    }
    word.on = false;
    try {
      const room = buildLivingRoom(plan);
      const floor = materials(room).find((m) => m.name === 'room floor');
      if (!floor) throw new Error('the room has no floor material');
      for (const [level] of steps) {
        room.setQuality(level);
        expect(floor.defines?.BOARDS_LINES).toBe(OFF);
      }
    } finally {
      word.on = was;
    }
  });
});
