// A part of a shot (decision (678) 4 (a)): the rules tools/shot-part.mjs draws by, tried with no browser. A run takes
// a shot, a first and a last frame and a cap in seconds for one hold of the lock; it does not draw again a frame that
// stands whole on the disk; where one frame is longer than the cap, one frame is one hold. Every answer below was
// reckoned by hand before the test was run (out/work/film/NOTES.md).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error a plain module of the tools, with no types of its own
import { CAP_SECONDS, asRuns, coverage, fitsHold, frameName, holdWords, partFrames, partsFolder, runHold, standsWhole, wanted } from '../tools/lib/shot-parts.mjs';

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
    expect(standsWhole(record, 1140000, { frame: 878, stands: 1 }, want).why).toMatch(/held for 2, asked for 1/);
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

  it('covers a shot by its drawn frames, each held as long as it stands, and names what is missing', () => {
    const shot = { code: 'SX', from: 840, to: 849 };
    const two = [840, 842, 844, 846, 848].map((frame) => ({ frame, stands: 2 }));
    const whole = coverage(shot, two);
    expect(whole.whole).toBe(true);
    expect(whole.pictures).toHaveLength(10);
    expect(whole.pictures[1]).toEqual({ frame: 841, picture: 840 });
    expect(whole.pictures[9]).toEqual({ frame: 849, picture: 848 });
    const gap = coverage(shot, two.filter((r) => r.frame !== 844));
    expect(gap.whole).toBe(false);
    expect(gap.missing).toEqual([844, 845]);
    // S06 as decided: its first 30 frames each drawn, its 90 dear frames every second one.
    const s06 = [...partFrames({ shot: S06, first: 480, last: 509 }), ...partFrames({ shot: S06, first: 510, last: 599, every: 2 })];
    expect(s06).toHaveLength(75);
    const c = coverage(S06, s06);
    expect(c.whole).toBe(true);
    expect(c.pictures).toHaveLength(120);
    expect(c.pictures[119]).toEqual({ frame: 599, picture: 598 });
    // A frame held past the shot's end is cut at the end.
    expect(coverage({ code: 'SY', from: 848, to: 848 }, [{ frame: 848, stands: 2 }]).pictures).toEqual([{ frame: 848, picture: 848 }]);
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
  });
});
