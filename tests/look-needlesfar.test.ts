// Real needles where far cards stand on a large picture (decision (723), point 5): the look word `needlesfar`
// (lookSettings.fraser.needlesFar). A trial word, off, outside the word all. Held here: the word is the fir's and
// High's alone and stands by the picture's rows alone; under the gate, at Medium and Low and for a room's greens
// nothing is told and the fir is drawn as it rides; the older study words win where they are on; its body costs
// no triangle more than the study's; and by the count of tools/look-makes.mjs what the first view draws at 2160
// rows (the cap, half of High's bound) and at a desk's 1,800 rows (nothing moves).
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { thinStudyOf } from '../src/world/tree/fraser';
import { makeTwig } from '../src/world/tree/twig';

const F = lookSettings.fraser;
const N = F.needlesFar;

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL, 'thinall', 'thinfront', 'needlesfar'] as const) setLook(word, false);
});

interface Makes { full: number; mid: number; thin: number; card: number }
interface View { rows: number; study: boolean; budget: number; fir: { shoots: number; drawn: Makes; triangles: number } }
const count = (word: string, ...more: string[]): View => {
  const tool = new URL('../tools/look-makes.mjs', import.meta.url).pathname;
  const run = spawnSync(process.execPath, [tool, ...more, '--view', 'first', '--words', word, '--json'], { encoding: 'utf8' });
  expect(run.status, run.stderr).toBe(0);
  return (JSON.parse(run.stdout) as View[])[0]!;
};

describe('real needles where far cards stand, behind the word needlesfar', () => {
  it('is a trial word that is off and stands outside the word all (decision (723), point 5)', () => {
    expect(LOOK_TRIALS).toContain('needlesfar');
    expect(LOOK_KEPT).not.toContain('needlesfar');
    expect(LOOK_WITH_ALL).not.toContain('needlesfar');
    expect(lookOn('needlesfar')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('needlesfar')).toBe(false);
    lookFromAddress('?look=all,needlesfar');
    expect(lookOn('needlesfar')).toBe(true);
    expect(N).toEqual({ rows: 1900, most: 4300, body: { density: 800, widen: 1.9, long: 1.3, lie: 10, foot: true } });
  });

  it('says nothing with the word off, for a room\'s greens, under High and under its rows', () => {
    expect(thinStudyOf(true, 1, 2160)).toBeNull();
    setLook('needlesfar', true);
    expect(thinStudyOf(false, 1, 2160)).toBeNull();
    expect(thinStudyOf(true, 0.46, 2160)).toBeNull();
    expect(thinStudyOf(true, 0.173, 2160)).toBeNull();
    // A desk of 1440 by 900 at ratio 2 is a picture of 1,800 rows: the fir is drawn as it rides there.
    expect(thinStudyOf(true, 1, 1800)).toBeNull();
    expect(thinStudyOf(true, 1, N.rows - 1)).toBeNull();
  });

  it('stands by the picture\'s rows alone: the nearest shoots up to its cap, whatever their size', () => {
    setLook('needlesfar', true);
    for (const rows of [N.rows, 2160]) expect(thinStudyOf(true, 1, rows)).toEqual({ from: 0, most: 4300, crown: null });
  });

  it('gives way to the older study words where they are on', () => {
    setLook('needlesfar', true);
    setLook('thinall', true);
    expect(thinStudyOf(true, 1, 2160)).toEqual({ from: F.cardBelowPx, most: F.thinStudy.most, crown: null });
    setLook('thinfront', true);
    expect(thinStudyOf(true, 1, 2160)).toEqual({ from: 0, most: F.thinStudy.most, crown: F.thinStudy.crown });
    const text = readFileSync(new URL('../src/world/tree/fraser.ts', import.meta.url), 'utf8');
    expect(text).toContain("lookOn('thinfront') || lookOn('thinall') ? F.thinStudy.body : lookOn('needlesfar') ? F.needlesFar.body : undefined");
  });

  it('carries a body of its own that costs no triangle more than the study\'s, and leaves the twig before it as it rides', () => {
    for (const variant of [0, 1, 2]) {
      const plain = makeTwig(3, variant, 7);
      const study = makeTwig(3, variant, 7, F.thinStudy.body);
      const own = makeTwig(3, variant, 7, N.body);
      expect(own.bodyFrom).toBe(plain.index.length);
      expect(own.index.length).toBe(study.index.length);
      expect(own.index.length).toBeGreaterThan(plain.index.length);
      expect(Array.from(own.index.slice(0, plain.index.length))).toEqual(Array.from(plain.index));
    }
  });

  it('by the count: at 2160 rows the first view draws twice the cap as needles, half of High\'s bound; at a desk\'s 1,800 rows nothing moves', () => {
    const big = count('all,needlesfar');
    expect(big.rows).toBe(2160);
    expect(big.study).toBe(true);
    expect(big.fir.drawn).toEqual({ full: 0, mid: 0, thin: 2 * N.most, card: big.fir.shoots - 2 * N.most });
    expect(big.fir.triangles).toBeGreaterThan(0.49 * big.budget);
    expect(big.fir.triangles).toBeLessThan(0.51 * big.budget);
    const desk = count('all,needlesfar', '--window', '1440x900', '--ratio', '2');
    const rides = count('all', '--window', '1440x900', '--ratio', '2');
    expect(desk.rows).toBe(1800);
    expect(desk.study).toBe(false);
    expect(desk.fir.drawn).toEqual(rides.fir.drawn);
    expect(desk.fir.triangles).toBe(rides.fir.triangles);
  }, 120000);
});
