// THE BLADE'S BODY (decision (965), point 9, the second step; decision (998), point 5): the look word `bladebody`,
// a trial, off by itself and on under the word all, its forty-ninth, by decision (1017), point 2
// (lookSettings.fraser.bladeBody). A near blade read as a flat strip, lit in one
// even slope from edge to edge. On M1 a blade is a body: a thin bright line along it, off its middle, both edges
// dark, a lit side and a shaded side. With the word, paint alone, on the word nearblade: a ridge, darker edges and
// a shaded side in the green itself, and the lamp's gloss line on the blade's round.
// Held here: the word and its numbers; the marks the shader is handed, only with nearblade; that every mark is
// read and none is read that is not handed; where the paint stands (the upper face's green, the two lights' lines);
// that a far card is not touched; and no triangle more in any make.

import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { bladeBodyDefines } from '../src/world/tree/fraser';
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

describe('the blade\'s body: the word bladebody', () => {
  // RESTATED for the on state (decision (1017), point 2). It read: a trial word, off, outside the word all;
  // off under ?look=all and on by ?look=all,bladebody.
  it('is a trial word, off by itself and on under the word all, its forty-ninth; a word takes it off', () => {
    expect(LOOK_TRIALS).toContain('bladebody');
    expect(LOOK_KEPT).not.toContain('bladebody');
    expect(LOOK_WITH_ALL[48]).toBe('bladebody');
    // The pin was 51; limbbark is the fifty-second (decision (1047), point 5). The blade's body keeps its place, the forty-ninth.
    expect(LOOK_WITH_ALL.length).toBe(58);
    expect(lookOn('bladebody')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('bladebody')).toBe(true);
    lookFromAddress('?look=all,-bladebody');
    expect(lookOn('bladebody')).toBe(false);
    lookFromAddress('?look=bladebody');
    expect(lookOn('bladebody')).toBe(true);
  });

  it('has its numbers: the ridge, the edges, the shaded side, the lamp\'s line, whole from 8 pixels broad and none under 4', () => {
    expect(F.bladeBody).toEqual({ line: 0.12, power: 40, round: 1.5, ridge: [1.6, 0.25, 0.16], pxLine: 1.5, edge: [0.5, 0.5], shade: [0.75, 0.6], broad: [4, 8] });
    // The ridge is no broader than a quarter of the blade: its breadth is one and a half times ridge[2] of the half breadth, at half its height.
    expect(1.5 * F.bladeBody.ridge[2]).toBeLessThanOrEqual(0.5);
    // It lies off the middle and inside the edge's shade.
    expect(F.bladeBody.ridge[1]).toBeGreaterThan(0);
    expect(F.bladeBody.ridge[1] + F.bladeBody.ridge[2]).toBeLessThanOrEqual(F.bladeBody.edge[1]);
  });

  it('hands the shader its numbers under one mark, and only with the word nearblade', () => {
    expect(bladeBodyDefines()).toEqual({
      NEAR_BODY: '', NY_LINE: '0.120', NY_POWER: '40.0', NY_ROUND: '1.500', NY_RIDGE: '1.600', NY_RIDGE_AT: '0.250', NY_RIDGE_WIDE: '0.160',
      NY_PX_LINE: '1.50', NY_EDGE: '0.500', NY_EDGE_FROM: '0.500', NY_SHADE: '0.750', NY_SHADE_TO: '0.600', NY_PX_FROM: '4.0', NY_PX_WHOLE: '8.0',
    });
    expect(text).toContain('lookOn(\'nearblade\') && lookOn(\'bladebody\') ? bladeBodyDefines() : {}');
    // Every mark the paint reads is handed to it, and none is handed that it does not read.
    const own = block('NEAR_BODY').join('\n');
    for (const mark of Object.keys(bladeBodyDefines())) if (mark !== 'NEAR_BODY') expect(own, mark).toContain(mark);
    for (const mark of own.match(/\bNY_[A-Z_]+\b/g) ?? []) expect(Object.keys(bladeBodyDefines()), mark).toContain(mark);
    // No mark of the word is read outside its own places.
    const outside = text.split('\n').filter((line) => !block('NEAR_BODY').includes(line)).join('\n');
    expect(outside.slice(0, outside.indexOf('export function bladeBodyDefines')).match(/\bNY_[A-Z_]+\b/g)).toBeNull();
  });

  it('paints the upper face\'s green of a near, broad blade, and never a far card', () => {
    const own = block('NEAR_BODY').join('\n');
    // How much of the word stands at a place: the near blade's own share times the blade's breadth in the picture.
    expect(own).toContain('nyOn = nbNear * smoothstep(float(NY_PX_FROM), float(NY_PX_WHOLE), 2.0 / max(fwidth(vNeedle.x), 1e-5));');
    // nbNear is nothing on a far card, and the paint stands inside the near blade's own place, which a card never enters.
    expect(text).toContain('float nbNear = card ? 0.0 : 1.0 - smoothstep(float(NB_FROM), float(NB_TO), distance(cameraPosition, vWorld));');
    const near = block('NEAR_BLADE').join('\n');
    expect(near).toContain('#ifdef NEAR_BODY');
    // Every line of the paint is weighed by nyOn: with none of the word the green and the light are as they were.
    const paints = own.split('\n').filter((line) => /^\s*(top \*=|c \+=|pool \+=)/.test(line));
    expect(paints).toHaveLength(5);
    for (const line of paints) expect(line).toContain('nyOn');
    // The edges, the shaded side and the ridge are in the upper face's green; the gloss lines are the lamps' alone.
    expect(paints.filter((line) => /^\s*top \*=/.test(line))).toHaveLength(3);
    expect(paints.filter((line) => /^\s*c \+=/.test(line))).toHaveLength(1);
    expect(paints.filter((line) => /^\s*pool \+=/.test(line))).toHaveLength(1);
    // The lamp's line is in the blade's own green, its colour over its largest part, so close under a lamp it
    // reads as lit green and not as cream paint (decision (1001), point 7 (b)).
    expect(own).toContain('nyGreen /= max(max(nyGreen.r, nyGreen.g), max(nyGreen.b, 1e-4));');
    expect(own).toContain('pool += bulbLight[i] * nyGreen * (float(NY_LINE) * nyOn');
  });

  it('draws the ridge no finer than its least pixels, and weaker by as much', () => {
    const own = block('NEAR_BODY').join('\n');
    // Restated with the word bladeslim (decision (998), point 6). Old: the least breadth read one pixel's step of
    // the blade as fwidth(vNeedle.x) in the line itself. New: the same step is named nyStep, so that on the
    // narrower blade of bladeslim it is the step across what is drawn; without that word it is the same number.
    expect(own).toContain('float nyStep = fwidth(vNeedle.x);');
    expect(own).toContain('float nyWide = max(float(NY_RIDGE_WIDE), float(NY_PX_LINE) * nyStep);');
    expect(own).toContain('(float(NY_RIDGE_WIDE) / nyWide)');
  });

  // RESTATED for the on state: without the word is now ?look=all,-bladebody and with it ?look=all (they read
  // ?look=all and ?look=all,bladebody).
  it('adds no triangle: the full make, the lighter make and the thin make are the same, byte for byte', () => {
    for (const level of [0, 1, 3] as const) {
      lookFromAddress('?look=all,-bladebody');
      expect(lookOn('bladebody')).toBe(false);
      const a = makeTwig(level, 0, F.modelSeed);
      lookFromAddress('?look=all');
      expect(lookOn('bladebody')).toBe(true);
      const b = makeTwig(level, 0, F.modelSeed);
      expect(b.triangles, `level ${level}`).toBe(a.triangles);
      expect(Array.from(b.position)).toEqual(Array.from(a.position));
      expect(a.triangles).toBeGreaterThan(0);
    }
  }, 120000);
});
