// The look word `form` (decision (572), points 6 to 9): the wide light of all the lamps on a far shoot, by the
// shoot's form. A trial, off by itself and under no list. With the word a far shoot takes that light by a share of
// the crown's shade over the shade's mean, so the foot of a shoot stands darker and its tip lighter and the
// green keeps its light. No triangle, no draw call, no texture and no uniform is added; with the word off the
// needles' program is the text it was.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { formAt } from '../src/world/tree/fraser';

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL, 'form'] as const) setLook(word, false);
});

describe('the look word form', () => {
  it('is a trial, off by itself, and no list holds it: the word all does not switch it on', () => {
    expect(LOOK_TRIALS).toContain('form');
    expect(LOOK_WITH_ALL).not.toContain('form');
    expect(LOOK_KEPT).not.toContain('form');
    expect(lookOn('form')).toBe(false);
    expect(lookAsked(['all'])).not.toContain('form');
    expect(lookAsked(['all', 'form'])).toContain('form');
  });

  it('leaves the wide light whole at the shade\'s mean, so the green keeps its light', () => {
    const F = lookSettings.fraser.formTrial;
    expect(formAt(F.mean)).toBe(1);
    // As far over the mean as under it, the light gained is the light lost.
    for (const off of [0.05, 0.1, 0.2]) expect(formAt(F.mean + off) + formAt(F.mean - off)).toBeCloseTo(2, 10);
  });

  it('gives a shoot\'s tip more of it than its foot, by the share', () => {
    const F = lookSettings.fraser.formTrial;
    let last = -1;
    for (let shade = 0; shade <= 1.0001; shade += 0.05) {
      const now = formAt(shade);
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
    }
    expect(formAt(1) - formAt(F.mean)).toBeCloseTo((F.share * (1 - F.mean)) / F.mean, 10);
    expect(formAt(1)).toBeGreaterThan(1);
    // In the open, where the shade is 1, a far shoot takes less than twice the wide light it took.
    expect(formAt(1)).toBeLessThan(2);
  });

  it('never takes light away past none', () => {
    for (const shade of [0, 0.01, 0.1, 0.2]) expect(formAt(shade)).toBeGreaterThanOrEqual(0);
    expect(formAt(0)).toBe(0);
  });

  it('adds its lines to the needles\' program with the word alone, and no uniform', () => {
    const text = readFileSync(new URL('../src/world/tree/fraser.ts', import.meta.url), 'utf8');
    expect(text).toContain("...(lookOn('form') ? formDefines() : {})");
    expect(text.match(/#ifdef FORM\n/g)).toHaveLength(2);
    expect(text).toContain('if (card) pool = poolUnformed + (pool - poolUnformed) * max(1.0 + float(FORM) * (shade / float(FORM_MEAN) - 1.0), 0.0);');
    expect(text).not.toMatch(/uForm\b/);
    // The form is laid on the wide light before the word grain lifts the hollows, and after the bulbs' own light.
    const at = text.indexOf('if (card) pool = poolUnformed');
    expect(at).toBeGreaterThan(text.indexOf('vec3 poolUnformed = pool;'));
    expect(at).toBeGreaterThan(text.indexOf('pool += bulbFarAt(inTree)'));
    expect(at).toBeLessThan(text.indexOf('vec3 wide = pool - poolNear;'));
  });
});
