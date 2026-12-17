// THE BLADE'S BREADTH (decision (998), point 6; the eye's note of (974), point 8): the look word `bladeslim`, a
// trial, off, outside the word all (lookSettings.fraser.bladeSlim). Beside M1 our near blade is about twice as
// broad for its length. With the word a near blade is drawn 0.6 of its breadth, by paint alone, on the word
// nearblade: the strip is drawn only inside that share of its half breadth, and all its paint across is laid on
// the narrower blade.
// Held here: the word and its numbers; the marks the shader is handed, only with nearblade; that every mark is
// read and none is read that is not handed; where the paint stands; that a far card is not touched; that the
// blade's body follows the narrower blade; and no triangle more in any make.

import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { bladeSlimDefines } from '../src/world/tree/fraser';
import { makeTwig } from '../src/world/tree/twig';

const F = lookSettings.fraser;
const text = readFileSync(new URL('../src/world/tree/fraser.ts', import.meta.url), 'utf8');

afterEach(() => {
  for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
});

/** The lines of the shader between #ifdef NAME and its own #endif or #else, every such place together. */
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

describe('the blade\'s breadth: the word bladeslim', () => {
  it('is a trial word, off, outside the word all; a page asks for it by name', () => {
    expect(LOOK_TRIALS).toContain('bladeslim');
    expect(LOOK_KEPT).not.toContain('bladeslim');
    expect(LOOK_WITH_ALL).not.toContain('bladeslim');
    expect(lookOn('bladeslim')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('bladeslim')).toBe(false);
    lookFromAddress('?look=all,bladeslim');
    expect(lookOn('bladeslim')).toBe(true);
  });

  it('has its numbers: 0.6 of the breadth, whole from 6 pixels broad and none under 3', () => {
    expect(F.bladeSlim).toEqual({ breadth: 0.6, broad: [3, 6] });
    // The bar of (998), point 6: 0.55 to 0.70 of today's breadth.
    expect(F.bladeSlim.breadth).toBeGreaterThanOrEqual(0.55);
    expect(F.bladeSlim.breadth).toBeLessThanOrEqual(0.7);
    // The breadth drawn grows with the blade's own, and nowhere falls by a tenth of a pixel as the blade grows.
    const S = F.bladeSlim;
    const drawn = (px: number): number => {
      const t = Math.min(1, Math.max(0, (px - S.broad[0]) / (S.broad[1] - S.broad[0])));
      return px * (1 + (S.breadth - 1) * t * t * (3 - 2 * t));
    };
    for (let px = 1; px < 40; px += 0.25) expect(drawn(px + 0.25), `${px} pixels`).toBeGreaterThanOrEqual(drawn(px) - 0.1);
  });

  it('hands the shader its numbers under one mark, and only with the word nearblade', () => {
    expect(bladeSlimDefines()).toEqual({ NEAR_SLIM: '', NW_BREADTH: '0.600', NW_PX_FROM: '3.0', NW_PX_WHOLE: '6.0' });
    expect(text).toContain('lookOn(\'nearblade\') && lookOn(\'bladeslim\') ? bladeSlimDefines() : {}');
    const own = block('NEAR_SLIM').join('\n');
    for (const mark of Object.keys(bladeSlimDefines())) if (mark !== 'NEAR_SLIM') expect(own, mark).toContain(mark);
    for (const mark of own.match(/\bNW_[A-Z_]+\b/g) ?? []) expect(Object.keys(bladeSlimDefines()), mark).toContain(mark);
    const outside = text.split('\n').filter((line) => !block('NEAR_SLIM').includes(line)).join('\n');
    expect(outside.slice(0, outside.indexOf('export function bladeSlimDefines')).match(/\bNW_[A-Z_]+\b/g)).toBeNull();
  });

  it('draws a near, broad blade only inside its share, lays its paint on the narrower blade, and never touches a far card', () => {
    const own = block('NEAR_SLIM').join('\n');
    expect(own).toContain('nwKeep = mix(1.0, float(NW_BREADTH), nbNear * smoothstep(float(NW_PX_FROM), float(NW_PX_WHOLE), 2.0 / max(fwidth(vNeedle.x), 1e-5)));');
    expect(own).toContain('if (across > nwKeep) discard;');
    expect(own).toContain('across /= nwKeep;');
    // nbNear is nothing on a far card: there the share is the whole breadth, nothing is cut and nothing is moved.
    expect(text).toContain('float nbNear = card ? 0.0 : 1.0 - smoothstep(float(NB_FROM), float(NB_TO), distance(cameraPosition, vWorld));');
    // It stands inside the word nearblade's own place, before the blade's lines are laid across it.
    expect(block('NEAR_BLADE').join('\n')).toContain('#ifdef NEAR_SLIM');
    expect(text.indexOf('if (across > nwKeep) discard;')).toBeLessThan(text.indexOf('abs(across - float(NB_LINE_AT))'));
    expect(text.indexOf('if (across > nwKeep) discard;')).toBeGreaterThan(text.indexOf('float nbNear = card ?'));
    // The blade's body follows it: its ridge and its shaded side are laid across what is drawn.
    expect(own).toContain('nyX /= nwKeep;');
    expect(own).toContain('nyStep /= nwKeep;');
  });

  it('adds no triangle: the full make, the lighter make and the thin make are the same, byte for byte', () => {
    for (const level of [0, 1, 3] as const) {
      setLook('bladeslim', false);
      lookFromAddress('?look=all');
      expect(lookOn('bladeslim')).toBe(false);
      const a = makeTwig(level, 0, F.modelSeed);
      lookFromAddress('?look=all,bladeslim');
      expect(lookOn('bladeslim')).toBe(true);
      const b = makeTwig(level, 0, F.modelSeed);
      expect(b.triangles, `level ${level}`).toBe(a.triangles);
      expect(Array.from(b.position)).toEqual(Array.from(a.position));
      expect(a.triangles).toBeGreaterThan(0);
    }
  }, 120000);
});
