// M1's two pale lines (decision (916), point 8): the trial word `paleline`, which the word all switches on, its
// forty-fourth (decision (946), point 3). On the
// near blade seen from under, the two lines are stronger and broken along the blade into pale dots, as on M1. It
// stands on the word nearblade, inside its own lines of the needles' shader. Paint alone: no triangle, no texture.

import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { paleLineDefines } from '../src/world/tree/fraser';
import { makeTwig } from '../src/world/tree/twig';

const F = lookSettings.fraser;
const text = readFileSync(new URL('../src/world/tree/fraser.ts', import.meta.url), 'utf8');

afterEach(() => {
  for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
});

/** The lines of the shader between #ifdef NAME and its own #endif or #else. */
function block(name: string): string[] {
  const out: string[] = [];
  let deep = 0;
  for (const line of text.split('\n')) {
    const word = line.trim();
    if (deep === 0 && word === `#ifdef ${name}`) deep = 1;
    else if (deep === 1 && word === '#else') deep = 0;
    else if (deep > 0 && /^#if/.test(word)) { deep += 1; out.push(line); }
    else if (deep > 0 && word === '#endif') { deep -= 1; if (deep > 0) out.push(line); }
    else if (deep > 0) out.push(line);
  }
  return out;
}

describe('M1\'s two pale lines: the word paleline', () => {
  // The pin was: off and outside the word all (decision (916), point 8). By decision (946), point 3 the word all
  // switches it on, its forty-fourth; a page is asked without it by a minus before it.
  it('is a trial word that the word all switches on, the forty-fourth (decision (946), point 3), left out by its own minus, with its numbers', () => {
    expect(LOOK_TRIALS).toContain('paleline');
    expect(LOOK_KEPT).not.toContain('paleline');
    expect(LOOK_WITH_ALL.indexOf('paleline')).toBe(43);
    expect(lookOn('paleline')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('paleline')).toBe(true);
    lookFromAddress('?look=all,-paleline');
    expect(lookOn('paleline')).toBe(false);
    // It paints where the near blade paints and nowhere else: without that word it has nothing to stand on.
    expect(lookOn('nearblade')).toBe(true);
    // The pin was { band: 0.9, line: [0.5, 0.2], dots: 24, gap: 0.35 }; the cure adds broad and fine (decision (935), point 3).
    expect(F.paleLine).toEqual({ band: 0.9, line: [0.5, 0.2], dots: 24, gap: 0.35, broad: [1.5, 4], fine: 1.5 });
    // Stronger and wider than the near blade's line is today, and no more than the band's whole colour.
    expect(F.paleLine.band).toBeGreaterThan(F.nearBlade.band);
    expect(F.paleLine.band).toBeLessThanOrEqual(1);
    expect(F.paleLine.line[1]).toBeGreaterThan(F.nearBlade.line[1]);
    expect(F.paleLine.gap).toBeGreaterThan(0);
    expect(F.paleLine.gap).toBeLessThan(1);
  });

  // The pin was five numbers; the cure's three are added, the five stand as they were (decision (935), point 3).
  it('hands the shader its eight numbers under one mark', () => {
    expect(paleLineDefines()).toEqual({ NEAR_PALE: '', NP_BAND: '0.900', NP_LINE_AT: '0.500', NP_LINE_WIDE: '0.200', NP_DOTS: '24.0', NP_GAP: '0.350', NP_PX_FROM: '1.50', NP_PX_WHOLE: '4.00', NP_PX_LINE: '1.50' });
  });

  it('stands inside the near blade\'s own lines, reads no texture, and draws a break too fine at its mean', () => {
    const near = block('NEAR_BLADE').join('\n');
    const pale = block('NEAR_PALE');
    expect(pale.length).toBeGreaterThan(5);
    for (const line of pale) expect(near).toContain(line);
    const own = pale.join('\n');
    expect(own).not.toMatch(/texture/);
    expect(own).toContain('fwidth(npRun)');
    expect(own).toContain('1.0 - float(NP_GAP)');
    // Each needle begins its breaks at a place of its own.
    expect(own).toContain('vNeedle.w');
    // Without the word the line keeps the near blade's own strength.
    expect(near).toContain('float npGain = 1.0;');
    // The pin was the gain by nbNear alone; with the cure it is by nbNear and the blade's breadth together.
    expect(own).toContain('float npGain = mix(1.0, float(NP_BAND) / float(NB_BAND), nbNear * npBroad);');
    // The mark is given only with both words.
    expect(text).toContain('lookOn(\'nearblade\') && lookOn(\'paleline\') ? paleLineDefines() : {}');
  });

  it('by the cure draws no thread finer than the picture: a fine line is drawn wider and weaker by as much, and a narrow blade as without the word', () => {
    const own = block('NEAR_PALE').join('\n');
    // The line's width is never under `fine` pixels, and its strength falls by the same share: the same light.
    expect(own).toContain('float npWide = max(float(NP_LINE_WIDE), float(NP_PX_LINE) * fwidth(across));');
    expect(own).toContain('* (float(NP_LINE_WIDE) / npWide) *');
    // The blade's breadth in pixels: two half widths, each one over the change of `across` in a pixel.
    expect(own).toContain('float npBroad = smoothstep(float(NP_PX_FROM), float(NP_PX_WHOLE), 2.0 / max(fwidth(across), 1e-5));');
    // Under the breadth the bands and their strength are the near blade's own: both mixes go by the same share.
    expect(own).toContain('bands = mix(bands, npLine * npDot, nbNear * npBroad);');
    expect(F.paleLine.broad[0]).toBeGreaterThanOrEqual(1.5);
    expect(F.paleLine.broad[1]).toBeGreaterThan(F.paleLine.broad[0]);
    expect(F.paleLine.fine).toBeGreaterThanOrEqual(1);
  });

  it('adds no triangle: the near make is the same, byte for byte', () => {
    const a = makeTwig(0, 0, F.modelSeed);
    lookFromAddress('?look=all,paleline');
    const b = makeTwig(0, 0, F.modelSeed);
    setLook('paleline', false);
    const c = makeTwig(0, 0, F.modelSeed);
    expect(b.triangles).toBe(c.triangles);
    expect(Array.from(b.position)).toEqual(Array.from(c.position));
    expect(a.triangles).toBeGreaterThan(0);
  }, 60000);
});
