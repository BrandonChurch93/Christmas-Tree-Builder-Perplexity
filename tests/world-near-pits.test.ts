// THE PITS, NEAR (decisions (1021), points 3 and 4, and (1023), points 2 to 4, of Dec 17): the look word `nearpits`,
// ON WITHOUT BEING NAMED and outside the word all; -nearpits takes it off. Taken off, the glass's text and what is
// handed to it are the head's to the byte (the sum tests/world-cap-metal.test.ts held as standing before it). On,
// where a pit stands broad in the picture, values of the pits' own rule are others: what the core keeps, how wide the
// pit is drawn, how deep a small one is. No pit is added, moved or taken away, a far pit is as it was, and no read of
// the room is added.
import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { lookAsked } from '../src/core/lookSettings';
import { ballFragment, nearPitsUniforms } from '../src/world/ornaments/balls';
import { nearPits, nearPitsFromAddress, nearPitsOn, ornamentSettings, setNearPitsLook, setSoftCopyLook } from '../src/world/ornaments/ornamentSettings';

const sum = (v: string): string => createHash('sha256').update(v).digest('hex').slice(0, 16);
/** The glass's text on the head dc8c0520, before a line of the near pits was written. */
const HEAD = ['1279415700583562', 68233] as const;
const P = ornamentSettings.mirror.pits;

// The fine soft copy (the word softcopy) is on without being named too: this head stands before it.
beforeEach(() => { setSoftCopyLook(false); });
afterEach(() => { setNearPitsLook(null); setSoftCopyLook(null); });

describe('the near pits stand under the word nearpits', () => {
  it('is on without being named and under the word all, off by -nearpits, and a hand sets it and hands it back', () => {
    expect(nearPitsOn()).toBe(true);
    expect(['', '?look=all', '?look=all,nearneedle,quietbud,twigbrown', '?look=nearpits', '?look=all,nearpits', '?look=nearpit', '?look=-nearpit'].map(nearPitsFromAddress)).toEqual([true, true, true, true, true, true, true]);
    expect(['?look=-nearpits', '?look=all,-nearpits', '?look=all, -nearpits ,twigbrown'].map(nearPitsFromAddress)).toEqual([false, false, false]);
    setNearPitsLook(false);
    expect(nearPitsOn()).toBe(false);
    setNearPitsLook(null);
    expect(nearPitsOn()).toBe(true);
    // The look's own list does not know the word: it switches no part of the look on or off.
    expect(lookAsked(['all', 'nearpits'])).toEqual(lookAsked(['all']));
    expect(lookAsked(['all', '-nearpits'])).toEqual(lookAsked(['all']));
  });

  it('leaves the glass\'s text and what is handed to it the head\'s to the byte when it is taken off', () => {
    setNearPitsLook(nearPitsFromAddress('?look=all,-nearpits'));
    const text = ballFragment();
    expect([sum(text), text.length]).toEqual([...HEAD]);
    expect(text).not.toContain('uPitNear');
    expect(nearPitsUniforms()).toEqual({});
  });

  it('with the word changes three lines of the pits\' rule and adds no pit, no read and no draw', () => {
    setNearPitsLook(false);
    const off = ballFragment();
    setNearPitsLook(true);
    const on = ballFragment();
    const gone = off.split('\n').filter((l) => !on.includes(l)).map((l) => l.trim().split(' = ')[0]);
    expect(gone).toEqual(['float r', 'float depth', 'col']);
    const added = on.split('\n').filter((l) => !off.includes(l) && !l.trim().startsWith('//'));
    expect(added.map((l) => l.trim().split(' = ')[0])).toEqual(['uniform vec4 uPitNear;', 'uniform vec2 uPitNearCore;', 'uniform vec3 uPitNearKeeps;', 'float nearer', 'float r', 'float depth', 'col']);
    // Whether a cell holds a pit, whether it is shown and where its middle lies are the head's lines: no pit is added,
    // moved or taken away.
    for (const line of ['if (hash3(cell) > share) return 0.0;', 'float shown = smoothstep(0.7, 1.4, 2.0 * wide / fine);', 'vec3 at = 0.5 + (0.5 - min(0.44, wide + 0.04))', 'float pitFine = 1.0 - smoothstep(old ? 0.12 : uPitFar.x, old ? 0.45 : uPitFar.y, pitStep);']) expect(on, line).toContain(line);
    // No read of the room or of a picture more, and the old silvering's pits take none of it.
    for (const word of ['room(', 'texture(', 'texture2D(', 'textureLod(', 'fallsOn(']) expect(on.split(word).length, word).toBe(off.split(word).length);
    for (const l of added) expect(l).not.toContain('uOldPits.w');
    expect(on).toContain('old ? uOldPits.rgb : mix(uPitKeeps, uPitNearKeeps, 1.0 - smoothstep(uPitNear.x, uPitNear.y, pitStep))');
    const u = nearPitsUniforms();
    expect(Object.keys(u).sort()).toEqual(['uPitNear', 'uPitNearCore', 'uPitNearKeeps']);
  });

  it('leaves a far pit as it was: the near values end where the pits\' own far fade begins', () => {
    expect(nearPits.from).toBeLessThan(nearPits.to);
    expect(nearPits.to).toBeLessThanOrEqual(P.far[0]);
    // What the glass does with the near share at 0: each mix gives the far value itself.
    const mix = (a: number, b: number, t: number): number => a * (1 - t) + b * t;
    expect([mix(1, nearPits.grow, 0), mix(P.pale.least, nearPits.pale, 0), mix(P.small.core, nearPits.small, 0), mix(P.core, nearPits.core, 0)]).toEqual([1, P.pale.least, P.small.core, P.core]);
    expect(P.keeps.map((k, i) => mix(k, nearPits.keeps[i], 0))).toEqual([...P.keeps]);
  });

  it('holds drawing 2\'s numbers: a darker, greyer core with a third of the red brown, eased half way back, a wider pit, a small pit as deep as it read', () => {
    expect([...nearPits.keeps]).toEqual([0.22, 0.196, 0.192]);
    expect([nearPits.grow, nearPits.pale, nearPits.small, nearPits.core]).toEqual([1.15, 0.42, P.small.core, P.core]);
    const lum = (c: readonly number[]): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    const sat = (c: readonly number[]): number => (Math.max(...c) - Math.min(...c)) / Math.max(...c);
    // Drawing 2 (decision (1040)): about half way between the far core and drawing 1's (0.324 and 0.100 of the light).
    expect(lum(nearPits.keeps)).toBeLessThan(0.7 * lum(P.keeps));
    expect(lum(nearPits.keeps)).toBeGreaterThan(0.5 * lum(P.keeps));
    expect(sat(nearPits.keeps) / sat(P.keeps)).toBeGreaterThan(0.25);
    expect(sat(nearPits.keeps) / sat(P.keeps)).toBeLessThan(0.45);
    // The hue's order stands: red over green over blue, as the far core's.
    expect(nearPits.keeps[0]).toBeGreaterThan(nearPits.keeps[1]);
    expect(nearPits.keeps[1]).toBeGreaterThan(nearPits.keeps[2]);
    // A small pit under the darker core takes from the light what it took: its depth times what the core does not keep.
    const took = P.pale.least * (1 - lum(P.keeps));
    expect(Math.abs(nearPits.pale * (1 - lum(nearPits.keeps)) - took)).toBeLessThan(0.02);
    expect(nearPits.grow).toBeGreaterThan(1);
    expect(nearPits.grow).toBeLessThanOrEqual(1.2);
  });
});
