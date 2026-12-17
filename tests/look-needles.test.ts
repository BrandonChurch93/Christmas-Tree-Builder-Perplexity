// The study of real needles on a large picture (decision (644)): the look words `thinall` and `thinfront`
// (lookSettings.fraser.thinStudy). Both are trials and off, neither under the word all. Held here: the words are the
// fir's and High's alone; `thinall` lifts the cap and keeps the rule shoot by shoot; `thinfront` changes the whole
// front at once behind a gate, and a shoot behind more crown than its number is a far card; and by the count of
// tools/look-makes.mjs what the first view draws at 2160, 1,800 and 900 rows, and at Medium.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { LEVEL_CARD, LEVEL_THIN, nearStudyOf, sortTwigs, thinFromPx, thinStudyOf, type ThinStudy } from '../src/world/tree/fraser';
import { TWIG_FLOATS } from '../src/world/tree/grow';
import { KIND_FLAT_NEEDLE, makeTwig } from '../src/world/tree/twig';

const F = lookSettings.fraser;
const S = F.thinStudy;

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL, 'thinall', 'thinfront'] as const) setLook(word, false);
});

interface Makes { full: number; mid: number; thin: number; card: number }
interface View { view: string; rows: number; study: boolean; fir: { drawn: Makes }; without: { fir: { drawn: Makes }; greensMoved: Record<string, number> } }
// The counts are of a moving frame (--moving): `without` is the kept list's fir as it rides. At rest in 1,800 rows
// and more the kept list draws its own needles (needlespair, decision (769), point 3); the study's words are not
// told a frame and stand as they did.
const count = (word: string, ...more: string[]): View => {
  const tool = new URL('../tools/look-makes.mjs', import.meta.url).pathname;
  const run = spawnSync(process.execPath, [tool, ...more, '--view', 'first', '--words', word, '--moving', '--json'], { encoding: 'utf8' });
  expect(run.status, run.stderr).toBe(0);
  return (JSON.parse(run.stdout) as View[])[0]!;
};
// The lens's distance from the trunk line where a needle there is so many screen dots wide, at 1,000 dots a metre.
const PX = 1000;
const lensAt = (dots: number): number => (F.needleWidth * PX) / dots;
const countAt = (word: string, views: string, ...more: string[]): View[] => {
  const tool = new URL('../tools/look-makes.mjs', import.meta.url).pathname;
  const run = spawnSync(process.execPath, [tool, ...more, '--view', views, '--words', word, '--moving', '--json'], { encoding: 'utf8' });
  expect(run.status, run.stderr).toBe(0);
  return JSON.parse(run.stdout) as View[];
};
const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');

describe('real needles on a large picture stand behind the words thinall and thinfront', () => {
  it('are trial words that are off, and neither stands under the word all (decision (644), bar (iv))', () => {
    for (const word of ['thinall', 'thinfront'] as const) {
      expect(LOOK_TRIALS).toContain(word);
      expect(LOOK_KEPT).not.toContain(word);
      expect(LOOK_WITH_ALL).not.toContain(word);
      expect(lookOn(word)).toBe(false);
    }
    expect({ most: S.most, rows: S.rows, crown: S.crown, step: S.step, reach: S.reach }).toEqual({ most: 24000, rows: 1800, crown: 0.26, step: 0.02, reach: 1.6 });
    // The body of decision (654), point 5 (drawing A of three: the needles stand off their shoot), the tone of
    // (649), and the near lamp's two numbers where the study stands, of (654), point 3 (drawing C of three).
    expect(S.body).toEqual({ density: 800, widen: 1.5, long: 1.1, lie: 10, foot: true });
    expect(S.tone).toEqual({ pale: 0 });
    expect(S.near).toEqual({ soft: 0.54, wide: 0.8 });
    // Where the study does not stand a thin shoot is told nearTrial's own two, as with no study word.
    const N = F.nearTrial;
    expect(nearStudyOf(false)).toEqual([N.soft * N.soft, N.wide]);
    expect(nearStudyOf(true)).toEqual([S.near.soft * S.near.soft, S.near.wide]);
    expect(N).toEqual({ soft: 0.25, gain: 1.2, tip: 0.6, tipPower: 2, mirror: 0.6, pale: 0, wide: 0.25 });
    const text = readFileSync(new URL('../src/world/tree/fraser.ts', import.meta.url), 'utf8');
    expect(text).toContain('if (b.near) b.near.set(...nearStudyOf(study !== null));');
  });

  it('say nothing with the words off, for a room\'s greens, and under High (bar (ii))', () => {
    expect(thinStudyOf(true, 1, 2160)).toBeNull();
    for (const word of ['thinall', 'thinfront'] as const) {
      setLook(word, true);
      expect(thinStudyOf(false, 1, 2160)).toBeNull();
      expect(thinStudyOf(true, 0.46, 2160)).toBeNull();
      expect(thinStudyOf(true, 1, 2160)).not.toBeNull();
      setLook(word, false);
    }
  });

  it('thinall keeps the rule shoot by shoot and lifts the cap; thinfront is the whole front or nothing, by the picture\'s rows alone (decision (654), point 4)', () => {
    setLook('thinall', true);
    expect(thinStudyOf(true, 1, 900)).toEqual({ from: F.cardBelowPx, most: S.most, crown: null });
    setLook('thinfront', true);
    // A picture of 1,800 rows and more is open; a smaller one draws the fir as it rides. The lens is not asked:
    // the function takes the fir, the level's detail and the rows, and nothing of the view. (A fourth thing, the
    // page's count, is the word needlesfar's alone: decision (730), point 3 (a); tests/look-needlesfar.test.ts.)
    expect(thinStudyOf.length).toBe(4);
    expect(thinStudyOf(true, 1, 1800, { page: 0, extra: 140.5, standing: null })).toEqual({ from: 0, most: S.most, crown: S.crown });
    expect(thinStudyOf(true, 1, 1799)).toBeNull();
    for (const rows of [1800, 1911, 2160, 4320]) expect(thinStudyOf(true, 1, rows)).toEqual({ from: 0, most: S.most, crown: S.crown });
  });

  it('the page and the count read one function for the gate, and one lens (decision (654), point 4)', () => {
    const page = read('../src/world/tree/fraser.ts');
    const tool = read('../tools/look-makes.mjs');
    // The gate: the page gives the height of the picture it draws, the tool the rows it reckons for the window.
    // The pin read `thinStudyOf(crown, detail, height, ...)` to 68b75a04. The page's ask is now `ask`: the level's
    // own, or High's (1) in a frame the loop marks finest (decisions (835), point 10, and (857), point 3).
    expect(page).toContain("study = farCounts && !own ? null : thinStudyOf(crown, ask, height, told, farCounts ? farFrame : 'rest');");
    expect(page).toContain("const ask = farCounts && own && farFinest && farFrame === 'rest' ? 1 : detail;");
    expect(page).toContain('const height = target ? target.height : renderer.getDrawingBufferSize(size).y;');
    expect(tool).toContain('Z.thinStudyOf(fir, detail, rows, farCount, farFrame)');
    expect(tool).toContain('const told = Z.thinStudyOf(true, detail, rows, farCount, farFrame);');
    expect(tool.match(/thinStudyOf\(/g)).toHaveLength(2);
    // The lens: the page's own (ownCamera), by the same functions in the same order, with the dressing's reach.
    // The fault this holds off: the tool framed a tree with no dressing, and its lens stood 22 mm farther off.
    const scene = read('../src/scenes/blockout.ts');
    expect(scene).toContain('const to = firstFrame(tree.height, frameFor, photoFor, whole, freeFor);');
    expect(scene).toContain('return stepInsideLeftWall(roomPlan(moment.room.room), viewFrom(first, tree.height, view, topKept), frameFor ? frameFor.width / frameFor.height : HERO_ASPECT);');
    expect(scene).toContain('wholeKept = photoWholeOf(tree, tp, bs, config.seed);');
    expect(scene).toContain('topKept = lookTopOf(tree, tp);');
    expect(tool).toContain('const whole = Wh.photoWholeOf(tree, dressTop, dressBase, seed);');
    expect(tool).toContain("const c = Wa.stepInsideLeftWall(P.roomPlan('living'), B.viewFrom(B.firstFrame(tree.height, { width, height }, null, whole, null), tree.height, { tilt: 0, closer: closerOf(name) }, Wh.lookTopOf(tree, dressTop)), width / height);");
    expect(tool).not.toContain('B.viewCamera(');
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

  it('by the count, the first view: thinfront gives 2160 rows the whole front and leaves 900 rows and Medium as they ride (bar (i))', () => {
    const all = count('thinfront');
    expect(all.rows).toBe(2160);
    expect(all.without.fir.drawn).toEqual({ full: 0, mid: 0, thin: 0, card: 23015 });
    expect(all.fir.drawn).toEqual({ full: 0, mid: 0, thin: 11562, card: 11453 });
    expect(all.without.greensMoved).toEqual({ shoots: 0 });
    const small = count('thinfront', '--window', '1440x900', '--ratio', '1');
    expect(small.rows).toBe(900);
    expect(small.fir.drawn).toEqual({ full: 0, mid: 0, thin: 0, card: 23015 });
    // Medium at the same window: as it rides (bar (ii)).
    expect(count('thinfront', '--level', 'medium').fir.drawn).toEqual({ full: 0, mid: 0, thin: 0, card: 23015 });
  }, 120000);

  it('by the count: a picture of 1,800 rows is the thin front at every view, and one of 1,799 rows is the fir as it rides at every view, count for count (decision (654), point 4)', () => {
    const open = countAt('thinfront', 'first,0.5,nearest', '--window', '3200x1800');
    expect(open.map((v) => [v.rows, v.study])).toEqual([[1800, true], [1800, true], [1800, true]]);
    expect(open.map((v) => v.fir.drawn)).toEqual([
      { full: 0, mid: 0, thin: 11568, card: 11447 },
      { full: 0, mid: 0, thin: 11027, card: 11962 },
      // The pin was full 5, mid 145, thin 4825, card 9540. The word restneedle is under the word all (decision (909),
      // point 4): where a study stands at rest the nearest shoots take the lighter make, 1,400 of them from the thin.
      { full: 5, mid: 1545, thin: 3425, card: 9540 },
    ]);
    const shut = countAt('thinfront', 'first,0.5,nearest', '--window', '3198x1799');
    expect(shut.map((v) => [v.rows, v.study])).toEqual([[1799, false], [1799, false], [1799, false]]);
    for (const v of shut) expect(v.fir.drawn, v.view).toEqual(v.without.fir.drawn);
    expect(shut.map((v) => v.fir.drawn)).toEqual([
      { full: 0, mid: 0, thin: 0, card: 23015 },
      { full: 0, mid: 0, thin: 570, card: 22419 },
      { full: 5, mid: 145, thin: 570, card: 13794 },
    ]);
  }, 180000);

  it('by the count, the first view: thinall gives 2160 rows every shoot that asks, and 1,800 rows the patch that thinfrom cured', () => {
    // The numbers are by the page's own lens for the classic design (decision (654), point 4). The tool had framed
    // a tree with no dressing, its lens 22 mm farther off: it read 16,801 at 2160 rows and 192 at 1,800.
    expect(count('thinall').fir.drawn).toEqual({ full: 0, mid: 0, thin: 16755, card: 6260 });
    // The study's own finding, kept so that the word is not taken for a rule: 312 shoots among 22,703 cards.
    expect(count('thinall', '--window', '1440x900', '--ratio', '2').fir.drawn).toEqual({ full: 0, mid: 0, thin: 312, card: 22703 });
    expect(count('thinall', '--level', 'medium').fir.drawn).toEqual({ full: 0, mid: 0, thin: 0, card: 23015 });
  }, 120000);
});
