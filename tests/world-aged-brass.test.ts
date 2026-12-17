// THE AGED BRASS OF THE RING (decision (957), point 6, and (960), point 6b, of Dec 17): a trial behind the look word
// `agedbrass`, off and outside the word all. Without the word the glass's text and what is handed to it are the
// head's to the byte (the standing cap's text of tests/world-cap-cures.test.ts, read by the same rule: sha256, its
// first 16 letters). With it the crown's wire alone is another: its colour, its soft share, its narrower mirror
// and the dark of its inner side. No shape moves.
import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { lookAsked } from '../src/core/lookSettings';
import { agedBrassUniforms, ballFragment } from '../src/world/ornaments/balls';
import { ballShape } from '../src/world/ornaments/ballShape';
import { agedBrass, agedBrassFromAddress, agedBrassOn, capCures, ornamentSettings, ringRound, setAgedBrassLook, setRingRoundLook, setCapMetalLook, setNearPitsLook, setSoftCopyLook } from '../src/world/ornaments/ornamentSettings';

const sum = (v: string): string => createHash('sha256').update(v).digest('hex').slice(0, 16);
/** The glass's text on the head bed92f25, before a line of the aged brass was written: the standing cap's with the hook's glint. */
const HEAD = ['d2e116f95e396561', 66929] as const;
const LOOP = "if (!steel && !(abs(fract(vWhat.x + 0.5) - 0.75) < 0.125)) {";

// The cap as metal is on without being named since decision (1000), point 4, of Dec 17. This file's numbers are of
// the glass's text without it, so it is taken off here; tests/world-cap-metal.test.ts holds the text with it.
// The near pits are on without being named too (the word nearpits): these heads stand before them.
// So is the fine soft copy (the word softcopy).
beforeEach(() => { setCapMetalLook(false); setNearPitsLook(false); setSoftCopyLook(false); });
afterEach(() => { setCapMetalLook(null); setNearPitsLook(null); setSoftCopyLook(null); });
afterEach(() => { setAgedBrassLook(null); setRingRoundLook(null); });

describe('the ring\'s aged brass stands behind the word agedbrass', () => {
  it('is off with no word, off under the word all, on by its own name, and a hand sets it and hands it back', () => {
    expect(agedBrassOn()).toBe(false);
    expect(['', '?look=all', '?look=all,nearneedle,quietbud,twigbrown', '?look=agedbrasses', '?look=-agedbrass'].map(agedBrassFromAddress)).toEqual([false, false, false, false, false]);
    expect(['?look=agedbrass', '?look=all,agedbrass', '?look=all, agedbrass ,twigbrown'].map(agedBrassFromAddress)).toEqual([true, true, true]);
    setAgedBrassLook(true);
    expect(agedBrassOn()).toBe(true);
    setAgedBrassLook(null);
    expect(agedBrassOn()).toBe(false);
    // The look's own list does not know the word: it switches no part of the look on or off.
    expect(lookAsked(['all', 'agedbrass'])).toEqual(lookAsked(['all']));
  });

  it('leaves the glass\'s text and what is handed to it the head\'s to the byte without the word', () => {
    const text = ballFragment();
    expect([sum(text), text.length]).toEqual([...HEAD]);
    expect(text).not.toContain('uAged');
    expect(agedBrassUniforms()).toEqual({});
    setAgedBrassLook(false);
    expect([sum(ballFragment()), ballFragment().length]).toEqual([...HEAD]);
  });

  it('with the word adds three places to the text and nothing else: what is handed in, the wire\'s colour, the wire\'s light', () => {
    const off = ballFragment();
    setAgedBrassLook(true);
    const on = ballFragment();
    expect(on).not.toBe(off);
    for (const name of ['uniform vec4 uAgedBrass;', 'uniform vec3 uAgedSoft;', 'uniform vec3 uAgedRing;', 'uniform vec4 uAgedSides;']) expect(on.split(name).length).toBe(2);
    // The crown's wire alone: not the sheet, not the steel, not the plain cup's loop.
    expect(on).toContain('if (!sheet && !steel && !(abs(fract(vWhat.x + 0.5) - 0.75) < 0.125)) metal = uAgedBrass.rgb;');
    expect(on.split(LOOP).length).toBe(2);
    expect(on).toContain('share = max(uAgedSoft.x, thin);');
    expect(on).toContain('float hollow = mix(uAgedSoft.z, 1.0, smoothstep(uAgedRing.y - uAgedRing.z, uAgedRing.y + uAgedRing.z, fromMiddle));');
    // Drawing 3: the mirrored ray at a broad blur in the soft light, dying out as the wire thins.
    expect(on).toContain('uAgedSides.x * (1.0 - smoothstep(uAgedSides.z, uAgedSides.w, turns))');
    expect(on).toContain('max(uLods - 1.0 - uAgedSides.y, 0.0)');
    // A thin wire has no mirror part and keeps the roughness it had: no single pixel takes a narrow mirror.
    expect(on).toContain('rough * mix(uAgedBrass.a, 1.0, thin) * uLods');
    // Taking the three places out gives the head's text back, to the byte.
    const lines = on.split('\n');
    const first = lines.findIndex((l) => l.startsWith('uniform vec4 uAgedBrass;'));
    const colour = lines.findIndex((l) => l.includes('// The word agedbrass: the crown\'s wire is an aged brown brass'));
    const light = lines.findIndex((l) => l.includes('// The word agedbrass, the crown\'s wire: a share of its light'));
    const end = lines.findIndex((l, k) => k > light && l === '      }');
    expect([first > 0, colour > first, light > colour, end - light]).toEqual([true, true, true, 10]);
    const gone = new Set<number>([first, first + 1, first + 2, first + 3, colour, colour + 1]);
    for (let k = light; k <= end; k += 1) gone.add(k);
    expect(lines.filter((_, k) => !gone.has(k)).join('\n')).toBe(off);
    expect(gone.size).toBe(17);
  });

  it('hands in the colour, the shares and the ring\'s place as the nearest make builds it', () => {
    setAgedBrassLook(true);
    const u = agedBrassUniforms() as Record<string, { value: { toArray(): number[] } }>;
    expect(Object.keys(u).sort()).toEqual(['uAgedBrass', 'uAgedRing', 'uAgedSides', 'uAgedSoft']);
    expect(u.uAgedBrass!.value.toArray()).toEqual([...agedBrass.colour, agedBrass.rough]);
    expect(u.uAgedSoft!.value.toArray()).toEqual([agedBrass.soft, agedBrass.softKeeps, agedBrass.hollow]);
    expect(u.uAgedSides!.value.toArray()).toEqual([agedBrass.sides, agedBrass.blur, ...agedBrass.dies]);
    // Drawing 3: the colour between, a brown brass, redder than the tiles' brass and darker than the plain cup's; its
    // side light dies later than the hook's glint (the ring's wire is the stouter) and is gone before a wire of two pixels.
    expect([...agedBrass.colour]).toEqual([0.45, 0.32, 0.22]);
    expect([agedBrass.rough, agedBrass.soft, agedBrass.softKeeps, agedBrass.hollow, agedBrass.sides, agedBrass.blur, ...agedBrass.dies]).toEqual([0.45, 0.3, 1.1, 0.35, 0.7, 2, 0.8, 1.2]);
    expect(agedBrass.colour[1] / agedBrass.colour[0]).toBeLessThan(ornamentSettings.brass.colour[1] / ornamentSettings.brass.colour[0]);
    expect(agedBrass.colour[0]).toBeLessThan(ornamentSettings.brass.cup.colour[0]);
    // The ring of the thicker wire, on without being named: its middle a wire's growth farther out.
    const middle = ornamentSettings.cap.tall + capCures.loop.over;
    const thick = u.uAgedRing!.value.toArray();
    expect(thick[0]).toBeCloseTo(middle, 9);
    expect(thick[1]).toBeCloseTo(capCures.loop.ring + ringRound.wire - ornamentSettings.loop.wire, 9);
    expect(thick[2]).toBe(ringRound.wire);
    // The shape's own corners say the same: the wire's corners lie between the ring's inner and outer edge.
    const shape = ballShape(0);
    let [least, most] = [Infinity, -Infinity];
    for (let k = shape.cap.length / 3 - ringRound.loop[0] * ringRound.loop[1]; k < shape.cap.length / 3; k += 1) {
      const d = Math.hypot(shape.cap[k * 3]!, shape.cap[k * 3 + 1]! - thick[0]!);
      [least, most] = [Math.min(least, d), Math.max(most, d)];
    }
    expect(least).toBeCloseTo(thick[1]! - thick[2]!, 5);
    expect(most).toBeCloseTo(thick[1]! + thick[2]!, 5);
    // Under -roundring the ring of before.
    setRingRoundLook(false);
    const thin = (agedBrassUniforms() as typeof u).uAgedRing!.value.toArray();
    expect([thin[1], thin[2]]).toEqual([capCures.loop.ring, ornamentSettings.loop.wire]);
  });

  it('moves no shape', () => {
    const off = ballShape(0);
    setAgedBrassLook(true);
    const on = ballShape(0);
    expect(sum(Buffer.from(on.cap.buffer).toString('hex'))).toBe(sum(Buffer.from(off.cap.buffer).toString('hex')));
    expect(on.triangles).toBe(off.triangles);
  });
});
