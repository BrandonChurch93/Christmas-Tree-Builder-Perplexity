// The still (row 93): the rule of src/app/rest.ts, read on made-up machines. A machine here is one function: the
// milliseconds a frame of n samples takes. No browser is opened.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadConfig } from '../src/core/config';
import { stillBuffer } from '../tools/ui-rest-lib.mjs';
import { createLevelMeter, levelAsk } from '../src/scenes/levels';
import { CEILING, LIMIT_ROOM, OVER_IN_A_ROW, REST_AFTER_MS, STILL_NEVER_AT, TRIAL_FRAMES, TURN_LIMIT, createStillRule, forceStill, middle, phoneMark, quiet, sameMoment, stillAsked, stillFromAddress, type Seen, type StillMoment, type StillRule } from '../src/app/rest';

const levels = loadConfig().levels;
const BASE = (1000 / levels.targetFps) * LIMIT_ROOM;
const MOST = 1000 / levels.stepDownBelowFps;

interface Run {
  asked: number[];
  times: number[];
}
/** Drives a rule for `frames` frames. `cost(n, i)`: the time of frame i asked with n samples. `quietAt(i)`: nothing moved before frame i. */
function drive(rule: StillRule, frames: number, cost: (n: number, i: number) => number, quietAt: (i: number) => boolean = () => true, level: (i: number) => 'high' | 'medium' | 'low' = () => 'high', from = { now: 0, i: 0 }): Run {
  const run: Run = { asked: [], times: [] };
  for (let k = 0; k < frames; k += 1) {
    const i = from.i + k;
    const n = rule.ask(from.now, quietAt(i), level(i));
    const ms = cost(n, i);
    run.asked.push(n);
    run.times.push(ms);
    from.now += ms;
  }
  from.i += frames;
  return run;
}
const runsOf = (asked: readonly number[]): [number, number][] => {
  const out: [number, number][] = [];
  for (const n of asked) {
    const last = out[out.length - 1];
    if (last && last[0] === n) last[1] += 1;
    else out.push([n, 1]);
  }
  return out;
};

describe('the still: when the picture rests', () => {
  it('a phone that rests is told rest though its frame has 1 sample (decision (1182), B.1)', () => {
    const low = levelAsk(levels, 'low').detail;
    expect(phoneMark(1, false, low)).toBe('move');
    expect(phoneMark(1, true, low)).toBe('rest');
    expect(phoneMark(2, true, low)).toBe('rest');
    expect(phoneMark(4, false, low)).toBe('rest');
    // Low never asks more than 1 (STILL_NEVER_AT), and yet its page rests: by the samples alone it was a move for ever.
    expect(STILL_NEVER_AT).toBe('low');
    const rule = createStillRule(levels);
    const at = { now: 0, i: 0 };
    const word = (asked: number): string => phoneMark(asked, rule.report().resting, low);
    const moved = drive(rule, 60, () => 16, () => false, () => 'low', at);
    expect(moved.asked.every((n) => n === 1)).toBe(true);
    expect(word(1)).toBe('move');
    // Quiet frames: a move until REST_AFTER_MS has gone by, a rest from then on, with 1 sample in every frame.
    const words: string[] = [];
    const start = at.now;
    const times: number[] = [];
    for (let k = 0; k < 40; k += 1) {
      times.push(at.now - start);
      const n = drive(rule, 1, () => 16, () => true, () => 'low', at).asked[0]!;
      expect(n).toBe(1);
      words.push(word(n));
    }
    const first = words.indexOf('rest');
    expect(first).toBeGreaterThan(0);
    expect(times[first]!).toBeGreaterThanOrEqual(REST_AFTER_MS);
    expect(times[first - 1]!).toBeLessThan(REST_AFTER_MS);
    expect(words.slice(0, first).every((w) => w === 'move')).toBe(true);
    expect(words.slice(first).every((w) => w === 'rest')).toBe(true);
    // The hand comes back: the very next frame is a move again.
    const n = drive(rule, 1, () => 16, () => false, () => 'low', at).asked[0]!;
    expect(word(n)).toBe('move');
  });

  it('the word of 1 sample holds at Low and Medium alone: at High a phone keeps the samples\' own word (decision (1190), A.1)', () => {
    // Each side: under a detail of 1 the still's rule may say rest of a frame of 1 sample; at High it may not.
    expect(levelAsk(levels, 'low').detail).toBeLessThan(1);
    expect(levelAsk(levels, 'medium').detail).toBeLessThan(1);
    expect(levelAsk(levels, 'high').detail).toBe(1);
    for (const level of ['low', 'medium'] as const) expect(phoneMark(1, true, levelAsk(levels, level).detail)).toBe('rest');
    expect(phoneMark(1, true, levelAsk(levels, 'high').detail)).toBe('move');
    expect(phoneMark(1, false, levelAsk(levels, 'high').detail)).toBe('move');
    // More than 1 sample is a rest at every level, as the live page gives it today.
    for (const level of ['low', 'medium', 'high'] as const) expect(phoneMark(2, false, levelAsk(levels, level).detail)).toBe('rest');
  });

  it('asks with 1 until the picture has been quiet for a quarter of a second, and the numbers are the ruled ones', () => {
    // Decision (1182), B.2: 500 to 250.
    expect(REST_AFTER_MS).toBe(250);
    expect(TURN_LIMIT).toBe(1);
    expect(CEILING).toBe(4);
    expect(TRIAL_FRAMES).toBe(12);
    expect(OVER_IN_A_ROW).toBe(3);
    expect(BASE).toBeCloseTo(18.33, 2);
    expect(MOST).toBeCloseTo(23.81, 2);
    const rule = createStillRule(levels);
    const at = { now: 0, i: 0 };
    drive(rule, 120, () => 10, () => false, () => 'high', at); // 120 moving frames
    const start = at.now;
    const run = drive(rule, 200, (n) => 4 * n, () => true, () => 'high', at);
    const first = run.asked.findIndex((n) => n > 1);
    let t = start;
    for (let k = 0; k < first; k += 1) t += run.times[k]!;
    // The first quiet frame starts the wait: the still comes in the first frame REST_AFTER_MS after it.
    expect(t - start).toBeGreaterThanOrEqual(REST_AFTER_MS);
    expect(t - start - run.times[first - 1]!).toBeLessThan(REST_AFTER_MS);
    expect(run.asked[first]).toBe(2);
    expect(rule.report().resting).toBe(true);
  });

  it('asks with 1 in the very frame something moves, and waits the whole of REST_AFTER_MS again', () => {
    const rule = createStillRule(levels);
    const at = { now: 0, i: 0 };
    drive(rule, 100, () => 10, () => false, () => 'high', at);
    const rested = drive(rule, 300, (n) => 3 * n, () => true, () => 'high', at);
    expect(rested.asked[rested.asked.length - 1]).toBe(4);
    const moved = drive(rule, 1, (n) => 3 * n, () => false, () => 'high', at);
    expect(moved.asked).toEqual([1]);
    expect(rule.report().resting).toBe(false);
    const again = drive(rule, 20, () => 10, () => true, () => 'high', at); // 200 ms: not yet
    expect(new Set(again.asked)).toEqual(new Set([1]));
  });
});

describe('the still: when the picture rests, at slow steps', () => {
  // Decision (173), point 3: a page of half a second a frame (the software drawing of the build machine, 533 to
  // 542 ms measured) under the review word 4. The half second is counted from the first quiet frame, so the first
  // frame asked with 4 after a break comes no sooner than 500 ms after it, however the frames stand.
  const slow = (gapAfterBreak: number): { firstQuiet: number; firstFour: number; ones: number } => {
    const rule = createStillRule(levels, 4);
    let now = 0;
    for (let k = 0; k < 6; k += 1) {
      rule.ask(now, true, 'high');
      now += 540;
    }
    expect(rule.ask(now, true, 'high')).toBe(4); // it rests
    now += 540;
    expect(rule.ask(now, false, 'high')).toBe(1); // the break, in one frame
    expect(rule.report().resting).toBe(false);
    now += gapAfterBreak;
    const firstQuiet = now;
    let ones = 1;
    for (let k = 0; k < 20; k += 1) {
      const asked = rule.ask(now, true, 'high');
      if (asked === 4) return { firstQuiet, firstFour: now, ones };
      expect(asked).toBe(1);
      ones += 1;
      now += 540;
    }
    throw new Error('no frame was asked with 4 again');
  };

  it('frames 540 ms apart: after a break in one frame the first frame asked with 4 is the second quiet one, 540 ms after the first', () => {
    const run = slow(540);
    expect(run.firstFour - run.firstQuiet).toBeGreaterThanOrEqual(REST_AFTER_MS);
    expect(run.firstFour - run.firstQuiet).toBe(540);
    expect(run.ones).toBe(2); // the break's frame and the first quiet one
  });

  it('the first quiet frame close behind the break (212 ms), then 540 ms a frame: still no 4 sooner than 500 ms after it', () => {
    // As the tool's first run in a browser read it: a frame of 1 at 11 ms and one at 223 ms after the wheel, then 4.
    const run = slow(212);
    expect(run.firstFour - run.firstQuiet).toBeGreaterThanOrEqual(REST_AFTER_MS);
    expect(run.firstFour - run.firstQuiet).toBe(540);
    expect(run.ones).toBe(2);
  });

  it('a frame that falls 249 ms after the first quiet one is asked with 1, and the next with 4', () => {
    const rule = createStillRule(levels, 4);
    expect(rule.ask(0, false, 'high')).toBe(1);
    expect(rule.ask(100, true, 'high')).toBe(1); // the first quiet frame
    expect(rule.ask(349, true, 'high')).toBe(1); // 249 ms after it
    expect(rule.ask(350, true, 'high')).toBe(4); // 250 ms after it
  });
});

describe('the still: the count', () => {
  it('starts at 2 and is tried upward, 12 frames a trial, to the ceiling of 4', () => {
    const rule = createStillRule(levels);
    const at = { now: 0, i: 0 };
    drive(rule, 100, () => 8.3, () => false, () => 'high', at);
    const run = drive(rule, 200, (n) => (n === 1 ? 8.3 : 4 * n), () => true, () => 'high', at);
    const runs = runsOf(run.asked).filter(([n]) => n > 1);
    expect(runs.map(([n]) => n)).toEqual([2, 3, 4]);
    // The time of a frame is known in the frame after it: a trial of 12 frames is asked 12 times.
    expect(runs[0]![1]).toBe(TRIAL_FRAMES);
    expect(runs[1]![1]).toBe(TRIAL_FRAMES);
    expect(rule.report().closed).toBeNull();
  });

  it('the limit is the larger of the moving middle times 1.1 and 1000 over targetFps times 1.1', () => {
    for (const [moving, limit] of [
      [8.3, BASE], // a 120 Hz screen: a resting picture may run at the target rate
      [16.7, 16.7 * LIMIT_ROOM],
      [18.3, 18.3 * LIMIT_ROOM],
    ] as const) {
      const rule = createStillRule(levels);
      const at = { now: 0, i: 0 };
      drive(rule, 100, () => moving, () => false, () => 'high', at);
      drive(rule, 80, () => moving, () => true, () => 'high', at);
      expect(rule.report().limit).toBeCloseTo(limit, 6);
      expect(rule.report().limit!).toBeLessThanOrEqual(MOST);
    }
  });

  it('a page slower than 1000 over targetFps times 1.1 at 1 sample stays at 1', () => {
    const rule = createStillRule(levels);
    const at = { now: 0, i: 0 };
    drive(rule, 100, () => 18.5, () => false, () => 'high', at);
    const run = drive(rule, 400, () => 18.5, () => true, () => 'high', at);
    expect(new Set(run.asked)).toEqual(new Set([1]));
    expect(rule.report().resting).toBe(true);
    expect(rule.report().limit).toBeNull();
  });

  it('a page that was slow and comes fast at rest takes the still later', () => {
    const rule = createStillRule(levels);
    const at = { now: 0, i: 0 };
    drive(rule, 100, () => 20, () => false, () => 'high', at);
    const run = drive(rule, 200, (n) => 5 * n, () => true, () => 'high', at);
    expect(run.asked[run.asked.length - 1]).toBe(3); // 3 samples 15 ms, 4 samples 20 ms: over 18.33
    expect(rule.report().closed).toBe(4);
  });

  it('a trial whose middle time is over the limit goes one down, and that count is closed for the visit', () => {
    const rule = createStillRule(levels);
    const at = { now: 0, i: 0 };
    drive(rule, 100, () => 10, () => false, () => 'high', at);
    // 3 samples: two of three frames slow, never three in a row. The middle of 12 is over the limit.
    const cost = (n: number, i: number): number => (n === 1 ? 10 : n === 2 ? 14 : i % 3 === 2 ? 12 : 22);
    const run = drive(rule, 200, cost, () => true, () => 'high', at);
    expect(runsOf(run.asked).filter(([n]) => n > 1).map(([n, c]) => [n, c])).toEqual([
      [2, TRIAL_FRAMES],
      [3, TRIAL_FRAMES],
      [2, run.asked.filter((n) => n === 2).length - TRIAL_FRAMES],
    ]);
    expect(rule.report().closed).toBe(3);
    // The picture moves and rests again: 3 is not tried a second time.
    drive(rule, 5, cost, () => false, () => 'high', at);
    const again = drive(rule, 300, cost, () => true, () => 'high', at);
    expect(Math.max(...again.asked)).toBe(2);
  });

  it('three frames in a row over the limit end the trial at once', () => {
    const rule = createStillRule(levels);
    const at = { now: 0, i: 0 };
    drive(rule, 100, () => 10, () => false, () => 'high', at);
    const run = drive(rule, 200, (n) => (n === 1 ? 10 : 30), () => true, () => 'high', at);
    // The third slow frame is known in the frame after it: 2 is asked 3 times, then 1 for good.
    expect(runsOf(run.asked).filter(([n]) => n > 1)).toEqual([[2, OVER_IN_A_ROW]]);
    expect(rule.report().closed).toBe(2);
    expect(run.asked[run.asked.length - 1]).toBe(1);
  });

  it('a change of level opens the trials again, on the times of the new level', () => {
    const rule = createStillRule(levels);
    const at = { now: 0, i: 0 };
    const cost = (n: number): number => (n === 1 ? 10 : 30);
    drive(rule, 100, cost, () => false, () => 'high', at);
    drive(rule, 100, cost, () => true, () => 'high', at);
    expect(rule.report().closed).toBe(2);
    const low = drive(rule, 200, (n) => 3 * n, () => true, () => 'medium', at);
    expect(low.asked[0]).toBe(1); // the frame of the change
    expect(rule.report().closed).toBeNull();
    expect(low.asked[low.asked.length - 1]).toBe(4);
  });

  it('no still is tried before the level meter has had its first 90 frames of 1 sample', () => {
    const rule = createStillRule(levels);
    const run = drive(rule, 140, (n) => 8 * n);
    expect(run.asked.findIndex((n) => n > 1)).toBeGreaterThanOrEqual(levels.probeFrames);
  });

  it('the worst run of failed trials does not step the level down (the real level meter)', () => {
    const rule = createStillRule(levels);
    const meter = createLevelMeter(levels, 'high');
    const at = { now: 0, i: 0 };
    const changes: (string | null)[] = [];
    const feed = (run: Run): void => {
      for (const ms of run.times) {
        const next = meter.push(ms);
        if (next !== null) changes.push(next);
      }
    };
    feed(drive(rule, 200, () => 10, () => false, () => 'high', at));
    expect(meter.level).toBe('high');
    changes.length = 0;
    // A machine that turns slow the moment 4 is reached: every still frame from then is 400 ms on two frames of three.
    let slow = false;
    const cost = (n: number, i: number): number => {
      if (n === CEILING) slow = true;
      return n === 1 ? 10 : slow && i % 3 !== 2 ? 400 : 5;
    };
    const run = drive(rule, 600, cost, () => true, () => 'high', at);
    feed(run);
    const slowFrames = run.times.filter((ms) => ms > MOST).length;
    expect(slowFrames).toBeGreaterThan(0);
    expect(slowFrames).toBeLessThanOrEqual(3 * TRIAL_FRAMES);
    expect(3 * TRIAL_FRAMES).toBeLessThan(levels.probeFrames / 2);
    expect(rule.report().closed).toBe(2);
    expect(changes).toEqual([]);
    expect(meter.level).toBe('high');
  });

  it('the review word forces a count at rest, and 1 holds the rule off', () => {
    expect(stillFromAddress('?still=1')).toBe(1);
    expect(stillFromAddress('?look=all&still=4')).toBe(4);
    for (const no of ['', '?still=0', '?still=5', '?still=2.5', '?still=', '?still=on']) expect(stillFromAddress(no)).toBeNull();
    for (const forced of [1, 2, 3, 4]) {
      const rule = createStillRule(levels, forced);
      const at = { now: 0, i: 0 };
      drive(rule, 10, () => 40, () => false, () => 'medium', at);
      const run = drive(rule, 60, () => 40, () => true, () => 'medium', at); // 40 ms: the rule itself would stay at 1
      expect(run.asked[run.asked.length - 1]).toBe(forced);
      expect(drive(rule, 1, () => 40, () => false, () => 'medium', at).asked).toEqual([1]);
    }
  });

  it('at Low a resting picture is asked with 1 always: on a fast machine, and under the review word (row 129)', () => {
    expect(STILL_NEVER_AT).toBe('low');
    // A machine fast enough for 4 samples at the other levels (4 ms a sample): at Low it rests and stays at 1.
    const rule = createStillRule(levels);
    const fast = drive(rule, 400, (n) => 4 * n, () => true, () => 'low');
    expect(new Set(fast.asked)).toEqual(new Set([1]));
    expect(rule.report().resting).toBe(true);
    expect(rule.report().asked).toBe(1);
    // The same machine at Medium and at High takes the still: the rule is not held off for them.
    for (const level of ['medium', 'high'] as const) {
      const other = createStillRule(levels);
      expect(Math.max(...drive(other, 400, (n) => 4 * n, () => true, () => level).asked)).toBe(CEILING);
    }
    // The review word asks no more than 1 at Low either, so no address makes Low's page hold the buffer.
    for (const forced of [2, 3, 4]) {
      const held = createStillRule(levels, forced);
      expect(new Set(drive(held, 120, () => 4, () => true, () => 'low').asked)).toEqual(new Set([1]));
    }
    // A page that comes down to Low from a still goes back to 1 in that frame, and takes the still again above Low.
    const moved = createStillRule(levels);
    const at = { now: 0, i: 0 };
    expect(Math.max(...drive(moved, 400, (n) => 4 * n, () => true, () => 'medium', at).asked)).toBe(CEILING);
    expect(new Set(drive(moved, 200, (n) => 4 * n, () => true, () => 'low', at).asked)).toEqual(new Set([1]));
    expect(Math.max(...drive(moved, 400, (n) => 4 * n, () => true, () => 'medium', at).asked)).toBeGreaterThan(1);
  });

  it('a count set while the page runs stands as the review word does, from the next frame, and not at Low (row 129)', () => {
    // A machine as slow as software drawing (200 ms a frame of one sample): the rule never takes a still by itself.
    const rule = createStillRule(levels);
    const at = { now: 0, i: 0 };
    const cost = (n: number): number => 200 * n;
    expect(new Set(drive(rule, 60, cost, () => true, () => 'medium', at).asked)).toEqual(new Set([1]));
    // 1 holds the rule off; 2 asks a resting picture with 2 in the very next frame, since the picture rests already.
    rule.force(1);
    expect(new Set(drive(rule, 20, cost, () => true, () => 'medium', at).asked)).toEqual(new Set([1]));
    rule.force(2);
    expect(drive(rule, 5, cost, () => true, () => 'medium', at).asked).toEqual([2, 2, 2, 2, 2]);
    expect(rule.report()).toMatchObject({ asked: 2, resting: true });
    // Anything that moves takes it to 1 in that frame, as with the word.
    expect(drive(rule, 1, cost, () => false, () => 'medium', at).asked).toEqual([1]);
    // At Low the count set asks 1 all the same, and above Low it stands again.
    expect(new Set(drive(rule, 30, cost, () => true, () => 'low', at).asked)).toEqual(new Set([1]));
    expect(drive(rule, 30, cost, () => true, () => 'high', at).asked.slice(-1)).toEqual([2]);
    // null gives the rule back to itself: on this machine that is 1.
    rule.force(null);
    expect(new Set(drive(rule, 40, cost, () => true, () => 'high', at).asked)).toEqual(new Set([1]));
    // On a fast machine 1 holds the rule off through a rest it would have taken, and null lets it climb again.
    const fast = createStillRule(levels);
    const then = { now: 0, i: 0 };
    fast.force(1);
    expect(new Set(drive(fast, 400, (n) => 4 * n, () => true, () => 'high', then).asked)).toEqual(new Set([1]));
    fast.force(null);
    expect(Math.max(...drive(fast, 400, (n) => 4 * n, () => true, () => 'high', then).asked)).toBe(CEILING);
  });

  it('the entry that sets it takes a whole count from 1 to 4 or null, and a page that is not live is asked with 1', () => {
    for (const bad of [0, 5, 1.5, Number.NaN]) expect(() => forceStill(bad), String(bad)).toThrow(/a whole number from 1 to 4 or null/);
    // No live page here: the count is kept for the rule's making, and the newest frame was asked with 1.
    expect(forceStill(2)).toBe(2);
    expect(stillAsked()).toBe(1);
    expect(forceStill(null)).toBeNull();
    const rest = readFileSync('src/app/rest.ts', 'utf8');
    expect(rest).toContain('createStillRule(levels, ahead !== undefined ? ahead : stillFromAddress(location.search))');
  });

  it('the middle of a list is its median', () => {
    expect(middle([3, 1, 2])).toBe(2);
    expect(middle([4, 1, 3, 2])).toBe(2.5);
  });
});

const whole: StillMoment = { tree: {}, room: {}, strands: [{ of: {}, from: 0, to: 1 }], ornaments: [], garland: {}, topper: {}, base: {}, come: { lights: 1, ornaments: 1, garland: 1, topper: 1, base: 1 }, turn: 0, dark: 0, fade: null };
const seen = (over: Partial<Seen> = {}): Seen => ({ hand: false, turn: 30, tilt: 5, closer: 0.2, step: 'ornaments', lightsOut: false, photo: false, photoFrame: 'hd', guide: null, moment: whole, lamps: 100, waits: false, level: 'high', width: 1440, height: 900, ...over });

describe('the still: what is quiet', () => {
  const dt = 1 / 60;
  it('the same frame twice is quiet, and the first frame is not', () => {
    expect(quiet(seen(), seen(), dt)).toBe(true);
    expect(quiet(null, seen(), dt)).toBe(false);
    expect(quiet(seen(), seen(), 0)).toBe(false);
  });

  it('the sway goes on at rest: 2 degrees each way in 24 s is under 1 degree a second at its fastest', () => {
    const fastest = (2 * 2 * Math.PI) / 24; // degrees a second, where the sway crosses its middle
    expect(fastest).toBeLessThan(TURN_LIMIT);
    expect(quiet(seen(), seen({ turn: 30 + fastest * dt }), dt)).toBe(true);
    expect(quiet(seen({ turn: 359.999 }), seen({ turn: 0.004 }), dt)).toBe(true); // over the seam of the circle
  });

  it('each thing of the list breaks the rest', () => {
    const breaks: Partial<Seen>[] = [
      { hand: true },
      { waits: true },
      { turn: 30 + 1.2 * dt },
      { turn: 29 },
      { tilt: 5 - 1.2 * dt },
      { closer: 0.21 },
      { step: 'lights' },
      { lightsOut: true },
      { photo: true },
      { photoFrame: 'tall' },
      { guide: [0, 0, 100, 100] },
      { lamps: 99.5 },
      { level: 'medium' },
      { width: 1439 },
      { height: 901 },
      { moment: { ...whole, turn: 0.1 } },
    ];
    for (const b of breaks) expect(quiet(seen(), seen(b), dt), JSON.stringify(b)).toBe(false);
    expect(quiet(seen({ guide: [0, 0, 100, 100] }), seen({ guide: [0, 0, 100, 100] }), dt)).toBe(true);
    expect(quiet(seen({ guide: [0, 0, 100, 100] }), seen({ guide: [0, 0, 100, 101] }), dt)).toBe(false);
  });

  it('a cue in play is a moment that differs from the one before', () => {
    expect(sameMoment(whole, whole)).toBe(true);
    expect(sameMoment(whole, { ...whole, come: { ...whole.come } })).toBe(true);
    expect(sameMoment(whole, null)).toBe(false);
    const plays: Partial<StillMoment>[] = [
      { tree: {} },
      { room: {} },
      { ornaments: [] },
      { garland: {} },
      { topper: {} },
      { base: {} },
      { dark: 0.2 },
      { fade: 0.5 },
      { strands: [] },
      { strands: [{ of: whole.strands[0]!.of, from: 0, to: 0.5 }] },
      { strands: [{ of: {}, from: 0, to: 1 }] },
      { come: { ...whole.come, garland: 0.4 } },
      // A part that is new in the later moment and comes whole at once.
      { come: { ...whole.come, snow: 1 } },
      // A part that is gone from the later moment.
      { come: Object.fromEntries(Object.entries(whole.come).slice(1)) },
    ];
    for (const p of plays) expect(sameMoment(whole, { ...whole, ...p }), Object.keys(p).join()).toBe(false);
    // And the other way round: the earlier moment is the one that lacks the part.
    expect(sameMoment({ ...whole, come: Object.fromEntries(Object.entries(whole.come).slice(1)) }, whole)).toBe(false);
    expect(Object.keys(whole.come).length).toBeGreaterThan(1);
  });
});

describe('the still: the page', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });
  /** A page that is enough for the one call: a body, a root, a window and a canvas that keep their listeners. */
  const pageOf = (mode: string, search = ''): { root: { dataset: Record<string, string> }; canvas: HTMLElement; fire: (on: 'canvas' | 'window', type: string, id?: number) => void; loader: { there: boolean } } => {
    const heard: Record<string, ((e: { pointerId: number }) => void)[]> = {};
    const listen = (on: string) => (type: string, call: (e: { pointerId: number }) => void) => void (heard[`${on} ${type}`] ??= []).push(call);
    const root = { dataset: {} as Record<string, string> };
    const loader = { there: false };
    vi.stubGlobal('document', { body: { dataset: { mode } }, getElementById: (id: string) => (id === 'app' ? root : id === 'loader' && loader.there ? {} : null) });
    vi.stubGlobal('window', { innerWidth: 1440, innerHeight: 900, addEventListener: listen('window') });
    vi.stubGlobal('location', { search });
    return { root, canvas: { addEventListener: listen('canvas') } as unknown as HTMLElement, fire: (on, type, id = 1) => (heard[`${on} ${type}`] ?? []).forEach((call) => call({ pointerId: id })), loader };
  };
  const scene = { view: { step: 'ornaments', lightsOut: false, photo: false, photoFrame: 'hd', turn: 0, tilt: 0, closer: 0 }, moment: whole, lamps: 100, ready: () => null };

  it('on the live page it marks the count on the root, and a hand on the tree takes it back to 1 in that frame', async () => {
    const { stillSamples } = await import('../src/app/rest');
    const p = pageOf('live');
    let now = 0;
    let asked = 1;
    const frame = (): number => {
      asked = stillSamples(now, 'high', scene, levels, p.canvas);
      now += 4 * asked;
      return asked;
    };
    for (let i = 0; i < 400; i += 1) frame();
    expect(asked).toBe(4);
    expect(p.root.dataset.samples).toBe('4');
    p.fire('canvas', 'pointerdown');
    expect(frame()).toBe(1);
    expect(p.root.dataset.samples).toBe('1');
    for (let i = 0; i < 300; i += 1) frame(); // held: no rest while the pointer is down
    expect(asked).toBe(1);
    p.fire('window', 'pointerup');
    for (let i = 0; i < 300; i += 1) frame();
    expect(asked).toBe(4);
    p.fire('canvas', 'wheel');
    expect(frame()).toBe(1);
    for (let i = 0; i < 300; i += 1) frame();
    expect(asked).toBe(4);
    p.fire('canvas', 'keydown');
    expect(frame()).toBe(1);
    for (let i = 0; i < 300; i += 1) frame();
    p.loader.there = true; // the preloader stands: no still
    expect(frame()).toBe(1);
    for (let i = 0; i < 300; i += 1) frame();
    expect(asked).toBe(1);
  });

  it('a level set through the page entry is read from the scene, and opens the trials again', async () => {
    const { stillSamples } = await import('../src/app/rest');
    const p = pageOf('live');
    const held: { level: 'high' | 'medium' } = { level: 'high' }; // not to Low: Low takes no still (row 129)
    const leveled = { ...scene, get level() { return held.level; } };
    let now = 0;
    let asked = 1;
    const frame = (): number => {
      asked = stillSamples(now, 'high', leveled, levels, p.canvas);
      now += asked === 1 ? 5 : 30; // every still is too slow
      return asked;
    };
    for (let i = 0; i < 400; i += 1) frame();
    expect(asked).toBe(1); // 2 was tried and closed
    held.level = 'medium';
    expect(frame()).toBe(1);
    let most = 0;
    for (let i = 0; i < 300; i += 1) most = Math.max(most, frame());
    expect(most).toBe(2); // tried again at the new level
  });

  it('on a page that is not the live page it is always 1, and nothing is marked or listened to', async () => {
    const { stillSamples } = await import('../src/app/rest');
    const p = pageOf('capture', '?still=4');
    for (let i = 0; i < 400; i += 1) expect(stillSamples(i * 10, 'high', scene, levels, p.canvas)).toBe(1);
    expect(p.root.dataset.samples).toBeUndefined();
  });

  it('a phone\'s page says rest of a quiet frame of 1 sample at Low and Medium, and at High it does not (decision (1190), A.1)', async () => {
    // still=1 holds every frame at 1 sample, as a slow page's frames are: the word is then the level's side alone.
    for (const [level, said] of [['low', 'rest'], ['medium', 'rest'], ['high', 'move']] as const) {
      vi.resetModules();
      const { stillSamples, stillMark, restReport } = await import('../src/app/rest');
      const p = pageOf('live', '?still=1');
      expect(stillMark()).toBe('move');
      const words: string[] = [];
      for (let i = 0; i < 100; i += 1) {
        expect(stillSamples(i * 16, level, scene, levels, p.canvas)).toBe(1);
        words.push(stillMark());
      }
      // The report's own word of a rest stays the desk's (decision (1190), A.2 c): false on a phone, as before.
      expect(restReport()!.resting, level).toBe(false);
      expect(words[0], level).toBe('move');
      expect(words[words.length - 1], level).toBe(said);
      // A hand on the tree: the next frame is a move at every level.
      p.fire('canvas', 'pointerdown');
      stillSamples(100 * 16, level, scene, levels, p.canvas);
      expect(stillMark(), level).toBe('move');
      vi.unstubAllGlobals();
    }
  });

  it('the meter weighs no lifted frame nor the frame after it; a phone\'s resting frame with no lift is weighed as before (decision (1190), A.2)', async () => {
    vi.resetModules();
    const { stillSamples, stillMark, pageLifted, pageMoved, pageSteady } = await import('../src/app/rest');
    const p = pageOf('live', '?still=1');
    // The loop's own line, with the fir's word of the frame before handed in.
    const weighed = (word: unknown): boolean => !pageLifted(word) && pageSteady() && pageMoved();
    let now = 0;
    const frame = (): void => {
      stillSamples(now, 'low', scene, levels, p.canvas);
      now += 16;
    };
    for (let i = 0; i < 100; i += 1) frame();
    // The page rests, with 1 sample, and its word is rest: with no word from the fir the frame is weighed, as today.
    expect(stillMark()).toBe('rest');
    expect(weighed(undefined)).toBe(true);
    expect(weighed(false)).toBe(true);
    // A word that is not true is no lift.
    expect(weighed('true')).toBe(true);
    expect(weighed(1)).toBe(true);
    // Lifted frames: none is weighed; nor is the one frame after the last of them; the next is.
    frame();
    expect(weighed(true)).toBe(false);
    frame();
    expect(weighed(true)).toBe(false);
    frame();
    expect(weighed(false)).toBe(false);
    frame();
    expect(weighed(false)).toBe(true);
    // The word is taken though the page is not steady, so a lifted frame is never forgotten.
    expect(pageLifted(true)).toBe(true);
    expect(pageLifted(undefined)).toBe(true);
    expect(pageLifted(undefined)).toBe(false);
  });

  it('a slow phone at rest steps down as before with no lift, and keeps its level while every resting frame is lifted (the real level meter)', async () => {
    const run = async (lifted: boolean): Promise<string | null> => {
      vi.resetModules();
      const { stillSamples, pageLifted, pageMoved, pageSteady } = await import('../src/app/rest');
      const p = pageOf('live', '?still=1');
      const meter = createLevelMeter(levels, 'medium', { sharp: false, fine: false, devicePixelRatio: () => 1 });
      let now = 0;
      let last = -1;
      let went: string | null = null;
      for (let i = 0; i < 400; i += 1) {
        if (last >= 0) {
          const next = meter.push(now - last, !pageLifted(i > 30 ? lifted : false) && pageSteady() && pageMoved());
          if (next !== null) went = next;
        }
        last = now;
        stillSamples(now, went === 'low' ? 'low' : 'medium', scene, levels, p.canvas);
        now += 60;
      }
      vi.unstubAllGlobals();
      return went;
    };
    expect(await run(false)).toBe('low');
    expect(await run(true)).toBeNull();
  });

  it('the review word of the address: still=1 holds the rule off on the live page', async () => {
    const { stillSamples } = await import('../src/app/rest');
    const p = pageOf('live', '?still=1');
    let asked = 0;
    for (let i = 0; i < 400; i += 1) asked = Math.max(asked, stillSamples(i * 4, 'high', scene, levels, p.canvas));
    expect(asked).toBe(1);
  });
});

describe('the still: the two lines of src/main.ts', () => {
  const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
  it('the live frame is asked with the count of src/app/rest.ts, and nowhere with a fixed 1', () => {
    // Since decision (850) a desk page's frame comes from restFrame, which asks the same rule; a phone's from stillSamples as before.
    expect(main.split("import { DOOR_WAITS_FINEST, FINEST_WAITS_READY, createDoor, doorFromAddress, finestFromAddress, finestOpen, pageLifted, pageMoved, pageSteady, restFloor, restFrame, restReport, stillMark, stillSamples } from './app/rest';").length - 1).toBe(1);
    expect(main.split('stillSamples(').length - 1).toBe(1);
    expect(main.split('restFrame(').length - 1).toBe(1);
    expect(main).toContain('const samples = rest ? rest.samples : stillSamples(now, level, scene, config.levels, canvas, drawnRatio);');
    expect(main).toContain('renderer.render(scene, { time: t, shutter: 0, samples, frameIndex: frames });');
    expect(main).not.toMatch(/samples:\s*1\b/);
  });
  it('the review word is read in src/app/rest.ts, not in src/main.ts', () => {
    expect(main).not.toMatch(/['"]still['"]/);
    expect(readFileSync(new URL('../src/app/rest.ts', import.meta.url), 'utf8')).toContain('REVIEW WORD');
  });
});

// Rows 130 and 137: the tool's check of the bytes holds on one finding (less at 1 by exactly the buffer), names the
// same number when it finds it, and fails on that and on anything else.
describe('the bytes of the page of 1 sample beside the page of 4 (rows 130 and 137)', () => {
  const size = { width: 1440, height: 900 };
  const buffer = 1440 * 900 * 8;
  const at4 = { bytes: 80_000_000, bufferBytes: 30_000_000 };
  it('the same number is named and fails since row 137: the buffer is held on the page of one sample too', () => {
    const r = stillBuffer({ ...at4 }, at4, size, size);
    expect(r).toMatchObject({ ok: false, found: 'same' });
    expect(r.told).toContain('THE SAME NUMBER, A FAIL SINCE ROW 137');
  });
  it('the numbers measured on the 36th batch (9ab75a8) hold, and the same page before 58b802b fails', () => {
    const at1440 = { bytes: 32_831_196, bufferBytes: 5_184_000 };
    expect(stillBuffer({ bytes: 22_463_196, bufferBytes: 5_184_000 }, at1440, size, size)).toMatchObject({ ok: true, found: 'less' });
    expect(stillBuffer({ ...at1440 }, at1440, size, size)).toMatchObject({ ok: false, found: 'same' });
  });
  it('less at 1 by exactly width by height by 8 bytes: the buffer made by the first frame of more than one sample', () => {
    const r = stillBuffer({ bytes: at4.bytes - buffer, bufferBytes: at4.bufferBytes }, at4, size, size);
    expect(r).toMatchObject({ ok: true, found: 'less' });
    expect(r.told).toContain(`the buffer is ${buffer} bytes`);
    expect(buffer).toBe(10_368_000);
    // The look builder's own number: 2400 by 1350 is 24.72 MB.
    expect(((2400 * 1350 * 8) / 1024 / 1024).toFixed(2)).toBe('24.72');
  });
  it('anything else fails: a byte off, more at 1, other render buffers, two sizes, a page not read', () => {
    expect(stillBuffer({ bytes: at4.bytes - buffer + 1, bufferBytes: at4.bufferBytes }, at4, size, size)).toMatchObject({ ok: false, found: null });
    expect(stillBuffer({ bytes: at4.bytes - 1, bufferBytes: at4.bufferBytes }, at4, size, size).ok).toBe(false);
    expect(stillBuffer({ bytes: at4.bytes + buffer, bufferBytes: at4.bufferBytes }, at4, size, size).ok).toBe(false);
    expect(stillBuffer({ bytes: at4.bytes, bufferBytes: at4.bufferBytes - 4 }, at4, size, size).ok).toBe(false);
    expect(stillBuffer({ bytes: at4.bytes - buffer, bufferBytes: at4.bufferBytes }, at4, { width: 1280, height: 720 }, size).ok).toBe(false);
    expect(stillBuffer(null, at4, size, size).ok).toBe(false);
    expect(stillBuffer({ ...at4 }, at4, null, size).ok).toBe(false);
  });
  it('the tool asks it of the two pages and holds no other word on those bytes', () => {
    const tool = readFileSync(new URL('../tools/ui-rest.mjs', import.meta.url), 'utf8');
    expect(tool).toContain('const found = stillBuffer(bytes1, bytes4, drawn1, drawn4);');
    expect(tool).not.toContain('the same number, or less');
    expect(tool).not.toContain('bytes1.bytes === bytes4.bytes');
  });
});
