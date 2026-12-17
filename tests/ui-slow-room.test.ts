// The law of the number while the room's light comes, as tools/ui-check.mjs --slow room reads it from outside
// (decisions (819), (827) point 1, (894), (895)): a number past the faces' mark stands for loads the room has
// counted in; the light's own mark is never set before the last light sheet has ended.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { numberPastRoom, roomCountAt, roomMost } from '../tools/ui-review-lib.mjs';
import { LOAD_MARKS, goalOf, shownPercent, type LoadStep } from '../src/ui/loader';

const MARK = { faces: LOAD_MARKS.faces, light: LOAD_MARKS.light };
const FOUR = [0, 1, 2, 3, 4].map((done) => ({ t: 10 + done * 8, done, of: 4 }));

describe("the tool's law for the room (decision (895), point 4)", () => {
  it('with no count told, no number stands past the faces mark', () => {
    expect(roomCountAt([], 100)).toBeNull();
    expect(roomMost([], 100, MARK)).toBe(74);
    expect(numberPastRoom(74, 5, [], MARK, 40)).toBeNull();
    expect(numberPastRoom(75, 5, [], MARK, 40)).toBe('75 with nothing counted in by the room (74 at the most)');
  });

  it('a number past 74 is right where it stands for loads counted in, and wrong one above them', () => {
    expect(FOUR.map((c) => roomMost(FOUR, c.t, MARK))).toEqual([74, 78, 82, 86, 91]);
    expect(numberPastRoom(78, 18, FOUR, MARK, 42)).toBeNull();
    expect(numberPastRoom(79, 18, FOUR, MARK, 42)).toBe('79 with 1 of 4 counted in by the room (78 at the most)');
    // The count that counts is the last one heard by then, not one still to come.
    expect(numberPastRoom(82, 25.9, FOUR, MARK, 42)).toBe('82 with 1 of 4 counted in by the room (78 at the most)');
    expect(numberPastRoom(82, 26, FOUR, MARK, 42)).toBeNull();
  });

  it('a whole count stands one under the light mark, and 92 is never right before the light is whole', () => {
    expect(numberPastRoom(91, 42, FOUR, MARK, 43)).toBeNull();
    expect(numberPastRoom(92, 42, FOUR, MARK, 43)).toBe('92 before the last light sheet ended');
    expect(numberPastRoom(92, 43, FOUR, MARK, 43)).toBeNull();
    expect(numberPastRoom(100, 42.9, FOUR, MARK, 43)).toBe('100 before the last light sheet ended');
  });

  it('once the light is whole the number travels on, bulb by bulb, whatever the room counted', () => {
    // MEASURED Dec 16, 2026 on a room that tells no count: 77, 80, 83 on the way from 74 to 92 after the last sheet.
    expect([77, 80, 83, 91].map((n) => numberPastRoom(n, 43, [], MARK, 43))).toEqual([null, null, null, null]);
    expect(numberPastRoom(77, 42.9, [], MARK, 43)).toBe('77 with nothing counted in by the room (74 at the most)');
    // A page that asks for no light sheet: nothing to wait for, as before.
    expect(numberPastRoom(80, 1, [], MARK, -Infinity)).toBeNull();
  });

  it('a word that is no whole true count is not counted', () => {
    const odd = [{ t: 1, done: 2, of: 4 }, { t: 2, done: 5, of: 4 }, { t: 3, done: 1.5, of: 4 }, { t: 4, done: '3', of: 4 }, { t: 5 }, { t: 6, done: 1, of: 0 }];
    expect(roomCountAt(odd, 9)).toEqual({ done: 2, of: 4 });
  });
});

describe("the tool's law is the page's own rule, read from outside", () => {
  const done = new Set<LoadStep>(['script', 'built', 'faces']);

  it('for every count of 1 to 9 loads the most the tool allows is the number the page shows at that count', () => {
    for (let of = 1; of <= 9; of++) {
      for (let k = 0; k <= of; k++) {
        const page = shownPercent(goalOf(done, new Map<LoadStep, number>([['light', k / of]])));
        expect([of, k, roomMost([{ t: 0, done: k, of }], 0, MARK)]).toEqual([of, k, page]);
      }
    }
  });

  it('the tool reads the numbers by this law and hears the room by its event', () => {
    const tool = readFileSync('tools/ui-check.mjs', 'utf8');
    expect(tool).toContain('const room = numberPastRoom(n, f.t, counts, MARK, lightIn);');
    expect(tool).toContain("window.addEventListener('ctb:room-loading'");
    expect(tool).not.toContain('if (n > MARK.faces && f.t < lightIn)');
  });
});
