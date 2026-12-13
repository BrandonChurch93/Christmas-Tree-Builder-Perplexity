// The budget's verdict and the page's two counts (kit/REQUESTS.md row 83; src/app/budget.ts, tools/measure-budget.mjs).
// The numbers themselves are read in a browser by `npm run measure -- --budget`; here stands the form of the verdict
// and the rules the counts are kept by.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import {
  BUDGET_LEVELS,
  MEGABYTE,
  budgetAsked,
  budgetCard,
  budgetFromAddress,
  budgetLineText,
  budgetVerdict,
  createLedger,
  heaviestFrame,
  holdOf,
  judgedOf,
  megabytes,
  pixelOf,
  watchContexts,
  watchCount,
  type LevelReading,
} from '../src/app/budget';

const levels = (raw as unknown as Config).levels;
const at = (share: number): LevelReading[] =>
  BUDGET_LEVELS.map((level) => ({
    level,
    triangles: Math.floor(levels[level].maxTriangles * share),
    drawCalls: Math.floor(levels[level].maxDrawCalls * share),
    textureMb: levels[level].maxTextureMb * share,
  }));

describe('the verdict of measure --budget', () => {
  it('sets nine numbers beside their limits in levels: three levels, each with triangles, draw calls and texture memory', () => {
    const v = budgetVerdict(levels, at(0.5));
    expect(v.lines.map((l) => `${l.level} ${l.what}`)).toEqual([
      'high triangles', 'high draw calls', 'high texture memory',
      'medium triangles', 'medium draw calls', 'medium texture memory',
      'low triangles', 'low draw calls', 'low texture memory',
    ]);
    for (const level of BUDGET_LEVELS) {
      const [t, d, m] = v.lines.filter((l) => l.level === level);
      expect([t!.limit, d!.limit, m!.limit]).toEqual([levels[level].maxTriangles, levels[level].maxDrawCalls, levels[level].maxTextureMb]);
      expect([t!.unit, d!.unit, m!.unit]).toEqual(['', '', 'MB']);
    }
  });

  it('exits 0 with all nine inside, and a number that equals its limit is inside', () => {
    const v = budgetVerdict(levels, at(1));
    expect(v.code).toBe(0);
    expect([v.inside, v.outside, v.unmeasured]).toEqual([9, 0, 0]);
    expect(v.summary).toBe('measure --budget: green, all 9 numbers inside their limits.');
  });

  it('exits 1 with one outside, and says how many', () => {
    const readings = at(0.5);
    readings[1] = { ...readings[1]!, drawCalls: levels.medium.maxDrawCalls + 1 };
    const v = budgetVerdict(levels, readings);
    expect(v.code).toBe(1);
    expect(v.lines.filter((l) => l.inside === false).map((l) => `${l.level} ${l.what}`)).toEqual(['medium draw calls']);
    expect(v.summary).toBe('measure --budget FAILED: 1 of 9 numbers outside its limit, 8 inside.');
  });

  it('exits 2 when a number could not be measured, whatever the others are: a level left out, a number that is none', () => {
    const two = at(0.5).slice(0, 2);
    expect(budgetVerdict(levels, two).code).toBe(2);
    expect(budgetVerdict(levels, two).unmeasured).toBe(3);
    const holed = at(0.5);
    holed[0] = { ...holed[0]!, textureMb: null };
    holed[2] = { ...holed[2]!, triangles: levels.low.maxTriangles * 2 };
    const v = budgetVerdict(levels, holed);
    expect(v.code).toBe(2);
    expect([v.outside, v.unmeasured]).toEqual([1, 1]);
    expect(v.summary).toBe('measure --budget: could not measure 1 of 9 numbers; 1 of the ones measured is outside. No verdict.');
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, -1]) {
      const r = at(0.5);
      r[1] = { ...r[1]!, triangles: bad };
      expect(budgetVerdict(levels, r).code, String(bad)).toBe(2);
    }
    expect(budgetVerdict(levels, []).unmeasured).toBe(9);
  });

  it('writes each number as one line with its limit', () => {
    const v = budgetVerdict(levels, [{ level: 'high', triangles: 1234567, drawCalls: 261, textureMb: 12.345 }]);
    expect(budgetLineText(v.lines[0]!)).toBe('ok    high    triangles       1,234,567 of 2,600,000');
    expect(budgetLineText(v.lines[1]!)).toBe('FAIL  high    draw calls      261 of 260');
    expect(budgetLineText(v.lines[2]!)).toBe('ok    high    texture memory  12.35 of 320 MB');
    expect(budgetLineText(v.lines[3]!)).toBe('none  medium  triangles       not measured of 1,200,000');
  });

  it('judges a level on the frame with the most triangles', () => {
    expect(heaviestFrame([])).toBeNull();
    const frames = [{ triangles: 10, drawCalls: 9, passes: 14 }, { triangles: 30, drawCalls: 2, passes: 14 }, { triangles: 30, drawCalls: 5, passes: 15 }];
    expect(heaviestFrame(frames)).toEqual(frames[2]);
  });
});

describe('the texture memory', () => {
  const RGBA16F = 0x881a;
  const RGBA8 = 0x8058;
  const RGBA = 0x1908;
  const DEPTH24 = 0x81a6;
  const HALF_FLOAT = 0x140b;

  it('knows the bytes of a pixel by its format, and names a format it does not know', () => {
    expect(pixelOf(RGBA16F)).toEqual({ bytes: 8, name: 'RGBA16F', known: true });
    expect(pixelOf(RGBA8).bytes).toBe(4);
    expect(pixelOf(RGBA, HALF_FLOAT).bytes).toBe(8);
    expect(pixelOf(RGBA).bytes).toBe(4);
    expect(pixelOf(DEPTH24).bytes).toBe(4);
    expect(pixelOf(0x9999)).toEqual({ bytes: 4, name: '0x9999', known: false });
    expect(megabytes(MEGABYTE * 1.5)).toBe(1.5);
  });

  it('counts a texture as width times height times the bytes of a pixel, with every level and face it holds', () => {
    const l = createLedger();
    const plain = {};
    l.storage(plain, 1, 1, RGBA16F, 3840, 2160, 1, false);
    expect(l.report().bytes).toBe(3840 * 2160 * 8);
    const chain = {};
    l.image(chain, 0, 0, RGBA8, 0, 256, 256, 1, false);
    l.mipmaps(chain);
    // 256 squared down to 1: 65536 + 16384 + ... + 1 pixels, four bytes each.
    expect(l.report().bytes - 3840 * 2160 * 8).toBe(87381 * 4);
    const cube = {};
    l.storage(cube, 6, 2, RGBA16F, 64, 64, 1, false);
    const r = l.report();
    expect(r.textures).toBe(3);
    expect(r.bytes).toBe(3840 * 2160 * 8 + 87381 * 4 + 6 * (64 * 64 + 32 * 32) * 8);
    expect(r.largest[0]).toMatchObject({ kind: 'texture', width: 3840, height: 2160, format: 'RGBA16F' });
    expect(r.largest.find((t) => t.width === 64)).toMatchObject({ layers: 6, levels: 2 });
  });

  it('counts a render buffer times its samples, and lets go of what is deleted', () => {
    const l = createLedger();
    const depth = {};
    const colour = {};
    l.buffer(depth, DEPTH24, 100, 50, 0);
    l.buffer(colour, RGBA16F, 100, 50, 4);
    expect(l.report()).toMatchObject({ buffers: 2, textures: 0, bufferBytes: 100 * 50 * 4 + 100 * 50 * 8 * 4, textureBytes: 0, samplesMost: 4 });
    l.buffer(colour, RGBA16F, 10, 10, 4);
    expect(l.report().bufferBytes).toBe(100 * 50 * 4 + 10 * 10 * 8 * 4);
    l.drop(colour);
    expect(l.report().samplesMost).toBe(1);
    l.drop(depth);
    expect(l.report().bytes).toBe(0);
  });

  it('names every format it took as four bytes', () => {
    const l = createLedger();
    l.storage({}, 1, 1, 0x9999, 2, 2, 1, false);
    expect(l.report().unknownFormats).toEqual(['0x9999']);
    expect(l.report().bytes).toBe(16);
  });

  it('is fed by the calls that size a texture or a buffer, for each context by itself, and never stands in a call\'s way', () => {
    const seen: string[] = [];
    const proto: Record<string, (...a: unknown[]) => unknown> = {};
    for (const name of ['activeTexture', 'bindTexture', 'bindRenderbuffer', 'deleteTexture', 'deleteRenderbuffer', 'texImage2D', 'texStorage2D', 'generateMipmap', 'renderbufferStorage', 'renderbufferStorageMultisample'])
      proto[name] = (...a: unknown[]) => {
        seen.push(name);
        return a.length;
      };
    const ledgerOf = watchContexts(proto);
    const a = Object.create(proto) as Record<string, (...a: unknown[]) => unknown>;
    const b = Object.create(proto) as Record<string, (...a: unknown[]) => unknown>;
    expect(ledgerOf(a)).toBeNull();
    const T2D = 0x0de1;
    const RB = 0x8d41;
    const tex = {};
    const tex2 = {};
    const buf = {};
    a.bindTexture!(T2D, tex);
    expect(a.texStorage2D!(T2D, 1, RGBA16F, 8, 4)).toBe(5);
    a.activeTexture!(0x84c1);
    a.bindTexture!(T2D, tex2);
    a.texImage2D!(T2D, 0, RGBA, 4, 4, 0, RGBA, 0x1401, null);
    a.texImage2D!(T2D, 0, RGBA, RGBA, 0x1401, { width: 16, height: 2 });
    a.generateMipmap!(T2D);
    a.bindRenderbuffer!(RB, buf);
    a.renderbufferStorageMultisample!(RB, 4, DEPTH24, 8, 4);
    // tex: 8 by 4 by 8 bytes. tex2: 16 by 2, then 8 by 1, 4, 2, 1 pixels wide and one high, four bytes each. buf: 8 by 4 by 4 samples by 4.
    expect(ledgerOf(a)!.report()).toMatchObject({ textures: 2, buffers: 1, textureBytes: 8 * 4 * 8 + (32 + 8 + 4 + 2 + 1) * 4, bufferBytes: 8 * 4 * 4 * 4 });
    expect(ledgerOf(b)).toBeNull();
    a.deleteTexture!(tex);
    a.deleteRenderbuffer!(buf);
    expect(ledgerOf(a)!.report()).toMatchObject({ textures: 1, buffers: 0 });
    // A call with nothing bound is passed on and counts nothing.
    expect(b.texStorage2D!(T2D, 1, RGBA16F, 8, 4)).toBe(5);
    expect(ledgerOf(b)!.report().bytes).toBe(0);
    expect(seen.filter((n) => n === 'texStorage2D').length).toBe(2);
  });
});

describe('the count of a frame', () => {
  it('keeps what the renderer drew before each clearing, and closes a frame with all of it', () => {
    const info = {
      render: { calls: 0, triangles: 0, frame: 0 },
      reset() {
        this.render.calls = 0;
        this.render.triangles = 0;
      },
    };
    const count = watchCount(info);
    const draw = (calls: number, triangles: number): void => {
      info.render.calls += calls;
      info.render.triangles += triangles;
      info.render.frame += 1;
    };
    // A picture the scene takes for itself, then the renderer clears its count and draws the scene, then the passes after it.
    draw(40, 9000);
    info.reset();
    draw(120, 50000);
    for (let k = 0; k < 13; k += 1) draw(1, 1);
    expect(count.frame()).toEqual({ drawCalls: 173, triangles: 59013, passes: 15 });
    info.reset();
    draw(120, 50000);
    expect(count.frame()).toEqual({ drawCalls: 120, triangles: 50000, passes: 1 });
    expect(count.frame()).toEqual({ drawCalls: 0, triangles: 0, passes: 0 });
  });
});

describe('the page', () => {
  it('counts only when its address asks, and then hands the counts out on the page', () => {
    expect(budgetAsked('?level=low')).toBe(false);
    expect(budgetAsked('?level=low&budget')).toBe(true);
    const proto = { texStorage2D: () => undefined };
    const own = proto.texStorage2D;
    expect(budgetFromAddress('?level=low', proto, {})).toBeNull();
    expect(proto.texStorage2D).toBe(own);
    const page: { __CTB_BUDGET?: { report(): { frameCount: number; held: unknown }; frame(): unknown } } = {};
    const budget = budgetFromAddress('?budget', proto, page)!;
    expect(proto.texStorage2D).not.toBe(own);
    expect(budget.frame()).toBeNull();
    const info = { render: { calls: 3, triangles: 7, frame: 1 }, reset() { this.render.calls = 0; this.render.triangles = 0; } };
    const context = Object.create(proto) as object;
    budget.watch({ info, getContext: () => context, domElement: { width: 20, height: 10 } });
    info.render.calls += 2;
    expect(budget.frame()).toEqual({ drawCalls: 5, triangles: 7, passes: 0 });
    expect(page.__CTB_BUDGET!.report()).toMatchObject({ frameCount: 1, frames: [{ drawCalls: 5, triangles: 7, passes: 0 }], held: null, canvas: { width: 20, height: 10 } });
  });

  it('holds what a machine with a card holds when its address says budget=card: the scene\'s picture is smoothed', () => {
    expect(budgetCard('?budget')).toBe(false);
    expect(budgetCard('?level=high&budget=card')).toBe(true);
    expect(budgetFromAddress('?budget', {}, {})!.card).toBe(false);
    expect(budgetFromAddress('?budget=card', {}, {})!.card).toBe(true);
    const main = readFileSync('src/main.ts', 'utf8');
    const line = 'if (budget?.card) renderer.smoothOne = true;';
    expect(main.split(line).length - 1).toBe(1);
    expect(main.indexOf(line)).toBeGreaterThan(main.indexOf('budget?.watch(renderer.gl);'));
    expect(main.indexOf(line)).toBeLessThan(main.indexOf('const loop = (now: number)'));
    // The judged verdict is the card's, read over sixteen frames at rest; the page as this machine draws it is told.
    const tool = readFileSync('tools/measure-budget.mjs', 'utf8');
    expect(tool).toContain('const REST_FRAMES = 16;');
    expect(tool).toContain("budget${card ? '=card' : ''}");
    expect(tool).toContain('const verdict = verdictFor(record.levels);');
    expect(tool).toContain('return verdict.code;');
  });

  it('sets the watch before the renderer is made and closes a frame at each turn of the loop', () => {
    const main = readFileSync('src/main.ts', 'utf8');
    const watch = main.indexOf('budgetFromAddress(location.search');
    expect(watch).toBeGreaterThan(-1);
    expect(watch).toBeLessThan(main.indexOf('new Renderer('));
    expect(main).toContain('budget?.watch(renderer.gl);');
    const draws = main.indexOf('renderer.render(scene, { time: t,');
    expect(main.indexOf('budget?.frame(t, scene.ornaments?.frame);')).toBeGreaterThan(draws);
    expect(main.indexOf('budget?.frame(t, scene.ornaments?.frame);')).toBeLessThan(main.indexOf('requestAnimationFrame(loop);', draws));
  });

  it('is measured by npm run measure -- --budget, which says how the counts are read', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> };
    expect(pkg.scripts.measure).toBe('node tools/measure.mjs');
    const measure = readFileSync('tools/measure.mjs', 'utf8');
    expect(measure).toContain("await import('./measure-budget.mjs')");
    expect(measure).not.toContain('not built yet');
    const tool = readFileSync('tools/measure-budget.mjs', 'utf8');
    expect(tool).toContain('HOW THE FRAME\'S COUNTS ARE READ');
    expect(tool).toContain("console.log(`how the counts are read: ${HOW}`)");
    expect(tool).toContain("join(root, 'out', 'work', 'measure-budget.json')");
    for (const word of ['--look', '--part', 'level=${level}&budget']) expect(tool, word).toContain(word);
  });
});

describe('the hold of the reader of frames at rest', () => {
  // A page at 60 frames a second: a round of a quarter second is 15 frames.
  const at60 = (n: number): number[] => Array.from({ length: n }, (_, i) => i / 60);

  it('is bound by the round on a quick page: a quarter second and a frame more', () => {
    expect(holdOf(at60(16), 16, 0.25).full).toBe(false);
    const h = holdOf(at60(17), 16, 0.25);
    expect(h).toMatchObject({ full: true, bound: 'round', frames: 17 });
    expect(h.seconds).toBeCloseTo(16 / 60, 9);
  });

  it('is bound by the 16 frames on a slow page', () => {
    const slow = Array.from({ length: 16 }, (_, i) => i * 2);
    expect(holdOf(slow.slice(0, 15), 16, 0.25).full).toBe(false);
    expect(holdOf(slow, 16, 0.25)).toEqual({ full: true, bound: 'frames', frames: 16, seconds: 30 });
  });

  it('counts a fixed step by the scene\'s clock: 30 frames and one at 120 a second', () => {
    const at120 = Array.from({ length: 40 }, (_, i) => i / 120);
    expect(holdOf(at120.slice(0, 31), 16, 0.25).full).toBe(false);
    expect(holdOf(at120.slice(0, 32), 16, 0.25)).toMatchObject({ full: true, bound: 'round', frames: 32 });
  });

  it('names the reader\'s own floor when that is what bound, and is not full with no frame', () => {
    expect(holdOf(at60(100), 16, 0.25, 3.5).full).toBe(false);
    expect(holdOf(at60(211), 16, 0.25, 3.5)).toMatchObject({ full: true, bound: 'floor', frames: 211 });
    expect(holdOf([], 16, 0.25)).toEqual({ full: false, bound: null, frames: 0, seconds: 0 });
  });
});

describe('the judging of every frame of a hold', () => {
  it('judges the frames alone where no face is told', () => {
    const frames = [
      { drawCalls: 90, triangles: 500, passes: 4 },
      { drawCalls: 120, triangles: 400, passes: 5 },
    ];
    expect(judgedOf(frames)).toEqual({ triangles: 500, drawCalls: 120, passes: 4, mostDraws: 120, main: null, face: null });
    expect(judgedOf(frames, 43)).toMatchObject({ drawCalls: 120, face: null });
    expect(judgedOf([])).toBeNull();
  });

  it('judges the heaviest main picture and the one heaviest face where they are told', () => {
    const frames = [
      { drawCalls: 81, triangles: 500, passes: 4, faces: 1, faceDraws: 26 },
      { drawCalls: 70, triangles: 450, passes: 4, faces: 1, faceDraws: 15 },
      { drawCalls: 60, triangles: 300, passes: 3, faces: 0, faceDraws: 0 },
    ];
    // The mains are 55, 55 and 60; the faces seen 26 and 15. The heaviest main never met the heaviest face in one frame.
    expect(judgedOf(frames)).toMatchObject({ triangles: 500, drawCalls: 86, mostDraws: 81, main: 60, face: 26 });
    // The page says a face of its last whole picture took 43.
    expect(judgedOf(frames, 43)).toMatchObject({ drawCalls: 103, main: 60, face: 43 });
  });

  it('is never under the heaviest frame, as when a frame took two faces', () => {
    const frames = [
      { drawCalls: 130, triangles: 500, passes: 6, faces: 2, faceDraws: 70 },
      { drawCalls: 60, triangles: 300, passes: 3, faces: 0, faceDraws: 0 },
    ];
    expect(judgedOf(frames)).toMatchObject({ drawCalls: 130, main: 60, face: 0 });
  });
});

describe('what the page tells of a frame', () => {
  it('keeps the scene\'s clock and the faces with the frame when they are handed in', () => {
    const info = { render: { calls: 9, triangles: 11, frame: 0 }, reset() {} };
    const budget = budgetFromAddress('?budget', {}, {});
    budget?.watch({ info, getContext: () => ({}) });
    expect(budget?.frame(1.5, { faces: 1, draws: 4 })).toEqual({ drawCalls: 9, triangles: 11, passes: 0, time: 1.5, faces: 1, faceDraws: 4 });
    expect(budget?.frame(1.75, null)).toMatchObject({ time: 1.75 });
    expect(budget?.report().frames[1].faces).toBeUndefined();
  });
});
