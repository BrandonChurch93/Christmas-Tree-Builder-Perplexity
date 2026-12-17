// THE CAP AS METAL (decision (978), points 4 to 6, of Dec 17): a trial behind the look word `capmetal`, off and
// outside the word all. Without the word the glass's text and what is handed to it are the head's to the byte (the
// same sum tests/world-aged-brass.test.ts holds). With it the crown's sheet alone is another: its soft share and its
// roughness, a smoother metal on the round of its top, bosses that turn the sheet further, narrower slits and wider
// grain. The line of light and the bosses' sides are the lean of the sheet under the room's own light, no paint
// ((985), point 5): the word's text multiplies no light and adds none. No shape moves and no read of the room is added.
import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { lookAsked } from '../src/core/lookSettings';
import { ballFragment, capMetalUniforms, capPressing } from '../src/world/ornaments/balls';
import { ballShape } from '../src/world/ornaments/ballShape';
import { capMetal, capMetalFromAddress, capMetalOn, ornamentSettings, setCapMetalLook, setNearPitsLook, setSoftCopyLook } from '../src/world/ornaments/ornamentSettings';

const sum = (v: string): string => createHash('sha256').update(v).digest('hex').slice(0, 16);
/** The glass's text on the head 123672da, before a line of the cap as metal was written. */
const HEAD = ['d2e116f95e396561', 66929] as const;
/** The glass's text as it stands, the cap as metal on without being named (decision (1000), point 4, of Dec 17). */
const STANDING = ['1279415700583562', 68233] as const;

// The near pits are on without being named too (the word nearpits): these sums stand before them.
// So is the fine soft copy (the word softcopy).
beforeEach(() => { setNearPitsLook(false); setSoftCopyLook(false); });
afterEach(() => { setCapMetalLook(null); setNearPitsLook(null); setSoftCopyLook(null); });

describe('the cap as metal stands behind the word capmetal', () => {
  it('is on without being named, on under the word all, off by -capmetal, and a hand sets it and hands it back', () => {
    // Restated by decision (1000), point 4: until it the word was off with no word and on by its own name.
    expect(capMetalOn()).toBe(true);
    expect(['', '?look=all', '?look=all,nearneedle,quietbud,twigbrown', '?look=capmetals', '?look=capmetal', '?look=all,capmetal', '?look=agedbrass'].map(capMetalFromAddress)).toEqual([true, true, true, true, true, true, true]);
    expect(['?look=-capmetal', '?look=all,-capmetal', '?look=all, -capmetal ,twigbrown'].map(capMetalFromAddress)).toEqual([false, false, false]);
    setCapMetalLook(false);
    expect(capMetalOn()).toBe(false);
    setCapMetalLook(null);
    expect(capMetalOn()).toBe(true);
    // The look's own list does not know the word: it switches no part of the look on or off.
    expect(lookAsked(['all', 'capmetal'])).toEqual(lookAsked(['all']));
    expect(lookAsked(['all', '-capmetal'])).toEqual(lookAsked(['all']));
  });

  it('leaves the glass\'s text and what is handed to it the head\'s to the byte when it is taken off', () => {
    setCapMetalLook(capMetalFromAddress('?look=all,-capmetal'));
    const text = ballFragment();
    expect([sum(text), text.length]).toEqual([...HEAD]);
    expect(text).not.toContain('uCapMetal');
    expect(text).not.toContain('capRound');
    expect(capMetalUniforms()).toEqual({});
    const S = ornamentSettings;
    expect(capPressing()).toEqual({ slit: S.cap.tabs.slit, turn: S.cap.press.turn, grain: S.cap.press.grain, cells: S.cap.press.grainCells });
    // As it stands, with no word: the text with the cap as metal, and its fourth drawing's numbers.
    setCapMetalLook(null);
    expect([sum(ballFragment()), ballFragment().length]).toEqual([...STANDING]);
    expect(capPressing()).toEqual({ slit: capMetal.slit, turn: capMetal.turn, grain: capMetal.grain, cells: capMetal.cells });
    expect([capMetal.soft, capMetal.rough, capMetal.roundSoft, capMetal.roundRough, capMetal.grain, capMetal.cells]).toEqual([0.45, 0.55, 0.05, 0.16, 0.06, 30]);
  });

  it('with the word draws the crown\'s sheet alone as metal: its tone, its line, its bosses\' sides', () => {
    setCapMetalLook(false);
    const off = ballFragment();
    setCapMetalLook(true);
    const on = ballFragment();
    expect(on.length).toBeGreaterThan(off.length);
    // Every line of the head's text stands in the word's text, in its order: the word only adds.
    let at = 0;
    for (const line of off.split('\n')) {
      const found = on.indexOf(line, at);
      expect(found, line.slice(0, 60)).toBeGreaterThanOrEqual(0);
      at = found + line.length;
    }
    const added = on.split('\n').filter((l) => !off.includes(l));
    // The plain cup, the wire and the hook take none of it: its lines stand under the crown's sheet.
    expect(on).toContain('if (sheet && !cup) {\n      float up0 = dot(n, normalize(vShape.xyz));');
    // No paint: the word sets the sheet's soft share and its roughness and nothing else. It multiplies no light, adds
    // none, and reads the room not once more.
    const sets = added.filter((l) => /=/.test(l) && !l.trim().startsWith('//') && !l.includes('uniform'));
    expect(sets.map((l) => l.trim().split(' = ')[0])).toEqual(['float up0', 'float capRound', 'dull.x', 'rough']);
    for (const l of added) for (const word of ['pressed', 'col ', 'light', 'room(', 'fallsOn(']) if (!l.trim().startsWith('//')) expect(l, word).not.toContain(word);
    const reads = (t: string): number => t.split('room(').length;
    expect(reads(on)).toBe(reads(off));
    const u = capMetalUniforms();
    expect(Object.keys(u).sort()).toEqual(['uCapFar', 'uCapMetal', 'uCapRound']);
    for (const name of Object.keys(u)) expect(on, name).toContain(`uniform vec${name === 'uCapFar' ? 2 : 4} ${name};`);
  });

  it('holds its numbers to the bar: a dark bar of at most 3 per cent of the radius, a smoother round, cells wider than the head\'s', () => {
    const S = ornamentSettings;
    setCapMetalLook(true);
    expect(2 * capPressing().slit).toBeLessThanOrEqual(0.03);
    expect(capPressing().slit).toBeLessThan(S.cap.tabs.slit);
    expect(capPressing().cells).toBeLessThan(S.cap.press.grainCells);
    expect(capPressing().turn).toBeGreaterThan(S.cap.press.turn);
    expect(capMetal.soft).toBeLessThan(S.brass.soft);
    expect(capMetal.rough).toBeLessThan(S.brass.capRough);
    expect(capMetal.roundSoft).toBeLessThan(capMetal.soft);
    expect(capMetal.roundRough).toBeLessThan(capMetal.rough);
    expect(capMetal.round[0]).toBeLessThan(capMetal.round[1]);
    expect(capMetal.round[1]).toBeLessThanOrEqual(capMetal.round[2]);
    expect(capMetal.round[2]).toBeLessThan(capMetal.round[3]);
    expect(capMetal.far[0]).toBeLessThan(capMetal.far[1]);
  });

  it('moves no shape: the cap\'s corners and triangles are the same with the word and without, at every level', () => {
    for (const level of [0, 1, 2] as const) {
      setCapMetalLook(false);
      const off = ballShape(level);
      setCapMetalLook(true);
      const on = ballShape(level);
      expect(sum(Buffer.from(on.cap.buffer).toString('hex')), `level ${level}`).toBe(sum(Buffer.from(off.cap.buffer).toString('hex')));
      expect(on.triangles, `level ${level}`).toBe(off.triangles);
    }
  });
});
