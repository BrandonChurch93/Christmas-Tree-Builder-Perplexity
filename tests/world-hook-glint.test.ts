// THE HOOK'S GLINT (decision (923), point 3, of Dec 16): a trial behind the look word `hookglint`, off and outside
// the word all. Without the word the glass's text and what is handed to it are the head's to the byte (the standing
// cap's text of tests/world-cap-cures.test.ts, read by the same rule: sha256, its first 16 letters). With it the
// hook's steel takes a part of its soft light from the room along the mirrored ray at a broad blur.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { lookAsked } from '../src/core/lookSettings';
import { ballFragment, hookGlintUniforms } from '../src/world/ornaments/balls';
import { hookGlint, hookGlintFromAddress, hookGlintOn, setHookGlintLook, setCapMetalLook, setNearPitsLook, setSoftCopyLook } from '../src/world/ornaments/ornamentSettings';

const sum = (v: string): string => createHash('sha256').update(v).digest('hex').slice(0, 16);
/** The glass's text on the head d4c99de0, before a line of the glint was written: the standing cap's. */
const HEAD = ['4778acbb1f3590f8', 65935] as const;
const OFF_LINE = 'light = mix(light, room(vWorld, n, uLods - 1.0) * (steel ? uSteelIs.y : 1.0), share);';

// The cap as metal is on without being named since decision (1000), point 4, of Dec 17. This file's numbers are of
// the glass's text without it, so it is taken off here; tests/world-cap-metal.test.ts holds the text with it.
// The near pits are on without being named too (the word nearpits): these heads stand before them.
// So is the fine soft copy (the word softcopy).
beforeEach(() => { setCapMetalLook(false); setNearPitsLook(false); setSoftCopyLook(false); });
afterEach(() => { setCapMetalLook(null); setNearPitsLook(null); setSoftCopyLook(null); });
afterEach(() => setHookGlintLook(null));

describe('the hook\'s glint is on by default and is taken off by the word -hookglint', () => {
  it('is on without being named, off by -hookglint alone, and a hand sets it and hands it back', () => {
    expect(hookGlintOn()).toBe(true);
    expect(['', '?look=all', '?look=all,nearneedle,quietbud,twigbrown', '?look=hookglint', '?look=-hookglints', '?look=none'].map(hookGlintFromAddress)).toEqual([true, true, true, true, true, true]);
    expect(['?look=-hookglint', '?look=all,-hookglint', '?look=all, -hookglint ,twigbrown'].map(hookGlintFromAddress)).toEqual([false, false, false]);
    setHookGlintLook(false);
    expect(hookGlintOn()).toBe(false);
    setHookGlintLook(null);
    expect(hookGlintOn()).toBe(true);
    // The look's own list does not know the word: it switches no part of the look on or off.
    expect(lookAsked(['all', '-hookglint'])).toEqual(lookAsked(['all']));
  });

  it('leaves the glass\'s text and what is handed to it the head\'s of before it to the byte when it is taken off', () => {
    setHookGlintLook(false);
    const text = ballFragment();
    expect([sum(text), text.length]).toEqual([...HEAD]);
    expect(text).not.toContain('uHookGlint');
    expect(text.split(OFF_LINE).length).toBe(2);
    expect(hookGlintUniforms()).toEqual({});
    setHookGlintLook(false);
    expect([sum(ballFragment()), ballFragment().length]).toEqual([...HEAD]);
  });

  it('with the word changes two places of the text alone: one number handed in and the steel\'s soft light', () => {
    setHookGlintLook(false);
    const off = ballFragment();
    setHookGlintLook(null);
    const on = ballFragment();
    expect(on).not.toBe(off);
    expect(on.split('uniform vec4 uHookGlint;').length).toBe(2);
    expect(on).not.toContain(OFF_LINE);
    // The broad look-up: the mirrored ray, so many steps under the softest picture, never under the sharpest; steel alone.
    expect(on).toContain('if (steel) softly = mix(softly, room(vWorld, reflect(-eye, n), max(uLods - 1.0 - uHookGlint.y, 0.0)) * uSteelIs.y, uHookGlint.x * (1.0 - smoothstep(uHookLine.y, uHookLine.z, turns)));');
    // Drawing 2: the steel's mirror part is taken anew, less rough; the thin wire has none of it.
    expect(on).toContain('if (steel) light = room(vWorld, reflect(-eye, n), rough * uHookLine.x * uLods);');
    expect(on.split('uniform vec3 uHookLine;').length).toBe(2);
    // The dark body and the even grey of the thin wire ((932) 2b and 2c): steel alone, each one line.
    expect(on).toContain('if (steel) share = max(uSteelIs.x * uHookGlint.z, thin);');
    expect(on).toContain('if (steel) softly *= mix(1.0, uHookGlint.w, thin);');
    // Taking the two places out gives the head's text back, to the byte.
    const lines = on.split('\n');
    const from = lines.findIndex((line) => line.includes('// The word hookglint:'));
    const to = lines.findIndex((line) => line.trim() === 'light = mix(light, softly, share);');
    expect(from).toBeGreaterThan(0);
    expect(to).toBe(from + 7);
    const back = [...lines.slice(0, from), `      ${OFF_LINE}`, ...lines.slice(to + 1)].filter((line) => !line.startsWith('uniform vec4 uHookGlint;') && !line.startsWith('uniform vec3 uHookLine;')).join('\n');
    expect(back).toBe(off);
  });

  it('hands in its share and its blur, a share of the soft light and a blur of whole steps', () => {
    setHookGlintLook(true);
    expect(hookGlintUniforms().uHookGlint!.value.toArray()).toEqual([hookGlint.share, hookGlint.blur, hookGlint.soft, hookGlint.thin]);
    expect(hookGlint.share).toBeGreaterThan(0);
    expect(hookGlint.share).toBeLessThanOrEqual(1);
    expect(Number.isInteger(hookGlint.blur) && hookGlint.blur >= 1).toBe(true);
    // Drawing 2: the mirror keeps a share of its roughness; the glint dies out between two widths, the thinner last.
    expect(hookGlintUniforms().uHookLine!.value.toArray()).toEqual([hookGlint.rough, hookGlint.dies[0], hookGlint.dies[1]]);
    expect(hookGlint.rough).toBeGreaterThan(0);
    expect(hookGlint.rough).toBeLessThanOrEqual(1);
    expect(hookGlint.dies[1]).toBeGreaterThan(hookGlint.dies[0]);
    for (const share of [hookGlint.soft, hookGlint.thin]) expect(share > 0 && share <= 1).toBe(true);
  });
  it('is handed to every making of the glass\'s text: the balls that are built read the word as the text for the tests does', () => {
    // The first sitting drew the same picture with the word and without: the built balls' text was made without it.
    const source = readFileSync(new URL('../src/world/ornaments/balls.ts', import.meta.url), 'utf8');
    const makings = source.split('\n').filter((line) => /(=|return) frag\(/.test(line));
    expect(makings.length).toBe(2);
    for (const line of makings) expect(line).toContain('hookGlintOn()');
  });
});
