// The look words `tight` and `spread` (decision (583)): two trials, off by themselves. `tight` is under no list;
// `spread` is on with the word all since decision (593), point 3.
// `tight`: on a far shoot the green takes a share of a lamp's own near light and nothing comes through the
// needles' backs, so a lamp stands tighter. `spread`: the least share of that near light a place of the fir takes
// under the word facet, so fewer places take more. Numbers alone: no triangle, draw call, texture read or
// uniform more at any level; with both words off the fir's program is made of the same lines as before.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookLeftOut, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { facetDefines, tightDefines } from '../src/world/tree/fraser';

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL, 'tight', 'spread'] as const) setLook(word, false);
});

describe('the look words tight and spread', () => {
  it('are trials and off by themselves; no list holds tight, and spread stands under the word all (decision (593))', () => {
    for (const word of ['tight', 'spread'] as const) {
      expect(LOOK_TRIALS).toContain(word);
      expect(LOOK_KEPT).not.toContain(word);
      expect(lookOn(word)).toBe(false);
    }
    expect(LOOK_WITH_ALL).not.toContain('tight');
    expect(lookAsked(['all'])).not.toContain('tight');
    expect(LOOK_WITH_ALL).toContain('spread');
    expect(lookAsked(['all'])).toContain('spread');
    expect(lookLeftOut(['all', '-spread'])).toEqual(['spread']);
  });

  it('draw each alone by its own name, and both when both are typed together', () => {
    expect(lookAsked(['fraser', 'tight'])).toContain('tight');
    expect(lookAsked(['fraser', 'tight'])).not.toContain('spread');
    expect(lookAsked(['fraser', 'spread'])).toContain('spread');
    expect(lookAsked(['fraser', 'spread'])).not.toContain('tight');
    expect(lookAsked(['all', 'tight'])).toContain('tight');
    const both = lookAsked(['all', 'tight', 'spread']);
    expect(both).toContain('tight');
    expect(both).toContain('spread');
  });

  it('leave the fir\'s program as it was with both words off', () => {
    expect(tightDefines()).toEqual({});
    const C = lookSettings.fraser.facetTrial;
    const off = facetDefines();
    expect(off.FACET_LOW).toBe(C.low.toFixed(3));
    expect(off.FACET_RISE).toBe(((C.power + 1) * (1 - C.low)).toFixed(3));
    expect(off.FACET_LOW).toBe('0.550');
    expect(off.FACET_RISE).toBe('1.800');
    // One word on leaves the other's lines as they were.
    setLook('tight', true);
    expect(facetDefines()).toEqual(off);
    setLook('tight', false);
    setLook('spread', true);
    expect(tightDefines()).toEqual({});
  });

  it('tight gives a far shoot a share of a lamp\'s near light, under the whole', () => {
    const T = lookSettings.fraser.tightTrial;
    expect(T.near).toBe(0.4);
    expect(T.near).toBeGreaterThan(0);
    expect(T.near).toBeLessThan(1);
    setLook('tight', true);
    expect(tightDefines()).toEqual({ TIGHT: '0.400' });
  });

  it('spread lowers the facet\'s least share and keeps the mean over many places', () => {
    const C = lookSettings.fraser.facetTrial;
    const S = lookSettings.fraser.spreadTrial;
    expect(S.low).toBe(0.25);
    expect(S.low).toBeLessThan(C.low);
    setLook('spread', true);
    const on = facetDefines();
    expect(on.FACET_LOW).toBe('0.250');
    expect(on.FACET_RISE).toBe('3.000');
    expect(on.FACET_POWER).toBe(C.power.toFixed(1));
    // The mean of low + rise * x^power over x in 0..1 is low + rise / (power + 1): 1 with the word and without.
    expect(Number(on.FACET_LOW) + Number(on.FACET_RISE) / (C.power + 1)).toBeCloseTo(1, 10);
    expect(C.low + ((C.power + 1) * (1 - C.low)) / (C.power + 1)).toBeCloseTo(1, 10);
  });

  it('adds tight\'s lines to the far shoots\' program with the word alone, and no uniform', () => {
    const text = readFileSync(new URL('../src/world/tree/fraser.ts', import.meta.url), 'utf8');
    expect(text).toContain('...(level === LEVEL_CARD ? tightDefines() : {})');
    expect(text.match(/#ifdef TIGHT\n/g)).toHaveLength(1);
    expect(text.match(/\bTIGHT\b/g)).toHaveLength(4);
    expect(text).toContain('bulbLight[i] *= float(TIGHT);');
    expect(text).toContain('facing = max(facing, 0.0);');
    expect(text).not.toMatch(/uTight\b/);
    expect(text).not.toMatch(/uSpread\b/);
    // After the lamp's mirror is taken and the facet's share laid on; before the light is added to the pool.
    const at = text.indexOf('bulbLight[i] *= float(TIGHT);');
    expect(at).toBeGreaterThan(text.indexOf('vec3 mirrored = mix(bulbLight[i]'));
    expect(at).toBeGreaterThan(text.indexOf('bulbLight[i] *= facetLit;'));
    expect(at).toBeLessThan(text.indexOf('pool += bulbLight[i] * ((green.x < 0.0'));
  });
});
