// The look word `thinfrom` (decisions (629), point 4 (a), and (630), point 3 (c)): the first view's patch. Kept under
// the word all by decision (635), point 6 (b); off with no word. Held here: with the word off the rule is the
// settings' cardBelowPx for every shoot; with it the fir's thin needles begin at a needle 1.9 screen dots wide and a
// room's greens keep the rule as it stands; and by the count of tools/look-makes.mjs the fir moves at the first view
// of 2160 rows (570 shoots) and of 1,800 rows (285), and nowhere else of the views counted.
import { spawnSync } from 'node:child_process';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { LEVEL_CARD, LEVEL_THIN, sortTwigs, thinFromPx, twigLevel } from '../src/world/tree/fraser';
import { TWIG_FLOATS } from '../src/world/tree/grow';

const F = lookSettings.fraser;

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL, 'thinfrom'] as const) setLook(word, false);
});

interface Makes { full: number; mid: number; thin: number; card: number }
interface View { view: string; rows: number; fir: { drawn: Makes }; greens: { drawn: Makes }; without: { fir: { drawn: Makes }; firMoved: Record<string, number>; greensMoved: Record<string, number> } }
// The tool counts with the kept list, where the word now stands: it is asked with the word taken off (-thinfrom),
// and what it tells is turned round here, so that `without` is the count with the word off as before.
// The count is of a moving frame (--moving), the fir as it rides: at rest in 1,800 rows and more the kept list
// draws the far cards as real needles (needlespair, decision (769), point 3) and this word's line is not seen.
const turned = (moved: Record<string, number>): Record<string, number> => Object.fromEntries(Object.entries(moved).map(([k, n]) => [k === 'shoots' ? k : k.split(' to ').reverse().join(' to '), n]));
const count = (...more: string[]): View[] => {
  const tool = new URL('../tools/look-makes.mjs', import.meta.url).pathname;
  const run = spawnSync(process.execPath, [tool, ...more, '--words', '-thinfrom', '--moving', '--json'], { encoding: 'utf8' });
  expect(run.status, run.stderr).toBe(0);
  return (JSON.parse(run.stdout) as View[]).map((v) => ({ ...v, fir: v.without.fir, without: { fir: v.fir, firMoved: turned(v.without.firMoved), greensMoved: turned(v.without.greensMoved) } }));
};

describe('the first view\'s patch stands behind the word thinfrom', () => {
  it('is a trial word that is off with no word, and kept under the word all (decision (635))', () => {
    expect(LOOK_TRIALS).toContain('thinfrom');
    expect(LOOK_KEPT).not.toContain('thinfrom');
    expect(LOOK_WITH_ALL).toContain('thinfrom');
    expect(lookOn('thinfrom')).toBe(false);
    expect(F.thinFrom.px).toBe(1.9);
    expect(F.cardBelowPx).toBe(1.48);
  });

  it('with the word off the rule is cardBelowPx for the fir and for a room\'s greens; with it the fir alone begins later', () => {
    expect(thinFromPx(true)).toBe(F.cardBelowPx);
    expect(thinFromPx(false)).toBe(F.cardBelowPx);
    expect(twigLevel(1.6)).toBe(LEVEL_THIN);
    setLook('thinfrom', true);
    expect(thinFromPx(true)).toBe(F.thinFrom.px);
    expect(thinFromPx(false)).toBe(F.cardBelowPx);
    // The rule itself reads no word: a caller that says nothing keeps cardBelowPx.
    expect(twigLevel(1.6)).toBe(LEVEL_THIN);
    expect(twigLevel(1.6, thinFromPx(true))).toBe(LEVEL_CARD);
    expect(twigLevel(1.9, thinFromPx(true))).toBe(LEVEL_THIN);
    expect(twigLevel(F.midAbovePx, thinFromPx(true))).toBe(twigLevel(F.midAbovePx));
  });

  it('the sort takes it shoot by shoot: a shoot whose needle is between the two numbers is thin needles without it and a far card with it', () => {
    // Three shoots before a lens at the origin, their needles 2.5, 1.7 and 1.2 screen dots wide.
    const px = 1000;
    const twigs = new Float32Array(3 * TWIG_FLOATS);
    [2.5, 1.7, 1.2].forEach((dots, i) => twigs.set([0, 0, -(F.needleWidth * px) / dots, 1, 0, 0, 0.0001], i * TWIG_FLOATS));
    const off = Array.from(sortTwigs(twigs, 3, [0, 0, 0], px, new Uint8Array(3)));
    expect(off).toEqual([LEVEL_THIN, LEVEL_THIN, LEVEL_CARD]);
    setLook('thinfrom', true);
    expect(Array.from(sortTwigs(twigs, 3, [0, 0, 0], px, new Uint8Array(3)))).toEqual(off);
    expect(Array.from(sortTwigs(twigs, 3, [0, 0, 0], px, new Uint8Array(3), 1, undefined, [1e9, 1e9], true, thinFromPx(false)))).toEqual(off);
    expect(Array.from(sortTwigs(twigs, 3, [0, 0, 0], px, new Uint8Array(3), 1, undefined, [1e9, 1e9], true, thinFromPx(true)))).toEqual([LEVEL_THIN, LEVEL_CARD, LEVEL_CARD]);
  });

  it('by the count: the fir moves at the first view of 2160 rows and of 1,800 rows, and nowhere else; the greens nowhere', () => {
    const [first, between, nearest] = count();
    expect(first!.rows).toBe(2160);
    expect(first!.without.fir.drawn).toEqual({ full: 0, mid: 0, thin: 570, card: 22445 });
    expect(first!.fir.drawn).toEqual({ full: 0, mid: 0, thin: 0, card: 23015 });
    expect(first!.without.firMoved).toEqual({ shoots: 570, 'thin to card': 570 });
    for (const v of [between!, nearest!]) expect(v.without.firMoved).toEqual({ shoots: 0 });
    for (const v of [first!, between!, nearest!]) expect(v.without.greensMoved).toEqual({ shoots: 0 });
    const laptop = count('--window', '1440x900', '--ratio', '2');
    // The numbers are by the page's own lens for the classic design (decision (654), point 4). The tool had framed
    // a tree with no dressing, its lens 22 mm farther off: it read 192 at 1,800 rows.
    expect(laptop[0]!.without.firMoved).toEqual({ shoots: 285, 'thin to card': 285 });
    expect(laptop[0]!.fir.drawn).toEqual({ full: 0, mid: 0, thin: 0, card: 23015 });
    for (const v of laptop.slice(1)) expect(v.without.firMoved).toEqual({ shoots: 0 });
    for (const v of laptop) expect(v.without.greensMoved).toEqual({ shoots: 0 });
    // At 900 rows and on the phone no shoot changes its make at any of the three views.
    for (const v of [...count('--window', '1440x900'), ...count('--window', '390x844', '--ratio', '2'), ...count('--window', '390x844', '--ratio', '1.25', '--level', 'low')]) {
      expect(v.without.firMoved).toEqual({ shoots: 0 });
      expect(v.without.greensMoved).toEqual({ shoots: 0 });
    }
  }, 120000);
});
