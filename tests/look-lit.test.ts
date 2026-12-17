// The look word `lit` (decision (659), point 9): the tree's light, kept under the word all (decision (675)).
// Two numbers read only with the word: the far light's share on a needle, and the strength of a lamp's near light
// on the tips beside it. The lamp's dimming by its depth is out of the word (decision (670), point 2): it made the
// lamps' burnt middles broader. No lamp is drawn larger; where no place
// reads a lamp of its own (Low) nothing moves; no triangle, draw call, uniform or texture read is added.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lightByAmount, lookAsked, lookFromAddress, lookOn, lookSearch, lookSettings, setLook } from '../src/core/lookSettings';
import { warmByAmount } from '../src/world/lights/pool';
import { tipsDefines } from '../src/world/tree/fraser';

const kept = ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const;
const text = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');

afterEach(() => {
  for (const word of [...kept, 'lit'] as const) setLook(word, false);
});

describe('the look word lit, the tree\'s light', () => {
  it('is a trial, off by itself, and the twenty-sixth under the word all (decision (675))', () => {
    expect(LOOK_TRIALS).toContain('lit');
    expect(LOOK_KEPT).not.toContain('lit');
    // The pin was 37; the word nearfill is the thirty-eighth (decision (861), point 7).
    // The pin was 38; restneedle, roundblade and bladegreen are the thirty-ninth to the forty-first (decisions (909), point 4 and (910), point 2).
    // The pin was 41; toplay is the forty-second (decision (931), point 1).
    // The pin was 42; glowlast is the forty-third (decision (940), point 3).
    // The pin was 43; paleline is the forty-fourth (decision (946), point 3).
    // The pin was 48; bladebody is the forty-ninth (decision (1017), point 2).
    expect(LOOK_WITH_ALL).toHaveLength(49);
    expect(LOOK_WITH_ALL[25]).toBe('lit');
    expect(lookOn('lit')).toBe(false);
    expect(lookAsked(['all'])).toContain('lit');
    expect(lookAsked(['fraser', 'room', 'lights'])).not.toContain('lit');
    // The page as it opens (look=all) switches it on.
    lookFromAddress(lookSearch('', true));
    expect(lookOn('lit')).toBe(true);
  });

  it('holds two numbers and no size: no lamp is drawn larger, and none is dimmed otherwise', () => {
    const T = lookSettings.lights.litTrial;
    expect(Object.keys(T).sort()).toEqual(['far', 'gain']);
    expect(T.far).toBe(1.15);
    expect(T.gain).toBe(4);
    // The standing numbers do not move: the word reads its own in their place.
    expect(lookSettings.lights.lampTrial.dim).toEqual([0.6, 0.85, 1.12]);
    expect(lookSettings.lights.lampTrial.swell).toBe(4.4);
    expect(lookSettings.lights.fullerTrial.swell).toBe(3.5);
    expect(lookSettings.lights.sparkTrial.third.deep).toEqual([0.7, 0.85, 1.1]);
    expect(lookSettings.lights.warmTrial.far).toEqual([1, 0.8]);
    expect(lookSettings.fraser.tipsTrial.gain).toBe(3);
  });

  it('with the word off the far light, the near light and the tips are as they were, at 600 and at 800 bulbs', () => {
    for (const word of kept) setLook(word, true);
    setLook('lit', false);
    const off = [600, 800].map((n) => warmByAmount(lightByAmount(n), true));
    expect(off[0]![1]).toBeCloseTo(1, 12);
    expect(off[1]![1]).toBeCloseTo(0.8, 12);
    expect(tipsDefines().TIPS_GAIN).toBe('3.000');
    setLook('lit', true);
    const on = [600, 800].map((n) => warmByAmount(lightByAmount(n), true));
    // The near light's level does not move; the far light's share is the trial's times its own.
    expect(on[0]![0]).toBe(off[0]![0]);
    expect(on[1]![0]).toBe(off[1]![0]);
    expect(on[0]![1]).toBeCloseTo(1.15, 12);
    expect(on[1]![1]).toBeCloseTo(0.92, 12);
    expect(tipsDefines()).toEqual({ TIPS: '5.00', TIPS_MID: '1.400', TIPS_SOFT: '0.1225', TIPS_GAIN: '4.000' });
    // Where no place reads a lamp of its own (the pool tells it off) nothing moves with the word.
    expect(warmByAmount(lightByAmount(800), false)).toEqual([1, 1]);
  });

  it('without the word tips the gain is not read; the word adds no define of its own', () => {
    for (const word of kept) setLook(word, true);
    setLook('tips', false);
    setLook('lit', true);
    expect(tipsDefines()).toEqual({});
  });

  it('the lamp\'s dimming is the lamp\'s own with the word and without it', () => {
    const build = text('../src/world/lights/build.ts');
    expect(build).toContain('const lampDim = LP.dim;');
    expect(build).toContain('(u.uDim!.value as THREE.Vector3).fromArray(whole ? lampDim : phoned && PH.dim ? LP.dim : LAMP_UNDIMMED);');
    expect(build).toContain('if (lamped) glassMaterial.uniforms.uDim = { value: new THREE.Vector3(lampDim[0], lampDim[1], lampDim[2]) };');
    // No uniform, attribute or shader line of the word's own: it is read in these two places alone.
    const reads = (source: string): number => source.split("lookOn('lit')").length - 1;
    expect(reads(build)).toBe(0);
    expect(reads(text('../src/world/lights/pool.ts'))).toBe(1);
    expect(reads(text('../src/world/tree/fraser.ts'))).toBe(1);
    expect(build).not.toContain('uLit');
  });
});
