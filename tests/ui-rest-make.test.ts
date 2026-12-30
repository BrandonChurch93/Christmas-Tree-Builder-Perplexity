// The rest's make (decision (850), points 3 to 6): the rule of src/app/rest.ts and the loop's lines in src/main.ts,
// read on made-up machines. A machine here is the milliseconds a frame of a make takes. No browser is opened.
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadConfig } from '../src/core/config';
import { createLevelMeter, type Rung } from '../src/scenes/levels';
import { visitorsAddress, visitorsSearch } from '../src/app/doors';
import { FINEST_WAITS_READY, REST_AFTER_MS, REST_CLOSED_FOR_GOOD, REST_FLOOR_MS, REST_LENDS_LEVEL, REST_OVER_IN_A_ROW, createRestRule, finestFromAddress, finestOpen, restWay, type RestMake, type StillMoment } from '../src/app/rest';

const levels = loadConfig().levels;
/** No loop of a made-up machine runs without end: past this many turns it stops with its name. */
let spins = 0;
const spin = (what: string): true => {
  if ((spins += 1) > 100_000) throw new Error(`no end: ${what}`);
  return true;
};
beforeEach(() => {
  spins = 0;
});
const said = (way: readonly RestMake[]): string[] => way.map((m) => `${m.level} ${m.sharp ? 'sharp' : 'own'} ${m.mark}`);

describe('the rest: the way of its makes (point 5)', () => {
  it('a page that names no level rests at the sharp rung of the level it moves on: the screen\'s own density, up to the cap', () => {
    const at = { named: false, sharp: true, devicePixelRatio: 2 };
    expect(REST_LENDS_LEVEL).toBe(false);
    expect(said(restWay(levels, { level: 'medium', sharp: false }, at))).toEqual(['medium sharp finest', 'medium own finest', 'medium own rest', 'medium own move']);
    expect(said(restWay(levels, { level: 'medium', sharp: true }, at))).toEqual(['medium sharp finest', 'medium sharp rest', 'medium sharp move']);
    // High's own ratio is the sharp start's (2 and 2 in the config), so High has no sharp rung of its own.
    expect(levels.high.pixelRatioMax).toBe(levels.sharpStartRatio);
    expect(said(restWay(levels, { level: 'high', sharp: false }, at))).toEqual(['high own rest', 'high own move']);
    // Low is held for its memory: it rests as it moves.
    expect(said(restWay(levels, { level: 'low', sharp: false }, at))).toEqual(['low own move']);
  });
  it('with the level\'s lending (off tonight, one constant): from High at the screen\'s own density down to the rung it moves on', () => {
    const at = { named: false, sharp: true, devicePixelRatio: 2 };
    expect(said(restWay(levels, { level: 'medium', sharp: false }, at, true))).toEqual(['high own rest', 'medium sharp rest', 'medium own rest', 'medium own move']);
    expect(said(restWay(levels, { level: 'medium', sharp: true }, at, true))).toEqual(['high own rest', 'medium sharp rest', 'medium sharp move']);
    expect(said(restWay(levels, { level: 'high', sharp: false }, at, true))).toEqual(['high own rest', 'high own move']);
    expect(said(restWay(levels, { level: 'low', sharp: false }, at, true))[0]).toBe('high own rest');
  });
  it('at a screen of 1 real pixel to a CSS pixel there is no sharp rung: the level alone, or with the lending the levels', () => {
    const at = { named: false, sharp: true, devicePixelRatio: 1 };
    expect(said(restWay(levels, { level: 'medium', sharp: false }, at))).toEqual(['medium own finest', 'medium own rest', 'medium own move']);
    expect(said(restWay(levels, { level: 'low', sharp: false }, at, true))).toEqual(['high own rest', 'medium own rest', 'low own rest', 'low own move']);
  });
  it('decision (857), 5 (a): the address word finest=off holds the word off for the visit, in a release too; the page rests as before the word', () => {
    expect(finestFromAddress('?finest=off')).toBe('off');
    expect(finestFromAddress('?level=medium&finest=on')).toBe('on');
    expect(finestFromAddress('?level=medium&finest=wait')).toBe('wait');
    expect(finestFromAddress('?finest=yes')).toBeNull();
    expect(finestFromAddress('')).toBeNull();
    const at = { named: false, sharp: true, devicePixelRatio: 2, finest: false };
    expect(said(restWay(levels, { level: 'medium', sharp: false }, at))).toEqual(['medium sharp rest', 'medium own rest', 'medium own move']);
    expect(said(restWay(levels, { level: 'medium', sharp: true }, at))).toEqual(['medium sharp rest', 'medium sharp move']);
    // The word is not a closed one: a release keeps it in the address (src/app/doors.ts).
    expect(visitorsSearch('?finest=off')).toBe('?finest=off');
    expect(visitorsAddress({ pathname: '/', search: '?finest=off', hash: '' }, false)).toBeNull();
  });
  it('a level named in the address is kept at rest: its own rung marked rest; Low named rests as it moves', () => {
    const at = { named: true, sharp: false, devicePixelRatio: 2 };
    expect(said(restWay(levels, { level: 'medium', sharp: false }, at))).toEqual(['medium own rest', 'medium own move']);
    expect(said(restWay(levels, { level: 'low', sharp: false }, at))).toEqual(['low own move']);
  });
  it('the last make of every way is the moving frame itself, marked move', () => {
    for (const level of ['high', 'medium', 'low'] as const)
      for (const sharp of [true, false])
        for (const named of [true, false])
          for (const lends of [true, false])
          for (const devicePixelRatio of [1, 1.5, 2, 3]) {
            const way = restWay(levels, { level, sharp }, { named, sharp: true, devicePixelRatio }, lends);
            expect(way[way.length - 1]).toEqual({ level, sharp, mark: 'move' });
            expect(way.slice(0, -1).every((m) => m.mark === 'rest' || m.mark === 'finest')).toBe(true);
            // The word finest: only where no level is named, the level is not lent, and the page moves on Medium.
            expect(way.some((m) => m.mark === 'finest')).toBe(!named && !lends && level === 'medium');
          }
  });
});

describe('the rest: the floor of 5 pictures a second (point 6 (b))', () => {
  // The longest way: the level's lending on, a page that moves at Low on a screen of 1 real pixel to a CSS pixel.
  const way = restWay(levels, { level: 'low', sharp: false }, { named: false, sharp: true, devicePixelRatio: 1 }, true);
  /** Rests for `frames` frames on a machine where a frame of a make takes `cost(make)` ms; hands back each frame's make. */
  const rest = (rule: ReturnType<typeof createRestRule>, frames: number, cost: (m: RestMake) => number, place = 'here'): RestMake[] => {
    const out: RestMake[] = [];
    let ms: number | null = null;
    for (let i = 0; i < frames; i += 1) {
      rule.time(ms, place);
      const make = rule.pick(true, way);
      out.push(make);
      ms = cost(make);
    }
    return out;
  };
  it('the floor is 200 ms', () => {
    expect(REST_FLOOR_MS).toBe(200);
    expect(1000 / REST_FLOOR_MS).toBe(5);
  });
  it('a machine that draws the finest make inside the floor rests in it for good', () => {
    const makes = rest(createRestRule(), 300, () => REST_FLOOR_MS);
    expect(new Set(said(makes))).toEqual(new Set(['high own rest']));
  });
  it('a machine too slow for High and fast enough for Medium rests at Medium, and tries High once', () => {
    const rule = createRestRule();
    const makes = rest(rule, 300, (m) => (m.level === 'high' ? 420 : 150));
    // High's first frame carries the change and is not judged; then REST_OVER_IN_A_ROW frames over the floor close it.
    expect(makes.filter((m) => m.level === 'high').length).toBe(1 + REST_OVER_IN_A_ROW);
    expect(said(makes.slice(-1))).toEqual(['medium own rest']);
    expect(rule.report().closed).toEqual(['high:own:rest']);
  });
  it('a machine too slow for every resting make rests in its moving frame, which is never closed: no dead still', () => {
    const rule = createRestRule();
    const makes = rest(rule, 300, () => 900);
    expect(said(makes.slice(-1))).toEqual(['low own move']);
    expect(makes.length).toBe(300);
    expect(rule.report().closed).toEqual(['high:own:rest', 'low:own:rest', 'medium:own:rest']);
  });
  it('one long frame alone (a page that was hidden) closes nothing', () => {
    const rule = createRestRule();
    let i = 0;
    const makes = rest(rule, 300, () => ((i += 1) % 7 === 0 ? 4000 : 60));
    expect(new Set(said(makes))).toEqual(new Set(['high own rest']));
  });
  it('a change of window or screen opens every make again', () => {
    const rule = createRestRule();
    rest(rule, 40, () => 900);
    expect(rule.report().closed.length).toBe(3);
    rule.time(900, 'there');
    expect(rule.report().closed).toEqual([]);
    expect(said([rule.pick(true, way)])).toEqual(['high own rest']);
  });
  it('decision (857), 5 (b): a make the floor has closed twice in one visit stays closed for that visit, whatever the place', () => {
    expect(REST_CLOSED_FOR_GOOD).toBe(2);
    const rule = createRestRule();
    const slowHigh = (m: RestMake): number => (m.level === 'high' ? 420 : 150);
    // The first place: High tried once (its first frame not judged, then two over the floor), and closed.
    expect(rest(rule, 40, slowHigh).filter((m) => m.level === 'high').length).toBe(1 + REST_OVER_IN_A_ROW);
    // A second place opens it: tried once more, closed the second time.
    expect(rest(rule, 40, slowHigh, 'there').filter((m) => m.level === 'high').length).toBe(1 + REST_OVER_IN_A_ROW);
    // A third place and a fourth: it stays closed, and the page pays no more for it.
    expect(rest(rule, 40, slowHigh, 'elsewhere').filter((m) => m.level === 'high').length).toBe(0);
    expect(rest(rule, 40, slowHigh, 'here').filter((m) => m.level === 'high').length).toBe(0);
    expect(rule.report().closed).toEqual(['high:own:rest']);
  });
  it('with the floor lifted (a review build\'s tool) the finest make stays whatever its time', () => {
    const rule = createRestRule();
    rule.floor(null);
    expect(new Set(said(rest(rule, 100, () => 5000)))).toEqual(new Set(['high own rest']));
  });
  it('a frame that does not rest is the moving frame', () => {
    const rule = createRestRule();
    expect(said([rule.pick(false, way)])).toEqual(['low own move']);
  });
});

const whole: StillMoment = { tree: {}, room: {}, strands: [{ of: {}, from: 0, to: 1 }], ornaments: {}, garland: {}, topper: {}, base: {}, come: { tree: 1, garland: 1 }, turn: 0, dark: 0, fade: null };

describe('the rest: the page, as the loop of src/main.ts drives it', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });
  /** A page that is enough for the one call: a body, a root, a window and a canvas that keep their listeners. */
  const pageOf = (): { canvas: HTMLElement; fire: (on: 'canvas' | 'window', type: string) => void } => {
    const heard: Record<string, ((e: { pointerId: number }) => void)[]> = {};
    const listen = (on: string) => (type: string, call: (e: { pointerId: number }) => void) => void (heard[`${on} ${type}`] ??= []).push(call);
    const root = { dataset: {} as Record<string, string> };
    vi.stubGlobal('document', { body: { dataset: { mode: 'live' } }, getElementById: (id: string) => (id === 'app' ? root : null) });
    vi.stubGlobal('window', { innerWidth: 1440, innerHeight: 900, addEventListener: listen('window') });
    vi.stubGlobal('location', { search: '' });
    return { canvas: { addEventListener: listen('canvas') } as unknown as HTMLElement, fire: (on, type) => (heard[`${on} ${type}`] ?? []).forEach((call) => call({ pointerId: 1 })) };
  };
  /**
   * A desk page that names no level, driven as the loop drives it: the meter is fed the time of the frame before
   * where the page was steady and that frame a moving one, then the frame's make is asked. `cost(make, samples)`:
   * the milliseconds the frame takes on this machine.
   */
  const visit = async (cost: (m: RestMake, samples: number) => number, devicePixelRatio = 1) => {
    const { restFrame, pageLifted, pageMoved, pageSteady } = await import('../src/app/rest');
    const p = pageOf();
    const meter = createLevelMeter(levels, 'high', { sharp: true, fine: true, devicePixelRatio: () => devicePixelRatio });
    const moving: Rung = { level: 'high', sharp: false };
    /** The level the scene was last told: at rest the rest's own. */
    let told = moving.level;
    const scene = { view: { step: 'ornaments', lightsOut: false, photo: false, photoFrame: 'hd', turn: 0, tilt: 0, closer: 0 }, moment: whole, lamps: 100, ready: () => null, get level() { return told; } };
    let now = 0;
    let last = -1;
    const seen: { make: RestMake; samples: number; ms: number }[] = [];
    const frame = (): RestMake => {
      if (last >= 0) {
        const next = meter.push(now - last, !pageLifted(undefined) && pageSteady() && pageMoved());
        if (next !== null) {
          moving.level = next;
          moving.sharp = meter.sharp;
        }
      }
      last = now;
      const f = restFrame(now, scene, levels, p.canvas, { moving: { ...moving }, ratio: 1, at: { named: false, sharp: true, devicePixelRatio }, probing: meter.level === null, own: told !== moving.level });
      told = f.make.level;
      const ms = cost(f.make, f.samples);
      seen.push({ make: f.make, samples: f.samples, ms });
      now += ms;
      return f.make;
    };
    return { p, meter, moving, frame, seen, clock: () => now };
  };

  it('point 4: thirty seconds of a slow rest never step the page down, and the meter counts none of its frames', async () => {
    // A slow card: a moving frame at High takes 28 ms (over the bar of 30 a second it holds), a resting one 190 ms.
    const v = await visit((m) => (m.mark === 'rest' ? 190 : 28));
    while (v.meter.level === null && spin('the first frames')) v.frame();
    expect(v.meter.level).toBe('high');
    const counted = v.meter.counted;
    const from = v.clock();
    while (v.clock() - from < 30_000 && spin('thirty seconds')) v.frame();
    const rested = v.seen.filter((f) => f.make.mark === 'rest');
    expect(rested.length).toBeGreaterThan(140);
    expect(rested.every((f) => 1000 / f.ms < v.meter.bar)).toBe(true);
    expect(v.meter.level).toBe('high');
    expect(v.meter.stepped).toBeNull();
    // Only the half second of quiet before the rest was counted: moving frames.
    expect(v.meter.counted - counted).toBeLessThanOrEqual(Math.ceil(REST_AFTER_MS / 28) + 1);
  });

  it('point 4: the meter\'s first frames are moving frames, and no rest begins before it has them', async () => {
    const v = await visit(() => 20);
    let f = v.frame();
    while (v.meter.level === null && spin('the first frames, each read')) {
      expect(f.mark).toBe('move');
      f = v.frame();
    }
    expect(v.meter.counted).toBe(levels.probeFrames);
    expect(v.meter.level).toBe('high');
    for (let i = 0; i < 40; i += 1) v.frame();
    expect(v.seen[v.seen.length - 1]!.make.mark).toBe('rest');
  });

  /** A screen of 2: moving at High 50 ms and at Medium sharp 40 ms (both under the bar), at Medium's own ratio 25 ms; a rest 120 ms. */
  const retina = (m: RestMake): number => (m.mark !== 'move' ? 120 : m.level === 'high' ? 50 : m.sharp ? 40 : 25);
  const down = async (cost: (m: RestMake, samples: number) => number = retina) => {
    const v = await visit(cost, 2);
    while (!(v.meter.level === 'medium' && !v.meter.sharp) && spin('the way down to Medium')) {
      v.p.fire('canvas', 'wheel');
      v.frame();
    }
    return v;
  };

  it('point 5: a page stepped down to Medium\'s own ratio rests at the screen\'s own density, and moves at its own ratio again', async () => {
    const v = await down();
    expect(v.moving).toEqual({ level: 'medium', sharp: false });
    for (let i = 0; i < 60; i += 1) v.frame();
    expect(v.seen[v.seen.length - 1]!.make).toEqual({ level: 'medium', sharp: true, mark: 'finest' });
    // A lent make is asked with 1 sample: its time is spent on the finer make.
    expect(v.seen[v.seen.length - 1]!.samples).toBe(1);
    const from = v.clock();
    while (v.clock() - from < 30_000 && spin('thirty seconds')) v.frame();
    expect(v.moving).toEqual({ level: 'medium', sharp: false });
    expect(v.seen[v.seen.length - 1]!.make).toEqual({ level: 'medium', sharp: true, mark: 'finest' });
  });

  it('point 5, the word finest: High\'s fir is asked for by the mark, first at the screen\'s density, then at the page\'s own, and the floor closes each', async () => {
    // Finest at the screen's density 300 ms (over the floor), finest at the page's own ratio 150 ms (inside it).
    const a = await down((m) => (m.mark === 'finest' ? (m.sharp ? 300 : 150) : m.mark === 'rest' ? 60 : retina(m)));
    for (let i = 0; i < 60; i += 1) a.frame();
    expect(a.seen[a.seen.length - 1]!.make).toEqual({ level: 'medium', sharp: false, mark: 'finest' });
    expect(a.seen[a.seen.length - 1]!.samples).toBe(1);
    expect(a.seen.filter((f) => f.make.mark === 'finest' && f.make.sharp).length).toBe(1 + REST_OVER_IN_A_ROW);
  });

  it('point 5, the word finest: a card too slow for High\'s fir at either density rests in the level\'s own make, and pays for it once', async () => {
    // Finest over the floor at either density: the page rests in the level's own make, marked rest, at its own ratio.
    const b = await down((m) => (m.mark === 'finest' ? 300 : m.mark === 'rest' ? 60 : retina(m)));
    for (let i = 0; i < 60; i += 1) b.frame();
    expect(b.seen[b.seen.length - 1]!.make).toEqual({ level: 'medium', sharp: false, mark: 'rest' });
    expect(b.seen.filter((f) => f.make.mark === 'finest').length).toBe(2 * (1 + REST_OVER_IN_A_ROW));
    expect(b.meter.level).toBe('medium');
    // A hand, and a rest again: the closed makes stay closed for the visit.
    b.p.fire('canvas', 'wheel');
    expect(b.frame()).toEqual({ level: 'medium', sharp: false, mark: 'move' });
    for (let i = 0; i < 60; i += 1) b.frame();
    expect(b.seen[b.seen.length - 1]!.make).toEqual({ level: 'medium', sharp: false, mark: 'rest' });
    expect(b.seen.filter((f) => f.make.mark === 'finest').length).toBe(2 * (1 + REST_OVER_IN_A_ROW));
  });

  it('point 6 (c): the hand\'s first move is answered by the very next frame in the moving make', async () => {
    const v = await down();
    for (let i = 0; i < 60; i += 1) v.frame();
    expect(v.seen[v.seen.length - 1]!.make.mark).toBe('finest');
    for (const hand of [['canvas', 'pointerdown'], ['canvas', 'wheel'], ['canvas', 'keydown']] as const) {
      v.p.fire(hand[0], hand[1]);
      expect(v.frame(), hand[1]).toEqual({ level: 'medium', sharp: false, mark: 'move' });
      v.p.fire('window', 'pointerup');
      for (let i = 0; i < 60; i += 1) v.frame();
      expect(v.seen[v.seen.length - 1]!.make, `${hand[1]}: at rest again`).toEqual({ level: 'medium', sharp: true, mark: 'finest' });
    }
  });

  it('point 6 (b): a card that cannot draw the resting make in 200 ms rests in its moving frame, and the meter counts none of it', async () => {
    const v = await visit((m) => (m.mark === 'rest' ? 900 : 28));
    while (v.meter.level === null && spin('the first frames')) v.frame();
    for (let i = 0; i < 60; i += 1) v.frame();
    const counted = v.meter.counted;
    for (let i = 0; i < 200; i += 1) v.frame();
    // The rung the meter stands on, as the meter says it (it began at the sharp start).
    expect(v.seen[v.seen.length - 1]!.make).toEqual({ level: 'high', sharp: v.meter.sharp, mark: 'move' });
    expect(v.seen.filter((f) => f.make.mark === 'rest').length).toBe(1 + REST_OVER_IN_A_ROW);
    expect(v.meter.counted).toBe(counted);
    expect(v.meter.level).toBe('high');
  });
});

describe('the rest: the loop\'s lines in src/main.ts', () => {
  const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
  const loop = main.slice(main.indexOf('const loop = (now: number)'));
  it('point 3: the mark is one word a live frame, written before the render, and the word kept is never written here', () => {
    // Decision (1182), B.1: a phone's word is the still's rule's own (stillMark, src/app/rest.ts), not its samples alone.
    const mark = "if (mode === 'live') scene.scene.userData.frameRest = rest ? rest.make.mark : stillMark();";
    expect(main.split('userData.frameRest').length - 1).toBe(1);
    expect(loop.indexOf(mark)).toBeGreaterThan(0);
    expect(loop.indexOf(mark)).toBeLessThan(loop.indexOf('renderer.render(scene,'));
    expect(main).not.toMatch(/['"]kept['"]/);
    expect(readFileSync(new URL('../src/app/rest.ts', import.meta.url), 'utf8')).not.toMatch(/['"]kept['"]/);
  });
  it('point 4: the meter is fed a frame only where the page was steady and that frame a moving one', () => {
    expect(main.split('meter.push(').length - 1).toBe(1);
    // Decision (1190), A.2: nor a frame the fir drew with the phone's lift (its word of the frame before, read here alone).
    expect(loop).toContain('const next = meter.push(now - lastFrame, !pageLifted(scene.scene.userData.frameLifted) && pageSteady() && pageMoved());');
    expect(main.split('userData.frameLifted').length - 1).toBe(1);
    expect(loop.indexOf('userData.frameLifted')).toBeLessThan(loop.indexOf('renderer.render(scene,'));
  });
  it('point 6 (c): the make is picked and the scene and the canvas are set to it before the frame is drawn', () => {
    const picked = loop.indexOf('restFrame(now, scene, config.levels, canvas,');
    const set = loop.indexOf('if (to.level !== drawnAt.level || to.sharp !== drawnAt.sharp) drawAs(to);');
    expect(picked).toBeGreaterThan(0);
    expect(set).toBeGreaterThan(picked);
    expect(loop.indexOf('renderer.render(scene,')).toBeGreaterThan(set);
  });
  it('point 6 (a): the scene is told the clock\'s time, and only the grain goes by the count of frames', () => {
    expect(loop).toContain('const t = (now - first) / 1000;');
    expect(loop).toContain('renderer.render(scene, { time: t, shutter: 0, samples, frameIndex: frames });');
    expect(loop).toContain('easer?.frame(t,');
    // Nothing else of the loop is handed the count of frames: not the scene, the easer, the budget or the interface.
    const code = loop.split('\n').filter((line) => !line.trim().startsWith('//')).join('\n');
    expect(code.match(/\bframes\b/g)?.length).toBe(4);
    for (const use of ['frameIndex: frames', 'frames++', '(frames - counted)', 'counted = frames']) expect(code.split(use).length - 1, use).toBe(1);
  });
  it('decision (857), 5 (a): the loop reads the address word finest; its saying on is a review build\'s alone', () => {
    expect(main).toContain('const finestWord = finestFromAddress(location.search);');
    expect(main).toContain("const finestAsked = REVIEW_BUILD && (finestWord === 'on' || finestWord === 'wait');");
    // Dec 29, 2026 (src/app/lost.ts, tests/lost.test.ts): a page loaded again after a lost picture rests as one that
    // names its level, with no finest. Where no picture was lost (`lostTimes` is 0) the line says what it said before:
    // named: named && !finestAsked, finest: finestWord !== 'off'.
    expect(main).toContain("const restAs = { named: (named && !finestAsked) || lostTimes > 0, finest: finestWord !== 'off' && lostTimes === 0 };");
    const restAs = (named: boolean, finestAsked: boolean, finestWord: string, lostTimes: number) => ({ named: (named && !finestAsked) || lostTimes > 0, finest: finestWord !== 'off' && lostTimes === 0 });
    for (const named of [false, true]) for (const asked of [false, true]) for (const word of ['', 'on', 'wait', 'off']) {
      expect(restAs(named, asked, word, 0), `${named} ${asked} ${word}`).toEqual({ named: named && !asked, finest: word !== 'off' });
      expect(restAs(named, asked, word, 1), `${named} ${asked} ${word} after a loss`).toEqual({ named: true, finest: false });
    }
    expect(loop).toContain('at: { named: restAs.named, finest: finestOpen(!restAs.finest, finestWaits, scene.scene.userData.finestReady), sharp: sharpStart, devicePixelRatio: dpr },');
  });
  it('a release build mounts no floor to lift: the entry is a review build\'s', () => {
    expect(main).toContain("...(REVIEW_BUILD ? { floor: (ms: number | null) => restFloor(ms) } : {})");
  });
});

describe('the rest: the first finest frame of a visit waits for the fir (decision (880), point 2, the first way)', () => {
  const levels = loadConfig().levels;
  const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
  it('the rule is off until the fir\'s side stands', () => {
    expect(FINEST_WAITS_READY).toBe(false);
  });
  it('the word finest is open only by the one value true where the visit waits; held off by the address it is never open', () => {
    expect(finestOpen(false, false, undefined)).toBe(true);
    for (const ready of [undefined, null, false, 0, 1, 'true', 'ready', {}]) expect(finestOpen(false, true, ready), String(ready)).toBe(false);
    expect(finestOpen(false, true, true)).toBe(true);
    for (const waits of [false, true]) expect(finestOpen(true, waits, true)).toBe(false);
  });
  it('until ready the page rests in the level\'s own fir, as with finest=off, and after it the way is the finest\'s', () => {
    const moving: Rung = { level: 'medium', sharp: false };
    const at = (ready: unknown) => ({ named: false, sharp: true, devicePixelRatio: 2, finest: finestOpen(false, true, ready) });
    expect(said(restWay(levels, moving, at(undefined)))).toEqual(['medium sharp rest', 'medium own rest', 'medium own move']);
    expect(said(restWay(levels, moving, at(true)))).toEqual(['medium sharp finest', 'medium own finest', 'medium own rest', 'medium own move']);
  });
  it('the loop tells the fir once, before the first frame, and only a desk page that may write the word', () => {
    // Where the door of the preloader stands and waits, the door tells the fir instead, after its line is painted.
    const told = "if (finestWants && !doorAsks) scene.scene.userData.finestWanted = true;";
    expect(main).toContain("const finestWants = desk && finestWaits && restAs.finest && !restAs.named;");
    expect(main.split('userData.finestWanted').length - 1).toBe(1);
    expect(main.indexOf(told)).toBeGreaterThan(0);
    expect(main.indexOf(told)).toBeLessThan(main.indexOf('const loop = (now: number)'));
    expect(main).toContain("const finestWaits = FINEST_WAITS_READY || (REVIEW_BUILD && finestWord === 'wait');");
    // The ready word is read, never written, by the loop: it is the fir's to say.
    expect(main.split('userData.finestReady').length - 1).toBe(1);
    expect(main).not.toMatch(/userData\.finestReady\s*=[^=]/);
  });
});

