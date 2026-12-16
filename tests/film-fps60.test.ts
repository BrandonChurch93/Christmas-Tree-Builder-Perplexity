// The film at 60 frames a second (decision (772), point 3, of Dec 16): the word fps=60 in the page's address, under
// which the frame interface draws two frames to each frame of the grid of 30. Held in Node, with nothing drawn: the
// renderer here notes what each frame is asked with. WITHOUT THE WORD NOTHING CHANGES is the first thing held.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import type { FrameRequest, FrameSource, Renderer } from '../src/core/renderer';
import { filmRateFromAddress, installApi, type CtbApi, type FilmInterface } from '../src/capture/api';
import type { ShotsFile } from '../src/film/cut';
import { LEAST_SAMPLES, filmSamples } from '../src/film/looks';
import { cameraLensPoints, frameOfTime } from '../src/film/cameras';
import { LENS_TAPS } from '../src/film/lens';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { buildTimeline, shotAtFrame } from '../src/film/timeline';
import { createBlockout } from '../src/scenes/blockout';
import { firstView } from '../src/scenes/themes';

const config = raw as unknown as Config;
const film = config.film;
const first = firstView(config.catalogue, config.defaults, config.seed);
const tl = buildTimeline(shots as unknown as ShotsFile, config);
// The samples of a grid frame at a tier: the tier's own or the film's least for the frame, and at the final tier no
// fewer than the lens points its camera's focus blur needs (decision (787), point 4; tests/film-lens.test.ts).
const lensDriver = createFilmDriver(config, tl);
const samplesOf = (n: number, tier: 'look' | 'preview' | 'final'): number =>
  Math.max(filmSamples(config.tiers[tier].samples, n), tier === 'final' ? cameraLensPoints(lensDriver(n / 30).camera, LENS_TAPS) : 0);

// `shot`: the shot the film's driver, its looks and its interface cues draw a time in, by the line they all read it by
// (shotAtFrame(timeline, frameOfTime(timeline, seconds)): src/scenes/filmDriver.ts, src/film/looks.ts, src/film/interfaceCues.ts).
interface Asked { time: number; shutter: number; samples: number; frameIndex: number; shot: string; position: number[] }

function open(search?: string): { api: CtbApi; asked: Asked[] } {
  const scene = createBlockout(config, first);
  const asked: Asked[] = [];
  let width = 960, height = 540;
  const ctx = { drawingBufferWidth: 1, drawingBufferHeight: 1, RGBA: 0, UNSIGNED_BYTE: 0, readPixels: () => undefined, getParameter: () => 0, getExtension: () => null };
  const renderer = {
    gl: { getContext: () => ctx, setRenderTarget: () => undefined },
    get size() { return { width, height }; },
    setSize(w: number, h: number) { width = w; height = h; },
    render(src: FrameSource, req: FrameRequest) {
      src.setTime(req.time);
      asked.push({ time: req.time, shutter: req.shutter, samples: req.samples, frameIndex: req.frameIndex, shot: shotAtFrame(tl, frameOfTime(tl, req.time)).code, position: src.camera.position.toArray() });
      return { width, height, samples: req.samples };
    },
    finish() { /* nothing waits */ },
    graphics: 'none',
    software: true,
    smoothOne: false,
  } as unknown as Renderer;
  const canvas = { style: { width: '480px', height: '270px' }, toDataURL: () => 'data:image/png;base64,' } as unknown as HTMLCanvasElement;
  (globalThis as { window?: unknown }).window = { devicePixelRatio: 1 };
  const api = installApi({ config, canvas, renderer, scene, mode: 'capture', level: 'high', ...(search === undefined ? {} : { search }) });
  return { api, asked };
}

// Frames across the film: the first, an interface frame of S05, the flash's frame of S06, one of S10 (which asks
// more samples than a tier's own), a first and a last frame of a shot, and the last of the film. A shot's
// `endFrame` is the first frame after it.
const s06 = tl.shots.find((s) => s.code === 'S06')!;
const s10 = tl.shots.find((s) => s.code === 'S10')!;
const s12 = tl.shots.find((s) => s.code === 'S12')!;
const ACROSS = [0, 450, s06.startFrame + 75, s10.startFrame + 30, s12.startFrame, s12.endFrame - 1, film.frames - 1];

describe('the word of the address', () => {
  it('reads fps=60 on the grid of 30 as two frames to one, and nothing else as anything', () => {
    expect(filmRateFromAddress('', 30)).toEqual({ step: 1, shutterDegrees: null });
    expect(filmRateFromAddress('?mode=capture&format=hd&scene=blockout&look=all', 30)).toEqual({ step: 1, shutterDegrees: null });
    expect(filmRateFromAddress('?fps=60', 30)).toEqual({ step: 2, shutterDegrees: null });
    expect(filmRateFromAddress('?mode=capture&fps=60&look=all', 30)).toEqual({ step: 2, shutterDegrees: null });
    expect(filmRateFromAddress('?fps=90', 30)).toEqual({ step: 3, shutterDegrees: null });
    for (const none of ['?fps=30', '?fps=', '?fps=45', '?fps=24', '?fps=0', '?fps=-60', '?fps=sixty', '?fps=Infinity', '?FPS=60']) {
      expect(filmRateFromAddress(none, 30), none).toEqual({ step: 1, shutterDegrees: null });
    }
  });

  it('reads the shutter of a proof only beside the rate, over 0 and to 360', () => {
    expect(filmRateFromAddress('?fps=60&shutter=360', 30)).toEqual({ step: 2, shutterDegrees: 360 });
    expect(filmRateFromAddress('?fps=60&shutter=90', 30)).toEqual({ step: 2, shutterDegrees: 90 });
    for (const none of ['?fps=60&shutter=0', '?fps=60&shutter=361', '?fps=60&shutter=', '?fps=60&shutter=wide', '?fps=60&shutter=-180']) {
      expect(filmRateFromAddress(none, 30), none).toEqual({ step: 2, shutterDegrees: null });
    }
    expect(filmRateFromAddress('?shutter=360', 30)).toEqual({ step: 1, shutterDegrees: null });
    expect(filmRateFromAddress('?fps=30&shutter=360', 30)).toEqual({ step: 1, shutterDegrees: null });
  });
});

describe('without the word', () => {
  // What the frame interface asked the renderer for before the word was there, written out here and not read from the code.
  const before = (n: number, tier: 'look' | 'preview' | 'final'): Omit<Asked, 'shot' | 'position'> => ({ time: n / 30, shutter: 180 / 360 / 30, samples: samplesOf(n, tier), frameIndex: n });

  it('holds the config the numbers above are written from', () => {
    expect([film.fps, film.frames, film.shutterDegrees]).toEqual([30, 2040, 180]);
  });

  for (const [name, search] of [['no address at all', undefined], ['an empty address', ''], ['the address the film is drawn with today', '?mode=capture&format=hd&scene=blockout&look=all'], ['the grid\'s own rate', '?fps=30'], ['a shutter alone', '?shutter=360']] as const) {
    it(`draws every frame as it always was, with ${name}`, async () => {
      const { api, asked } = open(search);
      expect(api.info()).toMatchObject({ fps: 30, frames: 2040 });
      const outline = api.film();
      expect([outline.fps, outline.frames]).toEqual([30, 2040]);
      expect('grid' in outline).toBe(false);
      for (const tier of ['look', 'preview', 'final'] as const) {
        for (const n of ACROSS) {
          asked.length = 0;
          await api.frame(n, tier);
          expect(asked.length).toBe(1);
          expect(asked[0]!, `frame ${n}, ${tier}`).toMatchObject(before(n, tier));
          expect(asked[0]!.shot).toBe(tl.shots.find((s) => n >= s.startFrame && n < s.endFrame)!.code);
        }
      }
      await expect(api.frame(2040, 'look')).rejects.toThrow('frame 2040 is outside 0 to 2039');
      await expect(api.frame(-1, 'look')).rejects.toThrow('outside 0 to 2039');
    });
  }

  it('hands the interface the frame\'s own state and seconds', async () => {
    const { api } = open('');
    const seen: { ui: unknown; seconds: number }[] = [];
    const show: FilmInterface = async (frame) => { seen.push(frame); };
    api.setFilmInterface(show);
    expect((await api.frame(450, 'look')).interface).toBe(true);
    expect(seen[0]!.seconds).toBe(15);
    expect(seen[0]!.ui).toEqual((api.filmState(450) as { interface: unknown }).interface);
  });
});

describe('under fps=60', () => {
  it('says 60 frames a second and 4080 frames, and which grid they lie on', () => {
    const { api } = open('?mode=capture&format=hd&scene=blockout&look=all&fps=60');
    expect(api.info()).toMatchObject({ fps: 60, frames: 4080 });
    const outline = api.film() as { fps: number; frames: number; seconds: number; grid: unknown; shots: { code: string; startFrame: number; endFrame: number }[] };
    expect([outline.fps, outline.frames, outline.seconds]).toEqual([60, 4080, 68]);
    expect(outline.grid).toEqual({ fps: 30, frames: 2040, step: 2, shutterDegrees: 180 });
    // The shots stay on the grid: the last shot ends where the grid ends.
    expect(outline.shots.at(-1)!.endFrame).toBe(2040);
  });

  it('draws frame 2N at the time of the grid\'s frame N with its grain and samples, at the shutter of 1/120 s', async () => {
    const { api, asked } = open('?fps=60');
    for (const tier of ['look', 'preview', 'final'] as const) {
      for (const n of ACROSS) {
        asked.length = 0;
        await api.frame(2 * n, tier);
        expect(asked[0]!, `frame ${2 * n}, ${tier}`).toMatchObject({ time: n / 30, shutter: 1 / 120, samples: samplesOf(n, tier), frameIndex: n });
      }
    }
  });

  it('draws frame 2N+1 half a grid frame on, in the shot of N, with the samples of N and a grain no grid frame has', async () => {
    const { api, asked } = open('?fps=60');
    const seeds = new Set<number>();
    for (const n of ACROSS) {
      asked.length = 0;
      await api.frame(2 * n + 1, 'final');
      const a = asked[0]!;
      expect(a.time, `frame ${2 * n + 1}`).toBe((2 * n + 1) / 60);
      expect(a.time).toBeGreaterThan(n / 30);
      expect(a.time).toBeLessThan((n + 1) / 30);
      expect(a.shutter).toBe(1 / 120);
      expect(a.samples).toBe(samplesOf(n, 'final'));
      expect(a.frameIndex).toBe(film.frames + n);
      expect(a.frameIndex).toBeGreaterThanOrEqual(film.frames);
      expect(a.shot).toBe(tl.shots.find((s) => n >= s.startFrame && n < s.endFrame)!.code);
      seeds.add(a.frameIndex);
    }
    expect(seeds.size).toBe(ACROSS.length);
  });

  it('lays the camera of frame 2N+1 between its two neighbours\' in a shot whose camera moves evenly (S12, the orbit)', async () => {
    const { api, asked } = open('?fps=60');
    for (const n of [s12.startFrame + 20, Math.floor((s12.startFrame + s12.endFrame) / 2), s12.endFrame - 20]) {
      const at: number[][] = [];
      for (const f of [2 * n, 2 * n + 1, 2 * n + 2]) {
        asked.length = 0;
        await api.frame(f, 'look');
        at.push(asked[0]!.position);
      }
      const step = Math.hypot(...at[2]!.map((v, i) => v - at[0]![i]!));
      const off = Math.hypot(...at[1]!.map((v, i) => v - (at[0]![i]! + at[2]![i]!) / 2));
      // The camera moves from one grid frame to the next, and the frame between stands at the middle of that step.
      expect(step, `grid frame ${n}`).toBeGreaterThan(1e-4);
      expect(off, `grid frame ${n}`).toBeLessThan(step * 0.05);
    }
  });

  it('keeps the last odd frame of every shot in that shot: no frame of the next before the cut', async () => {
    const { api, asked } = open('?fps=60');
    for (const s of tl.shots) {
      asked.length = 0;
      await api.frame(2 * (s.endFrame - 1) + 1, 'look');
      await api.frame(2 * s.startFrame, 'look');
      expect(asked.map((a) => a.shot), s.code).toEqual([s.code, s.code]);
    }
  });

  it('asks S10 for its least samples on both frames of each grid frame, and no frame past the row for them', async () => {
    const { api, asked } = open('?fps=60');
    const row = LEAST_SAMPLES.find((l) => l.shot === 'S10')!;
    expect(row.samples).toBeGreaterThan(config.tiers.preview.samples);
    for (const n of [2 * row.from, 2 * row.from + 1, 2 * row.to, 2 * row.to + 1]) {
      asked.length = 0;
      await api.frame(n, 'preview');
      expect(asked[0]!.samples, `frame ${n}`).toBe(row.samples);
    }
    for (const n of [2 * row.from - 1, 2 * row.to + 2]) {
      asked.length = 0;
      await api.frame(n, 'preview');
      expect(asked[0]!.samples, `frame ${n}`).toBe(config.tiers.preview.samples);
    }
    // One sample stays one: the look tier looks through the lens's middle alone.
    asked.length = 0;
    await api.frame(2 * row.from + 1, 'look');
    expect(asked[0]!.samples).toBe(1);
  });

  it('hands the interface the state of the grid\'s frame on both of its frames', async () => {
    const { api } = open('?fps=60');
    const seen: { ui: unknown; seconds: number; design: unknown }[] = [];
    const show: FilmInterface = async (frame) => { seen.push(frame); };
    api.setFilmInterface(show);
    expect((await api.frame(900, 'look')).interface).toBe(true);
    expect((await api.frame(901, 'look')).interface).toBe(true);
    expect(seen.map((s) => s.seconds)).toEqual([15, 15]);
    expect(seen[0]!.ui).toEqual((api.filmState(450) as { interface: unknown }).interface);
    expect(seen[1]).toEqual(seen[0]);
    // A clean shot stays clean on both.
    expect((await api.frame(780, 'look')).interface).toBe(false);
    expect((await api.frame(781, 'look')).interface).toBe(false);
  });

  it('takes frames 0 to 4079 and no other', async () => {
    const { api } = open('?fps=60');
    await api.frame(4079, 'look');
    await expect(api.frame(4080, 'look')).rejects.toThrow('frame 4080 is outside 0 to 4079');
    await expect(api.frame(0.5, 'look')).rejects.toThrow('outside 0 to 4079');
  });

  it('draws with the shutter of a proof where one is asked: 360 degrees at 60 is the grid\'s own 1/60 s', async () => {
    const { api, asked } = open('?fps=60&shutter=360');
    await api.frame(900, 'look');
    expect(asked[0]!).toMatchObject({ time: 15, shutter: 180 / 360 / 30, frameIndex: 450 });
    expect((api.film() as { grid: { shutterDegrees: number } }).grid.shutterDegrees).toBe(360);
  });
});

describe('the animatic\'s word', () => {
  const tool = readFileSync(join(__dirname, '..', 'tools', 'animatic.mjs'), 'utf8');
  it('passes --fps into the address, names the file apart, and asks the page whether it knows the word', () => {
    expect(tool).toContain("arg('fps', null)");
    expect(tool).toContain('`&fps=${fps * step}');
    expect(tool).toContain('`-fps${fps * step}');
    expect(tool).toContain('this build does not read fps=');
    // Without the option the words added to the address and to the name are empty.
    expect(tool).toContain("const rateWords = step > 1 ? ");
    expect(tool).toContain("const rateTag = step > 1 ? ");
    expect(tool).toContain("const step = askedFps === null ? 1 : Number(askedFps) / fps;");
  });
});
