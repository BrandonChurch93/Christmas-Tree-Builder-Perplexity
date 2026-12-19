// THE BLADE'S END (decision (965), point 9, the first step): the look word `bladetip`, a trial, off by itself and on
// under the word all, its forty-eighth, by decision (974), point 4 (lookSettings.fraser.bladeTip). From close a spray read as cut strips: the lighter make at rest ends its
// blade in a flat cut, the thin make in a flat cut of its whole breadth, the full make in a notched cut. On M1 and
// T1c a needle narrows over its last tenth to a blunt rounded tip. With the word, paint alone, on the word
// nearblade: over its last tenth a near blade is drawn only inside a round outline.
// Held here: the word and its numbers; the marks the shader is handed, only with nearblade; the outline's own sum
// (whole where the tip begins, closing to nothing at the end, narrowing all the way, blunt); that a narrow blade and
// a far one keep their ends; that the shader does the same sum; and no triangle more in any make.

import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { bladeTipDefines, bladeTipKeeps } from '../src/world/tree/fraser';
import { makeTwig } from '../src/world/tree/twig';

const F = lookSettings.fraser;
const T = F.bladeTip;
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

/** The outline's half breadth at a place along the blade: the widest place across that is still drawn, to a thousandth. */
function halfAt(along: number, broadPx: number, near = 1): number {
  let kept = -1;
  for (let i = 0; i <= 1000; i += 1) if (bladeTipKeeps(i / 1000, along, broadPx, near)) kept = i / 1000;
  return kept;
}

describe('the blade\'s end: the word bladetip', () => {
  // RESTATED for the on state (decision (974), point 4). It read: a trial word, off, outside the word all, which
  // counted forty-seven; off under ?look=all and on by ?look=all,bladetip.
  it('is a trial word, off by itself and on under the word all, its forty-eighth; a word takes it off', () => {
    expect(LOOK_TRIALS).toContain('bladetip');
    expect(LOOK_KEPT).not.toContain('bladetip');
    expect(LOOK_WITH_ALL[47]).toBe('bladetip');
    // The pin was 51; limbbark is the fifty-second (decision (1047), point 5). The blade's end keeps its place, the forty-eighth.
    expect(LOOK_WITH_ALL.length).toBe(60);
    expect(lookOn('bladetip')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('bladetip')).toBe(true);
    lookFromAddress('?look=all,-bladetip');
    expect(lookOn('bladetip')).toBe(false);
    lookFromAddress('?look=bladetip');
    expect(lookOn('bladetip')).toBe(true);
  });

  it('has its numbers: the last tenth, a blunt outline, whole from 8 pixels broad and none under 4', () => {
    expect(T).toEqual({ long: 0.1, blunt: 2.5, broad: [4, 8] });
  });

  it('hands the shader its numbers under one mark, and only with the word nearblade', () => {
    expect(bladeTipDefines()).toEqual({ NEAR_TIP: '', NT_LONG: '0.100', NT_BLUNT: '2.50', NT_PX_FROM: '4.0', NT_PX_WHOLE: '8.0' });
    expect(text).toContain('lookOn(\'nearblade\') && lookOn(\'bladetip\') ? bladeTipDefines() : {}');
    // Every mark the rule reads is handed to it, and none is handed that it does not read.
    const own = block('NEAR_TIP').join('\n');
    for (const mark of Object.keys(bladeTipDefines())) if (mark !== 'NEAR_TIP') expect(own, mark).toContain(mark);
    for (const mark of own.match(/\bNT_[A-Z_]+\b/g) ?? []) expect(Object.keys(bladeTipDefines()), mark).toContain(mark);
    // The rule stands inside the near blade's own, so without nearblade it is not compiled at all.
    expect(block('NEAR_BLADE').join('\n')).toContain('#ifdef NEAR_TIP');
  });

  it('keeps the whole blade before its last tenth and closes it to nothing at its end', () => {
    for (const along of [0, 0.3, 0.6, 0.89, 0.9]) expect(halfAt(along, 20), `along ${along}`).toBe(1);
    // At the very end only the rib's own line is left.
    expect(halfAt(1, 20)).toBe(0);
    expect(bladeTipKeeps(0.01, 1, 20)).toBe(false);
  });

  it('narrows all the way over the last tenth, and bluntly: half way to the end it is still nine tenths broad', () => {
    let before = 1;
    for (let i = 1; i <= 100; i += 1) {
      const half = halfAt(0.9 + i / 1000, 20);
      expect(half, `along ${0.9 + i / 1000}`).toBeLessThanOrEqual(before);
      before = half;
    }
    // A blunt rounded tip and no point: 0.9 of the breadth half way along the tip, over 0.45 at nine tenths of it.
    expect(halfAt(0.95, 20)).toBeGreaterThan(0.89);
    expect(halfAt(0.95, 20)).toBeLessThan(0.93);
    expect(halfAt(0.99, 20)).toBeGreaterThan(0.45);
    // And not a flat cut: at 99 in 100 of the tip it is under a fifth of the breadth.
    expect(halfAt(0.999, 20)).toBeLessThan(0.2);
  });

  it('leaves a narrow blade and a far one their ends, and comes in by the breadth with no step', () => {
    // Under 4 pixels broad, and where the word nearblade paints nothing: every place is drawn, the end's corner too.
    expect(bladeTipKeeps(1, 1, 3.9)).toBe(true);
    expect(bladeTipKeeps(1, 1, 20, 0)).toBe(true);
    // From 8 pixels the tip is whole.
    expect(halfAt(0.95, 8)).toBe(halfAt(0.95, 80));
    // Between, the tip is shorter: the place where it begins moves toward the end as the blade narrows.
    expect(halfAt(0.95, 6)).toBe(1);
    expect(halfAt(0.99, 6)).toBeLessThan(1);
    expect(halfAt(0.99, 6)).toBeGreaterThan(halfAt(0.99, 8));
    expect(halfAt(0.99, 5)).toBeGreaterThanOrEqual(halfAt(0.99, 6));
  });

  it('is the same sum in the shader, and the only place the word leaves undrawn', () => {
    const own = block('NEAR_TIP').join('\n');
    expect(own).toContain('float ntLong = float(NT_LONG) * nbNear * smoothstep(float(NT_PX_FROM), float(NT_PX_WHOLE), 2.0 / max(fwidth(vNeedle.x), 1e-5));');
    expect(own).toContain('float ntRun = (along - 1.0 + ntLong) / max(ntLong, 1e-5);');
    expect(own).toContain('if (ntRun > 0.0 && across * across > 1.0 - pow(max(ntRun, 0.0), float(NT_BLUNT))) discard;');
    expect(own.match(/discard/g)).toHaveLength(1);
  });

  // RESTATED for the on state: without the word is now ?look=all,-bladetip and with it ?look=all (they read
  // ?look=all and ?look=all,bladetip).
  it('adds no triangle: the full make, the lighter make and the thin make are the same, byte for byte', () => {
    for (const level of [0, 1, 3] as const) {
      lookFromAddress('?look=all,-bladetip');
      expect(lookOn('bladetip')).toBe(false);
      const a = makeTwig(level, 0, F.modelSeed);
      lookFromAddress('?look=all');
      expect(lookOn('bladetip')).toBe(true);
      const b = makeTwig(level, 0, F.modelSeed);
      expect(b.triangles, `level ${level}`).toBe(a.triangles);
      expect(Array.from(b.position)).toEqual(Array.from(a.position));
      expect(a.triangles).toBeGreaterThan(0);
    }
  }, 120000);
});
