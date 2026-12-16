// A part of a shot (decision (678) 4 (a)): the rules tools/shot-part.mjs draws by, tried with no browser. A run takes
// a shot, a first and a last frame and a cap in seconds for one hold of the lock; it does not draw again a frame that
// stands whole on the disk; where one frame is longer than the cap, one frame is one hold. Every answer below was
// reckoned by hand before the test was run (out/work/film/NOTES.md).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error a plain module of the tools, with no types of its own
import { CAP_SECONDS, asRuns, coverage, fitsHold, frameName, heldLine, heldOf, holdWords, nearCost, partFrames, partsFolder, runHold, standsWhole, wanted } from '../tools/lib/shot-parts.mjs';

const S10 = { code: 'S10', from: 840, to: 959 };
const S06 = { code: 'S06', from: 480, to: 599 };

/** A clock a test moves by hand, and a drawing that costs what the test says. */
function made(costs: readonly number[], opening: number) {
  let t = 0;
  let k = 0;
  const asked: number[] = [];
  return {
    now: () => t,
    open: () => { t += opening; },
    draw: async (q: { frame: number }) => { asked.push(q.frame); t += costs[Math.min(k, costs.length - 1)]!; k += 1; },
    asked,
  };
}

describe('a part of a shot', () => {
  it('has the cap the lead named, and its names on the disk', () => {
    expect(CAP_SECONDS).toBe(300);
    expect(partsFolder(null, 'S10')).toBe('animatic/parts/S10');
    expect(partsFolder('all', 'S10')).toBe('animatic-look-all/parts/S10');
    expect(frameName(878)).toBe('00878');
  });

  it('lists the frames of a part, each with the frames of the film it stands for', () => {
    const all = partFrames({ shot: S10, first: 840, last: 959, every: 2 });
    expect(all).toHaveLength(60);
    expect(all[0]).toEqual({ frame: 840, stands: 2 });
    expect(all[59]).toEqual({ frame: 958, stands: 2 });
    // A part that ends on a drawn frame: that frame stands for itself alone.
    const row = partFrames({ shot: S10, first: 840, last: 930, every: 2 });
    expect(row).toHaveLength(46);
    expect(row[45]).toEqual({ frame: 930, stands: 1 });
    const plain = partFrames({ shot: S06, first: 480, last: 509 });
    expect(plain).toHaveLength(30);
    expect(plain.every((q: { stands: number }) => q.stands === 1)).toBe(true);
  });

  it('takes no part that does not lie in its shot', () => {
    expect(() => partFrames({ shot: S10, first: 839, last: 900 })).toThrow(/840 to 959/);
    expect(() => partFrames({ shot: S10, first: 840, last: 960 })).toThrow(/840 to 959/);
    expect(() => partFrames({ shot: S10, first: 900, last: 880 })).toThrow(/first not after the last/);
    expect(() => partFrames({ shot: S10, first: 840, last: 900, every: 0 })).toThrow(/1 or more/);
    expect(() => partFrames({ shot: S10, first: 840.5, last: 900 })).toThrow(/whole number/);
  });

  it('knows a frame that stands whole on the disk, and says why another does not', () => {
    const want = wanted({ revision: 'ae309551', tier: 'look', format: 'preview', look: 'all' });
    const record = { frame: 878, stands: 2, bytes: 1140000, revision: 'ae309551', tier: 'look', format: 'preview', look: 'all' };
    const ask = { frame: 878, stands: 2 };
    expect(standsWhole(record, 1140000, ask, want)).toEqual({ whole: true, why: '' });
    expect(standsWhole(null, 1140000, ask, want).why).toBe('no record');
    expect(standsWhole(record, 0, ask, want).why).toBe('no picture');
    // A picture cut off while it was written is shorter than its record says.
    expect(standsWhole(record, 700000, ask, want).whole).toBe(false);
    // A frame of another build, or drawn without the look, is not one of this run: it is drawn again.
    expect(standsWhole({ ...record, revision: '040205d0' }, 1140000, ask, want).why).toMatch(/another revision/);
    expect(standsWhole({ ...record, look: null }, 1140000, ask, want).why).toMatch(/another look/);
    // What it was held for when drawn is no part of it (decision (748), point 4): the frame drawn at one in two
    // stands at one in one and at one in four, and is not drawn again.
    expect(standsWhole(record, 1140000, { frame: 878, stands: 1 }, want)).toEqual({ whole: true, why: '' });
    expect(standsWhole(record, 1140000, { frame: 878, stands: 4 }, want).whole).toBe(true);
    expect(standsWhole({ ...record, stands: 4 }, 1140000, { frame: 878 }, want).whole).toBe(true);
    expect(standsWhole(record, 1140000, { frame: 879, stands: 2 }, want).why).toBe('the record is of frame 878');
    // Without a look on both sides the frame stands.
    const plain = wanted({ revision: 'ae309551', tier: 'look', format: 'preview' });
    expect(standsWhole({ ...record, look: null }, 1140000, ask, plain).whole).toBe(true);
  });

  it('begins the first frame of a hold always, and another only inside the cap', () => {
    expect(fitsHold({ drawn: 0, elapsed: 1000, dearest: 0, cap: 300 })).toBe(true);
    expect(fitsHold({ drawn: 1, elapsed: 100, dearest: 150, cap: 300 })).toBe(true);
    expect(fitsHold({ drawn: 1, elapsed: 150, dearest: 150, cap: 300 })).toBe(true);
    expect(fitsHold({ drawn: 1, elapsed: 160, dearest: 150, cap: 300 })).toBe(false);
  });

  it('draws 17 frames of 16 s in a hold of 300 s whose page took 13 s to open', async () => {
    const m = made([16], 13);
    const began = m.now();
    m.open();
    const frames = partFrames({ shot: { code: 'S11', from: 960, to: 1079 }, first: 960, last: 1079 });
    const hold = await runHold({ frames, cap: 300, now: m.now, began, draw: m.draw });
    expect(hold.drawn).toHaveLength(17);
    expect(hold.seconds).toBe(285);
    expect(hold.left).toHaveLength(103);
    expect(hold.left[0].frame).toBe(977);
    expect(m.asked[16]).toBe(976);
  });

  it('reckons by the dearest frame of the hold: 16 frames where the first costs 29 s', async () => {
    const m = made([29, 16], 13);
    const began = m.now();
    m.open();
    const hold = await runHold({ frames: partFrames({ shot: { code: 'S11', from: 960, to: 1079 }, first: 960, last: 1079 }), cap: 300, now: m.now, began, draw: m.draw });
    expect(hold.drawn).toHaveLength(16);
    expect(hold.seconds).toBe(282);
  });

  it('makes one frame one hold where a frame is longer than the cap, or two do not fit', async () => {
    // S10 at the row's 16 samples: 237 s a frame. The second would end at 487 s.
    const a = made([237], 13);
    const began = a.now();
    a.open();
    const hold = await runHold({ frames: partFrames({ shot: S10, first: 840, last: 959, every: 2 }), cap: 300, now: a.now, began, draw: a.draw });
    expect(hold.drawn).toHaveLength(1);
    expect(hold.seconds).toBe(250);
    expect(hold.left).toHaveLength(59);
    // A frame of 400 s is drawn whole, alone.
    const b = made([400], 13);
    const began2 = b.now();
    b.open();
    const long = await runHold({ frames: partFrames({ shot: S10, first: 840, last: 843 }), cap: 300, now: b.now, began: began2, draw: b.draw });
    expect(long.drawn).toHaveLength(1);
    expect(long.seconds).toBe(413);
    expect(long.left.map((q: { frame: number }) => q.frame)).toEqual([841, 842, 843]);
  });

  it('draws nothing where nothing is left', async () => {
    const m = made([16], 13);
    const hold = await runHold({ frames: [], cap: 300, now: m.now, draw: m.draw });
    expect(hold.drawn).toEqual([]);
    expect(m.asked).toEqual([]);
  });

  it('covers a shot by its drawn frames, a picture held to the next that stands and no longer than the join is told, and names what is missing', () => {
    const shot = { code: 'SX', from: 840, to: 849 };
    const two = [840, 842, 844, 846, 848].map((frame) => ({ frame, stands: 2 }));
    const whole = coverage(shot, two, 2);
    expect(whole.whole).toBe(true);
    expect(whole.pictures).toHaveLength(10);
    expect(whole.pictures[1]).toEqual({ frame: 841, picture: 840 });
    expect(whole.pictures[9]).toEqual({ frame: 849, picture: 848 });
    expect(whole.held).toEqual([841, 843, 845, 847, 849]);
    // Told no hold, every frame is its own picture: the frames between are missing and nothing is joined.
    const none = coverage(shot, two);
    expect(none.whole).toBe(false);
    expect(none.missing).toEqual([841, 843, 845, 847, 849]);
    expect(none.held).toEqual([]);
    // A gap wider than the hold is missing, though a record says its picture was held longer when drawn.
    const gap = coverage(shot, two.filter((r) => r.frame !== 844), 2);
    expect(gap.whole).toBe(false);
    expect(gap.missing).toEqual([844, 845]);
    expect(coverage(shot, [{ frame: 840, stands: 10 }], 2).missing).toEqual([842, 843, 844, 845, 846, 847, 848, 849]);
    // A shot that does not begin on a picture has no picture for its first frames.
    expect(coverage(shot, [{ frame: 841, stands: 1 }], 10).missing).toEqual([840]);
    // THE PASS IN STEPS: one in four, then one in two with the first step's frames standing, then every frame.
    const S = { code: 'SZ', from: 840, to: 851 };
    const four = partFrames({ shot: S, first: 840, last: 851, every: 4 });
    expect(coverage(S, four, 4).whole).toBe(true);
    expect(coverage(S, four, 4).held).toHaveLength(9);
    expect(coverage(S, four, 2).whole).toBe(false);
    // The second step draws only what does not stand: three frames more, not six.
    const want = wanted({ revision: 'ae309551', tier: 'look', format: 'preview', look: 'all' });
    const disk = new Map(four.map((q: { frame: number; stands: number }) => [q.frame, { ...q, bytes: 9, ...want }]));
    const left = partFrames({ shot: S, first: 840, last: 851, every: 2 }).filter((q: { frame: number }) => !standsWhole(disk.get(q.frame) ?? null, 9, q, want).whole);
    expect(left.map((q: { frame: number }) => q.frame)).toEqual([842, 846, 850]);
    const second = [...four, ...left];
    // The pictures the first step held for four are held for two now: the nearer picture is taken.
    const c2 = coverage(S, second, 2);
    expect(c2.whole).toBe(true);
    expect(c2.pictures[2]).toEqual({ frame: 842, picture: 842 });
    expect(c2.pictures[3]).toEqual({ frame: 843, picture: 842 });
    expect(c2.held).toHaveLength(6);
    expect(coverage(S, second).whole).toBe(false);
    // S06 as decided: its first 30 frames each drawn, its 90 dear frames every second one.
    const s06 = [...partFrames({ shot: S06, first: 480, last: 509 }), ...partFrames({ shot: S06, first: 510, last: 599, every: 2 })];
    expect(s06).toHaveLength(75);
    const c = coverage(S06, s06, 2);
    expect(c.whole).toBe(true);
    expect(c.pictures).toHaveLength(120);
    expect(c.pictures[119]).toEqual({ frame: 599, picture: 598 });
    expect(c.held).toHaveLength(45);
    // A frame held past the shot's end is cut at the end.
    expect(coverage({ code: 'SY', from: 848, to: 848 }, [{ frame: 848, stands: 2 }], 2).pictures).toEqual([{ frame: 848, picture: 848 }]);
  });

  it('reckons a frame by the seconds of its neighbours that stand, so no hold runs over the cap where a dear row begins', async () => {
    // S06: frames of 16 s to 509, of 100 s from 510. The step before drew every fourth; this one the frames between.
    const cost = (f: number): number => (f >= 510 ? 100 : 16);
    const stand = new Set<number>(); for (let f = 480; f <= 599; f += 4) stand.add(f);
    const secondsOf = (f: number): number | null => (stand.has(f) ? cost(f) : null);
    expect(nearCost(506, secondsOf)).toBe(16);
    // 510 is no frame of the first step: its neighbours 508 (16 s) and 512 (100 s) stand, and the dearer is taken.
    expect(nearCost(510, secondsOf)).toBe(100);
    expect(nearCost(514, secondsOf)).toBe(100);
    expect(nearCost(510, () => null)).toBe(0);
    expect(nearCost(510, (f: number) => (f === 530 ? 100 : null))).toBe(0);
    expect(fitsHold({ drawn: 3, elapsed: 205, dearest: 16, cap: 300 })).toBe(true);
    expect(fitsHold({ drawn: 3, elapsed: 205, dearest: 16, cap: 300, known: 100 })).toBe(false);
    expect(fitsHold({ drawn: 0, elapsed: 0, dearest: 0, cap: 300, known: 400 })).toBe(true);
    const frames = partFrames({ shot: S06, first: 482, last: 599, every: 4 });
    const costs = frames.map((q: { frame: number }) => cost(q.frame));
    // One frame in four from 482: the hold reaches 510 early (125 s) and ends at 225 s, under the cap either way.
    const blind = made(costs, 13); const b0 = blind.now(); blind.open();
    const over = await runHold({ frames, cap: 300, now: blind.now, began: b0, draw: blind.draw });
    expect(over.drawn.map((q: { frame: number }) => q.frame).pop()).toBe(510);
    expect(over.seconds).toBe(225);
    // The frames between, from 493: without the neighbours the hold begins 510 at 221 s and ends at 321 s, over the
    // cap; with them 509 is reckoned as dear as 512 that stands, and the hold ends at 205 s before it.
    const far = partFrames({ shot: S06, first: 480, last: 599 }).filter((q: { frame: number }) => q.frame >= 493 && !stand.has(q.frame));
    const farCosts = far.map((q: { frame: number }) => cost(q.frame));
    const blind2 = made(farCosts, 13); const c0 = blind2.now(); blind2.open();
    const over2 = await runHold({ frames: far, cap: 300, now: blind2.now, began: c0, draw: blind2.draw });
    expect(over2.seconds).toBeGreaterThan(300);
    const seeing = made(farCosts, 13); const d0 = seeing.now(); seeing.open();
    const kept = await runHold({ frames: far, cap: 300, now: seeing.now, began: d0, draw: seeing.draw, costOf: (q: { frame: number }) => nearCost(q.frame, secondsOf) });
    expect(kept.seconds).toBeLessThanOrEqual(300);
    expect(kept.drawn.every((q: { frame: number }) => q.frame < 509)).toBe(true);
    expect(kept.left[0].frame).toBe(509);
  });

  it("tells a shot's held frames from its record, and the film's line of them", () => {
    expect(heldOf({ from: 840, to: 959, held: 60, drawn: 60 })).toBe(60);
    expect(heldOf({ from: 840, to: 959, drawn: 120 })).toBe(0);
    // A shot tools/animatic.mjs drew: its frames are listed.
    expect(heldOf({ from: 0, to: 59, frames: Array.from({ length: 60 }, (_, frame) => ({ frame })) })).toBe(0);
    expect(heldOf({ from: 0, to: 59, frames: Array.from({ length: 30 }, (_, k) => ({ frame: 2 * k })) })).toBe(30);
    expect(heldOf(null)).toBe(null);
    expect(heldOf({ out: 'a record with no frames named' })).toBe(null);
    expect(heldLine([{ shot: 'S01', held: 0 }, { shot: 'S02', held: 0 }])).toBe('every frame its own picture');
    expect(heldLine([{ shot: 'S05', held: 0 }, { shot: 'S06', held: 45 }, { shot: 'S10', held: 90 }])).toBe('135 frames HELD (S06 45, S10 90): a stepped film, not the whole one');
    expect(heldLine([{ shot: 'S05', held: null }, { shot: 'S06', held: 0 }])).toBe('every frame its own picture; not told for S05');
  });

  it('writes frames as runs, and the words of one hold', () => {
    expect(asRuns([840, 841, 842, 850])).toBe('840-842, 850');
    expect(asRuns([])).toBe('');
    const frames = [{ frame: 840, stands: 2 }, { frame: 842, stands: 2 }];
    expect(holdWords({ shot: 'S10', frames, every: 2, cap: 300, tier: 'look', format: 'preview', look: 'all' })).toEqual(
      ['--hold', '--shot', 'S10', '--frames', '840:2,842:2', '--every', '2', '--cap', '300', '--tier', 'look', '--format', 'preview', '--look', 'all']);
    expect(holdWords({ shot: 'S10', frames, every: 2, cap: 300, tier: 'look', format: 'preview' })).not.toContain('--look');
  });
});

describe('the tool that draws a part of a shot, by its own text', () => {
  const text = readFileSync(join(__dirname, '..', 'tools', 'shot-part.mjs'), 'utf8');

  it('takes the lock once a hold and never for the run: each hold is its own flock, the lock named as the pins name it', () => {
    // With -o: the lock's file is closed before the hold's own command runs (tests/film-pins.test.ts).
    expect(text).toMatch(/spawnSync\('flock', \['-o', '-w', wait, lock, 'node', \.\.\.words\]/);
    expect(text).toContain("process.env.CTB_BROWSER_LOCK ?? '/tmp/ctb-browser.lock'");
    expect(text).toContain("process.env.CTB_BROWSER_LOCK_WAIT ?? '1500'");
    // The page is opened in the hold alone: the run that waits between holds has no browser of its own.
    const run = text.slice(text.indexOf('async function run()'), text.indexOf('function join_('));
    expect(run).not.toMatch(/openFilm|openCapture/);
  });

  it('writes the record after the picture, each under another name until it is whole', () => {
    const picture = text.indexOf('renameSync(part, pictureOf(q.frame))');
    const record = text.indexOf('renameSync(`${recordOf(q.frame)}.part`, recordOf(q.frame))');
    expect(picture).toBeGreaterThan(0);
    expect(record).toBeGreaterThan(picture);
    // The old record goes before the new picture is begun: a hold cut between the two leaves no frame that counts.
    expect(text.indexOf('rmSync(recordOf(q.frame), { force: true })')).toBeLessThan(picture);
  });

  it('stops when a hold draws nothing, and keeps a desk try apart from the frames of the film', () => {
    expect(text).toMatch(/if \(got === 0\) fail\(/);
    expect(text).toContain("join(root, 'out', 'work', 'shot-part-try')");
  });

  it('joins a shot to the file the whole film is cut from, and only a shot that is whole', () => {
    expect(text).toContain('const name = `animatic-${pad(shot.from)}-${pad(shot.to)}`');
    expect(text).toMatch(/if \(!c\.whole\) fail\(/);
    // The join is told how long a picture may be held (--held, --every without it), and its record says what is held.
    expect(text).toContain("const holdMost = Number(arg('held', String(every)));");
    // Its word is not the one the run hands a hold it starts (--hold, no number after it): a join named so would be
    // taken for a hold, and every hold would read the next word as its number and stop.
    expect(text).toContain("if (has('hold')) await hold();");
    expect(text).not.toContain("arg('hold'");
    expect(holdWords({ shot: 'S10', frames: [{ frame: 840, stands: 1 }], every: 1, cap: 300, tier: 'look', format: 'preview' })).not.toContain('--held');
    expect(text).toContain('const c = coverage(shot, records, holdMost);');
    expect(text).toContain('held: held.length, hold: holdMost,');
  });

  it('gives the lock up between two holds and rests there, and reckons a frame by its neighbours that stand', () => {
    const run = text.slice(text.indexOf('async function run()'), text.indexOf('function join_('));
    // The rest comes after the hold's own flock has ended: the lock is free while the run waits.
    const flock = run.indexOf("spawnSync('flock', ['-o', '-w', wait, lock, 'node', ...words]");
    const rests = run.indexOf("if (left.length && rest > 0) spawnSync('sleep', [String(rest)]);");
    expect(flock).toBeGreaterThan(0);
    expect(rests).toBeGreaterThan(flock);
    expect(text).toContain("const rest = Number(arg('rest', process.env.CTB_SHOT_PART_TRY ? '0' : '5'));");
    expect(text).toContain('costOf: (q) => nearCost(q.frame,');
  });

  it("carries each shot's held frames into the whole film's record and its closing line", () => {
    const film = readFileSync(join(__dirname, '..', 'tools', 'whole-film.mjs'), 'utf8');
    expect(film).toContain('held: heldOf(own), heldFrames: own?.heldFrames ?? null };');
    expect(film).toContain('const heldSaid = heldLine(drawnFrom);');
    expect(film).toContain('held: drawnFrom.reduce((n, d) => n + (d.held ?? 0), 0), heldSaid,');
    expect(film).toMatch(/console\.log\(`film:check: .*\$\{heldSaid\}, no sound/);
  });
});
