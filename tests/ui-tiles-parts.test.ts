// The garland's small parts (tools/ui-tiles.mjs --garland, the word --small-parts): the rule that drops loose bits
// of the cover before the closing, told by text. No browser and no picture: a cover is written out by hand here.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PART_FLOOR, PART_UNDER, dropSmallParts } from '../tools/ui-tiles-lib.mjs';

/** A cover from rows of text: `#` whole, `+` half, `.` clear, `,` faint (under the floor). */
const coverOf = (rows: readonly string[]): { cover: Float32Array; side: number } => {
  const side = rows.length;
  const cover = new Float32Array(side * side);
  rows.forEach((row, y) => {
    expect(row.length).toBe(side);
    [...row].forEach((c, x) => { cover[y * side + x] = c === '#' ? 1 : c === '+' ? 0.5 : c === ',' ? 0.05 : 0; });
  });
  return { cover, side };
};
const textOf = (cover: Float32Array, side: number): string[] =>
  Array.from({ length: side }, (_, y) => Array.from({ length: side }, (_, x) => { const v = cover[y * side + x]!; return v > 0.9 ? '#' : v > 0.4 ? '+' : v > 0.01 ? ',' : '.'; }).join(''));

const STRING = [
  '########',
  '.......#',
  '.##....#',
  '.#..,..#',
  '....+..#',
  '.#.....#',
  '..#....#',
  '.......#',
];

describe('the garland\'s small parts', () => {
  it('drops every joined part under the number and leaves the string and the faint dots as they are', () => {
    const { cover, side } = coverOf(STRING);
    // The string holds 15 dots; beside it stand a part of 3, a part of 1 (half), and two single dots that touch by a corner only.
    expect(dropSmallParts(cover, side, 10, PART_FLOOR)).toEqual({ parts: 5, dropped: 4, dots: 6 });
    expect(textOf(cover, side)).toEqual([
      '########',
      '.......#',
      '.......#',
      '....,..#',
      '.......#',
      '.......#',
      '.......#',
      '.......#',
    ]);
  });

  it('joins dots by a side and not by a corner, and keeps a part of exactly the number', () => {
    const { cover, side } = coverOf(STRING);
    // Under 2: the part of 3 stays; the two that touch by a corner are two parts of 1 and go, with the half dot.
    expect(dropSmallParts(cover, side, 2, PART_FLOOR)).toEqual({ parts: 5, dropped: 3, dots: 3 });
    expect(textOf(cover, side)[2]).toBe('.##....#');
    expect(textOf(cover, side)[5]).toBe('.......#');
    const again = coverOf(STRING);
    expect(dropSmallParts(again.cover, again.side, 3, PART_FLOOR).dropped).toBe(3);
    expect(textOf(again.cover, again.side)[2]).toBe('.##....#');
    const whole = coverOf(STRING);
    expect(dropSmallParts(whole.cover, whole.side, 15, PART_FLOOR)).toEqual({ parts: 5, dropped: 4, dots: 6 });
    expect(dropSmallParts(coverOf(STRING).cover, 8, 16, PART_FLOOR)).toEqual({ parts: 5, dropped: 5, dots: 21 });
  });

  it('touches nothing when the number is 0, which is the tool without the word', () => {
    const { cover, side } = coverOf(STRING);
    const before = Float32Array.from(cover);
    expect(dropSmallParts(cover, side, 0, PART_FLOOR)).toEqual({ parts: 0, dropped: 0, dots: 0 });
    expect(dropSmallParts(cover, side, -5)).toEqual({ parts: 0, dropped: 0, dots: 0 });
    expect(cover).toEqual(before);
  });

  it('does not join a part across the picture\'s edge from one row to the next', () => {
    const { cover, side } = coverOf(['...#', '#...', '....', '....']);
    expect(dropSmallParts(cover, side, 2, PART_FLOOR)).toEqual({ parts: 2, dropped: 2, dots: 2 });
  });

  it('stands whole in its own text, as the tool sends it to its page', () => {
    const sent = new Function(`return (${dropSmallParts.toString()})`)() as typeof dropSmallParts;
    const a = coverOf(STRING);
    const b = coverOf(STRING);
    expect(sent(a.cover, a.side, 10, PART_FLOOR)).toEqual(dropSmallParts(b.cover, b.side, 10, PART_FLOOR));
    expect(a.cover).toEqual(b.cover);
  });

  it('is a word that is off in the tool, with 1,000 dots as its setting, and the record names the number only when on', () => {
    expect(PART_UNDER).toBe(1000);
    expect(PART_FLOOR).toBe(0.1);
    const tool = readFileSync(new URL('../tools/ui-tiles.mjs', import.meta.url), 'utf8');
    expect(tool).toContain("const UNDER = process.argv.includes('--small-parts') ? Number(word('--under', String(PART_UNDER))) : 0;");
    expect(tool).toContain('const parts = under > 0 ?');
    expect(tool).toContain('...(UNDER > 0 ? { under: UNDER } : {})');
  });
});
