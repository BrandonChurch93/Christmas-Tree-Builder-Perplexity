// tools/look-makes.mjs (decisions (626) and (629), point 3): the fir at a window, by count, with no browser. Held
// here: that it counts the REAL fir (the three real parts on, as the page draws it: the first count of decision
// (626) stood on a fir grown without its forks, 3,225 shoots for 23,015), the page's own rule and caps, and the
// numbers the count of Dec 15 stands on.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lookSettings } from '../src/core/lookSettings';

const tool = new URL('../tools/look-makes.mjs', import.meta.url).pathname;
const text = readFileSync(tool, 'utf8');
interface Makes { full: number; mid: number; thin: number; card: number; body?: number }
interface Side { shoots: number; asked: Makes; drawn: Makes; underTheirAsk: number; triangles?: number; cardDotAcross: number[] | null }
interface View { view: string; rows: number; ratio: number; detail: number; budget: number; perShoot: Makes; fir: Side; greens: Side; without?: { fir: Side } }
// The count of Dec 15 stands without the words that joined the kept list after it (decision (635): finecard and
// thinfrom; decision (769), point 3: needlespair and needlesease, the needles at rest in 1,800 rows and more): it
// is asked with them taken off, and the tool's `without` is then the kept list as it stands.
const DEC15 = ['--words', '-finecard,-thinfrom,-needlespair,-needlesease'];
const count = (...more: string[]): View[] => {
  const run = spawnSync(process.execPath, [tool, ...more, '--json'], { encoding: 'utf8' });
  expect(run.status, run.stderr).toBe(0);
  return JSON.parse(run.stdout) as View[];
};

describe('the tool that counts the fir at a window', () => {
  it('counts the real fir, forked, with its added shoots and its tuft', () => {
    expect(text).toContain("const kept = ['fraser', 'room', 'lights', ...L.LOOK_WITH_ALL];");
    const [first] = count('--view', 'first');
    expect(first!.fir.shoots).toBe(23015);
    // The mantel's greens are the room's: 700 shoots as the room lays them on main at a9572107 (roomSettings.living.greens:
    // body 250 -> 300, tails [130, 50] -> [130, 100], among its numbers); 630 before. The fir's own count did not move.
    expect(first!.greens.shoots).toBe(700);
    // A shoot's triangles are the means of the fir's own models, the single ones (decision (649), point 2: the tool
    // had read the forked variants' means, 10476, 664, 122 and 12). `body` is the body the needles at rest wear
    // (the pair's, under the word all since decision (769), point 3) and 0 without the words that draw one.
    // The pin of the lighter make was 310; under the word all it is 396 since the word restneedle is the list's
    // thirty-ninth (decision (909), point 4): the fir's lighter make at 800 needles to a metre, a needle's own breadth.
    expect(first!.perShoot).toEqual({ full: 5015.9, mid: 396, thin: 57.5, card: 4, body: 87 });
    expect(count('--view', 'first', '--words', '-restneedle')[0]!.perShoot.mid).toBe(310);
    expect(count('--view', 'first', ...DEC15)[0]!.perShoot.body).toBe(0);
  }, 60000);

  it('reads the 4K window at High as the count of Dec 15 has it', () => {
    const F = lookSettings.fraser;
    expect([F.fullMost, F.midMost, F.thinMost, F.cardBelowPx]).toEqual([5, 100, 380, 1.48]);
    expect(F.twiglet.caps).toEqual([0, 50, 190]);
    const [first, between, nearest] = count(...DEC15);
    expect([first!.view, between!.view, nearest!.view]).toEqual(['first', 'between', 'nearest']);
    expect(first!.rows).toBe(2160);
    expect(first!.budget).toBe(2600000);
    // The first view: most shoots ask real needles, the caps give them to 570; the mantel's greens are cards whole.
    // The numbers are by the page's own lens for the classic design (decision (654), point 4). The tool had framed
    // a tree with no dressing, its lens 22 mm farther off: it read 16,801 asking at the first view, 13,681 cards at the nearest and 192 at 1,800 rows.
    expect(first!.fir.asked).toEqual({ full: 0, mid: 0, thin: 16755, card: 6260 });
    expect(first!.fir.drawn).toEqual({ full: 0, mid: 0, thin: 570, card: 22445 });
    expect(first!.greens.drawn).toEqual({ full: 0, mid: 0, thin: 0, card: 700 });
    expect(first!.fir.cardDotAcross![2]).toBeLessThan(1);
    // The nearest view: the seen shoots that ask needles are far cards but for 720, and a card's dot passes 2 screen dots.
    expect(nearest!.fir.asked).toEqual({ full: 2616, mid: 6140, thin: 0, card: 5870 });
    expect(nearest!.fir.drawn).toEqual({ full: 5, mid: 145, thin: 570, card: 13906 });
    expect(nearest!.fir.underTheirAsk).toBe(8751);
    expect(nearest!.fir.cardDotAcross![2]).toBeGreaterThan(2);
    // The pin was 145 * 310: the lighter make is 396 triangles under the word all (decision (909), point 4).
    expect(nearest!.fir.triangles).toBe(Math.round(5 * 5015.9 + 145 * 396 + 570 * 57.5 + 13906 * 4));
    // The kept list as it stands, a frame at rest (decisions (635) and (769), point 3): the far cards of the first
    // view take real needles to the word's largest cap (the tool keeps no count), the nearest view's likewise, and
    // a card's dot stays under 2 screen dots.
    expect(first!.without!.fir.drawn).toEqual({ full: 0, mid: 0, thin: 8600, card: 14415 });
    // The pin was full 5, mid 145, thin 8345, card 6131. With the word restneedle under all (decision (909), point 4)
    // a frame at rest gives the lighter make to 1,545 shoots here; without the word the old count stands, to the number.
    expect(nearest!.without!.fir.drawn).toEqual({ full: 5, mid: 1545, thin: 7206, card: 5870 });
    expect(count('--view', 'nearest', '--words', '-restneedle')[0]!.fir.drawn).toEqual({ full: 5, mid: 145, thin: 8345, card: 6131 });
    expect(nearest!.without!.fir.cardDotAcross![2]).toBeLessThan(1.2);
    expect(count('--view', 'first')[0]!.fir.drawn).toEqual({ full: 0, mid: 0, thin: 8600, card: 14415 });
    // Without the pair the kept list is far cards whole at the first view, as it was.
    expect(count('--view', 'first', '--words', '-needlespair,-needlesease')[0]!.fir.drawn).toEqual({ full: 0, mid: 0, thin: 0, card: 23015 });
  }, 60000);

  it('takes the window in the page\'s measure and the rows by the ratio, no more than the level lets', () => {
    const [laptop] = count('--window', '1440x900', '--ratio', '2', '--view', 'first', ...DEC15);
    expect(laptop!.rows).toBe(1800);
    expect(laptop!.fir.drawn).toEqual({ full: 0, mid: 0, thin: 285, card: 22730 });
    // 1,800 rows is the pair's least picture: the kept list at rest draws the needles there too.
    expect(laptop!.without!.fir.drawn).toEqual({ full: 0, mid: 0, thin: 8600, card: 14415 });
    const [plain] = count('--window', '1440x900', '--view', 'first');
    expect(plain!.fir.drawn).toEqual({ full: 0, mid: 0, thin: 0, card: 23015 });
    const [low] = count('--window', '390x844', '--ratio', '3', '--level', 'low', '--view', 'first');
    expect(low!.ratio).toBe(1.25);
    expect(low!.rows).toBe(1055);
    expect(low!.detail).toBeCloseTo(450000 / 2600000, 4);
    expect(low!.budget).toBe(450000);
  }, 60000);

  // The fault mended after decision (782), point 3: the count without the asked words took the means with them and
  // left out the study's body, so it said 552,160 triangles where the same fir asked plainly says 1,300,360.
  it('counts the fir without the asked words as it counts it with none asked', () => {
    const plain = count('--view', 'first')[0] as unknown as { fir: { triangles: number } };
    const asked = count('--view', 'first', '--words', '-needlesfar')[0] as unknown as { without: { fir: { triangles: number } } };
    expect(asked.without.fir.triangles).toBe(plain.fir.triangles);
  }, 60000);

  it('refuses a view or a level it does not know', () => {
    const run = spawnSync(process.execPath, [tool, '--view', 'far'], { encoding: 'utf8' });
    expect(run.status).toBe(2);
    expect(spawnSync(process.execPath, [tool, '--level', 'best'], { encoding: 'utf8' }).status).toBe(2);
  });
});
