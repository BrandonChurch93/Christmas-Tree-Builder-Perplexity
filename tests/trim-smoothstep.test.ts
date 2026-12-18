// Decision (408): a smoothstep whose first edge is not below its second is undefined, reversed or equal. The
// trimmings' shaders hold 33 of them (out/work/trim/r336/READ-408.txt has the read). This holds the count, so a
// new one is read before it is pushed, and holds each pair of the settings that is an edge in its order.
// Four more stand with the two cures of the foot (decision (725), points 2 and 3), read as they were written: the
// paper's cockle between 1.0 and 2.5, numbers in the text; a streak of the cloth told between the two numbers of
// clothDeep.streak.told; and a streak parted from its neighbour, twice, between 0.5 less and 0.5 more than
// clothDeep.streak.sharp, which is over nothing. The cloth's three are in its text with its word alone, and that
// word is off; the paper's one is in the paper's text, on by decision (733), point 2.
// Two more stand with the star's holes seen through (decisions (892) and (941)), read as they were written: the
// far rim of a hole between its size less the grain and its size more the grain, the same two edges as the near
// rim's, kept apart by the grain's floor below; and how straight a hole is looked through, between the two
// numbers of star.through.straight.
// One more stands with the ribbon woven (decisions (934) and (952)), in the ribbon's text, on by decision (963),
// point 4: a rib told between the two numbers of gifts.ribbonWoven.told.
// One more stands with the cloth's night (decision (1066), point 4 (1)), in the cloth's text with the word seat=cloth
// alone, and that word is off: the bulbs' light falling between skirt.seat.night.from and skirt.seat.night.to.
// One more stands with the yarn told from afar (decision (1066), point 4 (2)), in the same text with the same word:
// the runs going out between the two numbers of skirt.seat.yarn.along.
// One more stands with the night coming from one side (decision (1145), point 6), in the same text with the same word:
// how much of the night a place takes, between the two numbers of skirt.seat.night.across.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { trimSettings } from '../src/world/trim/trimSettings';

const FILES: Record<string, number> = {
  'starMetal.ts': 20,
  'beadGlass.ts': 7,
  'giftPaper.ts': 4,
  'light.ts': 2,
  'floorShade.ts': 1,
  'giftRibbon.ts': 2,
  'realSkirt.ts': 7,
};
const read = (name: string): string => readFileSync(new URL(`../src/world/trim/${name}`, import.meta.url), 'utf8');
// A call in the shader's own text; a word in a comment is not one.
const calls = (text: string): number =>
  text.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).reduce((n, l) => n + (l.match(/\bsmoothstep\(/g)?.length ?? 0), 0);

describe('the trimmings\' smoothsteps (decision (408))', () => {
  it('are the 33 that were read, the 4 of the foot\'s two cures and the 2 of the star\'s holes seen through and the 1 of the ribbon woven and the 3 of the cloth drawn out: a new one is read for its edges before it is pushed', () => {
    for (const [name, count] of Object.entries(FILES)) expect([name, calls(read(name))]).toEqual([name, count]);
  });

  it('have every pair of the settings that is an edge with its first below its second', () => {
    const S = trimSettings.star;
    const G = trimSettings.beads.glass;
    const pairs: [string, readonly [number, number]][] = [
      ['the punch is told', S.punch.told],
      ['a face is turned to the glow', S.glow.turned],
      ['a hole is looked through straight', S.through.straight],
      ['a rib of the ribbon is told', trimSettings.gifts.ribbonWoven.told],
      ['the cloth\'s thread is told', trimSettings.cloth.told],
      ['the cloth\'s streak is told', trimSettings.clothDeep.streak.told],
      ['the cloth\'s night falls', [trimSettings.skirt.seat.night.from, trimSettings.skirt.seat.night.to]],
      ['the yarn from afar goes out', trimSettings.skirt.seat.yarn.along],
      ['the cloth\'s night comes on from its side', trimSettings.skirt.seat.night.across],
      ['the cloth\'s streak parts from its neighbour', [0.5 - trimSettings.clothDeep.streak.sharp, 0.5 + trimSettings.clothDeep.streak.sharp]],
      ['a bead is small', G.small.from],
      ['a bead is far', G.string.from],
      ['the far bead\'s blot', G.string.blot.wide],
      ['the far bead\'s glint', G.string.glint.wide],
      ['the rim of a bead', [G.rimFrom, 1]],
      ['the bulbs\' lean', [trimSettings.light.bulbs.lean.from, trimSettings.light.bulbs.lean.to]],
      ...G.window.from.map((w, k): [string, readonly [number, number]] => [`the window of shape ${k}`, w]),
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
    expect(read('giftPaper.ts')).toContain('smoothstep(1.0, 2.5, uPaperCockle.y / px)');
    expect(read('realSkirt.ts')).toContain('float told = smoothstep(uStreakTold.x, uStreakTold.y, 1.0 / max(max(w.x, w.y), 1e-5));');
  });
});
