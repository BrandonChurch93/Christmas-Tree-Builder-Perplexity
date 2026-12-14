// The budget's verdict and the page's two counts (kit/REQUESTS.md row 83; src/app/budget.ts, tools/measure-budget.mjs).
// The numbers themselves are read in a browser by `npm run measure -- --budget`; here stands the form of the verdict
// and the rules the counts are kept by.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import {
  BUDGET_LEVELS,
  MADE_LINES,
  MEGABYTE,
  READ_WORDS,
  STILL_ASK,
  STILL_FRAMES,
  budgetAsked,
  budgetCard,
  budgetFromAddress,
  budgetLineText,
  budgetVerdict,
  createLedger,
  heaviestFrame,
  holdOf,
  judgedOf,
  madeLines,
  megabytes,
  memoryAsHeld,
  oneSample,
  pixelOf,
  stillTold,
  watchContexts,
  watchCount,
  type LevelReading,
} from '../src/app/budget';

// @ts-expect-error a tool's script, without types
import { decodeMappings, firstName, holdersLines, madeLine, ownerOf, placeIn, readMap, wordFolder } from '../tools/measure-budget-holders.mjs';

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

describe('the names of what is held', () => {
  const RGBA16F = 0x881a;
  const RGBA8 = 0x8058;
  const DEPTH24 = 0x81a6;
  it('cuts a script\'s own account of where it stands to a function and a file with its line and column', () => {
    const v8 = ['Error', '    at wrapped (http://127.0.0.1:4173/assets/index-AbC.js:10:20)', '    at Wt.setupRenderTarget (http://127.0.0.1:4173/assets/scene-XyZ.js:3812:44)', '    at http://127.0.0.1:4173/assets/index-AbC.js:7:1', '    at async Promise.all (index 0)'].join('\n');
    expect(madeLines(v8)).toEqual(['wrapped assets/index-AbC.js:10:20', 'Wt.setupRenderTarget assets/scene-XyZ.js:3812:44', 'assets/index-AbC.js:7:1', 'async Promise.all index 0']);
    expect(madeLines(v8, 1, 2)).toEqual(['Wt.setupRenderTarget assets/scene-XyZ.js:3812:44', 'assets/index-AbC.js:7:1']);
    // The other form: a name, an at sign, the place.
    expect(madeLines('draw@http://host/assets/a.js:1:2\n@http://host/assets/a.js:3:4')).toEqual(['draw assets/a.js:1:2', 'assets/a.js:3:4']);
    expect(madeLines(undefined)).toEqual([]);
    expect(madeLines(Array.from({ length: 60 }, (_, i) => `    at f${i} (http://h/a.js:${i}:1)`).join('\n')).length).toBe(MADE_LINES);
  });

  it('keeps for each thing the first maker told and the shader\'s words it was read through, and gives out all things unless fewer are asked', () => {
    const l = createLedger();
    const things = Array.from({ length: 15 }, (_, i) => {
      const t = { i };
      l.storage(t, 1, 1, RGBA8, 16 + i, 16, 1, false);
      return t;
    });
    const buffer = {};
    l.buffer(buffer, DEPTH24, 4, 4, 1);
    l.made(things[14]!, ['makeTarget src.js:1:1', 'main src.js:2:2']);
    l.made(things[14]!, ['another src.js:9:9']);
    l.made(buffer, ['makeTarget src.js:1:1']);
    for (let i = 0; i < READ_WORDS + 3; i += 1) l.readAs(things[14]!, `uWord${i}`);
    l.readAs(things[14]!, 'uWord0');
    const all = l.report();
    expect(all.largest.length).toBe(16);
    expect(all.largest[0]).toMatchObject({ width: 30, made: ['makeTarget src.js:1:1', 'main src.js:2:2'] });
    expect(all.largest[0]!.readAs).toEqual(Array.from({ length: READ_WORDS }, (_, i) => `uWord${i}`));
    expect(all.largest[1]).toMatchObject({ width: 29, made: [], readAs: [] });
    expect(all.largest[15]).toMatchObject({ kind: 'buffer', made: ['makeTarget src.js:1:1'], readAs: [], target: true });
    // A texture is one a picture is drawn into once it is set on a frame buffer; until it is let go.
    expect(all.largest[0]!.target).toBe(false);
    l.drawnInto(things[14]!);
    expect(l.report().largest[0]!.target).toBe(true);
    expect(l.report(12).largest.length).toBe(12);
    expect(l.report(12).bytes).toBe(all.bytes);
    // What is let go takes its names with it: the same object sized anew is told anew.
    l.drop(things[14]!);
    l.storage(things[14]!, 1, 1, RGBA8, 30, 16, 1, false);
    expect(l.report().largest[0]).toMatchObject({ width: 30, made: [], readAs: [] });
  });

  it('is told the maker by the call that first sizes a thing, and the words by the samplers of the program in use at a draw', () => {
    const T2D = 0x0de1;
    const CUBE = 0x8513;
    const RB = 0x8d41;
    const SAMPLER_2D = 0x8b5e;
    const SAMPLER_CUBE = 0x8b60;
    const INT = 0x1404;
    const proto: Record<string, (...a: unknown[]) => unknown> = {};
    for (const name of ['activeTexture', 'bindTexture', 'bindRenderbuffer', 'deleteTexture', 'texStorage2D', 'renderbufferStorage', 'useProgram', 'uniform1i', 'uniform1iv', 'drawElements', 'drawArrays', 'framebufferTexture2D']) proto[name] = () => undefined;
    // Two programs: each tells three words, of which one is no sampler; a place is an object of its own.
    const told: Record<string, [string, number][]> = { paper: [['uPaper', SAMPLER_2D], ['uRoom', SAMPLER_CUBE], ['uLevel', INT]], glow: [['uSteps[0]', SAMPLER_2D], ['uRoom', SAMPLER_CUBE], ['uLevel', INT]] };
    const placeOf = new Map<string, object>();
    proto.getActiveUniform = (program, i) => ({ name: told[(program as { name: string }).name]![i as number]![0], type: told[(program as { name: string }).name]![i as number]![1], size: 1 });
    proto.getUniformLocation = (program, name) => {
      const key = `${(program as { name: string }).name}.${name as string}`;
      if (!placeOf.has(key)) placeOf.set(key, { key });
      return placeOf.get(key);
    };
    const ledgerOf = watchContexts(proto);
    const gl = Object.create(proto) as Record<string, (...a: unknown[]) => unknown>;
    const paper = { name: 'paper' };
    const glow = { name: 'glow' };
    for (const program of [paper, glow]) for (let i = 0; i < 3; i += 1) expect(gl.getUniformLocation!(program, (gl.getActiveUniform!(program, i) as { name: string }).name)).toBe(placeOf.get(`${program.name}.${told[program.name]![i]![0]}`));
    const sheet = { is: 'sheet' };
    const room = { is: 'room' };
    const stepA = { is: 'step a' };
    const stepB = { is: 'step b' };
    const depth = { is: 'depth' };
    function makesTheSheet(): void {
      gl.activeTexture!(0x84c0 + 1);
      gl.bindTexture!(T2D, sheet);
      gl.texStorage2D!(T2D, 1, RGBA8, 8, 8);
    }
    function makesTheRest(): void {
      gl.activeTexture!(0x84c0 + 2);
      gl.bindTexture!(CUBE, room);
      gl.texStorage2D!(CUBE, 1, RGBA16F, 4, 4);
      gl.activeTexture!(0x84c0 + 3);
      gl.bindTexture!(T2D, stepA);
      gl.texStorage2D!(T2D, 1, RGBA16F, 2, 2);
      gl.activeTexture!(0x84c0 + 4);
      gl.bindTexture!(T2D, stepB);
      gl.texStorage2D!(T2D, 1, RGBA16F, 1, 1);
      gl.bindRenderbuffer!(RB, depth);
      gl.renderbufferStorage!(RB, DEPTH24, 8, 8);
    }
    makesTheSheet();
    makesTheRest();
    // Sized a second time from elsewhere, the sheet keeps its first maker.
    gl.activeTexture!(0x84c0 + 1);
    gl.texStorage2D!(T2D, 1, RGBA8, 8, 8);

    gl.useProgram!(paper);
    gl.uniform1i!(placeOf.get('paper.uPaper'), 1);
    gl.uniform1i!(placeOf.get('paper.uRoom'), 2);
    // A number that is no sampler names nothing, though it is the number of a unit that holds a texture.
    gl.uniform1i!(placeOf.get('paper.uLevel'), 3);
    gl.drawElements!(4, 6, 0x1405, 0);
    gl.useProgram!(glow);
    gl.uniform1iv!(placeOf.get('glow.uSteps[0]'), new Int32Array([3, 4]));
    // The glow's room stands at a unit where only a flat texture is bound: a cube's sampler does not read it.
    gl.uniform1i!(placeOf.get('glow.uRoom'), 1);
    gl.drawArrays!(4, 0, 3);

    const by = (width: number, kind = 'texture') => ledgerOf(gl)!.report().largest.find((t) => t.width === width && t.kind === kind)!;
    expect(by(8).readAs).toEqual(['uPaper']);
    expect(by(4).readAs).toEqual(['uRoom']);
    expect(by(2).readAs).toEqual(['uSteps[0]']);
    expect(by(1).readAs).toEqual(['uSteps[1]']);
    expect(by(8, 'buffer').readAs).toEqual([]);
    // The room is set on a frame buffer: a picture is drawn into it. The sheet is only read.
    gl.framebufferTexture2D!(0x8d40, 0x8ce0, 0x8515, room, 0);
    expect([by(8).target, by(4).target, by(8, 'buffer').target]).toEqual([false, true, true]);
    // The maker's lines begin at the call itself: the function that made the thing stands first.
    expect(by(8).made[0]).toMatch(/makesTheSheet .*ui-budget\.test\.ts:\d+:\d+$/);
    for (const t of [by(4), by(2), by(1), by(8, 'buffer')]) expect(t.made[0]).toMatch(/makesTheRest .*ui-budget\.test\.ts:\d+:\d+$/);
    expect(by(8).made.length).toBeGreaterThan(1);
    expect(by(8).made.length).toBeLessThanOrEqual(MADE_LINES);
    // A sampler moved to another unit reads what stands there from then on.
    gl.useProgram!(paper);
    gl.uniform1i!(placeOf.get('paper.uPaper'), 3);
    gl.drawElements!(4, 6, 0x1405, 0);
    expect(by(2).readAs).toEqual(['uSteps[0]', 'uPaper']);
    expect(by(8).readAs).toEqual(['uPaper']);
  });
});

describe('the holders told from the record (tools/measure-budget-holders.mjs)', () => {
  const map = { sources: ['node_modules/three/build/three.module.js', 'src/core/renderer.ts', 'src/app/budget.ts', 'src/world/trim/paper.ts'], lines: decodeMappings('AAAA,IAAC;;ACCA,gBAAgB,UCAA,UCAA') };

  it('reads a source map\'s marks and finds the last mark at or before a place', () => {
    // Line 1: column 0 to three 1:1, column 4 to three 1:2. Line 2: none. Line 3: column 0 to the renderer 2:2,
    // column 16 to the renderer 2:18, column 26 to the ledger 2:18, column 36 to the paper 2:18.
    expect(map.lines).toEqual([[[0, 0, 0, 0], [4, 0, 0, 1]], [], [[0, 1, 1, 1], [16, 1, 1, 17], [26, 2, 1, 17], [36, 3, 1, 17]]]);
    expect(placeIn(map, 1, 1)).toEqual({ file: 'node_modules/three/build/three.module.js', line: 1 });
    expect(placeIn(map, 1, 400)).toEqual({ file: 'node_modules/three/build/three.module.js', line: 1 });
    expect(placeIn(map, 2, 1)).toBeNull();
    expect(placeIn(map, 3, 17)).toEqual({ file: 'src/core/renderer.ts', line: 2 });
    expect(placeIn(map, 3, 26)).toEqual({ file: 'src/core/renderer.ts', line: 2 });
    expect(placeIn(map, 3, 27)).toEqual({ file: 'src/app/budget.ts', line: 2 });
    expect(placeIn(map, 9, 1)).toBeNull();
    const read = readMap(JSON.stringify({ sources: ['../../src/core/renderer.ts', '../../node_modules/three/build/three.module.js'], mappings: 'AAAA' }), '/tree/dist/assets', '/tree');
    expect(read.sources).toEqual(['src/core/renderer.ts', 'node_modules/three/build/three.module.js']);
    expect(madeLine('Wt.setRenderTarget assets/index-AbCdEfGh.js:3:17')).toEqual({ name: 'Wt.setRenderTarget', file: 'assets/index-AbCdEfGh.js', line: 3, column: 17 });
    expect(madeLine('assets/index-AbCdEfGh.js:3:17')).toEqual({ name: '', file: 'assets/index-AbCdEfGh.js', line: 3, column: 17 });
    expect(madeLine('async Promise.all index 0')).toBeNull();
    expect(firstName('assets/index-AbCdEfGh.js')).toBe('assets/index.js');
  });

  const files = [
    { path: 'src/world/trim/paper.ts', text: 'uniform sampler2D uPaper; uniform sampler2D map;' },
    { path: 'src/world/trim/ribbon.ts', text: 'uPaper: { value: sheet }' },
    { path: 'src/core/renderer.ts', text: 'uniform sampler2D uScene; map: x; uPaperBack' },
    { path: 'src/app/budget.ts', text: 'uScene uPaper' },
  ];
  const where = (line: string) => {
    const m = madeLine(line);
    return m ? placeIn(map, m.line, m.column) : null;
  };
  const folderOf = (word: string) => wordFolder(word, files);

  it('gives a word the one folder that holds every file with it, and no folder to a word of several or of none', () => {
    expect(folderOf('uPaper')).toBe('src/world/trim');
    expect(folderOf('uPaper[3]')).toBe('src/world/trim');
    expect(folderOf('uScene')).toBe('src/core');
    expect(folderOf('map')).toBeNull();
    expect(folderOf('envMap')).toBeNull();
    expect(folderOf('not a word')).toBeNull();
  });

  it('names a thing drawn into by the nearest line in src, and a texture that is only read by its words', () => {
    const base = { width: 8, height: 8, layers: 1, levels: 1, format: 'RGBA8', bytes: 256 };
    // The ledger's own line and three's lines are passed over: the nearest line of src is the renderer's.
    const drawn = { ...base, kind: 'buffer', target: true, readAs: [], made: ['wrapped a.js:3:27', 'x a.js:1:1', 'draw a.js:3:17', 'lay a.js:3:37'] };
    expect(ownerOf(drawn, where, folderOf)).toMatchObject({ folder: 'src/core', by: 'drawn into', at: 'src/core/renderer.ts:2', chain: ['src/core/renderer.ts', 'src/world/trim/paper.ts'] });
    // A texture that is only read was sized at the draw that read it first: its words name it, not that line.
    const read = { ...base, kind: 'texture', target: false, readAs: ['map', 'uPaper'], made: drawn.made };
    expect(ownerOf(read, where, folderOf)).toMatchObject({ folder: 'src/world/trim', by: 'read', at: 'src/core/renderer.ts:2' });
    expect(ownerOf({ ...read, readAs: ['map'] }, where, folderOf)).toMatchObject({ folder: null, by: 'none' });
    expect(ownerOf({ ...read, readAs: ['uPaper', 'uScene'] }, where, folderOf)).toMatchObject({ folder: null, by: 'several' });
    expect(ownerOf({ ...drawn, made: ['x a.js:1:1'] }, where, folderOf)).toMatchObject({ folder: null, by: 'none', at: null });

    const lines: string[] = holdersLines('HIGH', { bytes: 1024, textures: 2, buffers: 1, largest: [{ ...drawn, bytes: 512 }, read, { ...read, readAs: ['map'] }] }, where, folderOf);
    expect(lines[0]).toBe('HIGH: 0.00 MB in 2 textures and 1 render buffers.');
    const sums = lines.filter((l) => l.includes(' % '));
    expect(sums.map((l) => l.trim().replace(/\s+/g, ' '))).toEqual(['0.00 MB 50.0 % 1 thing src/core (drawn into)', '0.00 MB 25.0 % 1 thing src/world/trim (read)', '0.00 MB 25.0 % 1 thing not named']);
    expect(lines.find((l) => l.includes('buffer 8 by 8 RGBA8'))).toContain('drawn into first at src/core/renderer.ts:2');
    expect(lines.find((l) => l.includes('read as map, uPaper (src/world/trim)'))).toContain('[src/world/trim]');
    // A record written before the names were kept says so, and before every thing was kept too.
    const old: string[] = holdersLines('HIGH', { bytes: 1024, textures: 5, buffers: 1, largest: [{ ...base, kind: 'buffer' }] }, where, folderOf);
    expect(old[1]).toContain('lists 1 of the 6 things');
    expect(old[2]).toContain('keeps no lines and no words');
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
    // A frame says the samples it was asked with and when it was closed, beside its count (row 129).
    const closed = budget.frame()!;
    expect(closed).toMatchObject({ drawCalls: 5, triangles: 7, passes: 0, samples: 1 });
    expect(typeof closed.at).toBe('number');
    expect(page.__CTB_BUDGET!.report()).toMatchObject({ frameCount: 1, frames: [{ drawCalls: 5, triangles: 7, passes: 0, samples: 1 }], held: null, canvas: { width: 20, height: 10 }, still: null, stillFrames: 0 });
  });

  it('budget=card names the page measured as a card holds it and changes nothing the page draws (row 129)', () => {
    expect(budgetCard('?budget')).toBe(false);
    expect(budgetCard('?level=high&budget=card')).toBe(true);
    expect(budgetFromAddress('?budget', {}, {})!.card).toBe(false);
    expect(budgetFromAddress('?budget=card', {}, {})!.card).toBe(true);
    // The word no longer sets the renderer's smoothOne: such a page made buffers no visitor's page makes.
    const main = readFileSync('src/main.ts', 'utf8');
    expect(main).not.toContain('smoothOne');
    expect(main).not.toContain('budget?.card');
    // The judged verdict is the card's, read over sixteen frames at rest; the page as this machine draws it is told.
    const tool = readFileSync('tools/measure-budget.mjs', 'utf8');
    expect(tool).toContain('const REST_FRAMES = 16;');
    expect(tool).toContain("budget${card ? '=card' : ''}");
    expect(tool).toContain('const verdict = verdictFor(record.levels);');
    expect(tool).toContain('return verdict.code;');
  });

  it('the still\'s count is set while the page runs, by the page\'s own entry (row 129)', () => {
    const page: { __CTB_BUDGET?: { still(count: number | null): number | null; report(): { still: number | null; stillFrames: number } } } = {};
    const budget = budgetFromAddress('?budget=card', {}, page)!;
    expect(page.__CTB_BUDGET!.report()).toMatchObject({ still: null, stillFrames: 0 });
    expect(page.__CTB_BUDGET!.still(1)).toBe(1);
    expect(budget.report().still).toBe(1);
    expect(page.__CTB_BUDGET!.still(STILL_ASK)).toBe(2);
    expect(budget.report().still).toBe(2);
    expect(() => page.__CTB_BUDGET!.still(5)).toThrow();
    expect(budget.report().still).toBe(2);
    expect(page.__CTB_BUDGET!.still(null)).toBeNull();
    // The tool holds the still off from the page's opening, asks it after the hold and reads the memory after its frames.
    const tool = readFileSync('tools/measure-budget.mjs', 'utf8');
    const off = tool.indexOf('window.__CTB_BUDGET.still(1) === 1');
    const hold = tool.indexOf('const read = await framesAtRest(cap.page');
    const after = tool.indexOf('await stillAfterHold(cap.page, STILL.ask, STILL.frames');
    expect(off).toBeGreaterThan(-1);
    expect(hold).toBeGreaterThan(off);
    expect(after).toBeGreaterThan(hold);
    expect(tool).toContain('const held = (still?.report ?? report).held;');
    expect(tool).toContain('const rest = card ? STILL.oneSample(read.rest) : read.rest;');
    expect(tool).toContain('STILL.memoryAsHeld(!!r.card, r.asked, r.still)');
    expect(tool).not.toContain('samplesMost > 1');
  });

  it('judges frames of one sample, and tells a still frame\'s own count and time beside them', () => {
    const frames = [
      { drawCalls: 210, triangles: 1000, passes: 9, samples: 1, at: 100 },
      { drawCalls: 212, triangles: 1010, passes: 9, at: 300 },
      { drawCalls: 418, triangles: 2000, passes: 17, samples: 2, at: 700 },
      { drawCalls: 420, triangles: 2020, passes: 17, samples: 2, at: 1150 },
    ];
    // A frame that does not say its samples is of one.
    expect(oneSample(frames)).toEqual(frames.slice(0, 2));
    expect(judgedOf(oneSample(frames))).toMatchObject({ triangles: 1010, drawCalls: 212 });
    // Unfiltered, the still's twofold count would be judged: this is why the still is told apart.
    expect(judgedOf(frames)).toMatchObject({ triangles: 2020, drawCalls: 420 });
    expect(stillTold(frames)).toEqual({ samples: 2, triangles: 2020, drawCalls: 420, passes: 17, ms: 450 });
    expect(stillTold(frames.slice(0, 2))).toBeNull();
    expect(stillTold([{ drawCalls: 4, triangles: 9, passes: 2, samples: 3 }])).toEqual({ samples: 3, triangles: 9, drawCalls: 4, passes: 2, ms: null });
  });

  it('the memory is "not measured", never a pass, where no frame of more than one sample came before it was read', () => {
    expect(STILL_ASK).toBe(2);
    expect(STILL_FRAMES).toBe(2);
    // A card's page at High and at Medium: only after the entry was called with more than 1 and a still was closed.
    for (const level of ['high', 'medium'] as const) {
      expect(memoryAsHeld(true, level, null)).toBe(false);
      expect(memoryAsHeld(true, level, undefined)).toBe(false);
      expect(memoryAsHeld(true, level, { asked: null, frames: 0 })).toBe(false);
      expect(memoryAsHeld(true, level, { asked: 1, frames: 3 })).toBe(false);
      expect(memoryAsHeld(true, level, { asked: 2, frames: 0 })).toBe(false);
      expect(memoryAsHeld(true, level, { asked: 2, frames: 1 })).toBe(true);
    }
    // Low never takes a still and is read with one; the page as this machine draws it is told, not judged.
    expect(memoryAsHeld(true, 'low', null)).toBe(true);
    expect(memoryAsHeld(false, 'high', null)).toBe(true);
    // The verdict: a memory not read as held is null in the reading, and its line is neither inside nor outside.
    const verdict = budgetVerdict(levels, [{ level: 'high', triangles: 1, drawCalls: 1, textureMb: null }, { level: 'medium', triangles: 1, drawCalls: 1, textureMb: 1 }, { level: 'low', triangles: 1, drawCalls: 1, textureMb: 1 }]);
    const line = verdict.lines.find((l) => l.level === 'high' && l.what === 'texture memory')!;
    expect(line.inside).toBeNull();
    expect(budgetLineText(line)).toContain('not measured');
    expect(verdict.unmeasured).toBe(1);
    expect(verdict.code).toBe(2);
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
    // The frame carries its samples and its closing too (row 129), so what is handed in is looked for among them.
    expect(budget?.frame(1.5, { faces: 1, draws: 4 })).toMatchObject({ drawCalls: 9, triangles: 11, passes: 0, time: 1.5, faces: 1, faceDraws: 4, samples: 1 });
    expect(budget?.frame(1.75, null)).toMatchObject({ time: 1.75 });
    expect(budget?.report().frames[1].faces).toBeUndefined();
  });
});
