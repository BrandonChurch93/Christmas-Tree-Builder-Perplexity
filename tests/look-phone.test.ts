// The look word `phone` (decision (492)): the far lamp on a small picture at the level whose places read no lamp
// of their own (Low). A far lamp is sized in pixels, so on a phone, where the fir stands far fewer pixels high, the
// lamps stood as wide blobs that fused in chains. With the word, at that level alone, the swell goes by the pixels a
// metre takes at the fir, the lamps deep in the crown are dimmed, and the needles take more of the lamps' wide
// light (decision (506), point 5). Under the word all as its twentieth (decision (506), point 3).
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookLeftOut, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import config from '../config/showcase.json';
import { buildBulbs } from '../src/world/lights/build';
import { phoneLift, phoneSwell, pixelsAMetreAt, poolOf } from '../src/world/lights/pool';
import { setColours } from '../src/world/lights/standin';
import { windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

const P = lookSettings.lights.phoneTrial;
const swell = lookSettings.lights.sparkTrial.third.swell;

afterEach(() => {
  for (const word of ['fraser', 'lights', 'warm', 'phone'] as const) setLook(word, false);
});

// The pixels a metre takes at the fir on the phone's first view (390 by 844, ratio 1), as the page told them.
const PHONE = 124.28136827702221;

/** The share of the far light a needle takes, as the pool of a 7.5 ft fir with so many bulbs tells it at a level of detail, before and after the needles tell the pixels a metre. */
const farShare = (count: number, detail: number, pixelsAMetre: number): { reads: number; before: number; after: number } => {
  setLook('fraser', true);
  setLook('lights', true);
  setLook('warm', true);
  const tree = growTree('fraser', 7.5, config.seed);
  const pool = poolOf(tree);
  const bulbs = buildBulbs(tree, windStrand(tree, count, config.seed), 'micro', setColours('warm', ''));
  pool.setDetail(detail);
  pool.sync();
  const before = pool.uniforms.uBulbWarm.value.y;
  pool.small(pixelsAMetre);
  const after = pool.uniforms.uBulbWarm.value.y;
  // Told again by the pool itself, the lift stands.
  pool.sync();
  expect(pool.uniforms.uBulbWarm.value.y).toBe(after);
  const reads = pool.reads;
  bulbs.dispose();
  return { reads, before, after };
};

describe('the look word phone', () => {
  it('is a trial that is off by itself, not kept, on under the word all as its twentieth, and off again by -phone (decision (506), point 3)', () => {
    expect(LOOK_TRIALS).toContain('phone');
    expect(LOOK_KEPT).not.toContain('phone');
    // The pin was 37; the word nearfill is the thirty-eighth (decision (861), point 7).
    // The pin was 38; restneedle, roundblade and bladegreen are the thirty-ninth to the forty-first (decisions (909), point 4 and (910), point 2).
    // The pin was 41; toplay is the forty-second (decision (931), point 1).
    // The pin was 42; glowlast is the forty-third (decision (940), point 3).
    // The pin was 43; paleline is the forty-fourth (decision (946), point 3).
    // The pin was 51; limbbark is the fifty-second (decision (1047), point 5).
    expect(LOOK_WITH_ALL).toHaveLength(58);
    expect(LOOK_WITH_ALL[19]).toBe('phone');
    expect(lookOn('phone')).toBe(false);
    expect(lookAsked(['all'])).toContain('phone');
    expect(lookAsked(['phone'])).toContain('phone');
    expect(lookLeftOut(['all', '-phone'])).toContain('phone');
  });

  it('leaves the swell whole where a metre takes as many pixels as on the laptop, or more', () => {
    expect(phoneSwell(swell, P.whole)).toBe(swell);
    expect(phoneSwell(swell, P.whole * 2)).toBe(swell);
    expect(phoneSwell(swell, 1e6)).toBe(swell);
  });

  it('lowers the swell in proportion on a smaller picture, and never under the glass\'s own size', () => {
    expect(phoneSwell(swell, P.whole / 2)).toBeCloseTo(swell / 2, 9);
    // The phone's first view at 390 by 844, ratio 1: a 7.5 ft fir 284 px high where the laptop's is 670.
    const phone = phoneSwell(swell, 284.1 / (7.5 * 0.3048));
    expect(phone).toBeGreaterThan(1.7);
    expect(phone).toBeLessThan(1.85);
    expect(phoneSwell(swell, P.whole / swell)).toBeCloseTo(1, 9);
    expect(phoneSwell(swell, P.whole / (swell * 3))).toBe(1);
    expect(phoneSwell(swell, 1e-3)).toBe(1);
  });

  it('never grows a lamp: no count of pixels gives more than the swell told', () => {
    for (let px = 1; px <= 2000; px += 7) {
      const s = phoneSwell(swell, px);
      expect(s).toBeLessThanOrEqual(swell);
      expect(s).toBeGreaterThanOrEqual(1);
    }
  });

  it('leaves the swell whole for a count that is no number, or none', () => {
    expect(phoneSwell(swell, Number.NaN)).toBe(swell);
    expect(phoneSwell(swell, 0)).toBe(swell);
    expect(phoneSwell(swell, -5)).toBe(swell);
  });

  it('counts the pixels a metre takes by the picture\'s rows, the lens and the way off', () => {
    // A lens of 30 degrees: 1 over the tangent of 15 degrees.
    const lens = 1 / Math.tan((15 * Math.PI) / 180);
    expect(pixelsAMetreAt(900, lens, 4)).toBeCloseTo((900 * lens) / 8, 9);
    // Twice the rows, twice the pixels; twice as far, half.
    expect(pixelsAMetreAt(1800, lens, 4)).toBeCloseTo(2 * pixelsAMetreAt(900, lens, 4), 9);
    expect(pixelsAMetreAt(900, lens, 8)).toBeCloseTo(pixelsAMetreAt(900, lens, 4) / 2, 9);
    expect(Number.isFinite(pixelsAMetreAt(900, lens, 0))).toBe(true);
  });

  it('lifts the wide light a needle takes on a small picture, by the amount: 1.5 up to 600 bulbs, 1 at 800 (decision (506), point 5)', () => {
    expect([...P.lift]).toEqual([1.5, 1]);
    expect(phoneLift(P.whole, 0)).toBe(1);
    expect(phoneLift(P.whole * 3, 0)).toBe(1);
    expect(phoneLift(Number.NaN, 0)).toBe(1);
    expect(phoneLift(0, 0)).toBe(1);
    expect(phoneLift(P.whole / 2, 0)).toBeCloseTo(1 + 1.5 / 2, 12);
    expect(phoneLift(P.whole / 2, 1)).toBeCloseTo(1 + 1 / 2, 12);
    expect(phoneLift(P.whole / 2, 0.5)).toBeCloseTo(1 + 1.25 / 2, 12);
    // Past either end of the amount's line the lift stands at that end.
    expect(phoneLift(P.whole / 2, -1)).toBe(phoneLift(P.whole / 2, 0));
    expect(phoneLift(P.whole / 2, 7)).toBe(phoneLift(P.whole / 2, 1));
    // The very numbers the fourth drawing was drawn with on the phone's first view.
    expect(phoneLift(PHONE, 0)).toBe(1.8887801560146449);
    expect(phoneLift(PHONE, 1)).toBe(1.5925201040097632);
  });

  it('is told by the pool only where no place reads a lamp of its own, and with the amount the strand has', () => {
    const low = lookSettings.lights.pool.two / 2;
    const few = farShare(600, low, PHONE);
    expect(few.reads).toBe(0);
    expect(few.before).toBe(1);
    expect(few.after).toBe(1.8887801560146449);
    const many = farShare(800, low, PHONE);
    expect(many.reads).toBe(0);
    expect(many.before).toBe(1);
    expect(many.after).toBe(1.5925201040097632);
    // A picture as large as the laptop's or larger: nothing moves.
    expect(farShare(600, low, P.whole).after).toBe(1);
    // Where a place reads lamps of its own the warm pool's share stands, to the letter.
    for (const count of [600, 800]) {
      const high = farShare(count, 1, PHONE);
      expect(high.reads).toBe(4);
      expect(high.after).toBe(high.before);
      const medium = farShare(count, lookSettings.lights.pool.two, PHONE);
      expect(medium.reads).toBe(2);
      expect(medium.after).toBe(medium.before);
    }
  });

  it('is told by the needles before they draw, behind the word', () => {
    const text = readFileSync(new URL('../src/world/tree/fraser.ts', import.meta.url), 'utf8');
    expect(text.match(/lookOn\('phone'\)/g)?.length).toBe(1);
    expect(text).toContain("    pool.sync();\n    if (phoned) {\n");
    expect(text.match(/pool\.small\(/g)?.length).toBe(1);
  });

  it('is read by the strand only where no place reads a lamp of its own', () => {
    const text = readFileSync(new URL('../src/world/lights/build.ts', import.meta.url), 'utf8');
    // The word is asked once, and each of its two uses stands behind the level's own mark.
    expect(text.match(/lookOn\('phone'\)/g)?.length).toBe(1);
    expect(text).toContain('if (!now && phoned) {');
    // A level that reads lamps takes the lamp's own dimming (lampDim; the trial word `lit` had its own here until
    // decision (670), point 2); the level that reads none has the lamp's own with the word phone, as it had.
    expect(text).toContain('whole ? lampDim : phoned && PH.dim ? LP.dim : LAMP_UNDIMMED');
    expect(text).toContain('const lampDim = LP.dim;');
    expect(text.match(/\bphoned\b/g)?.length).toBe(3);
  });
});
