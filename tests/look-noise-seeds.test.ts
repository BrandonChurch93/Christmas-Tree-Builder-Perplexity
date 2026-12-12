import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { NOISE_FIELDS_PER_FRAME, frameNoiseSeeds, noiseSeedGlsl } from '../src/core/noiseSeeds';

describe('the noise fields of a frame', () => {
  it('gives a frame four fields', () => {
    expect(NOISE_FIELDS_PER_FRAME).toBe(4);
    expect(frameNoiseSeeds(0)).toEqual([1, 2, 3, 4]);
    expect(frameNoiseSeeds(7)).toEqual([29, 30, 31, 32]);
  });

  it('gives no frame a seed that another frame has', () => {
    const owner = new Map<number, number>();
    for (let frame = 0; frame < 4000; frame += 1) {
      const seeds = frameNoiseSeeds(frame);
      expect(new Set(seeds).size).toBe(seeds.length);
      for (const seed of seeds) {
        expect(owner.has(seed), `seed ${seed} of frame ${frame} is also a seed of frame ${owner.get(seed)}`).toBe(false);
        owner.set(seed, frame);
      }
    }
  });

  it('writes the same rule for the shader, and the finished picture reads its noise through it alone', () => {
    for (const field of [1, 2, 3, 4] as const) {
      expect(noiseSeedGlsl(field)).toBe(`f * 4u + ${field}u`);
      // The shader's seed for frame f is the seed the rule above gives.
      for (const frame of [0, 1, 59, 599]) expect(frame * 4 + field).toBe(frameNoiseSeeds(frame)[field - 1]);
    }
    const source = readFileSync(new URL('../src/core/renderer.ts', import.meta.url), 'utf8');
    const uses = [...source.matchAll(/rnd\(p, /g)].length;
    const ruled = [...source.matchAll(/rnd\(p, \$\{noiseSeedGlsl\((\d)\)\}\)/g)].map((m) => Number(m[1]));
    expect(ruled).toEqual([1, 2, 3, 4]);
    expect(uses).toBe(ruled.length);
    expect(source).not.toMatch(/f \* \d+u/);
  });
});
