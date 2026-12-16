import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { KEEN_ALL, KEEN_GLSL, keenAllOf, keenAt, keenHoldOf, keenRuleAt } from '../src/core/smoothOne';

// Keen on the smoothed places too (decision (700), point 6): the look word `keenall`, a trial, off and outside all.
// As it rides, a pixel the one-sample smoothing has changed gets no keen. With the word the pass lays keen on it as
// on any other. The word is told to the pass in the rule's third number: the hold (0 to 1) and KEEN_ALL more.
type Rgb3 = [number, number, number];

afterEach(() => {
  lookFromAddress('');
  setLook('keenall', false);
});

const K = lookSettings.keen;
const RATIOS = [0.75, 1, 1.25, 1.5, 2, 3];
/** A picture of fine grey grain, as the fir's needles are to the rule. */
const grain = (x: number, y: number): Rgb3 => {
  const v = 0.08 + 0.3 * (((x * 7 + y * 13) % 5) / 5);
  return [v, v * 1.2, v * 0.6];
};

describe('the look word keenall: keen on the smoothed places too (decision (700), point 6)', () => {
  it('is a trial, off, and outside all', () => {
    expect(LOOK_TRIALS).toContain('keenall');
    expect(LOOK_KEPT).not.toContain('keenall');
    expect(LOOK_WITH_ALL).not.toContain('keenall');
    expect(lookOn('keenall')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('keenall')).toBe(false);
    expect(lookOn('keen')).toBe(true);
    lookFromAddress('?look=all,keenall');
    expect(lookOn('keenall')).toBe(true);
  });

  it('off, leaves today\'s numbers: the rule the pass is told is the one it was told, alone and under all', () => {
    const today = { strength: 0.4, white: 4, dense: { strength: 0.8, white: 1 } };
    for (const address of ['', '?look=all']) {
      lookFromAddress(address);
      expect(K.all).toBe(false);
      expect({ strength: K.strength, white: K.white, dense: K.dense }).toEqual(today);
      for (const ratio of RATIOS) {
        const told = keenRuleAt(K, ratio);
        expect(told).toEqual(keenRuleAt(today, ratio));
        expect(told.hold).toBeGreaterThanOrEqual(0);
        expect(told.hold).toBeLessThanOrEqual(1);
        expect(keenAllOf(told.hold)).toBe(false);
        expect(keenHoldOf(told.hold)).toBe(told.hold);
      }
    }
  });

  it('on, tells the pass the word in the hold and moves no number of the rule', () => {
    setLook('keenall', true);
    expect(K.all).toBe(true);
    for (const ratio of RATIOS) {
      const told = keenRuleAt(K, ratio);
      const plain = keenRuleAt({ strength: K.strength, white: K.white, dense: K.dense }, ratio);
      expect(told.hold).toBe(plain.hold + KEEN_ALL);
      expect(keenAllOf(told.hold)).toBe(true);
      expect(keenHoldOf(told.hold)).toBe(plain.hold);
      expect({ ...told, hold: plain.hold }).toEqual(plain);
      // The sharpened light of a pixel is the same by either rule: the word says where, not how much.
      for (let x = 2; x < 8; x += 1) expect(keenAt(grain, x, 4, told)).toEqual(keenAt(grain, x, 4, plain));
    }
  });

  it('is read in the pass by one line, and the rule there takes the hold without the word', () => {
    const src = readFileSync(new URL('../src/core/renderer.ts', import.meta.url), 'utf8');
    expect(src.match(/keenAll\(/g)!.length).toBe(1);
    expect(src).toContain('if (uKeen.x > 0.0 && (scene == read || keenAll(uKeen))) scene = keen(scene, uKeen);');
    expect(KEEN_GLSL).toContain('bool keenAll(vec3 rule) {\n  return rule.z > 1.5;\n}');
    expect(KEEN_GLSL).toContain(`float hold = keenAll(rule) ? rule.z - ${KEEN_ALL.toFixed(1)} : rule.z;`);
    // After that line the rule reads the hold alone, never the raw number.
    expect(KEEN_GLSL.split('float hold =')[1]!.split('\n').slice(1).join('\n')).not.toContain('rule.z');
  });
});
