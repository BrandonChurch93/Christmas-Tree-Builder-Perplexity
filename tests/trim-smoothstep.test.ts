// Decision (408): a smoothstep whose first edge is not below its second is undefined, reversed or equal. The
// trimmings' shaders hold 37 of them: the 33 of out/work/trim/r336/READ-408.txt, and the four of the beads' cut
// glass (decision (664), point 5), read on December 16: the rim from uCutRim.x to 1 (held below); the sky from -0.4
// to 0.4, two constants; and two of a facet turned to a light, from uWindow.x to uWindow.y, which the cut
// glass sets from its own pairs (held below for each shape). This holds the count, so a new one is read before
// it is pushed, and holds each pair of the settings that is an edge in its order.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { trimSettings } from '../src/world/trim/trimSettings';

const FILES: Record<string, number> = {
  'starMetal.ts': 18,
  'beadGlass.ts': 11,
  'giftPaper.ts': 3,
  'light.ts': 2,
  'floorShade.ts': 1,
  'giftRibbon.ts': 1,
  'realSkirt.ts': 1,
};
const read = (name: string): string => readFileSync(new URL(`../src/world/trim/${name}`, import.meta.url), 'utf8');
// A call in the shader's own text; a word in a comment is not one.
const calls = (text: string): number =>
  text.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).reduce((n, l) => n + (l.match(/\bsmoothstep\(/g)?.length ?? 0), 0);

describe('the trimmings\' smoothsteps (decision (408))', () => {
  it('are the 37 that were read: a new one is read for its edges before it is pushed', () => {
    for (const [name, count] of Object.entries(FILES)) expect([name, calls(read(name))]).toEqual([name, count]);
  });

  it('have every pair of the settings that is an edge with its first below its second', () => {
    const S = trimSettings.star;
    const G = trimSettings.beads.glass;
    const pairs: [string, readonly [number, number]][] = [
      ['the punch is told', S.punch.told],
      ['a face is turned to the glow', S.glow.turned],
      ['the cloth\'s thread is told', trimSettings.cloth.told],
      ['a bead is small', G.small.from],
      ['a bead is far', G.string.from],
      ['the far bead\'s blot', G.string.blot.wide],
      ['the far bead\'s glint', G.string.glint.wide],
      ['the rim of a bead', [G.rimFrom, 1]],
      ['the rim of a cut bead', [G.cut.rim[0], 1]],
      ['the bulbs\' lean', [trimSettings.light.bulbs.lean.from, trimSettings.light.bulbs.lean.to]],
      ...G.window.from.map((w, k): [string, readonly [number, number]] => [`the window of shape ${k}`, w]),
      ...G.cut.window.map((w, k): [string, readonly [number, number]] => [`the cut glass's window of shape ${k}`, w]),
    ];
    for (const [name, [first, second]] of pairs) expect([name, first < second]).toEqual([name, true]);
    // The widths that are a second edge over a first of nothing, or are multiplied into one.
    for (const wide of [S.soft.ridge, S.soft.valley, S.soft.rim, S.punch.clear, S.punch.groupWide, S.glow.burn.wide, trimSettings.floor.rim.out, trimSettings.floor.wide * trimSettings.contact.farReach]) {
      expect(wide).toBeGreaterThan(0);
    }
    // A hole's two rims: 1.3 and 1.9 of its size, each under its cap, at the largest hole and the smallest.
    for (const sized of [S.punch.size, S.punch.size * (1 - S.punch.sizes)]) {
      expect(sized).toBeGreaterThan(0);
      expect(Math.min(sized * 1.3, 0.42)).toBeLessThan(Math.min(sized * 1.9, 0.5));
    }
  });

  it('have the guards that keep an edge from meeting its fellow', () => {
    expect(read('starMetal.ts')).toContain('float grain = max(max(fwidth(at.x), fwidth(at.y)), 1e-6);');
    expect(read('light.ts')).toContain('if (uTrimCrown.z <= uTrimCrown.y) return 1.0;');
    expect(read('giftPaper.ts')).toContain('float px = max(max(fwidth(at.x), fwidth(at.y)), 1e-6);');
    expect(read('giftPaper.ts')).toContain('float wideAs = max(uPaperFold.y, px);');
    expect(read('giftPaper.ts')).toContain('smoothstep(0.0, max(uPaperSoft.y, 1.5 * px), ');
  });
});
