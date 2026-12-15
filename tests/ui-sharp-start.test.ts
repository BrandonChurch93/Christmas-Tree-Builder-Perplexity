// Row 157 of kit/REQUESTS.md: the sharp start, the meter on a quiet page, and the page says what it draws at;
// with (f) a fine pointer gives up its sharpness last, (g) its bar, (h) the canvas follows the screen, (i) the
// Mac's shapes and the 4K. The rule is src/scenes/levels.ts; the page's parts are src/app/sharp.ts, src/app/rest.ts,
// src/app/probe.ts and src/ui/units.ts.
import { describe, expect, it } from 'vitest';
import { loadConfig, type LevelName } from '../src/core/config';
import { LONGEST_FRAME_MS, SHARP_LONG_RUN, barFor, canvasFor, createLevelMeter, ladder, pixelRatioFor, startLevel, type LevelMeter } from '../src/scenes/levels';
import { followScreen, sharpFromAddress } from '../src/app/sharp';
import { createStillRule, quiet, steady, type Seen, type StillMoment } from '../src/app/rest';
import { probeSharp, probeStart, probeText, readProbeText, type ProbeResult } from '../src/app/probe';
import { mountDrawnAt } from '../src/ui/units';
import { copy } from '../src/ui/copy';

const config = loadConfig();
const L = config.levels;
const at = (fps: number, n = L.probeFrames): number[] => Array.from({ length: n }, () => 1000 / fps);

/** Feeds a meter frames at a rate and tells every change as "level@ratio" on a screen of `dpr`. */
function run(meter: LevelMeter, fps: number, frames: number, dpr: number, quietPage = true): string[] {
  const said: string[] = [];
  for (const ms of at(fps, frames)) {
    const next = meter.push(ms, quietPage);
    if (next !== null) said.push(`${next}@${pixelRatioFor(L, next, dpr, meter.sharp)}`);
  }
  return said;
}

describe('row 157, the numbers of the config', () => {
  it('names the sharp start, the fine pointer\'s bar and the cap beside the levels', () => {
    expect(L.sharpStartRatio).toBe(2);
    expect(L.stepDownBelowFpsFine).toBe(30);
    expect(L.stepDownBelowFps).toBe(42);
    expect(L.maxCanvasPixels).toBe(3840 * 2160);
    expect([L.high.pixelRatioMax, L.medium.pixelRatioMax, L.low.pixelRatioMax]).toEqual([2, 1.5, 1.25]);
    expect(barFor(L)).toBe(42);
    expect(barFor(L, true)).toBe(30);
  });
});

describe('row 157, bar (b) and (i): the canvas at the start', () => {
  const size = (level: LevelName, dpr: number, w: number, h: number, sharp = true): string => {
    const c = canvasFor(L, level, dpr, w, h, sharp);
    return `${c.width} by ${c.height}`;
  };
  it('a phone, an upright tablet and a laptop', () => {
    expect(size('low', 3, 390, 844)).toBe('780 by 1688');
    expect(size('medium', 2, 834, 1194)).toBe('1668 by 2388');
    expect(size('high', 2, 1440, 900)).toBe('2880 by 1800');
    // As before row 157 where the level is named and no word asks the sharp start.
    expect(size('low', 3, 390, 844, false)).toBe('487 by 1055');
    expect(size('medium', 2, 834, 1194, false)).toBe('1251 by 1791');
    expect(size('high', 2, 1440, 900, false)).toBe('2880 by 1800');
  });
  it('the Mac\'s shapes and the 4K at High: the screen\'s real pixels to one', () => {
    expect(size('high', 2, 1440, 900)).toBe('2880 by 1800');
    expect(size('high', 2, 1728, 1117)).toBe('3456 by 2234');
    expect(size('high', 2, 1920, 1080)).toBe('3840 by 2160');
    expect(size('high', 1, 3840, 2160)).toBe('3840 by 2160');
  });
  it('at a device ratio of 1 nothing moves, whatever the level, the window and the start', () => {
    for (const level of ['high', 'medium', 'low'] as const) {
      for (const [w, h] of [[1920, 1080], [1440, 900], [1194, 834], [834, 1194], [390, 844], [3840, 2160], [5120, 2880]] as const) {
        for (const sharp of [false, true]) expect(canvasFor(L, level, 1, w, h, sharp)).toEqual({ width: w, height: h, ratio: 1 });
      }
      expect(pixelRatioFor(L, level, 1, true)).toBe(1);
      expect(pixelRatioFor(L, level, 1)).toBe(1);
    }
  });
  it('THE CAP: no canvas over 3840 by 2160 real pixels, and never under 1 to 1 for the cap\'s sake', () => {
    // A 5K screen's whole window at a ratio of 2 would be 5120 by 2880: it is drawn at 1.5 to 1.
    expect(canvasFor(L, 'high', 2, 2560, 1440, true)).toEqual({ width: 3840, height: 2160, ratio: 1.5 });
    const six = canvasFor(L, 'high', 2, 3008, 1692, true);
    expect(six.width * six.height).toBeLessThanOrEqual(L.maxCanvasPixels);
    expect(six.ratio).toBeGreaterThan(1.27);
    expect(six.ratio).toBeLessThan(1.28);
    // The largest of (i) is at the cap and not over it.
    expect(canvasFor(L, 'high', 2, 1920, 1080, true).ratio).toBe(2);
    expect(canvasFor(L, 'high', 1.5, 3840, 2160, true)).toEqual({ width: 3840, height: 2160, ratio: 1 });
  });
});

describe('row 157, bar (c): the order of the steps', () => {
  const names = (start: LevelName, dpr: number, fine: boolean, sharp = true): string[] => ladder(L, start, dpr, fine, sharp).map((r) => `${r.level}@${pixelRatioFor(L, r.level, dpr, r.sharp)}`);
  it('a phone: Low at 2, then Low at 1.25', () => {
    expect(names('low', 3, false)).toEqual(['low@2', 'low@1.25']);
    const meter = createLevelMeter(L, 'low', { sharp: true, fine: false, devicePixelRatio: () => 3 });
    expect(meter.sharp).toBe(true);
    expect(run(meter, 20, L.probeFrames * 5, 3)).toEqual(['low@1.25']);
    expect(meter.level).toBe('low');
    expect(meter.sharp).toBe(false);
    expect(meter.stepped).toEqual({ from: { level: 'low', sharp: true }, to: { level: 'low', sharp: false }, fps: expect.closeTo(20, 6) });
  });
  it('a tablet: Medium at 2, then Medium at 1.5, then Low at 1.25', () => {
    expect(names('medium', 2, false)).toEqual(['medium@2', 'medium@1.5', 'low@1.25']);
    const meter = createLevelMeter(L, 'medium', { sharp: true, fine: false, devicePixelRatio: () => 2 });
    expect(run(meter, 20, L.probeFrames * 6, 2)).toEqual(['medium@1.5', 'low@1.25']);
    // Even a page too slow for any level by the start's old sum goes one rung at a time from a sharp start.
    const slow = createLevelMeter(L, 'medium', { sharp: true, fine: false, devicePixelRatio: () => 2 });
    expect(run(slow, 3, L.probeFrames, 2)).toEqual(['medium@1.5']);
  });
  it('a fast page keeps its sharp start, and the meter then says its level', () => {
    const meter = createLevelMeter(L, 'low', { sharp: true, fine: false, devicePixelRatio: () => 3 });
    expect(run(meter, 60, L.probeFrames * 4, 3)).toEqual(['low@2']);
    expect(meter.level).toBe('low');
    expect(meter.sharp).toBe(true);
    expect(meter.stepped).toBeNull();
    // Slow later in the visit: the first step is still to the level's own ratio.
    expect(run(meter, 20, L.probeFrames, 3)).toEqual(['low@1.25']);
  });
  it('(f) a fine pointer gives up its sharpness last: High, Medium at 2, Medium at 1.5, Low', () => {
    expect(names('high', 2, true)).toEqual(['high@2', 'medium@2', 'medium@1.5', 'low@1.25']);
    const meter = createLevelMeter(L, 'high', { sharp: true, fine: true, devicePixelRatio: () => 2 });
    expect(run(meter, 20, L.probeFrames * 8, 2)).toEqual(['medium@2', 'medium@1.5', 'low@1.25']);
    // A coarse pointer that starts at High steps as the row says: no sharp Medium.
    expect(names('high', 2, false)).toEqual(['high@2', 'medium@1.5', 'low@1.25']);
  });
  it('(g) the bar of a fine pointer is 30 frames a second, of a coarse one 42', () => {
    const fine = createLevelMeter(L, 'high', { sharp: true, fine: true, devicePixelRatio: () => 2 });
    expect(run(fine, 31, L.probeFrames * 4, 2)).toEqual(['high@2']);
    expect(run(fine, 29, L.probeFrames, 2)).toEqual(['medium@2']);
    const coarse = createLevelMeter(L, 'medium', { sharp: true, fine: false, devicePixelRatio: () => 2 });
    expect(run(coarse, 43, L.probeFrames * 4, 2)).toEqual(['medium@2']);
    expect(run(coarse, 41, L.probeFrames, 2)).toEqual(['medium@1.5']);
  });
  it('never a step back up, and no step under the last rung', () => {
    const meter = createLevelMeter(L, 'high', { sharp: true, fine: true, devicePixelRatio: () => 2 });
    run(meter, 20, L.probeFrames, 2);
    expect([meter.level, meter.sharp]).toEqual(['medium', true]);
    expect(run(meter, 120, L.probeFrames * 6, 2)).toEqual([]);
    expect([meter.level, meter.sharp]).toEqual(['medium', true]);
    run(meter, 5, L.probeFrames * 9, 2);
    expect([meter.level, meter.sharp]).toEqual(['low', false]);
    expect(run(meter, 5, L.probeFrames * 3, 2)).toEqual([]);
  });
  it('NO DEVICE ENDS WORSE THAN BEFORE: every sharp way ends on the levels at their own ratios, the old way', () => {
    for (const start of ['high', 'medium', 'low'] as const) {
      for (const dpr of [1, 1.25, 1.5, 2, 3]) {
        for (const fine of [false, true]) {
          const way = ladder(L, start, dpr, fine, true);
          const own = way.filter((r) => !r.sharp);
          expect(own).toEqual(ladder(L, start, dpr, fine, false));
          // A sharp rung stands over its own level's rung, and draws more pixels than it.
          way.forEach((r, i) => {
            if (!r.sharp) return;
            expect(way[i + 1]).toEqual({ level: r.level, sharp: false });
            expect(pixelRatioFor(L, r.level, dpr, true)).toBeGreaterThan(pixelRatioFor(L, r.level, dpr));
          });
        }
      }
    }
  });
  it('at a device ratio of 1 the way is the levels as they were, and the start is the old rule with its bar', () => {
    for (const start of ['high', 'medium', 'low'] as const) {
      for (const fine of [false, true]) {
        expect(ladder(L, start, 1, fine, true)).toEqual(ladder(L, start, 1, fine, false));
        for (const fps of [3, 12, 20, 29, 31, 41, 43, 60]) {
          const sharp = createLevelMeter(L, start, { sharp: true, fine, devicePixelRatio: () => 1 });
          const said = run(sharp, fps, L.probeFrames, 1);
          const old = startLevel(L, at(fps), start, barFor(L, fine))!;
          expect(said).toEqual([`${old}@1`]);
          expect(sharp.level).toBe(old);
        }
      }
    }
    // Nothing told of the page: the meter of before row 157, to the answer.
    for (const fps of [3, 12, 20, 41, 43, 60]) {
      const plain = createLevelMeter(L, 'high');
      expect(run(plain, fps, L.probeFrames, 2)).toEqual([`${startLevel(L, at(fps), 'high')!}@${pixelRatioFor(L, startLevel(L, at(fps), 'high')!, 2)}`]);
      expect(plain.sharp).toBe(false);
    }
  });
  it('a window moved to a screen of ratio 1 in the middle of a visit: the step under a sharp rung is the next level', () => {
    let dpr = 2;
    const meter = createLevelMeter(L, 'medium', { sharp: true, fine: false, devicePixelRatio: () => dpr });
    run(meter, 60, L.probeFrames, dpr);
    dpr = 1;
    expect(run(meter, 20, L.probeFrames, dpr)).toEqual(['low@1']);
  });
  it('a device too slow to be counted at the sharp start (every frame over the longest counted) still comes down to the level\'s own ratio, and there the rule is the old one', () => {
    // Found in the browser's sitting: at 1.5 s a frame the meter counted nothing and the page stayed sharp for good.
    const long = LONGEST_FRAME_MS + 1;
    const feed = (meter: LevelMeter, ms: number, n: number, dpr: number, quietPage = true): string[] => {
      const said: string[] = [];
      for (let i = 0; i < n; i += 1) {
        const next = meter.push(ms, quietPage);
        if (next !== null) said.push(`${next}@${pixelRatioFor(L, next, dpr, meter.sharp)}`);
      }
      return said;
    };
    // A phone at the probe: the run of long frames is one rung down, to Low's own ratio. No further: as before.
    const phone = createLevelMeter(L, 'low', { sharp: true, fine: false, devicePixelRatio: () => 3 });
    expect(feed(phone, long, SHARP_LONG_RUN - 1, 3)).toEqual([]);
    expect(feed(phone, long, 1, 3)).toEqual(['low@1.25']);
    expect(phone.stepped?.fps).toBeCloseTo(1000 / long, 6);
    expect(feed(phone, 1500, 400, 3)).toEqual([]);
    // A tablet: Medium at 2 to Medium at 1.5 and no further by long frames, as a tablet at Medium stood before.
    const tablet = createLevelMeter(L, 'medium', { sharp: true, fine: false, devicePixelRatio: () => 2 });
    expect(feed(tablet, 2300, 400, 2)).toEqual(['medium@1.5']);
    // A fine pointer at High on a screen of 2 stands at High's own ratio: long frames are not read there, as before.
    // Once it has stepped to Medium at 2, a sharp rung, a run of them brings it to Medium's own ratio and no further.
    const mac = createLevelMeter(L, 'high', { sharp: true, fine: true, devicePixelRatio: () => 2 });
    expect(feed(mac, 900, 400, 2)).toEqual([]);
    expect(run(mac, 20, L.probeFrames, 2)).toEqual(['medium@2']);
    expect(feed(mac, 900, 400, 2)).toEqual(['medium@1.5']);
    // One long frame, or a few with a counted frame between, is a pause as ever; and a page not quiet says nothing.
    const paused = createLevelMeter(L, 'medium', { sharp: true, fine: false, devicePixelRatio: () => 2 });
    for (let i = 0; i < 40; i += 1) {
      expect(feed(paused, long, SHARP_LONG_RUN - 1, 2)).toEqual([]);
      expect(feed(paused, 10, 1, 2)).toEqual([]);
    }
    expect(feed(paused, 5000, 400, 2, false)).toEqual([]);
    expect(paused.sharp).toBe(true);
    // Where the screen gives no sharp rung (a ratio of 1, or a level named at its own ratio) long frames are not read at all.
    for (const sharp of [true, false]) {
      const plain = createLevelMeter(L, 'high', { sharp, fine: true, devicePixelRatio: () => (sharp ? 1 : 2) });
      expect(feed(plain, 2000, 400, 1)).toEqual([]);
      expect(plain.level).toBeNull();
      expect(plain.stepped).toBeNull();
    }
    expect(feed(createLevelMeter(L, 'high'), 2000, 400, 1)).toEqual([]);
  });
});

describe('row 157, bar (e): the meter on a quiet page', () => {
  it('frames fed while the page is not quiet change nothing', () => {
    const meter = createLevelMeter(L, 'medium', { sharp: true, fine: false, devicePixelRatio: () => 2 });
    expect(run(meter, 4, L.probeFrames * 20, 2, false)).toEqual([]);
    expect([meter.level, meter.sharp, meter.stepped]).toEqual([null, true, null]);
    // The probe then runs on quiet frames alone, as if the others had not been.
    expect(run(meter, 60, L.probeFrames - 1, 2)).toEqual([]);
    expect(run(meter, 4, L.probeFrames * 20, 2, false)).toEqual([]);
    expect(run(meter, 60, 1, 2)).toEqual(['medium@2']);
    // And so in the visit: slow frames while a cue plays are no step, among quiet fast ones.
    for (let i = 0; i < L.probeFrames * 3; i++) {
      expect(meter.push(1000 / 60, true)).toBeNull();
      expect(meter.push(1000 / 4, false)).toBeNull();
    }
    expect([meter.level, meter.sharp]).toEqual(['medium', true]);
  });
  it('the meter of before row 157 counts every frame it is fed with no word of the page', () => {
    const meter = createLevelMeter(L, 'high');
    expect(run(meter, 20, L.probeFrames * 3, 1)).toEqual(['medium@1', 'low@1']);
  });
  const moment = (over: Partial<StillMoment> = {}): StillMoment => ({ tree: 1, room: 1, strands: [], ornaments: 1, garland: 1, topper: 1, base: 1, come: {}, turn: 0, dark: 0, fade: null, ...over });
  const m = moment();
  const seen = (over: Partial<Seen> = {}): Seen => ({ hand: false, turn: 0, tilt: 0, closer: 0, step: 'tree', lightsOut: false, photo: false, photoFrame: '', guide: null, moment: m, lamps: 1, waits: false, level: 'high', width: 100, height: 100, ...over });
  it('the page is not quiet while the preloader stands or a load is waited for, or while a cue plays', () => {
    expect(steady(null, seen())).toBe(false);
    expect(steady(seen(), seen())).toBe(true);
    expect(steady(seen(), seen({ waits: true }))).toBe(false);
    expect(steady(seen({ waits: true }), seen())).toBe(false);
    expect(steady(seen(), seen({ moment: moment({ fade: 0.4 }) }))).toBe(false);
    expect(steady(seen(), seen({ moment: moment({ turn: 0.1 }) }))).toBe(false);
    expect(steady(seen(), seen({ lamps: 0.5 }))).toBe(false);
    // A hand on the tree and a turn of the view are the visit: their frames count.
    expect(steady(seen(), seen({ hand: true, turn: 40, closer: 0.5 }))).toBe(true);
  });
  it('the still: a change of ratio breaks the rest and opens its trials, as a change of level does', () => {
    expect(quiet(seen({ ratio: 2 }), seen({ ratio: 2 }), 0.016)).toBe(true);
    expect(quiet(seen({ ratio: 2 }), seen({ ratio: 1.25 }), 0.016)).toBe(false);
    expect(quiet(seen(), seen({ ratio: 1 }), 0.016)).toBe(true);
    const rule = createStillRule(L);
    let now = 0;
    let asked = 1;
    const drive = (frames: number, cost: (n: number) => number, ratio: number): number[] => {
      const all: number[] = [];
      for (let i = 0; i < frames; i++) {
        asked = rule.ask(now, true, 'medium', ratio);
        all.push(asked);
        now += cost(asked);
      }
      return all;
    };
    // At the sharp ratio a frame of 2 samples is too slow: 2 is closed.
    drive(200, (n) => (n === 1 ? 10 : 30), 2);
    expect(rule.report().closed).toBe(2);
    // The step to the level's own ratio: the trials are open again and are run on the new times.
    const own = drive(300, (n) => 3 * n, 1.5);
    expect(own[0]).toBe(1);
    expect(rule.report().closed).toBeNull();
    expect(own[own.length - 1]).toBe(4);
    // Low stays at 1 sample at the sharp start too (row 129).
    const low = createStillRule(L);
    let t = 0;
    for (let i = 0; i < 400; i++) {
      expect(low.ask(t, true, 'low', 2)).toBe(1);
      t += 5;
    }
  });
});

describe('row 157: the address, and (h) the canvas follows the screen', () => {
  it('a level named in the address keeps its own ratio; start=sharp beside it asks the sharp start', () => {
    expect(sharpFromAddress('')).toBe(true);
    expect(sharpFromAddress('?scene=blockout&look=all')).toBe(true);
    expect(sharpFromAddress('?level=low')).toBe(false);
    expect(sharpFromAddress('?level=high&budget')).toBe(false);
    expect(sharpFromAddress('?level=low&start=sharp')).toBe(true);
    expect(sharpFromAddress('?level=low&start=soft')).toBe(false);
  });
  it('a window dragged to a screen of another ratio, its size unchanged, is fitted anew, and again at the next', () => {
    const queries: { query: string; heard: Set<() => void> }[] = [];
    const win = {
      devicePixelRatio: 2,
      matchMedia(query: string) {
        const q = { query, heard: new Set<() => void>() };
        queries.push(q);
        return { addEventListener: (_: 'change', f: () => void) => void q.heard.add(f), removeEventListener: (_: 'change', f: () => void) => void q.heard.delete(f) };
      },
    };
    let fits = 0;
    const end = followScreen(win, () => (fits += 1));
    expect(queries.map((q) => q.query)).toEqual(['(resolution: 2dppx)']);
    expect(fits).toBe(0);
    // The window lands on a screen of ratio 1: the query stops holding, the browser says so, no resize comes.
    win.devicePixelRatio = 1;
    for (const f of [...queries[0]!.heard]) f();
    expect(fits).toBe(1);
    expect(queries.map((q) => q.query)).toEqual(['(resolution: 2dppx)', '(resolution: 1dppx)']);
    expect(queries[0]!.heard.size).toBe(0);
    // And back.
    win.devicePixelRatio = 2;
    for (const f of [...queries[1]!.heard]) f();
    expect(fits).toBe(2);
    expect(queries[2]!.query).toBe('(resolution: 2dppx)');
    // What the fit then gives at High in a window of 1440 by 900: the new screen's real pixels to one.
    expect(canvasFor(L, 'high', 1, 1440, 900, true)).toMatchObject({ width: 1440, height: 900 });
    expect(canvasFor(L, 'high', 2, 1440, 900, true)).toMatchObject({ width: 2880, height: 1800 });
    end();
    for (const f of [...queries[2]!.heard]) f();
    expect(fits).toBe(2);
    expect(queries[2]!.heard.size).toBe(0);
  });
});

describe('row 157, point 3: the page says what it draws at', () => {
  it('the review line: the level, the canvas\'s real pixels, the ratio, and that it stepped with the frames a second', () => {
    const say = copy.added.review.drawnAt;
    expect(say('high', 2880, 1800, 2, null)).toBe('High, 2880 by 1800, 2 to 1');
    expect(say('medium', 1251, 1791, 1.5, 23.6)).toBe('Medium, 1251 by 1791, 1.5 to 1, stepped at 24 frames a second');
    expect(say('low', 487, 1055, 1.25, 18)).toBe('Low, 487 by 1055, 1.25 to 1, stepped at 18 frames a second');
    // A device too slow to be counted: the words stay true and plain.
    expect(say('low', 487, 1055, 1.25, 1.3)).toBe('Low, 487 by 1055, 1.25 to 1, stepped at 1 frame a second');
    expect(say('medium', 1251, 1791, 1.5, 0.45)).toBe('Medium, 1251 by 1791, 1.5 to 1, stepped at under 1 frame a second');
    expect(say('high', 4605, 2590, 1.5309310892394863, null)).toBe('High, 4605 by 2590, 1.53 to 1');
  });
  it('is one line of text in the review controls\' holder, written anew at each call', () => {
    interface El { id: string; textContent: string; dataset: Record<string, string>; kids: El[]; ownerDocument: { createElement(tag: string): El }; append(k: El): void; querySelector?(q: string): El | null }
    const doc = { createElement: (): El => el() };
    const el = (): El => {
      const e: El = { id: '', textContent: '', dataset: {}, kids: [], ownerDocument: doc, append: (k) => void e.kids.push(k) };
      return e;
    };
    const root = el();
    const holder = el();
    holder.id = 'hud-review';
    root.append(holder);
    root.querySelector = (q) => (q === '#hud-review' ? holder : null);
    const write = mountDrawnAt(root as unknown as HTMLElement);
    expect(root.kids).toEqual([holder]);
    expect(holder.kids).toHaveLength(1);
    const line = holder.kids[0]!;
    expect(line.id).toBe('hud-drawn');
    expect(line.dataset.review).toBe('drawn');
    write({ level: 'medium', width: 1668, height: 2388, ratio: 2, stepped: null });
    expect(line.textContent).toBe('Medium, 1668 by 2388, 2 to 1');
    expect(line.dataset).toEqual({ review: 'drawn', level: 'medium', canvas: '1668x2388', ratio: '2' });
    write({ level: 'medium', width: 1251, height: 1791, ratio: 1.5, stepped: 20 });
    expect(line.textContent).toBe('Medium, 1251 by 1791, 1.5 to 1, stepped at 20 frames a second');
    expect(line.dataset.stepped).toBe('20');
    write({ level: 'medium', width: 1251, height: 1791, ratio: 1.5, stepped: null });
    expect('stepped' in line.dataset).toBe(false);
  });
  it('the probe\'s text tells the start\'s ratio with the level it would start at, one line more', () => {
    const result = (over: Partial<ProbeResult>): ProbeResult => ({
      commit: 'abc1234', address: '', roomPrograms: null, realFir: true, graphics: 'a card', browser: 'a browser',
      window: { width: 390, height: 844, pixelRatio: 3 }, levels: [], start: probeStart(L, at(60), 'low', null),
      hidden: { times: 0, frames: 0 }, seconds: 10, boundSeconds: 20, error: null, ...over,
    });
    const phone = probeSharp(L, 'low', 3, 390, 844, false);
    expect(phone).toEqual({ level: 'low', ratio: 2, canvas: { width: 780, height: 1688 }, own: 1.25, next: { level: 'low', ratio: 1.25 } });
    const text = probeText(result({ sharp: phone }), L);
    const line = 'Live page start ratio: 2 to 1 at low, canvas 780 by 1688 (the level\'s own is 1.25 to 1, and the timing above was taken at that); found slow there it steps first to low at 1.25 to 1';
    expect(text.split('\n')).toContain(line);
    const read = readProbeText(text)!;
    expect(read.startRatio).toBe(line);
    expect(read.live).toMatch(/^Live page would start at: low /);
    // The line stands right under the line of the level.
    const lines = text.split('\n');
    expect(lines.indexOf(line)).toBe(lines.findIndex((l) => l.startsWith('Live page would start at')) + 1);
    // A laptop with a mouse: the fine pointer's floor in the line of the level, and its first step.
    const laptop = probeSharp(L, 'high', 2, 1440, 900, true);
    expect(laptop).toEqual({ level: 'high', ratio: 2, canvas: { width: 2880, height: 1800 }, own: 2, next: { level: 'medium', ratio: 2 } });
    const fine = probeText(result({ window: { width: 1440, height: 900, pixelRatio: 2 }, start: probeStart(L, at(35), 'high', null, true), sharp: laptop }), L);
    expect(fine).toContain('Live page would start at: high (timed at high: 35.0 frames a second');
    expect(fine).toContain('the floor is 30');
    expect(fine).toContain('Live page start ratio: 2 to 1 at high, canvas 2880 by 1800, the level\'s own; found slow there it steps first to medium at 2 to 1');
    // A coarse pointer's floor is the one it was, and a result with no start ratio has no such line.
    expect(probeText(result({}), L)).toContain('the floor is 42');
    expect(probeText(result({}), L)).not.toContain('Live page start ratio');
    expect(readProbeText(probeText(result({}), L))!.startRatio).toBeUndefined();
    // A level named in the address: the live page keeps it at its own ratio, and no line is added.
    expect(probeText(result({ start: probeStart(L, [], 'low', 'low'), sharp: phone }), L)).not.toContain('Live page start ratio');
  });
});
