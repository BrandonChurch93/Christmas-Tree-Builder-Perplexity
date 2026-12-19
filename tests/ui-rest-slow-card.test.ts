// Ruling (1677), point 2: at the laptop size by mouse, High, the sway on, under software drawing (a frame costs 6 to
// 27 s there) the page's word resting read false in every row, also 124 s after the last touch. This file reads the
// answer from the rule of src/app/rest.ts as it stands; nothing of the rule is changed.
// THE ANSWER: on a page that names no level it is the slow machine's doing by rule, decision (854), point 3 (written
// at RestPage.probing in src/app/rest.ts): the level meter counts no frame longer than LONGEST_FRAME_MS, so it never
// has its first frames, the page is never told a level, and no rest begins. Neither the sway nor the long frame holds
// the still's own rule off: with a level named in the address the same machine rests from its second quiet frame.
// A machine here is the milliseconds a frame takes. No browser is opened.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadConfig } from '../src/core/config';
import { DRIFT_PERIOD, DRIFT_TURN } from '../src/app/easing';
import { LONGEST_FRAME_MS, SHARP_LONG_RUN, createLevelMeter, type Rung } from '../src/scenes/levels';
import type { LevelName } from '../src/core/config';
import { REST_AFTER_MS, TURN_LIMIT, createStillRule, quiet, type RestMake, type Seen, type StillMoment } from '../src/app/rest';

const levels = loadConfig().levels;
const whole: StillMoment = { tree: {}, room: {}, strands: [{ of: {}, from: 0, to: 1 }], ornaments: {}, garland: {}, topper: {}, base: {}, come: { tree: 1, garland: 1 }, turn: 0, dark: 0, fade: null };
/** The frames of the software card of ruling (1677): 6 to 27 s, one after the other. */
const slow = (i: number): number => 6000 + ((i * 7) % 22) * 1000;
/** The sway's turn at a time in seconds (src/app/easing.ts: DRIFT_TURN degrees each way, once round in DRIFT_PERIOD s). */
const sway = (s: number): number => DRIFT_TURN * Math.sin((2 * Math.PI * s) / DRIFT_PERIOD);

describe('ruling (1677), 2: neither the sway nor a long frame holds the still\'s own rule off', () => {
  const seenAt = (turn: number): Seen => ({ hand: false, turn, tilt: 0, closer: 1, step: 'Ornaments', lightsOut: false, photo: false, photoFrame: 'hd', guide: null, moment: whole, lamps: 100, waits: false, level: 'high', width: 1440, height: 900, ratio: 1 });

  it('the sway between two frames 6 to 27 s apart is quiet: at most 4 degrees in 6 s, under 1 degree a second', () => {
    expect(TURN_LIMIT).toBe(1);
    let most = 0;
    let t = 0;
    for (let i = 0; i < 200; i += 1) {
      const ms = slow(i);
      const before = seenAt((sway(t) + 360) % 360);
      const now = seenAt((sway(t + ms / 1000) + 360) % 360);
      const turned = Math.abs(((now.turn - before.turn + 540) % 360) - 180);
      most = Math.max(most, turned);
      expect(quiet(before, now, ms / 1000)).toBe(true);
      t += ms / 1000;
    }
    // The walk's own reading: the turn moved 1 to 3 degrees between rows. The sway's whole swing is 4.
    expect(most).toBeGreaterThan(1);
    expect(most).toBeLessThanOrEqual(2 * DRIFT_TURN);
    // The same swing in under 4 s would be a turn: the limit is a rate, not a distance.
    expect(quiet(seenAt(358), seenAt(2), 3.9)).toBe(false);
  });

  it('the rule rests from its second quiet frame however long the frames are, and asks them with 1 sample', () => {
    const rule = createStillRule(levels);
    let now = 0;
    const asked: number[] = [];
    const rested: boolean[] = [];
    for (let i = 0; i < 30; i += 1) {
      asked.push(rule.ask(now, i > 0, 'high'));
      rested.push(rule.report().resting);
      now += slow(i);
    }
    // Frame 0 has no frame before it; frame 1 is the first quiet one; from frame 2 the quiet has lasted REST_AFTER_MS.
    expect(slow(1)).toBeGreaterThan(REST_AFTER_MS);
    expect(rested.slice(0, 2)).toEqual([false, false]);
    expect(rested.slice(2).every((r) => r)).toBe(true);
    // No frame was short enough to be counted, so no count over 1 is tried: the samples read 1, as the walk read them.
    expect(asked.every((n) => n === 1)).toBe(true);
    expect(rule.report().movingMiddle).toBeNull();
  });
});

describe('ruling (1677), 2: the page\'s word resting on a card whose every frame is longer than half a second', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });
  const pageOf = (): HTMLElement => {
    const root = { dataset: {} as Record<string, string> };
    vi.stubGlobal('document', { body: { dataset: { mode: 'live' } }, getElementById: (id: string) => (id === 'app' ? root : null) });
    vi.stubGlobal('window', { innerWidth: 1440, innerHeight: 900, addEventListener: () => undefined });
    vi.stubGlobal('location', { search: '' });
    return { addEventListener: () => undefined } as unknown as HTMLElement;
  };
  /**
   * A desk page driven as the loop of src/main.ts drives it, the sway on. `named`: the address names High, so the
   * page has no meter (src/main.ts: the meter is made only where no level is named).
   */
  const visit = async (cost: (i: number) => number, named: boolean, devicePixelRatio = 1, start: LevelName = 'high') => {
    const { restFrame, restReport, pageLifted, pageMoved, pageSteady } = await import('../src/app/rest');
    const canvas = pageOf();
    const meter = named ? null : createLevelMeter(levels, start, { sharp: devicePixelRatio > 1, fine: true, devicePixelRatio: () => devicePixelRatio });
    const moving: Rung = { level: start, sharp: meter?.sharp ?? false };
    let told = moving.level;
    const view = { step: 'Ornaments', lightsOut: false, photo: false, photoFrame: 'hd', turn: 0, tilt: 0, closer: 1 };
    const scene = { view, moment: whole, lamps: 100, ready: () => null, get level() { return told; } };
    let now = 0;
    let last = -1;
    let i = 0;
    const seen: { make: RestMake; samples: number; resting: boolean }[] = [];
    const frame = (): void => {
      if (meter && last >= 0) {
        const next = meter.push(now - last, !pageLifted(undefined) && pageSteady() && pageMoved());
        if (next !== null) {
          moving.level = next;
          moving.sharp = meter.sharp;
        }
      }
      last = now;
      view.turn = (sway(now / 1000) + 360) % 360;
      const f = restFrame(now, scene, levels, canvas, { moving: { ...moving }, ratio: 1, at: { named, sharp: devicePixelRatio > 1, devicePixelRatio }, probing: meter !== null && meter.level === null, own: told !== moving.level });
      told = f.make.level;
      seen.push({ make: f.make, samples: f.samples, resting: restReport()!.resting });
      now += cost(i);
      i += 1;
    };
    return { meter, frame, seen, clock: () => now };
  };

  it('no level named, a screen of 1: the meter counts none of its frames, is never told a level, and the page never rests (decision (854), 3)', async () => {
    const v = await visit(slow, false);
    for (let k = 0; k < 40; k += 1) v.frame();
    // Over ten minutes of the visit, and well past the walk's 124 s.
    expect(v.clock()).toBeGreaterThan(600_000);
    expect(slow(0)).toBeGreaterThan(LONGEST_FRAME_MS);
    expect(v.meter!.counted).toBe(0);
    expect(v.meter!.level).toBeNull();
    expect(v.seen.every((f) => !f.resting)).toBe(true);
    expect(v.seen.every((f) => f.make.mark === 'move' && f.samples === 1)).toBe(true);
  });

  it('the same machine with High named in the address: it rests from its second quiet frame, with 1 sample', async () => {
    const v = await visit(slow, true);
    for (let k = 0; k < 40; k += 1) v.frame();
    expect(v.meter).toBeNull();
    expect(v.seen.slice(0, 2).map((f) => f.resting)).toEqual([false, false]);
    expect(v.seen.slice(2).every((f) => f.resting)).toBe(true);
    expect(v.seen.every((f) => f.samples === 1)).toBe(true);
    // Its resting make is over the floor of 5 pictures a second and is closed: it rests in its moving frame.
    expect(v.seen[v.seen.length - 1]!.make.mark).toBe('move');
  });

  it('a visitor\'s card loses nothing by it: with frames of 400 ms the meter has its first frames and the page rests', async () => {
    const v = await visit(() => 400, false);
    for (let k = 0; k < 2 * levels.probeFrames && v.meter!.level === null; k += 1) v.frame();
    expect(v.meter!.counted).toBe(levels.probeFrames);
    expect(v.meter!.level).not.toBeNull();
    // Until then every frame was a moving one: the meter's first frames, 36 s of the visit at this rate.
    expect(v.seen.every((f) => !f.resting)).toBe(true);
    for (let k = 0; k < 6; k += 1) v.frame();
    expect(v.seen[v.seen.length - 1]!.resting).toBe(true);
  });

  it('the bar is the frame\'s length alone: 501 ms a frame never rests, 500 ms does', async () => {
    const over = await visit(() => LONGEST_FRAME_MS + 1, false);
    for (let k = 0; k < 3 * levels.probeFrames; k += 1) over.frame();
    expect(over.meter!.level).toBeNull();
    expect(over.seen.every((f) => !f.resting)).toBe(true);
    vi.resetModules();
    const at = await visit(() => LONGEST_FRAME_MS, false);
    for (let k = 0; k < levels.probeFrames + 8; k += 1) at.frame();
    expect(at.meter!.level).not.toBeNull();
    expect(at.seen[at.seen.length - 1]!.resting).toBe(true);
  });

  it('High has no sharp rung (its own ratio is the sharp start\'s), so on a screen of 2 the slow card at High never rests either', async () => {
    expect(levels.sharpStartRatio).toBe(levels.high.pixelRatioMax);
    const v = await visit(slow, false, 2);
    for (let k = 0; k < 40; k += 1) v.frame();
    expect(v.meter!.counted).toBe(0);
    expect(v.meter!.level).toBeNull();
    expect(v.seen.every((f) => !f.resting)).toBe(true);
  });

  it('where the page started at Medium on a screen of 2 it is on a sharp rung: SHARP_LONG_RUN long frames step it one rung down, it is told a level by that, and then rests', async () => {
    expect(levels.sharpStartRatio).toBeGreaterThan(levels.medium.pixelRatioMax);
    const v = await visit(slow, false, 2, 'medium');
    for (let k = 0; k < 4 * SHARP_LONG_RUN && v.meter!.level === null; k += 1) v.frame();
    // The first frame has none before it, and the frames up to a steady, moved page are left out of the run.
    expect(v.seen.length).toBeLessThanOrEqual(SHARP_LONG_RUN + 3);
    expect(v.meter!.counted).toBe(0);
    expect(v.meter!.level).toBe('medium');
    expect(v.meter!.sharp).toBe(false);
    for (let k = 0; k < 6; k += 1) v.frame();
    expect(v.seen[v.seen.length - 1]!.resting).toBe(true);
  });
});
