import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/core/config';
import { LEVEL_ORDER, LONGEST_FRAME_MS, WARM_UP_SHARE, pixelRatioFor, startLevel } from '../src/scenes/levels';
import {
  PROBE_BOUND_SECONDS,
  PROBE_HEAD,
  createLevelCount,
  middle,
  perSecond,
  probePlan,
  probeCannotDrawText,
  probeStart,
  probeText,
  readProbeText,
  slowestTwentieth,
  type ProbeLevel,
  type ProbeResult,
} from '../src/app/probe';

const config = loadConfig();
const L = config.levels;
const plan = probePlan(L);
const at = (fps: number, n: number): number[] => Array.from({ length: n }, () => 1000 / fps);

/** A level's frames pushed through the count: the first frame has no time, then one time for each frame. */
function run(times: readonly (number | 'hidden')[], p = plan) {
  const count = createLevelCount(p);
  let ended = count.push(null, false);
  let used = 0;
  for (const t of times) {
    if (ended) break;
    ended = t === 'hidden' ? count.push(4000, true) : count.push(t, false);
    used += 1;
  }
  return { count, ended, used };
}

function level(name: ProbeLevel['level'], frameMs: number[], more: Partial<ProbeLevel> = {}): ProbeLevel {
  const ratio = pixelRatioFor(L, name, 3);
  return {
    level: name,
    pixelRatio: ratio,
    canvas: { width: Math.floor(390 * ratio), height: Math.floor(844 * ratio) },
    frameMs,
    wanted: plan.counted,
    warmUp: plan.warmUp,
    stopped: false,
    trianglesDrawn: 1234567,
    trianglesScene: 987654,
    drawCalls: 120,
    first: { ms: 431.4, drawMs: 412.2, readBack: true, programs: 37, programsNew: name === 'high' ? null : 5 },
    longestWarmMs: 38.26,
    ...more,
  };
}

function result(more: Partial<ProbeResult> = {}): ProbeResult {
  const frames = at(60, plan.warmUp + plan.counted);
  return {
    commit: 'abc1234',
    address: '?mode=probe&look=fraser',
    roomPrograms: null,
    realFir: true,
    graphics: 'ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro, Unspecified Version)',
    browser: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
    window: { width: 390, height: 844, pixelRatio: 3 },
    levels: LEVEL_ORDER.map((name) => level(name, at(60, plan.counted))),
    start: probeStart(L, frames, 'high', null),
    hidden: { times: 0, frames: 0 },
    seconds: 6.04,
    boundSeconds: PROBE_BOUND_SECONDS,
    error: null,
    ...more,
  };
}

describe('the probe page: its arithmetic', () => {
  it('plans the warm-up share of src/scenes/levels.ts, then the config\'s count of frames', () => {
    expect(plan.warmUp).toBe(Math.floor(L.probeFrames * WARM_UP_SHARE));
    expect(plan.counted).toBe(L.probeFrames);
    expect(plan.boundMs).toBe(PROBE_BOUND_SECONDS * 1000);
    // Three levels at the bound end inside a minute.
    expect((LEVEL_ORDER.length * plan.boundMs) / 1000).toBeLessThan(60);
  });

  it('takes the middle value of a list', () => {
    expect(middle([])).toBeNull();
    expect(middle([7])).toBe(7);
    expect(middle([30, 10, 20])).toBe(20);
    expect(middle([40, 10, 20, 30])).toBe(25);
    // One long frame does not move it.
    expect(middle([...at(60, 89), 400])).toBeCloseTo(1000 / 60, 9);
  });

  it('takes the frame time one frame in twenty is slower than', () => {
    expect(slowestTwentieth([])).toBeNull();
    expect(slowestTwentieth([9])).toBe(9);
    const twenty = Array.from({ length: 20 }, (_, i) => i + 1);
    expect(slowestTwentieth(twenty)).toBe(19);
    const hundred = Array.from({ length: 100 }, (_, i) => 100 - i);
    expect(slowestTwentieth(hundred)).toBe(95);
    // Of 90 frames, four slow ones are the slowest twentieth and a fifth one is not.
    expect(slowestTwentieth([...at(60, 86), 50, 50, 50, 50])).toBeCloseTo(1000 / 60, 9);
    expect(slowestTwentieth([...at(60, 85), 50, 50, 50, 50, 50])).toBe(50);
    for (const list of [twenty, hundred, [...at(60, 85), 50, 50, 50, 50, 50]]) {
      const cut = slowestTwentieth(list)!;
      expect(list.filter((ms) => ms > cut).length).toBeLessThanOrEqual(list.length / 20);
    }
  });

  it('reads frames a second from a frame time', () => {
    expect(perSecond(null)).toBeNull();
    expect(perSecond(0)).toBeNull();
    expect(perSecond(20)).toBe(50);
  });

  it('leaves the warm-up out, counts the config\'s frames and ends by itself', () => {
    const slowStart = [...at(5, plan.warmUp), ...at(60, plan.counted), ...at(60, 10)];
    const { count, ended, used } = run(slowStart);
    expect(ended).toBe(true);
    expect(used).toBe(plan.warmUp + plan.counted);
    expect(count.warm.length).toBe(plan.warmUp);
    expect(count.frameMs.length).toBe(plan.counted);
    expect(count.stopped).toBe(false);
    expect(perSecond(middle(count.frameMs))).toBeCloseTo(60, 9);
    expect(perSecond(slowestTwentieth(count.frameMs))).toBeCloseTo(60, 9);
  });

  it('does not count a frame of a hidden tab, and says how many it left out', () => {
    const { count, ended } = run([...at(60, plan.warmUp + 10), 'hidden', 'hidden', ...at(60, plan.counted - 10)]);
    expect(ended).toBe(true);
    expect(count.hiddenFrames).toBe(2);
    expect(count.frameMs.length).toBe(plan.counted);
    expect(Math.max(...count.frameMs)).toBeCloseTo(1000 / 60, 9);
    // Time out of view is not spent of the bound.
    const away = run(Array.from({ length: 50 }, () => 'hidden' as const));
    expect(away.ended).toBe(false);
    expect(away.count.stopped).toBe(false);
  });

  it('stops a slow device at the bound and says so', () => {
    // Two frames a second: the bound comes before the count.
    const { count, ended, used } = run(at(2, 400));
    expect(ended).toBe(true);
    expect(count.stopped).toBe(true);
    expect(used).toBe(PROBE_BOUND_SECONDS * 2);
    expect(count.frameMs.length).toBe(used - plan.warmUp);
    // A frame with no time, or a time that is no number, is not a frame.
    const odd = createLevelCount(plan);
    expect(odd.push(null, false)).toBe(false);
    expect(odd.push(Number.NaN, false)).toBe(false);
    expect(odd.push(-3, false)).toBe(false);
    expect(odd.warm.length + odd.frameMs.length).toBe(0);
  });

  it('works out the live page\'s start level by the live page\'s own rule', () => {
    const whole = plan.warmUp + plan.counted;
    for (const fps of [60, L.stepDownBelowFps, L.stepDownBelowFps - 1, 20, 3]) {
      const frames = at(fps, whole);
      const start = probeStart(L, frames, 'high', null);
      expect(start.level).toBe(startLevel(L, frames.slice(0, L.probeFrames)));
      expect(start.frames).toBe(L.probeFrames);
      expect(start.fps).toBeCloseTo(fps, 9);
      expect(start.named).toBe(false);
    }
    expect(probeStart(L, at(60, whole), 'medium', null).level).toBe('medium');
    expect(probeStart(L, at(10, whole), 'medium', null).level).toBe(startLevel(L, at(10, L.probeFrames), 'medium'));
    // A slow start is the warm-up's and does not count against the device.
    expect(probeStart(L, [...at(5, plan.warmUp), ...at(60, plan.counted)], 'high', null).level).toBe('high');
  });

  it('says what it went by when a level ended at the bound, when no frame counts and when the address names a level', () => {
    const few = probeStart(L, at(4, 40), 'high', null);
    expect(few.frames).toBe(40);
    expect(few.wanted).toBe(L.probeFrames);
    expect(few.level).toBe('low');
    expect(few.fps).toBeCloseTo(4, 9);
    // The live page does not count a frame longer than its longest: with none under it, it never decides.
    const none = probeStart(L, at(1000 / (LONGEST_FRAME_MS + 100), 20), 'high', null);
    expect(none.level).toBeNull();
    expect(none.frames).toBe(0);
    expect(probeStart(L, [], 'medium', null).level).toBeNull();
    const named = probeStart(L, at(3, 120), 'high', 'medium');
    expect(named).toMatchObject({ level: 'medium', named: true });
  });
});

describe('the probe page: the form of its result', () => {
  const text = probeText(result(), L);
  const read = readProbeText(text)!;

  it('starts with its name and holds one fact a line', () => {
    expect(text.split('\n')[0]).toBe(PROBE_HEAD);
    expect(read).not.toBeNull();
    expect(Object.keys(read.head)).toEqual(['Build', 'Address', 'Address word roomPrograms', 'Tree', 'Graphics', 'Browser', 'Window', 'Tab hidden during the run']);
    expect(read.head.Build).toBe('abc1234');
    expect(read.head.Address).toBe('?mode=probe&look=fraser');
    expect(read.head.Tree).toBe('the real fir');
    expect(read.head.Graphics).toBe('ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro, Unspecified Version)');
    expect(read.head.Browser).toMatch(/^Mozilla\/5\.0 .*Safari\/537\.36$/);
    expect(read.head.Window).toBe('390 by 844, pixel ratio 3');
    expect(read.head['Tab hidden during the run']).toBe('no');
    expect(readProbeText('something else')).toBeNull();
  });

  it('gives each level in order, with its pixel ratio, both rates, its frames and its triangles', () => {
    expect(read.levels.map((l) => l.level)).toEqual([...LEVEL_ORDER]);
    for (const l of read.levels) {
      expect(Object.keys(l.lines)).toEqual(['Pixel ratio', 'First picture', 'Longest frame not counted', 'Frames a second', 'Frames counted', 'Triangles', 'Draw calls']);
      expect(l.lines['Frames a second']).toBe('60.0 middle (16.7 ms), 60.0 slowest twentieth (16.7 ms)');
      expect(l.lines['Frames counted']).toBe(`${L.probeFrames} of ${L.probeFrames}, after ${plan.warmUp} warm-up frames not counted`);
      expect(l.lines.Triangles).toBe('1,234,567 drawn, 987,654 in the scene');
      expect(l.lines['Draw calls']).toBe('120');
    }
    // A phone of pixel ratio 3 is drawn at each level's own cap.
    expect(read.levels[0]!.lines['Pixel ratio']).toBe(`${L.high.pixelRatioMax}, canvas ${390 * L.high.pixelRatioMax} by ${844 * L.high.pixelRatioMax}`);
    expect(read.levels[1]!.lines['Pixel ratio']).toBe(`${L.medium.pixelRatioMax}, canvas ${Math.floor(390 * L.medium.pixelRatioMax)} by ${Math.floor(844 * L.medium.pixelRatioMax)}`);
    expect(read.levels[2]!.lines['Pixel ratio']).toBe(`${L.low.pixelRatioMax}, canvas ${Math.floor(390 * L.low.pixelRatioMax)} by ${Math.floor(844 * L.low.pixelRatioMax)}`);
  });

  it('ends on the level the live page would start at and on how the run ended', () => {
    expect(read.live).toBe(`Live page would start at: high (timed at high: 60.0 frames a second by its rule on frames ${plan.warmUp + 1} to ${L.probeFrames} of that level, the floor is ${L.stepDownBelowFps})`);
    expect(read.run).toBe('Run: ended whole in 6.0 seconds');
    expect(text.split('\n').at(-1)).toMatch(/^How to read it: /);
  });

  it('names a hidden tab, a level stopped at the bound, a build not told its commit and the stand-in tree', () => {
    const slow = at(4, 45);
    const other = probeText(
      result({
        commit: null,
        address: '?mode=probe',
        realFir: false,
        levels: [level('high', slow, { stopped: true }), level('medium', at(30, plan.counted)), level('low', [], { stopped: true })],
        start: probeStart(L, at(4, 60), 'high', null),
        hidden: { times: 2, frames: 3 },
        seconds: 41.26,
      }),
      L,
    );
    const r = readProbeText(other)!;
    expect(r.head.Build).toBe('not told its commit');
    expect(r.head.Tree).toBe('stand-in shapes');
    expect(r.head['Tab hidden during the run']).toBe('yes, 2 times, 3 frames left out');
    expect(r.levels[0]!.lines['Frames counted']).toBe(`45 of ${L.probeFrames}, after ${plan.warmUp} warm-up frames not counted, stopped at ${PROBE_BOUND_SECONDS} seconds`);
    expect(r.levels[0]!.lines['Frames a second']).toBe('4.0 middle (250.0 ms), 4.0 slowest twentieth (250.0 ms)');
    expect(r.levels[2]!.lines['Frames a second']).toBe('none counted');
    expect(r.live).toBe(`Live page would start at: low (timed at high: 4.0 frames a second by its rule on frames 21 to 60 of that level, the floor is ${L.stepDownBelowFps}, it asks for ${L.probeFrames} frames)`);
    expect(r.run).toBe(`Run: ended in 41.3 seconds, stopped at the bound of ${PROBE_BOUND_SECONDS} seconds on high, low`);
    const once = readProbeText(probeText(result({ hidden: { times: 1, frames: 1 } }), L))!;
    expect(once.head['Tab hidden during the run']).toBe('yes, 1 time, 1 frame left out');
  });

  it('says so when the address names a level, when the live page could not decide and when the run stopped early', () => {
    const named = readProbeText(probeText(result({ start: probeStart(L, [], 'high', 'low') }), L))!;
    expect(named.live).toBe('Live page: stays at low, the level named in the address');
    const none = readProbeText(probeText(result({ start: probeStart(L, at(1, 15), 'medium', null) }), L))!;
    expect(none.live).toBe(`Live page would start at: not decided, no frame of ${LONGEST_FRAME_MS} ms or less at medium`);
    const early = readProbeText(probeText(result({ levels: [level('high', at(60, plan.counted))], error: 'An error while drawing: lost context', seconds: 2.5 }), L))!;
    expect(early.levels.map((l) => l.level)).toEqual(['high']);
    expect(early.run).toBe('Run: stopped early after 2.5 seconds, not timed: medium, low. An error while drawing: lost context');
  });

  it('says in the same form that a browser gave no WebGL2 and that nothing was measured', () => {
    const t = probeCannotDrawText({ commit: 'abc1234', address: '?mode=probe', browser: 'Mozilla/5.0 (X11; Linux x86_64)', window: { width: 390, height: 844, pixelRatio: 3 } });
    const r = readProbeText(t)!;
    expect(r.head).toEqual({
      Build: 'abc1234',
      Address: '?mode=probe',
      Graphics: 'none, this browser gave no WebGL2',
      Browser: 'Mozilla/5.0 (X11; Linux x86_64)',
      Window: '390 by 844, pixel ratio 3',
    });
    expect(r.levels).toEqual([]);
    expect(r.live).toBeNull();
    expect(r.run).toBe('Run: nothing was measured, this browser gave no WebGL2');
    expect(t).not.toMatch(/[\u2014\u2013!\t]/);
    expect(readProbeText(probeCannotDrawText({ commit: null, address: '', browser: 'x', window: { width: 1, height: 1, pixelRatio: 1 } }))!.head.Build).toBe('not told its commit');
  });

  // kit/REQUESTS.md row 146: what the first picture cost, the programs held then, the longest warm-up frame, and the
  // word roomPrograms as the address has it.
  it('tells for each level what its first picture cost, how it was bounded, the programs held then and the longest warm-up frame', () => {
    for (const l of read.levels) {
      // The first level has none before it; each later level says how many of its programs the level before did not hold.
      expect(l.lines['First picture']).toBe(`431 ms from the level set to its first picture drawn, 412 ms of it the draw, ended by one pixel read back after the draw; 37 programs held${l.level === 'high' ? '' : ', 5 of them not held at the level before'}`);
      expect(l.lines['Longest frame not counted']).toBe('38.3 ms, among the warm-up frames');
    }
    const other = readProbeText(
      probeText(
        result({
          levels: [
            level('high', at(60, plan.counted), { first: { ms: 2040.6, drawMs: 2031, readBack: false, programs: null, programsNew: null }, longestWarmMs: null }),
            level('medium', at(60, plan.counted), { first: { ms: 12, drawMs: 9, readBack: true, programs: 1, programsNew: 0 } }),
            level('low', [], { first: null, longestWarmMs: null }),
          ],
        }),
        L,
      ),
    )!;
    expect(other.levels[0]!.lines['First picture']).toBe('2,041 ms from the level set to its first picture drawn, 2,031 ms of it the draw, ended as the draw call returned; programs held not told');
    expect(other.levels[0]!.lines['Longest frame not counted']).toBe('none, no warm-up frame was timed');
    expect(other.levels[1]!.lines['First picture']).toMatch(/; 1 program held, 0 of them not held at the level before$/);
    expect(other.levels[2]!.lines['First picture']).toBe('none drawn');
  });

  it('says the word roomPrograms as the address has it, or that the address has none', () => {
    expect(read.head['Address word roomPrograms']).toBe('not in the address');
    for (const word of ['six', 'none', 'all']) {
      const said = readProbeText(probeText(result({ address: `?mode=probe&look=all&roomPrograms=${word}`, roomPrograms: word }), L))!;
      expect(said.head['Address word roomPrograms']).toBe(word);
      expect(said.head.Address).toBe(`?mode=probe&look=all&roomPrograms=${word}`);
    }
    expect(readProbeText(probeText(result({ roomPrograms: '' }), L))!.head['Address word roomPrograms']).toBe('written with no value');
    // The probe reads the address and asks nothing of the rooms' folder.
    const source = readFileSync(new URL('../src/app/probe.ts', import.meta.url), 'utf8');
    expect(source).not.toMatch(/from '[^']*world\/rooms/);
    expect(source).toMatch(/new URLSearchParams\(location\.search\)\.get\('roomPrograms'\)/);
  });

  it('is plain text: no em dash, no exclamation point, no tab, no line longer than a phone wraps well', () => {
    for (const t of [text, probeText(result({ commit: null, realFir: false, hidden: { times: 3, frames: 9 }, start: probeStart(L, [], 'high', 'low') }), L)]) {
      expect(t).not.toMatch(/[\u2014\u2013!\t]/);
      expect(t).toBe(t.trim());
      // Each line is a label and a value, or empty between the parts.
      for (const line of t.split('\n').slice(1)) expect(line === '' || /^[A-Z][A-Za-z ]+: \S/.test(line)).toBe(true);
    }
  });
});
