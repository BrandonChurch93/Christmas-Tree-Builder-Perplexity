// The study of real needles on a large picture (decision (644)): the look words `thinall` and `thinfront`
// (lookSettings.fraser.thinStudy). Both are trials and off, neither under the word all. Held here: the words are the
// fir's and High's alone; `thinall` lifts the cap and keeps the rule shoot by shoot; `thinfront` changes the whole
// front at once behind a gate, and a shoot behind more crown than its number is a far card; and by the count of
// tools/look-makes.mjs what the first view draws at 2160, 1,800 and 900 rows, and at Medium.
import { spawnSync } from 'node:child_process';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { LEVEL_CARD, LEVEL_THIN, sortTwigs, thinFromPx, thinStudyOf, type ThinStudy } from '../src/world/tree/fraser';
import { TWIG_FLOATS } from '../src/world/tree/grow';
import { KIND_FLAT_NEEDLE, makeTwig } from '../src/world/tree/twig';

const F = lookSettings.fraser;
const S = F.thinStudy;

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL, 'thinall', 'thinfront'] as const) setLook(word, false);
});

interface Makes { full: number; mid: number; thin: number; card: number }
interface View { view: string; rows: number; fir: { drawn: Makes }; without: { fir: { drawn: Makes }; greensMoved: Record<string, number> } }
const count = (word: string, ...more: string[]): View => {
  const tool = new URL('../tools/look-makes.mjs', import.meta.url).pathname;
  const run = spawnSync(process.execPath, [tool, ...more, '--view', 'first', '--words', word, '--json'], { encoding: 'utf8' });
  expect(run.status, run.stderr).toBe(0);
  return (JSON.parse(run.stdout) as View[])[0]!;
};
// The lens's distance from the trunk line where a needle there is so many screen dots wide, at 1,000 dots a metre.
const PX = 1000;
const lensAt = (dots: number): number => (F.needleWidth * PX) / dots;

describe('real needles on a large picture stand behind the words thinall and thinfront', () => {
  it('are trial words that are off, and neither stands under the word all (decision (644), bar (iv))', () => {
    for (const word of ['thinall', 'thinfront'] as const) {
      expect(LOOK_TRIALS).toContain(word);
      expect(LOOK_KEPT).not.toContain(word);
      expect(LOOK_WITH_ALL).not.toContain(word);
      expect(lookOn(word)).toBe(false);
    }
    expect({ most: S.most, gate: S.gate, crown: S.crown, step: S.step, reach: S.reach }).toEqual({ most: 24000, gate: 1.4, crown: 0.26, step: 0.02, reach: 1.6 });
    // The body and the tone of decision (649): drawing 3 of three.
    expect(S.body).toEqual({ density: 600, widen: 2, long: 1.1, lie: 30, foot: true });
    expect(S.tone).toEqual({ pale: 0 });
  });

  it('say nothing with the words off, for a room\'s greens, and under High (bar (ii))', () => {
    expect(thinStudyOf(true, 1, lensAt(1.6), PX)).toBeNull();
    for (const word of ['thinall', 'thinfront'] as const) {
      setLook(word, true);
      expect(thinStudyOf(false, 1, lensAt(1.6), PX)).toBeNull();
      expect(thinStudyOf(true, 0.46, lensAt(1.6), PX)).toBeNull();
      expect(thinStudyOf(true, 1, lensAt(1.6), PX)).not.toBeNull();
      setLook(word, false);
    }
  });

  it('thinall keeps the rule shoot by shoot and lifts the cap; thinfront is the whole front or nothing, by its gate', () => {
    setLook('thinall', true);
    expect(thinStudyOf(true, 1, lensAt(1.2), PX)).toEqual({ from: F.cardBelowPx, most: S.most, crown: null });
    setLook('thinfront', true);
    // Under the gate the fir is drawn as it rides; from the gate every shoot may be needles, whatever its own size.
    expect(thinStudyOf(true, 1, lensAt(1.39), PX)).toBeNull();
    expect(thinStudyOf(true, 1, lensAt(1.41), PX)).toEqual({ from: 0, most: S.most, crown: S.crown });
  });

  it('the sort: past the cap as it stands a shoot is a card, and with the study every shoot that asks has needles', () => {
    const n = 600;
    const twigs = new Float32Array(n * TWIG_FLOATS);
    for (let i = 0; i < n; i += 1) twigs.set([0, 0, -lensAt(1.6) - i * 1e-5, 1, 0, 0, 0.0001], i * TWIG_FLOATS);
    const thin = (levels: Uint8Array): number => levels.filter((l) => l === LEVEL_THIN).length;
    expect(thin(sortTwigs(twigs, n, [0, 0, 0], PX, new Uint8Array(n)))).toBe(F.thinMost);
    expect(thin(sortTwigs(twigs, n, [0, 0, 0], PX, new Uint8Array(n), 1, undefined, [1e9, 1e9], true, thinFromPx(true), { from: F.cardBelowPx, most: S.most, crown: null }))).toBe(n);
    // A shoot smaller than cardBelowPx stays a card with thinall's rule, and is needles with thinfront's.
    const small = new Float32Array(TWIG_FLOATS);
    small.set([0, 0, -lensAt(1.2), 1, 0, 0, 0.0001]);
    expect(Array.from(sortTwigs(small, 1, [0, 0, 0], PX, new Uint8Array(1), 1, undefined, [1e9, 1e9], true, thinFromPx(true), { from: F.cardBelowPx, most: S.most, crown: null }))).toEqual([LEVEL_CARD]);
    expect(Array.from(sortTwigs(small, 1, [0, 0, 0], PX, new Uint8Array(1), 1, undefined, [1e9, 1e9], true, thinFromPx(true), { from: 0, most: S.most, crown: S.crown }))).toEqual([LEVEL_THIN]);
  });

  it('the sort with a view: a shoot behind more crown than the study allows is a far card, one behind less is needles', () => {
    // A lens at the origin and one shoot 5 m before it. The crown is a slab across the line of sight, ending 0.1 m
    // before the shoot: the hidden rule's five places (0.5, 1.5 ... 4.5 m) miss it, the study's march measures it.
    const clip = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1];
    const twig = new Float32Array(TWIG_FLOATS);
    twig.set([-0.00005, 0, -5, 1, 0, 0, 0.0001]);
    const slab = (thick: number) => (_x: number, _y: number, z: number): number => (z > -4.9 && z < -4.9 + thick ? 0.5 : 1);
    const study: ThinStudy = { from: 0, most: S.most, crown: S.crown };
    const make = (thick: number, st: ThinStudy | null): number => sortTwigs(twig, 1, [0, 0, 0], PX, new Uint8Array(1), 1, { clip, depthOf: slab(thick) }, [1e9, 1e9], true, 0, st)[0]!;
    expect(make(0.2, study)).toBe(LEVEL_THIN);
    expect(make(0.34, study)).toBe(LEVEL_CARD);
    // Without the study's measure (thinall's rule, or none) the same shoot is needles behind either slab.
    expect(make(0.34, { ...study, crown: null })).toBe(LEVEL_THIN);
    expect(make(0.34, null)).toBe(LEVEL_THIN);
  });

  it('the body: a thin twig made with it is the twig as it rides, corner for corner, and the body stands last (decision (649), bar (e))', () => {
    for (const variant of [0, 1, 2]) {
      const rides = makeTwig(3, variant, 7);
      const full = makeTwig(3, variant, 7, S.body);
      expect(rides.bodyFrom).toBeUndefined();
      expect(full.bodyFrom).toBe(rides.index.length);
      expect(Array.from(full.index.subarray(0, full.bodyFrom))).toEqual(Array.from(rides.index));
      for (const part of ['position', 'normal', 'axis', 'needle', 'kind', 'foot'] as const) {
        expect(Array.from(full[part].subarray(0, rides[part].length)), part).toEqual(Array.from(rides[part]));
      }
      // Each needle of the body is one triangle, and every one of them is a flat needle.
      const added = (full.index.length - rides.index.length) / 3;
      expect(added).toBeGreaterThan(40);
      expect(full.triangles).toBe(rides.triangles + added);
      for (let k = full.bodyFrom!; k < full.index.length; k += 1) expect(full.kind[full.index[k]!]).toBe(KIND_FLAT_NEEDLE);
    }
    // No other make takes a body.
    for (const level of [0, 1, 2] as const) expect(makeTwig(level, 0, 7, S.body).bodyFrom).toBeUndefined();
  });

  // The count at 1,800 rows is the tool's. A sitting of Dec 15 (3200x1800, 0.07 and 0.08 of the way in) drew the thin
  // make where this tool said the gate was shut: the tool's gate is not proven against the page under the opening.
  it('by the count, the first view: thinfront gives 2160 rows the whole front and leaves 1,800 and 900 rows as they ride (bar (i))', () => {
    const all = count('thinfront');
    expect(all.rows).toBe(2160);
    expect(all.without.fir.drawn).toEqual({ full: 0, mid: 0, thin: 0, card: 23015 });
    expect(all.fir.drawn).toEqual({ full: 0, mid: 0, thin: 11563, card: 11452 });
    expect(all.without.greensMoved).toEqual({ shoots: 0 });
    for (const ratio of ['2', '1']) {
      const v = count('thinfront', '--window', '1440x900', '--ratio', ratio);
      expect(v.rows).toBe(ratio === '2' ? 1800 : 900);
      expect(v.fir.drawn).toEqual({ full: 0, mid: 0, thin: 0, card: 23015 });
    }
    // Medium at the same window: as it rides (bar (ii)).
    expect(count('thinfront', '--level', 'medium').fir.drawn).toEqual({ full: 0, mid: 0, thin: 0, card: 23015 });
  }, 120000);

  it('by the count, the first view: thinall gives 2160 rows every shoot that asks, and 1,800 rows the patch that thinfrom cured', () => {
    expect(count('thinall').fir.drawn).toEqual({ full: 0, mid: 0, thin: 16801, card: 6214 });
    // The study's own finding, kept so that the word is not taken for a rule: 192 shoots among 22,823 cards.
    expect(count('thinall', '--window', '1440x900', '--ratio', '2').fir.drawn).toEqual({ full: 0, mid: 0, thin: 192, card: 22823 });
    expect(count('thinall', '--level', 'medium').fir.drawn).toEqual({ full: 0, mid: 0, thin: 0, card: 23015 });
  }, 120000);
});
