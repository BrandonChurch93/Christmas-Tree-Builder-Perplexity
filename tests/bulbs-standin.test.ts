import { describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { growTree } from '../src/world/tree/grow';
import { windStrand } from '../src/world/lights/strand';
import { buildStandInBulbs, motionLevel, setColours, STANDIN_BULB_WIDTH, STANDIN_SET_COLOURS } from '../src/world/lights/standin';

const cat = config.catalogue;

describe('the stand-in bulbs', () => {
  it('has a width for every bulb and colours for every set in the catalogue', () => {
    for (const b of cat.bulbs) expect(STANDIN_BULB_WIDTH[b.id], b.id).toBeGreaterThanOrEqual(0.012);
    for (const c of cat.lightColours) {
      if (c.id !== 'custom') expect(STANDIN_SET_COLOURS[c.id], c.id).toBeDefined();
      expect(setColours(c.id, '#C9A24B').length).toBeGreaterThan(0);
    }
    expect(setColours('custom', '#C9A24B')[0]!.getHexString()).toBe('c9a24b');
  });

  it("keeps Frost's blue apart from cool white, and its white beside it (decision (306), point 3)", () => {
    const rgb = (hex: number): number[] => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
    const [blue, white] = STANDIN_SET_COLOURS.frost!.map(rgb) as [number[], number[]];
    const cool = rgb(STANDIN_SET_COLOURS.cool![0]!);
    expect(STANDIN_SET_COLOURS.frost).toEqual([0x5ab4ff, 0xffffff]);
    expect(white).toEqual([255, 255, 255]);
    // Blue first, then green, then red, as ice is: and its red at least 100 steps under cool white's.
    expect(blue[2]).toBe(255);
    expect(blue[1]!).toBeGreaterThan(blue[0]!);
    expect(cool[0]! - blue[0]!).toBeGreaterThanOrEqual(100);
    // Not a plain blue: the green stays over two thirds of the blue.
    expect(blue[1]! / blue[2]!).toBeGreaterThan(2 / 3);
  });

  it('draws one flagged point a bulb, where the strand puts it', () => {
    const strand = windStrand(growTree('fraser', 7.5, config.seed), 400, config.seed);
    const bulbs = buildStandInBulbs(strand, 'micro', setColours('multi', '#C9A24B'));
    expect(bulbs.count).toBe(400);
    expect(bulbs.mesh.count).toBe(400);
    expect(bulbs.mesh.userData.standIn).toBe(true);
    expect(bulbs.triangles).toBe(400 * 36);
    const m = bulbs.mesh.instanceMatrix.array;
    for (const i of [0, 137, 399]) {
      expect(m[i * 16 + 12]).toBeCloseTo(strand.bulbs[i * 4]!, 6);
      expect(m[i * 16 + 13]).toBeCloseTo(strand.bulbs[i * 4 + 1]!, 6);
      expect(m[i * 16 + 14]).toBeCloseTo(strand.bulbs[i * 4 + 2]!, 6);
    }
    // The set repeats along the strand.
    const c = bulbs.mesh.instanceColor!.array;
    expect([c[0], c[1], c[2]]).toEqual([c[15], c[16], c[17]]);
    expect([c[0], c[1], c[2]]).not.toEqual([c[3], c[4], c[5]]);
    bulbs.dispose();
  });

  it('plays every motion as a brightness from 0 to 1 that depends on time alone', () => {
    // The stand-in knows the first four motions. The sparkle is the real strand's own (src/world/lights/motion.ts,
    // tests/light-sparkle.test.ts): the stand-in holds a motion it does not know steady.
    expect(motionLevel('sparkle', 3, 0.3, 1.7)).toBe(1);
    for (const motion of cat.lightMotions.map((m) => m.id).filter((id) => id !== 'sparkle')) {
      let low = 1;
      let high = 0;
      for (let i = 0; i < 40; i += 1) {
        for (let f = 0; f < 240; f += 1) {
          const k = motionLevel(motion, i, i / 40, f / 30);
          expect(k).toBe(motionLevel(motion, i, i / 40, f / 30));
          low = Math.min(low, k);
          high = Math.max(high, k);
        }
      }
      expect(low, motion).toBeGreaterThanOrEqual(0);
      expect(high, motion).toBeLessThanOrEqual(1);
      expect(high, motion).toBeGreaterThan(0.95);
      if (motion === 'steady') expect(low).toBe(1);
      else expect(low, motion).toBeLessThan(0.5);
    }
  });

  it('dims the whole strand to nothing at level 0', () => {
    const strand = windStrand(growTree('noble', 6, config.seed), 50, config.seed);
    const bulbs = buildStandInBulbs(strand, 'globe', setColours('warm', '#C9A24B'));
    bulbs.setTime(1.5, 'twinkle', 0);
    expect(Array.from(bulbs.mesh.instanceColor!.array).every((v) => v === 0)).toBe(true);
    bulbs.dispose();
  });

  it('draws a share of the strand, and leaves no point where a bulb is not drawn', () => {
    const strand = windStrand(growTree('fraser', 7.5, config.seed), 400, config.seed);
    const bulbs = buildStandInBulbs(strand, 'micro', setColours('warm', '#C9A24B'));
    const m = bulbs.mesh.instanceMatrix.array;
    const there = (i: number): boolean => m[i * 16] === 1 && m[i * 16 + 5] === 1 && m[i * 16 + 10] === 1;
    const gone = (i: number): boolean => m[i * 16] === 0 && m[i * 16 + 5] === 0 && m[i * 16 + 10] === 0;
    const along = (i: number): number => strand.bulbs[i * 4 + 3]!;
    expect(bulbs.shown).toBe(400);
    for (const line of [0.25, 0.5, 0.8125]) {
      // From the bottom up to the line: every bulb below it at its place, every bulb above it gone.
      bulbs.setShown(0, line);
      const below = Array.from({ length: 400 }, (_, i) => i).filter((i) => along(i) < line);
      expect(below.length).toBeGreaterThan(0);
      expect(below.length).toBeLessThan(400);
      expect(bulbs.shown).toBe(below.length);
      for (let i = 0; i < 400; i += 1) {
        if (along(i) < line) {
          expect(there(i), `bulb ${i} below ${line}`).toBe(true);
          expect(m[i * 16 + 13]).toBeCloseTo(strand.bulbs[i * 4 + 1]!, 6);
        } else expect(gone(i), `bulb ${i} above ${line}`).toBe(true);
      }
      // From the line to the top: the other bulbs, so the two shares are the whole strand and share no bulb.
      bulbs.setShown(line, 1);
      expect(bulbs.shown).toBe(400 - below.length);
      for (let i = 0; i < 400; i += 1) expect(there(i), `bulb ${i} from ${line} up`).toBe(along(i) >= line);
    }
    // Nothing of it, and then the whole strand again, every bulb back where the strand puts it.
    bulbs.setShown(0, 0);
    expect(bulbs.shown).toBe(0);
    bulbs.setShown(0, 1);
    expect(bulbs.shown).toBe(400);
    for (const i of [0, 137, 399]) {
      expect(there(i)).toBe(true);
      expect(m[i * 16 + 12]).toBeCloseTo(strand.bulbs[i * 4]!, 6);
      expect(m[i * 16 + 14]).toBeCloseTo(strand.bulbs[i * 4 + 2]!, 6);
    }
    bulbs.dispose();
  });
});
