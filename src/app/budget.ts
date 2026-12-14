// The budget as the page itself reads it (kit/REQUESTS.md row 83; `npm run measure -- --budget`).
//
// A page opened with `budget` in its address keeps two counts and hands them out by `window.__CTB_BUDGET.report()`:
//
//   A frame's triangles and draw calls, as the renderer counts them. three.js keeps the count in `renderer.info.render`
//   and this app's renderer clears it before every scene pass (src/core/renderer.ts), so the count that stands after a
//   frame is the last pass alone. Here every clearing is watched: what stood is added up first. A frame's count is
//   then everything drawn between two calls of `frame()`: every scene pass with its shadow pass, every picture the
//   scene took for itself, and the passes of the glow and the grade. The live page calls `frame()` at the end of
//   every turn of its loop; a page that draws frames another way calls `window.__CTB_BUDGET.frame()` after each.
//
//   The texture memory, from every texture and every render buffer the graphics context holds. The calls that give a
//   texture or a buffer its size are watched on the context (they are wrapped before the renderer is made), so nothing
//   has to be found by walking the scene. A texture counts width times height times the bytes of a pixel of its
//   format, for every level and face it holds; a buffer the same times its samples. A megabyte is 1,048,576 bytes.
//   A card may hold more than the format says (a three byte pixel in four); the count is by the format.
//
//   Each thing held is told with two names beside its size, so that its maker can be found: the lines of the script
//   that stood behind the call that first sized it (`made`, the nearest first), and the shader's words it was read
//   through at a draw (`readAs`, the names of its samplers). The lines are those of the built page's script;
//   `npm run measure -- --budget --holders` reads them back to the files of src (tools/measure-budget.mjs).
//
// `budget=card` in the address names the page that is measured as a machine with a graphics card holds it: the
// levels are limits for machines with a card. Such a machine takes a still while the picture rests (src/app/rest.ts):
// a frame of 2 to 4 samples, summed in a buffer. Under software drawing the rule never takes one by itself, so a
// measure there would miss whatever the renderer makes for such a frame alone. The word changes nothing the page draws
// (row 129: it no longer sets the renderer's `smoothOne`). The measure sets the still's count while the page runs,
// by `window.__CTB_BUDGET.still(count)`: 1 through its hold, since a frame of N samples draws the scene N times and
// the judged triangles and draw calls are those of a frame of one sample, which is what the page draws whenever
// anything moves; then 2, and it reads the memory when frames of 2 samples have been drawn. That the buffer is the
// same at 2, 3 and 4 is REASONED from the renderer and not yet measured. Each frame tells the samples it was asked
// with and when it was closed, so a still's own count and time are told beside the judged ones. At Low the rule
// asks 1 whatever is set, and Low never makes the buffer.
//
// Nothing here draws, and a page without the word pays nothing: nothing is wrapped and no count is kept.
import type { Config, LevelName } from '../core/config';
import { STILL_NEVER_AT, forceStill, stillAsked } from './rest';

/** A megabyte, in bytes. */
export const MEGABYTE = 1048576;

// The names of the graphics interface, by number, that the ledger reads.
const TEXTURE_2D = 0x0de1;
const TEXTURE_3D = 0x806f;
const TEXTURE_2D_ARRAY = 0x8c1a;
const TEXTURE_CUBE_MAP = 0x8513;
const CUBE_FACE_FIRST = 0x8515;
const CUBE_FACE_LAST = 0x851a;
const TEXTURE0 = 0x84c0;
const UNSIGNED_BYTE = 0x1401;
const UNSIGNED_SHORT = 0x1403;
const UNSIGNED_INT = 0x1405;
const FLOAT = 0x1406;
const HALF_FLOAT = 0x140b;
const HALF_FLOAT_OES = 0x8d61;
const UNSIGNED_SHORT_4_4_4_4 = 0x8033;
const UNSIGNED_SHORT_5_5_5_1 = 0x8034;
const UNSIGNED_SHORT_5_6_5 = 0x8363;
const UNSIGNED_INT_24_8 = 0x84fa;

// The kinds of a shader's sampler, by number, each with the binding it reads.
const SAMPLERS: ReadonlyMap<number, number> = new Map([
  ...[0x8b5e, 0x8b62, 0x8dca, 0x8dd2].map((t): [number, number] => [t, TEXTURE_2D]),
  ...[0x8b60, 0x8dc5, 0x8dcc, 0x8dd4].map((t): [number, number] => [t, TEXTURE_CUBE_MAP]),
  ...[0x8b5f, 0x8dcb, 0x8dd3].map((t): [number, number] => [t, TEXTURE_3D]),
  ...[0x8dc1, 0x8dc4, 0x8dcf, 0x8dd7].map((t): [number, number] => [t, TEXTURE_2D_ARRAY]),
]);
/** The most lines kept of the call that sized a thing, and the most of a shader's words kept for one texture. */
export const MADE_LINES = 24;
export const READ_WORDS = 8;

/** The bytes of one pixel of a sized format, with the format's name. */
const SIZED: Readonly<Record<number, readonly [string, number]>> = {
  0x8229: ['R8', 1], 0x8f94: ['R8_SNORM', 1], 0x822d: ['R16F', 2], 0x822e: ['R32F', 4],
  0x8232: ['R8UI', 1], 0x8231: ['R8I', 1], 0x8234: ['R16UI', 2], 0x8233: ['R16I', 2], 0x8236: ['R32UI', 4], 0x8235: ['R32I', 4],
  0x822b: ['RG8', 2], 0x8f95: ['RG8_SNORM', 2], 0x822f: ['RG16F', 4], 0x8230: ['RG32F', 8],
  0x8238: ['RG8UI', 2], 0x8237: ['RG8I', 2], 0x823a: ['RG16UI', 4], 0x8239: ['RG16I', 4], 0x823c: ['RG32UI', 8], 0x823b: ['RG32I', 8],
  0x8051: ['RGB8', 3], 0x8c41: ['SRGB8', 3], 0x8d62: ['RGB565', 2], 0x8f96: ['RGB8_SNORM', 3],
  0x8c3a: ['R11F_G11F_B10F', 4], 0x8c3d: ['RGB9_E5', 4], 0x881b: ['RGB16F', 6], 0x8815: ['RGB32F', 12],
  0x8d7d: ['RGB8UI', 3], 0x8d8f: ['RGB8I', 3], 0x8d77: ['RGB16UI', 6], 0x8d89: ['RGB16I', 6], 0x8d71: ['RGB32UI', 12], 0x8d83: ['RGB32I', 12],
  0x8058: ['RGBA8', 4], 0x8c43: ['SRGB8_ALPHA8', 4], 0x8f97: ['RGBA8_SNORM', 4], 0x8057: ['RGB5_A1', 2], 0x8056: ['RGBA4', 2],
  0x8059: ['RGB10_A2', 4], 0x906f: ['RGB10_A2UI', 4], 0x881a: ['RGBA16F', 8], 0x8814: ['RGBA32F', 16],
  0x8d7c: ['RGBA8UI', 4], 0x8d8e: ['RGBA8I', 4], 0x8d76: ['RGBA16UI', 8], 0x8d88: ['RGBA16I', 8], 0x8d70: ['RGBA32UI', 16], 0x8d82: ['RGBA32I', 16],
  // A depth of 24 bits is held in four bytes, and a depth of 32 with a stencil in eight.
  0x81a5: ['DEPTH_COMPONENT16', 2], 0x81a6: ['DEPTH_COMPONENT24', 4], 0x8cac: ['DEPTH_COMPONENT32F', 4],
  0x88f0: ['DEPTH24_STENCIL8', 4], 0x8cad: ['DEPTH32F_STENCIL8', 8], 0x8d48: ['STENCIL_INDEX8', 1],
};

/** The channels of a format given without a size, with its name. */
const UNSIZED: Readonly<Record<number, readonly [string, number]>> = {
  0x1906: ['ALPHA', 1], 0x1909: ['LUMINANCE', 1], 0x190a: ['LUMINANCE_ALPHA', 2], 0x1903: ['RED', 1], 0x8227: ['RG', 2],
  0x1907: ['RGB', 3], 0x1908: ['RGBA', 4], 0x1902: ['DEPTH_COMPONENT', 1], 0x84f9: ['DEPTH_STENCIL', 1],
};

/** The bytes a pixel of a format given without a size takes, by the type of its numbers. */
function typeBytes(type: number, channels: number): number {
  if (type === UNSIGNED_SHORT_4_4_4_4 || type === UNSIGNED_SHORT_5_5_5_1 || type === UNSIGNED_SHORT_5_6_5) return 2;
  if (type === UNSIGNED_INT_24_8) return 4;
  if (type === FLOAT || type === UNSIGNED_INT) return channels * 4;
  if (type === HALF_FLOAT || type === HALF_FLOAT_OES || type === UNSIGNED_SHORT) return channels * 2;
  return channels;
}

/** What a format costs: the bytes of one pixel and the format's name. `known` is false for a format not in the lists; it is then taken as four bytes. */
export function pixelOf(format: number, type: number = UNSIGNED_BYTE): { bytes: number; name: string; known: boolean } {
  const sized = SIZED[format];
  if (sized) return { bytes: sized[1], name: sized[0], known: true };
  const loose = UNSIZED[format];
  if (loose) return { bytes: typeBytes(type, loose[1]), name: loose[0], known: true };
  return { bytes: 4, name: `0x${format.toString(16)}`, known: false };
}

/** One thing the context holds. */
export interface HeldThing {
  kind: 'texture' | 'buffer';
  /** The size of its largest level, in pixels, and its layers (the six faces of a cube, the slices of a stack). */
  width: number;
  height: number;
  layers: number;
  /** The levels it holds, 1 for a texture with no smaller copies; for a buffer its samples. */
  levels: number;
  format: string;
  bytes: number;
  /**
   * The call that first sized it: the lines of the script behind that call, the nearest first, each a function's
   * name (where it has one) and a file with its line and column. Empty where none was told.
   */
  made: string[];
  /** The shader's words it was read through at a draw: the names of its samplers. Empty for a buffer, and for a texture no draw read. */
  readAs: string[];
  /**
   * True for a thing a picture is drawn into: every render buffer, and a texture that was set on a frame buffer.
   * Its maker's lines lead to the one that drew into it first; a texture that is only read is sized at the first
   * draw that reads it, so its lines lead to that draw and its words say more of whose it is.
   */
  target: boolean;
}

/**
 * The lines of a script's own account of where it stands (an error's `stack`), each cut to a function's name and
 * a file with its line and column: the address's host goes, the path stays. The first `skip` lines are left out.
 */
export function madeLines(stack: string | undefined, skip = 0, most = MADE_LINES): string[] {
  const out: string[] = [];
  for (const raw of (stack ?? '').split('\n')) {
    const line = raw.trim();
    let name = '';
    let where = '';
    const v8 = /^at (?:(.+?) \()?(.+?)\)?$/.exec(line);
    if (v8) {
      name = v8[1] ?? '';
      where = v8[2]!;
    } else if (line.includes('@')) {
      name = line.slice(0, line.lastIndexOf('@'));
      where = line.slice(line.lastIndexOf('@') + 1);
    } else continue;
    where = where.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]*\//i, '');
    out.push(name ? `${name} ${where}` : where);
  }
  return out.slice(skip, skip + most);
}

/** What the ledger says of a context. */
export interface HeldReport {
  bytes: number;
  megabytes: number;
  textures: number;
  buffers: number;
  /** The bytes of the textures alone and of the render buffers alone. */
  textureBytes: number;
  bufferBytes: number;
  /** The most samples a render buffer holds: 1 where none is smoothed, 4 where the scene's picture is smoothed at four. */
  samplesMost: number;
  /** Formats met that are in no list here, each taken as four bytes a pixel. Empty when every format was known. */
  unknownFormats: string[];
  /** The things held, the largest first: all of them, unless the report was asked for fewer. */
  largest: HeldThing[];
}

interface TextureRecord {
  /** Bytes by face and level. */
  parts: Map<string, number>;
  width: number;
  height: number;
  depth: number;
  /** True for a texture whose depth halves with each level (a volume); a stack keeps its layers. */
  volume: boolean;
  pixel: number;
  format: string;
}

interface BufferRecord {
  width: number;
  height: number;
  samples: number;
  format: string;
  bytes: number;
}

/** Megabytes from bytes, to two places. */
export function megabytes(bytes: number): number {
  return Math.round((bytes / MEGABYTE) * 100) / 100;
}

const half = (n: number): number => Math.max(1, Math.floor(n / 2));

/**
 * The ledger of one context: what every texture and every render buffer it holds costs. It is fed by the calls that
 * size them and knows nothing of the graphics interface beyond the numbers of its names.
 */
export interface Ledger {
  /** One level of one face is given a size (texImage2D, texImage3D, copyTexImage2D). */
  image(texture: object, face: number, level: number, format: number, type: number, width: number, height: number, depth: number, volume: boolean): void;
  /** The whole of a texture is laid out at once (texStorage2D, texStorage3D): `faces` is 6 for a cube. */
  storage(texture: object, faces: number, levels: number, format: number, width: number, height: number, depth: number, volume: boolean): void;
  /** One level of one face is given packed data of so many bytes (compressedTexImage2D). */
  packed(texture: object, face: number, level: number, bytes: number, width: number, height: number, format: number): void;
  /** The smaller copies of a texture are made from its largest level (generateMipmap). */
  mipmaps(texture: object): void;
  /** A render buffer is given a size (renderbufferStorage, renderbufferStorageMultisample). */
  buffer(buffer: object, format: number, width: number, height: number, samples: number): void;
  /** A texture or a render buffer is let go. */
  drop(thing: object): void;
  /** The lines of the call that sized a thing (madeLines). The first told are kept. */
  made(thing: object, lines: readonly string[]): void;
  /** A texture was read at a draw through a shader's word. The first READ_WORDS are kept. */
  readAs(texture: object, word: string): void;
  /** A texture was set on a frame buffer: a picture is drawn into it. */
  drawnInto(texture: object): void;
  /** What is held. `most` cuts the list of things to so many of the largest; without it all are given. */
  report(most?: number): HeldReport;
}

export function createLedger(): Ledger {
  const textures = new Map<object, TextureRecord>();
  const buffers = new Map<object, BufferRecord>();
  const unknown = new Set<string>();
  const makers = new Map<object, string[]>();
  const words = new Map<object, Set<string>>();
  const targets = new Set<object>();
  const names = (thing: object): Pick<HeldThing, 'made' | 'readAs'> => ({ made: makers.get(thing) ?? [], readAs: [...(words.get(thing) ?? [])] });
  const record = (texture: object): TextureRecord => {
    let r = textures.get(texture);
    if (!r) {
      r = { parts: new Map(), width: 0, height: 0, depth: 1, volume: false, pixel: 4, format: '' };
      textures.set(texture, r);
    }
    return r;
  };
  const layersOf = (r: TextureRecord): number => new Set([...r.parts.keys()].map((k) => k.split(':')[0])).size * r.depth;
  const levelsOf = (r: TextureRecord): number => new Set([...r.parts.keys()].map((k) => k.split(':')[1])).size;
  return {
    image(texture, face, level, format, type, width, height, depth, volume) {
      const r = record(texture);
      const p = pixelOf(format, type);
      if (!p.known) unknown.add(p.name);
      r.parts.set(`${face}:${level}`, width * height * depth * p.bytes);
      if (level === 0) {
        r.width = width;
        r.height = height;
        r.depth = depth;
        r.volume = volume;
        r.pixel = p.bytes;
        r.format = p.name;
      }
    },
    storage(texture, faces, levels, format, width, height, depth, volume) {
      const r = record(texture);
      const p = pixelOf(format);
      if (!p.known) unknown.add(p.name);
      r.parts.clear();
      r.width = width;
      r.height = height;
      r.depth = depth;
      r.volume = volume;
      r.pixel = p.bytes;
      r.format = p.name;
      let w = width;
      let h = height;
      let d = depth;
      for (let level = 0; level < levels; level += 1) {
        for (let face = 0; face < faces; face += 1) r.parts.set(`${face}:${level}`, w * h * d * p.bytes);
        w = half(w);
        h = half(h);
        if (volume) d = half(d);
      }
    },
    packed(texture, face, level, bytes, width, height, format) {
      const r = record(texture);
      r.parts.set(`${face}:${level}`, bytes);
      if (level === 0) {
        r.width = width;
        r.height = height;
        r.depth = 1;
        r.volume = false;
        r.format = `packed 0x${format.toString(16)}`;
      }
    },
    mipmaps(texture) {
      const r = textures.get(texture);
      if (!r || r.width === 0) return;
      const faces = [...r.parts.keys()].filter((k) => k.endsWith(':0')).map((k) => k.split(':')[0]!);
      let w = r.width;
      let h = r.height;
      let d = r.depth;
      for (let level = 1; w > 1 || h > 1 || (r.volume && d > 1); level += 1) {
        w = half(w);
        h = half(h);
        if (r.volume) d = half(d);
        for (const face of faces) r.parts.set(`${face}:${level}`, w * h * d * r.pixel);
      }
    },
    buffer(buffer, format, width, height, samples) {
      const p = pixelOf(format);
      if (!p.known) unknown.add(p.name);
      const n = Math.max(1, samples);
      buffers.set(buffer, { width, height, samples: n, format: p.name, bytes: width * height * n * p.bytes });
    },
    drop(thing) {
      textures.delete(thing);
      buffers.delete(thing);
      makers.delete(thing);
      words.delete(thing);
      targets.delete(thing);
    },
    drawnInto(texture) {
      targets.add(texture);
    },
    made(thing, lines) {
      if (!makers.has(thing)) makers.set(thing, lines.slice(0, MADE_LINES));
    },
    readAs(texture, word) {
      let set = words.get(texture);
      if (!set) words.set(texture, (set = new Set()));
      if (set.size < READ_WORDS) set.add(word);
    },
    report(most = Number.POSITIVE_INFINITY) {
      const things: HeldThing[] = [];
      let textureBytes = 0;
      let bufferBytes = 0;
      for (const [texture, r] of textures) {
        let bytes = 0;
        for (const b of r.parts.values()) bytes += b;
        textureBytes += bytes;
        things.push({ kind: 'texture', width: r.width, height: r.height, layers: layersOf(r), levels: levelsOf(r), format: r.format, bytes, ...names(texture), target: targets.has(texture) });
      }
      let samplesMost = 1;
      for (const [buffer, b] of buffers) {
        bufferBytes += b.bytes;
        samplesMost = Math.max(samplesMost, b.samples);
        things.push({ kind: 'buffer', width: b.width, height: b.height, layers: 1, levels: b.samples, format: b.format, bytes: b.bytes, ...names(buffer), target: true });
      }
      things.sort((a, b) => b.bytes - a.bytes);
      const bytes = textureBytes + bufferBytes;
      return {
        bytes,
        megabytes: megabytes(bytes),
        textures: textures.size,
        buffers: buffers.size,
        textureBytes,
        bufferBytes,
        samplesMost,
        unknownFormats: [...unknown].sort(),
        largest: things.slice(0, Math.max(0, most)),
      };
    },
  };
}

/** The calls of a graphics context that the watch wraps. A real context has them all; a test hands in its own. */
type Calls = Record<string, (this: object, ...args: never[]) => unknown>;

/** The width and the height of a picture handed to a texture: an image, a canvas, a video, a bitmap or raw pixels. */
function sourceSize(source: unknown): [number, number] {
  const s = (source ?? {}) as Record<string, unknown>;
  const pick = (...keys: string[]): number => {
    for (const k of keys) if (typeof s[k] === 'number' && (s[k] as number) > 0) return s[k] as number;
    return 0;
  };
  return [pick('videoWidth', 'naturalWidth', 'displayWidth', 'width'), pick('videoHeight', 'naturalHeight', 'displayHeight', 'height')];
}

/**
 * Wraps the sizing calls on `proto` (the shared prototype of every WebGL2 context of a page) so that each context
 * feeds a ledger of its own. Must run before the renderer makes its first texture. Returns the way to a context's
 * ledger; a context that sized nothing has none.
 */
export function watchContexts(proto: object): (context: object) => Ledger | null {
  const calls = proto as Calls;
  interface State {
    ledger: Ledger;
    unit: number;
    bound: Map<string, object | null>;
    buffer: object | null;
    /** The things whose maker is told already. */
    named: WeakSet<object>;
    /** The program in use; a program's samplers by name with the binding each reads; a sampler's place with its name; a program's samplers by the unit each was set to. */
    program: object | null;
    samplers: WeakMap<object, Map<string, number>>;
    places: WeakMap<object, { word: string; target: number }>;
    units: WeakMap<object, Map<number, { word: string; target: number }>>;
  }
  const states = new WeakMap<object, State>();
  const state = (context: object): State => {
    let s = states.get(context);
    if (!s) {
      s = { ledger: createLedger(), unit: TEXTURE0, bound: new Map(), buffer: null, named: new WeakSet(), program: null, samplers: new WeakMap(), places: new WeakMap(), units: new WeakMap() };
      states.set(context, s);
    }
    return s;
  };
  const isFace = (target: number): boolean => target >= CUBE_FACE_FIRST && target <= CUBE_FACE_LAST;
  const textureAt = (s: State, target: number): object | null => s.bound.get(`${s.unit}:${isFace(target) ? TEXTURE_CUBE_MAP : target}`) ?? null;
  const faceOf = (target: number): number => (isFace(target) ? target - CUBE_FACE_FIRST : 0);
  // `seen` answers with the thing the call sized, if it sized one: its maker is told once, from where the call stands.
  const wrap = (name: string, seen: (s: State, args: readonly unknown[]) => object | null | void): void => {
    const own = calls[name];
    if (typeof own !== 'function') return;
    calls[name] = function wrapped(this: object, ...args: never[]): unknown {
      // The count never stands in the way of the call: a slip in it is swallowed.
      try {
        const s = state(this);
        const sized = seen(s, args as readonly unknown[]);
        if (sized && !s.named.has(sized)) {
          s.named.add(sized);
          const E = Error as { stackTraceLimit?: number };
          const limit = E.stackTraceLimit;
          E.stackTraceLimit = MADE_LINES + 1;
          const stack = new Error().stack;
          E.stackTraceLimit = limit;
          // The first line is this wrapper's own.
          s.ledger.made(sized, madeLines(stack, 1));
        }
      } catch {
        /* the call goes on */
      }
      return own.apply(this, args);
    };
  };
  // The same for a call whose answer is read: the call is made first.
  const wrapAnswer = (name: string, seen: (s: State, args: readonly unknown[], answer: unknown) => void): void => {
    const own = calls[name];
    if (typeof own !== 'function') return;
    calls[name] = function wrapped(this: object, ...args: never[]): unknown {
      const answer = own.apply(this, args);
      try {
        seen(state(this), args as readonly unknown[], answer);
      } catch {
        /* the answer goes back as it is */
      }
      return answer;
    };
  };
  const n = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

  wrap('activeTexture', (s, a) => {
    s.unit = n(a[0]);
  });
  wrap('bindTexture', (s, a) => {
    s.bound.set(`${s.unit}:${n(a[0])}`, (a[1] as object | null) ?? null);
  });
  wrap('bindRenderbuffer', (s, a) => {
    s.buffer = (a[1] as object | null) ?? null;
  });
  wrap('deleteTexture', (s, a) => {
    if (a[0]) s.ledger.drop(a[0] as object);
  });
  wrap('deleteRenderbuffer', (s, a) => {
    if (a[0]) s.ledger.drop(a[0] as object);
  });
  // texImage2D(target, level, format, width, height, border, format, type, pixels) or (target, level, format, format, type, picture).
  wrap('texImage2D', (s, a) => {
    const t = textureAt(s, n(a[0]));
    if (!t) return null;
    const [w, h] = a.length >= 9 ? [n(a[3]), n(a[4])] : sourceSize(a[5]);
    s.ledger.image(t, faceOf(n(a[0])), n(a[1]), n(a[2]), n(a.length >= 9 ? a[7] : a[4]), w, h, 1, false);
    return t;
  });
  wrap('texImage3D', (s, a) => {
    const t = textureAt(s, n(a[0]));
    if (t) s.ledger.image(t, 0, n(a[1]), n(a[2]), n(a[8]), n(a[3]), n(a[4]), n(a[5]), n(a[0]) === TEXTURE_3D);
    return t;
  });
  wrap('copyTexImage2D', (s, a) => {
    const t = textureAt(s, n(a[0]));
    if (t) s.ledger.image(t, faceOf(n(a[0])), n(a[1]), n(a[2]), UNSIGNED_BYTE, n(a[5]), n(a[6]), 1, false);
    return t;
  });
  wrap('texStorage2D', (s, a) => {
    const t = textureAt(s, n(a[0]));
    if (t) s.ledger.storage(t, n(a[0]) === TEXTURE_CUBE_MAP ? 6 : 1, n(a[1]), n(a[2]), n(a[3]), n(a[4]), 1, false);
    return t;
  });
  wrap('texStorage3D', (s, a) => {
    const t = textureAt(s, n(a[0]));
    if (t) s.ledger.storage(t, 1, n(a[1]), n(a[2]), n(a[3]), n(a[4]), n(a[5]), n(a[0]) === TEXTURE_3D);
    return t;
  });
  // compressedTexImage2D(target, level, format, width, height, border, data) or (..., border, size, offset).
  wrap('compressedTexImage2D', (s, a) => {
    const t = textureAt(s, n(a[0]));
    if (!t) return null;
    const data = a[6] as { byteLength?: number } | number | null;
    const bytes = typeof data === 'number' ? data : n(data?.byteLength);
    s.ledger.packed(t, faceOf(n(a[0])), n(a[1]), bytes, n(a[3]), n(a[4]), n(a[2]));
    return t;
  });
  wrap('generateMipmap', (s, a) => {
    const t = textureAt(s, n(a[0]));
    if (t) s.ledger.mipmaps(t);
  });
  wrap('renderbufferStorage', (s, a) => {
    if (s.buffer) s.ledger.buffer(s.buffer, n(a[1]), n(a[2]), n(a[3]), 1);
    return s.buffer;
  });
  wrap('renderbufferStorageMultisample', (s, a) => {
    if (s.buffer) s.ledger.buffer(s.buffer, n(a[2]), n(a[3]), n(a[4]), n(a[1]));
    return s.buffer;
  });

  // framebufferTexture2D(target, attachment, texture's target, texture, level), framebufferTextureLayer(target, attachment, texture, level, layer).
  wrap('framebufferTexture2D', (s, a) => {
    if (a[3]) s.ledger.drawnInto(a[3] as object);
  });
  wrap('framebufferTextureLayer', (s, a) => {
    if (a[2]) s.ledger.drawnInto(a[2] as object);
  });

  // The shader's words a texture is read through. A program tells its samplers by name and kind (getActiveUniform)
  // and the place of each (getUniformLocation); a place is set to a unit (uniform1i, uniform1iv); at a draw every
  // sampler of the program in use reads what is bound at its unit.
  wrapAnswer('getActiveUniform', (s, a, answer) => {
    const told = answer as { name?: unknown; type?: unknown } | null;
    const target = SAMPLERS.get(n(told?.type));
    if (!a[0] || target === undefined || typeof told?.name !== 'string') return;
    let of = s.samplers.get(a[0] as object);
    if (!of) s.samplers.set(a[0] as object, (of = new Map()));
    of.set(told.name, target);
  });
  wrapAnswer('getUniformLocation', (s, a, answer) => {
    const target = a[0] ? s.samplers.get(a[0] as object)?.get(String(a[1])) : undefined;
    if (answer && target !== undefined) s.places.set(answer as object, { word: String(a[1]).replace(/\[0\]$/, ''), target });
  });
  wrap('useProgram', (s, a) => {
    s.program = (a[0] as object | null) ?? null;
  });
  const set = (s: State, place: unknown, units: readonly number[]): void => {
    const sampler = place ? s.places.get(place as object) : undefined;
    if (!sampler || !s.program) return;
    let of = s.units.get(s.program);
    if (!of) s.units.set(s.program, (of = new Map()));
    // A unit a sampler has left is no longer its own.
    for (const [unit, at] of of) if (at.word === sampler.word || at.word.startsWith(`${sampler.word}[`)) of.delete(unit);
    units.forEach((unit, i) => of.set(unit, { word: units.length > 1 ? `${sampler.word}[${i}]` : sampler.word, target: sampler.target }));
  };
  wrap('uniform1i', (s, a) => set(s, a[0], [n(a[1])]));
  wrap('uniform1iv', (s, a) => set(s, a[0], Array.from((a[1] as ArrayLike<number> | null) ?? [], n)));
  for (const draw of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements'])
    wrap(draw, (s) => {
      const of = s.program ? s.units.get(s.program) : undefined;
      if (!of) return;
      for (const [unit, at] of of) {
        const texture = s.bound.get(`${TEXTURE0 + unit}:${at.target}`);
        if (texture) s.ledger.readAs(texture, at.word);
      }
    });
  return (context) => states.get(context)?.ledger ?? null;
}

/** The renderer's own count, as three.js keeps it in `renderer.info`. */
export interface RenderCount {
  render: { calls: number; triangles: number; frame: number };
  reset(): void;
}

/** What one frame drew. */
export interface FrameCount {
  /** Draw calls of every pass of the frame. */
  drawCalls: number;
  /** Triangles of every pass of the frame, after culling. */
  triangles: number;
  /** How many times the renderer was asked to draw in the frame: every scene pass, every picture the scene took for itself, every pass of the glow and the grade. */
  passes: number;
  /** The scene's clock at the frame, in seconds, where the page tells it. */
  time?: number;
  /** The samples the frame was asked with (the still, src/app/rest.ts): 1 on a page that takes no still. */
  samples?: number;
  /** When the frame was closed, in milliseconds of the page's own clock: a frame's time is this less the one before. */
  at?: number;
  /** Faces of the ornaments' mirror pictures taken in the frame and their draw calls, where the page tells them. They are inside `drawCalls`. */
  faces?: number;
  faceDraws?: number;
}

/** What the scene says its mirror pictures cost in a frame. */
export interface FacesTold {
  faces: number;
  draws: number;
}

/**
 * Watches a renderer's count so that nothing is lost when it is cleared. `frame()` closes a frame: it hands back
 * what was drawn since the last call (or since the watch began) and starts the next.
 */
export function watchCount(info: RenderCount): { frame(): FrameCount } {
  let calls = 0;
  let triangles = 0;
  const own = info.reset.bind(info);
  info.reset = () => {
    calls += info.render.calls;
    triangles += info.render.triangles;
    own();
  };
  let passesAt = info.render.frame;
  return {
    frame() {
      const out = { drawCalls: calls + info.render.calls, triangles: triangles + info.render.triangles, passes: info.render.frame - passesAt };
      own();
      calls = 0;
      triangles = 0;
      passesAt = info.render.frame;
      return out;
    },
  };
}

/** What the page hands out. */
export interface BudgetReport {
  /** Every frame the page closed, the first first, up to FRAMES_KEPT of the newest. */
  frames: FrameCount[];
  /** How many frames were closed in all. */
  frameCount: number;
  /** The still's count as `still` last set it; null when it was never called or the rule was given back to itself. */
  still: number | null;
  /** How many frames were closed that were asked with more than one sample. */
  stillFrames: number;
  held: HeldReport | null;
  /** The size of the canvas's own picture in real pixels. It is the browser's and is not in the count. */
  canvas: { width: number; height: number } | null;
}

/** The newest frames kept for the report. */
export const FRAMES_KEPT = 600;

/** The page's side of the budget: null unless the address asks for it. */
export interface Budget {
  /**
   * True when the address says `budget=card`: the page is the one measured as a machine with a graphics card holds
   * it. The word changes nothing the page draws; the measure sets such a page's still by `still` (see the head).
   */
  readonly card: boolean;
  /** Hands the watch the renderer: its count, and its context for the ledger. */
  watch(renderer: { info: RenderCount; getContext(): object; domElement?: { width: number; height: number } }): void;
  /** Closes a frame. `time` is the scene's clock in seconds and `faces` what its mirror pictures took in the frame, where the caller has them. */
  frame(time?: number, faces?: FacesTold | null): FrameCount | null;
  /** Sets the still's count while the page runs (`forceStill`, src/app/rest.ts): 1 to 4, or null for the rule itself. Hands back what it set. */
  still(count: number | null): number | null;
  report(): BudgetReport;
}

/** True when a page address carries the word `budget`. */
export function budgetAsked(search: string): boolean {
  return new URLSearchParams(search).has('budget');
}

/** True when a page address says `budget=card`. */
export function budgetCard(search: string): boolean {
  return new URLSearchParams(search).get('budget') === 'card';
}

/**
 * Sets the watch up for a page whose address asks for it, and puts `report`, `frame` and `still` on `window.__CTB_BUDGET`.
 * `proto` is the prototype the contexts share, `window.WebGL2RenderingContext.prototype` on a page. Null when the
 * address does not ask, or there is nothing to wrap.
 */
export function budgetFromAddress(search: string, proto: object | null | undefined, page?: object): Budget | null {
  if (!budgetAsked(search) || !proto) return null;
  const ledgerOf = watchContexts(proto);
  let count: { frame(): FrameCount } | null = null;
  let context: object | null = null;
  let canvas: { width: number; height: number } | null = null;
  const frames: FrameCount[] = [];
  let closed = 0;
  let still: number | null = null;
  let stillFrames = 0;
  const budget: Budget = {
    card: budgetCard(search),
    watch(renderer) {
      count = watchCount(renderer.info);
      context = renderer.getContext();
      canvas = renderer.domElement ?? null;
    },
    frame(time, faces) {
      if (!count) return null;
      const f = count.frame();
      if (typeof time === 'number') f.time = time;
      if (faces) {
        f.faces = faces.faces;
        f.faceDraws = faces.draws;
      }
      f.samples = stillAsked();
      if (f.samples > 1) stillFrames += 1;
      const at = (globalThis as { performance?: { now(): number } }).performance?.now();
      if (typeof at === 'number') f.at = at;
      frames.push(f);
      if (frames.length > FRAMES_KEPT) frames.shift();
      closed += 1;
      return f;
    },
    still(count) {
      still = forceStill(count);
      return still;
    },
    report() {
      return {
        frames: frames.slice(),
        frameCount: closed,
        still,
        stillFrames,
        held: context ? (ledgerOf(context)?.report() ?? null) : null,
        canvas: canvas ? { width: canvas.width, height: canvas.height } : null,
      };
    },
  };
  if (page) (page as { __CTB_BUDGET?: Pick<Budget, 'frame' | 'report' | 'still'> }).__CTB_BUDGET = { frame: (time, faces) => budget.frame(time, faces), report: () => budget.report(), still: (count) => budget.still(count) };
  return budget;
}

// ---------- the verdict ----------

type Levels = Config['levels'];

/** The three levels in the order the verdict lists them. */
export const BUDGET_LEVELS: readonly LevelName[] = ['high', 'medium', 'low'];

/** What was measured at one level; a number that could not be measured is null. */
export interface LevelReading {
  level: LevelName;
  triangles: number | null;
  drawCalls: number | null;
  textureMb: number | null;
}

/** One of the nine numbers beside its limit. `inside` is null for a number that could not be measured. */
export interface BudgetLine {
  level: LevelName;
  what: 'triangles' | 'draw calls' | 'texture memory';
  measured: number | null;
  limit: number;
  unit: '' | 'MB';
  inside: boolean | null;
}

export interface BudgetVerdict {
  /** 0: all nine inside. 1: one or more outside, and all nine measured. 2: one or more could not be measured. */
  code: 0 | 1 | 2;
  lines: BudgetLine[];
  inside: number;
  outside: number;
  unmeasured: number;
  summary: string;
}

const measured = (v: number | null | undefined): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;

/**
 * The nine numbers, each beside its limit in `levels` of the config: three levels, and for each the triangles, the
 * draw calls and the texture memory. A number is inside when it is no more than its limit. A level left out, or a
 * number that is not one, counts as not measured.
 */
export function budgetVerdict(levels: Levels, readings: readonly LevelReading[]): BudgetVerdict {
  const lines: BudgetLine[] = [];
  for (const level of BUDGET_LEVELS) {
    const r = readings.find((x) => x.level === level);
    const l = levels[level];
    const line = (what: BudgetLine['what'], value: number | null | undefined, limit: number, unit: BudgetLine['unit']): void => {
      const ok = measured(value);
      lines.push({ level, what, measured: ok ? value : null, limit, unit, inside: ok ? value <= limit : null });
    };
    line('triangles', r?.triangles, l.maxTriangles, '');
    line('draw calls', r?.drawCalls, l.maxDrawCalls, '');
    line('texture memory', r?.textureMb, l.maxTextureMb, 'MB');
  }
  const inside = lines.filter((x) => x.inside === true).length;
  const outside = lines.filter((x) => x.inside === false).length;
  const unmeasured = lines.filter((x) => x.inside === null).length;
  const code = unmeasured > 0 ? 2 : outside > 0 ? 1 : 0;
  const of = `${lines.length} numbers`;
  const summary =
    code === 0
      ? `measure --budget: green, all ${of} inside their limits.`
      : code === 1
        ? `measure --budget FAILED: ${outside} of ${of} outside ${outside === 1 ? 'its limit' : 'their limits'}, ${inside} inside.`
        : `measure --budget: could not measure ${unmeasured} of ${of}${outside ? `; ${outside} of the ones measured ${outside === 1 ? 'is' : 'are'} outside` : ''}. No verdict.`;
  return { code, lines, inside, outside, unmeasured, summary };
}

/** One of the nine numbers as a line of text: `ok    high    triangles   1,234,567 of 2,600,000`. */
export function budgetLineText(line: BudgetLine): string {
  const mark = line.inside === null ? 'none' : line.inside ? 'ok  ' : 'FAIL';
  const n = (v: number): string => (line.unit === 'MB' ? v.toFixed(2) : Math.round(v).toLocaleString('en-US'));
  const value = line.measured === null ? 'not measured' : n(line.measured);
  return `${mark}  ${line.level.padEnd(7)} ${line.what.padEnd(15)} ${value} of ${line.unit === 'MB' ? line.limit : line.limit.toLocaleString('en-US')}${line.unit ? ` ${line.unit}` : ''}`;
}

/** The frame a level is judged on: of the frames drawn at rest, the one with the most triangles. Null with no frame. */
export function heaviestFrame(frames: readonly FrameCount[]): FrameCount | null {
  let best: FrameCount | null = null;
  for (const f of frames) if (!best || f.triangles > best.triangles || (f.triangles === best.triangles && f.drawCalls > best.drawCalls)) best = f;
  return best;
}

/** How far the reader's hold has come. */
export interface Hold {
  /** True once every bound is met. */
  full: boolean;
  /** The bound met last: the frames, the round (the round's seconds and a frame more) or the reader's own floor. Null until full. */
  bound: 'frames' | 'round' | 'floor' | null;
  /** The frames read and the seconds from the first of them to the last. */
  frames: number;
  seconds: number;
}

/**
 * The reader's hold over frames at rest. `times` is the clock at each frame read, the first frame first, in seconds
 * of the clock the page steps its scene by. The hold is full when `frames` frames are read, AND a frame more is read
 * after the first one that stands `round` seconds past the first, AND the last stands `floor` seconds past the first.
 */
export function holdOf(times: readonly number[], frames: number, round: number, floor = 0): Hold {
  const n = times.length;
  const from = n ? times[0] : 0;
  const past = (s: number): number => {
    const i = times.findIndex((t) => t - from >= s);
    return i < 0 ? Infinity : i + 1;
  };
  const byRound = past(round) + 1;
  const byFloor = past(floor);
  const need = Math.max(frames, byRound, byFloor);
  const full = n >= need;
  return { full, bound: !full ? null : need === frames ? 'frames' : need === byRound ? 'round' : 'floor', frames: n, seconds: n ? times[n - 1] - from : 0 };
}

/** The count the measure asks a still with on a card's page, once its hold is read, and the frames of it it waits for. */
export const STILL_ASK = 2;
export const STILL_FRAMES = 2;

/** The frames of one sample among `frames`: the ones a level is judged on. A frame that does not say its samples is of one. */
export function oneSample(frames: readonly FrameCount[]): FrameCount[] {
  return frames.filter((f) => (f.samples ?? 1) === 1);
}

/** What the measure did of the still on a page before it read the memory. */
export interface StillRead {
  /** The count the entry was called with after the hold; null when it was not called. */
  asked: number | null;
  /** The frames of more than one sample the page closed between that call and the reading of the memory. */
  frames: number;
}

/**
 * Whether the memory read on a page is the memory its level is judged on. On a card's page at a level that takes
 * stills it is so only when the entry was called with a count over 1 and a frame of more than one sample was closed
 * before the memory was read: a reading without it is "not measured", never a pass. A level that never takes a
 * still (STILL_NEVER_AT) is read with one, and the page as this machine draws it is told, not judged.
 */
export function memoryAsHeld(card: boolean, level: LevelName, still: StillRead | null | undefined): boolean {
  if (!card || level === STILL_NEVER_AT) return true;
  return !!still && still.asked !== null && still.asked > 1 && still.frames >= 1;
}

/** A still frame's own count and its time, told beside the judged numbers and not judged. */
export interface StillTold {
  samples: number;
  triangles: number;
  drawCalls: number;
  passes: number;
  /** Milliseconds from the frame before to this one, by when the page closed them; null where the page does not say. */
  ms: number | null;
}

/**
 * The heaviest frame of more than one sample among `frames`, in the order the page closed them, with the time it
 * took: its closing less that of the frame before it. Null with no such frame.
 */
export function stillTold(frames: readonly FrameCount[]): StillTold | null {
  let out: StillTold | null = null;
  frames.forEach((f, i) => {
    if ((f.samples ?? 1) <= 1) return;
    if (out && f.triangles <= out.triangles) return;
    const before = i > 0 ? frames[i - 1] : undefined;
    out = { samples: f.samples ?? 1, triangles: f.triangles, drawCalls: f.drawCalls, passes: f.passes, ms: typeof f.at === 'number' && typeof before?.at === 'number' ? f.at - before.at : null };
  });
  return out;
}

/** The numbers a level is judged on, and how the draw calls were come by. */
export interface Judged {
  triangles: number;
  drawCalls: number;
  passes: number;
  /** The most draw calls of one frame read. */
  mostDraws: number;
  /** The heaviest main picture (a frame less its faces) and the one heaviest face, where they are told; null where not. */
  main: number | null;
  face: number | null;
}

/**
 * Judges every frame of a hold. The triangles and passes are those of the heaviest frame. The draw calls are the
 * most of any frame and, where the page tells its faces, no less than the heaviest main picture and the one heaviest
 * face together: the faces seen one to a frame in the hold, and `told`, the most draws of one face the page says
 * its pictures took. With nothing told the frames stand alone. Null with no frame.
 */
export function judgedOf(frames: readonly FrameCount[], told: number | null = null): Judged | null {
  const heavy = heaviestFrame(frames);
  if (!heavy) return null;
  const mostDraws = Math.max(...frames.map((f) => f.drawCalls));
  const withFaces = frames.filter((f) => typeof f.faceDraws === 'number');
  if (!withFaces.length) return { triangles: heavy.triangles, drawCalls: mostDraws, passes: heavy.passes, mostDraws, main: null, face: null };
  const main = Math.max(...withFaces.map((f) => f.drawCalls - (f.faceDraws ?? 0)));
  const face = Math.max(told ?? 0, ...withFaces.filter((f) => f.faces === 1).map((f) => f.faceDraws ?? 0));
  return { triangles: heavy.triangles, drawCalls: Math.max(mostDraws, main + face), passes: heavy.passes, mostDraws, main, face };
}
