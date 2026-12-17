// THE HOOK'S WIRE AS STEEL (decision (1010), points 4 and 5, of Dec 17): a trial behind the look word `hookwire`, off
// and outside the word all. Without the word the glass's text and what is handed to it are the head's to the byte
// (the sum tests/world-cap-metal.test.ts holds as STANDING). With it the hook's steel counts as thin only where a
// strand is too narrow to hold a line, and its mirror is read as softly as the mirrored ray swings within a pixel.
// A lean, no paint: shares and blurs only; no light is added or multiplied, no shape moves, no read of the room is added.
import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { lookAsked } from '../src/core/lookSettings';
import { ballFragment, hookWireUniforms } from '../src/world/ornaments/balls';
import { ballShape } from '../src/world/ornaments/ballShape';
import { hookGlint, hookWire, hookWireFromAddress, hookWireOn, ornamentSettings, setHookGlintLook, setHookWireLook } from '../src/world/ornaments/ornamentSettings';

const sum = (v: string): string => createHash('sha256').update(v).digest('hex').slice(0, 16);
/** The glass's text on the head dc8c0520, before a line of the hook's wire as steel was written. */
const HEAD = ['1279415700583562', 68233] as const;

afterEach(() => { setHookWireLook(null); setHookGlintLook(null); });

describe('the hook\'s wire as steel stands behind the word hookwire', () => {
  it('is off without the word and under the word all, on by its own name, and a hand sets it and hands it back', () => {
    expect(hookWireOn()).toBe(false);
    expect(['', '?look=all', '?look=all,nearneedle,quietbud,twigbrown', '?look=hookwires', '?look=-hookwire', '?look=hookglint'].map(hookWireFromAddress)).toEqual([false, false, false, false, false, false]);
    expect(['?look=hookwire', '?look=all,hookwire', '?look=all, hookwire ,twigbrown'].map(hookWireFromAddress)).toEqual([true, true, true]);
    setHookWireLook(true);
    expect(hookWireOn()).toBe(true);
    setHookWireLook(null);
    expect(hookWireOn()).toBe(false);
    // The look's own list does not know the word: it switches no part of the look on or off.
    expect(lookAsked(['all', 'hookwire'])).toEqual(lookAsked(['all']));
  });

  it('leaves the glass\'s text and what is handed to it the head\'s to the byte without the word', () => {
    const text = ballFragment();
    expect([sum(text), text.length]).toEqual([...HEAD]);
    expect(text).not.toContain('uHookWire');
    expect(hookWireUniforms()).toEqual({});
  });

  it('leans on the hook\'s glint: with the glint taken off the word does nothing', () => {
    setHookGlintLook(false);
    const plain = ballFragment();
    setHookWireLook(true);
    expect(hookWireOn()).toBe(false);
    expect(ballFragment()).toBe(plain);
    expect(hookWireUniforms()).toEqual({});
  });

  it('with the word changes the hook\'s steel alone, by shares and blurs: no light added or multiplied, no read of the room added', () => {
    const off = ballFragment();
    setHookWireLook(true);
    const on = ballFragment();
    expect(on.length).toBeGreaterThan(off.length);
    const lines = (t: string): string[] => t.split('\n');
    const gone = lines(off).filter((l) => !on.includes(l));
    const added = lines(on).filter((l) => !off.includes(l));
    // Three lines of the head's text are restated (the metal's first read, the glint's dying and the steel's mirror);
    // every other line stands.
    expect(gone.map((l) => l.trim().split(' = ')[0])).toEqual(['vec3 light', 'if (steel) softly', 'if (steel) light']);
    // What the word sets: the turn across a pixel and the mirror's blur, the same first read with the steel's own
    // face and blur in it, and the steel's thinness, soft part and mirror.
    const sets = added.filter((l) => / = /.test(l) && !l.trim().startsWith('//') && !l.includes('uniform'));
    // Drawing 3: and how much of the fir stands in the steel's mirrored ray (firStands, the crown's stand-in again).
    // Its march's lines are room()'s own to the letter, so they are no new lines of the text.
    expect(sets.map((l) => l.trim().split(' = ')[0])).toEqual(['vec3 across', 'float wireLod', 'vec3 light', 'if (steel) light', 'if (steel) thin', 'if (steel) softly', 'if (steel) light']);
    // The stand-in is the crown's own, number for number, and acts only for a ball with a picture of its own.
    const standIn = (t: string, from: string): string => t.slice(t.indexOf('vec3 q = ', t.indexOf(from)), t.indexOf('stride *= 1.45;', t.indexOf(from)));
    expect(standIn(on, 'float firStands(')).toBe(standIn(on, 'vec3 room('));
    expect(on).toContain('if (uOwn < 0.5 || uCrown.a <= 0.0) return 0.0;');
    expect(on).toContain('return 1.0 - exp(-uCrown.a * inside);');
    // Any metal but the steel reads the room as the head did: the face itself, at its own roughness.
    expect(on).toContain('steel ? normalize(n + 0.25 * across) : n), steel ? wireLod : rough * uLods);');
    // The steel's mirror is a mean of its two reads, half and half: no light is added.
    expect(on).toContain('if (steel) light = mix(light, mix(room(vWorld, reflect(-eye, normalize(n - 0.25 * across)), wireLod), uCrown.rgb, firStands(vWorld, reflect(-eye, normalize(n - 0.25 * across)))), 0.5);');
    // No paint: nothing of the word's multiplies the light or adds to it, and the room is read as often as before.
    for (const l of added) for (const word of ['pressed', 'col ', 'light +=', 'light *=', 'softly +=', 'softly *=']) if (!l.trim().startsWith('//')) expect(l, word).not.toContain(word);
    // (Counted in the lines that are no notes: the word's notes name room() twice.)
    const reads = (t: string): number => lines(t).filter((l) => !l.trim().startsWith('//')).join('\n').split('room(').length;
    expect(reads(on)).toBe(reads(off));
    const u = hookWireUniforms();
    expect(Object.keys(u)).toEqual(['uHookWire']);
    expect(on).toContain('uniform vec3 uHookWire;');
    expect(u.uHookWire!.value.toArray()).toEqual([hookWire.broad[0], hookWire.broad[1], hookWire.swing]);
  });

  it('holds its numbers: the far wire is as it was, and the mirror is never read finer than a pixel\'s arc allows', () => {
    // A wire the head counted as wholly thin and without its broad glint stays so from broad[1] on.
    expect(hookWire.broad[0]).toBeLessThan(hookWire.broad[1]);
    expect(hookWire.broad[0]).toBeGreaterThanOrEqual(ornamentSettings.hook.thin[1]);
    expect(hookWire.broad[0]).toBeGreaterThanOrEqual(hookGlint.dies[1]);
    // A strand two pixels wide (a turn of 1.5 and more) is thin with the word as without.
    expect(hookWire.broad[1]).toBeLessThanOrEqual(1.6);
    expect(hookWire.swing).toBeGreaterThan(0);
    expect(hookWire.swing).toBeLessThanOrEqual(1.3);
  });

  it('moves no shape: the corners and triangles are the same with the word and without, at every level', () => {
    for (const level of [0, 1, 2] as const) {
      setHookWireLook(false);
      const off = ballShape(level);
      setHookWireLook(true);
      const on = ballShape(level);
      for (const [name, part] of Object.entries(off)) {
        const other = (on as unknown as Record<string, unknown>)[name];
        if (ArrayBuffer.isView(part)) expect(sum(Buffer.from(part.buffer).toString('hex')), `${name} at level ${level}`).toBe(sum(Buffer.from((other as ArrayBufferView).buffer).toString('hex')));
      }
      expect(on.triangles, `level ${level}`).toBe(off.triangles);
    }
  });
});
