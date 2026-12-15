// The look word `tips` (decision (590)): the other form of a lamp's near light on a far shoot, a third trial
// beside `tight` and `spread`, off by itself and under no list. The light falls off nearer the lamp and stands
// stronger at the glass, and a place of the shoot's picture takes it by its own tone: the light needle tips
// much, the dark feet and the gaps next to none. Numbers alone: no triangle, draw call, texture read or uniform
// more at any level; with all three words off the fir's program is made of the same lines as before.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { facetDefines, tightDefines, tipsAt, tipsDefines } from '../src/world/tree/fraser';

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL, 'tight', 'spread', 'tips'] as const) setLook(word, false);
});

describe('the look word tips', () => {
  it('is a trial, off by itself, and no list holds it: the word all does not switch it on', () => {
    expect(LOOK_TRIALS).toContain('tips');
    expect(LOOK_WITH_ALL).not.toContain('tips');
    expect(LOOK_KEPT).not.toContain('tips');
    expect(lookOn('tips')).toBe(false);
    expect(lookAsked(['all'])).not.toContain('tips');
  });

  it('draws alone by its own name, and with the other two when all three are typed', () => {
    const alone = lookAsked(['all', 'tips']);
    expect(alone).toContain('tips');
    expect(alone).not.toContain('tight');
    expect(alone).not.toContain('spread');
    const paired = lookAsked(['all', 'tips', 'spread']);
    expect(paired).toContain('tips');
    expect(paired).toContain('spread');
    expect(paired).not.toContain('tight');
    const three = lookAsked(['all', 'tight', 'spread', 'tips']);
    for (const word of ['tight', 'spread', 'tips'] as const) expect(three).toContain(word);
  });

  it('leaves the fir\'s program as it was with all three words off', () => {
    expect(tipsDefines()).toEqual({});
    expect(tightDefines()).toEqual({});
    const off = facetDefines();
    expect(off.FACET_LOW).toBe('0.550');
    expect(off.FACET_RISE).toBe('1.800');
    // The word on leaves the other two's lines as they were, and theirs leave its own.
    setLook('tips', true);
    expect(tightDefines()).toEqual({});
    expect(facetDefines()).toEqual(off);
    setLook('tips', false);
    setLook('tight', true);
    setLook('spread', true);
    expect(tipsDefines()).toEqual({});
  });

  it('gives the far shoots\' program its four numbers with the word on', () => {
    const T = lookSettings.fraser.tipsTrial;
    expect(T).toEqual({ soft: 0.35, gain: 3, tone: 5, mid: 1.4 });
    expect(T.soft).toBeGreaterThan(0);
    expect(T.soft).toBeLessThan(1);
    expect(T.gain).toBeGreaterThan(1);
    setLook('tips', true);
    expect(tipsDefines()).toEqual({ TIPS: '5.00', TIPS_MID: '1.400', TIPS_SOFT: '0.1225', TIPS_GAIN: '3.000' });
  });

  it('stands stronger at the glass and falls to half nearer the lamp', () => {
    const T = lookSettings.fraser.tipsTrial;
    const soft = lookSettings.lights.pool.soft;
    // The pool's own form is soft^2 / (d^2 + soft^2): half at soft. The word's share lies over it.
    const light = (d: number): number => (tipsAt(d, T.mid) * soft * soft) / (d * d + soft * soft);
    expect(light(0)).toBeCloseTo(T.gain, 10);
    expect(light(T.soft * soft)).toBeCloseTo(T.gain / 2, 10);
    expect(T.soft * soft).toBeLessThan(soft / 2);
    // Far from the lamp the share comes down to gain * soft^2, under the whole.
    expect(tipsAt(1, T.mid)).toBeCloseTo(T.gain * T.soft * T.soft, 3);
    expect(tipsAt(1, T.mid)).toBeLessThan(1);
    let last = Infinity;
    for (const d of [0, 0.002, 0.005, 0.01, 0.017, 0.03, 0.045]) {
      const now = tipsAt(d, T.mid);
      expect(now).toBeLessThan(last);
      last = now;
    }
  });

  it('gives the light tips of a shoot\'s picture much and the dark places next to none', () => {
    const T = lookSettings.fraser.tipsTrial;
    expect(tipsAt(0, T.mid)).toBeCloseTo(T.gain, 10);
    expect(tipsAt(0, 1.87) / T.gain).toBeGreaterThan(4);
    expect(tipsAt(0, 0.8) / T.gain).toBeLessThan(0.07);
    expect(tipsAt(0, 0.4) / T.gain).toBeLessThan(0.002);
    expect(tipsAt(0, 0)).toBeGreaterThanOrEqual(0);
    expect(tipsAt(0, 0)).toBeLessThan(1e-12);
  });

  it('adds its lines to the far shoots\' program with the word alone: no uniform, no texture read more', () => {
    const text = readFileSync(new URL('../src/world/tree/fraser.ts', import.meta.url), 'utf8');
    expect(text).toContain('...(level === LEVEL_CARD ? tipsDefines() : {})');
    expect(text.match(/#ifdef TIPS\n/g)).toHaveLength(1);
    expect(text).not.toMatch(/uTips\b/);
    expect(text.match(/texture2D\(/g)).toHaveLength(2);
    const line = 'bulbLight[i] *= float(TIPS_GAIN) * float(TIPS_SOFT) * (tipsFar + uBulbPool.y) / (tipsFar + float(TIPS_SOFT) * uBulbPool.y) * pow(max(cardTone, 1e-4) / float(TIPS_MID), float(TIPS));';
    expect(text).toContain(line);
    // Within the far shoots' own branch, after the facet's share, before tight's and before the light joins the pool.
    const at = text.indexOf(line);
    const open = text.indexOf('#ifdef TIPS\n');
    expect(text.slice(open, at)).toContain('if (card) {');
    expect(at).toBeGreaterThan(text.indexOf('bulbLight[i] *= facetLit;'));
    expect(at).toBeLessThan(text.indexOf('bulbLight[i] *= float(TIGHT);'));
    expect(at).toBeLessThan(text.indexOf('pool += bulbLight[i] * ((green.x < 0.0'));
  });
});
