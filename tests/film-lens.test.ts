// The film's focus blur, bounded behind the address's word `blur` (decision (784), point 3, of Dec 16): the sampler
// draws a blur as so many sharp copies of the scene, and a blur many times wider than the copies stand apart reads
// as streaks, hatching and a lattice of dots. No picture is drawn here: a renderer that only writes down what it is
// asked stands in for the real one, and the tests read the time, the samples and the lens of every frame.
import { afterEach, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import type { FrameRequest, FrameSource, Renderer } from '../src/core/renderer';
import { installApi, type CtbApi } from '../src/capture/api';
import type { ShotsFile } from '../src/film/cut';
import { LENS_APART, LENS_TAPS, apertureDiameterMm, blurShare, boundedAperture, filmBlur, filmLensFromAddress, lensSamples, setFilmBlur } from '../src/film/lens';
import { filmSamples } from '../src/film/looks';
import { buildTimeline } from '../src/film/timeline';
import { createBlockout } from '../src/scenes/blockout';
import { firstView } from '../src/scenes/themes';

const config = raw as unknown as Config;
const first = firstView(config.catalogue, config.defaults, config.seed);
const tl = buildTimeline(shots as unknown as ShotsFile, config);
const ASPECT = 16 / 9;

interface Asked { time: number; samples: number; aperture: number; focus: number; fov: number }

function open(search: string): { api: CtbApi; asked: Asked[] } {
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
      const lens = src.lens();
      asked.push({ time: req.time, samples: req.samples, aperture: lens.aperture, focus: lens.focus, fov: (src.camera as unknown as { fov: number }).fov });
      return { width, height, samples: req.samples };
    },
    finish() { /* nothing waits */ },
    graphics: 'none',
    software: true,
    smoothOne: false,
  } as unknown as Renderer;
  const canvas = { style: { width: '480px', height: '270px' }, toDataURL: () => 'data:image/png;base64,' } as unknown as HTMLCanvasElement;
  (globalThis as { window?: unknown }).window = { devicePixelRatio: 1 };
  const api = installApi({ config, canvas, renderer, scene, mode: 'capture', level: 'high', search });
  return { api, asked };
}

const shot = (code: string) => tl.shots.find((s) => s.code === code)!;
// The three frames of the proof (0:03, 0:13, 0:17 of the film: S01, S04, S06), the push of S10, and three wide ones.
const CLOSE = [90, 390, 510];
const WIDE = [shot('S02').startFrame + 30, shot('S07').startFrame + 30, shot('S11').startFrame + 30];
/** The opening a shot's lens and stop give, a radius in metres. */
const open0 = (n: number): number => {
  const s = tl.shots.find((x) => n >= x.startFrame && n < x.endFrame)!;
  return apertureDiameterMm(s.lens.focalMm, s.lens.fStop) / 2000;
};

afterEach(() => setFilmBlur(null));

describe('the words of the address', () => {
  it('reads blur as a share of the width from 0 to a quarter, and taps beside it alone', () => {
    expect(filmLensFromAddress('')).toEqual({ blur: null, taps: null });
    expect(filmLensFromAddress('?mode=capture&format=hd&scene=blockout&look=all&fps=60')).toEqual({ blur: null, taps: null });
    expect(filmLensFromAddress('?blur=0.0167')).toEqual({ blur: 0.0167, taps: LENS_TAPS });
    expect(filmLensFromAddress('?blur=0')).toEqual({ blur: 0, taps: LENS_TAPS });
    expect(filmLensFromAddress('?blur=0.03&taps=256')).toEqual({ blur: 0.03, taps: 256 });
    expect(filmLensFromAddress('?blur=0.03&taps=0')).toEqual({ blur: 0.03, taps: LENS_TAPS });
    for (const none of ['?blur=', '?blur=-0.1', '?blur=0.3', '?blur=wide', '?taps=256', '?BLUR=0.02']) expect(filmLensFromAddress(none), none).toEqual({ blur: null, taps: null });
  });
});

describe('without the word', () => {
  it('bounds each close shot by its own share in the cut and gives its final frames every lens point', async () => {
    const { api, asked } = open('?mode=capture&scene=blockout&look=all&fps=60');
    expect(filmBlur()).toBeNull();
    expect((api.info() as unknown as { lens?: unknown }).lens).toBeUndefined();
    // Decision (787), point 4: a spray of needles 0.0167, one object 0.03; the end card's large discs are its own.
    // Decision (800), point 6: S06 is capped at the spray's share, where its near twigs no longer turn to smears.
    expect(Object.fromEntries(tl.shots.filter((s) => s.lens.blur !== undefined).map((s) => [s.code, s.lens.blur]))).toEqual({ S01: 0.0167, S04: 0.03, S06: 0.0167, S10: 0.03, S15: 0.03, S16: 0.03 });
    expect(LENS_TAPS).toBe(256);
    for (const n of CLOSE) {
      const most = tl.shots.find((s) => n >= s.startFrame && n < s.endFrame)!.lens.blur!;
      asked.length = 0;
      await api.frame(2 * n, 'final');
      const a = asked[0]!;
      expect(a.aperture, `frame ${n}`).toBeLessThan(open0(n));
      expect(a.aperture / a.focus / (2 * ASPECT * Math.tan((a.fov * Math.PI) / 360)), `frame ${n}`).toBeLessThanOrEqual(most + 1e-12);
      expect(a.samples, `frame ${n}`).toBe(LENS_TAPS);
      // The preview tier keeps its own samples under the same opening; the look tier its one.
      asked.length = 0;
      await api.frame(2 * n, 'preview');
      expect(asked[0]!.aperture, `frame ${n}, preview`).toBe(a.aperture);
      expect(asked[0]!.samples, `frame ${n}, preview`).toBe(filmSamples(config.tiers.preview.samples, n));
    }
    for (const n of WIDE) {
      asked.length = 0;
      await api.frame(2 * n, 'final');
      expect(asked[0]!.samples, `frame ${n}`).toBe(filmSamples(config.tiers.final.samples, n));
      expect(asked[0]!.aperture, `frame ${n}`).toBe(open0(n));
    }
  });
});

describe('under blur', () => {
  it('bounds the close shots, leaves the wide ones, and gives a close frame the lens points its blur needs', async () => {
    const most = 1 / 60;
    const { api, asked } = open(`?mode=capture&scene=blockout&look=all&blur=${most}`);
    expect(filmBlur()).toBe(most);
    expect((api.info() as unknown as { lens?: unknown }).lens).toEqual({ blur: most, taps: LENS_TAPS });
    for (const n of CLOSE) {
      asked.length = 0;
      await api.frame(n, 'final');
      const a = asked[0]!;
      expect(a.aperture, `frame ${n}`).toBeLessThan(open0(n));
      // A far point's blur is inside the bound; the frame's samples are the most the word allows.
      expect(a.aperture / a.focus / (2 * ASPECT * Math.tan((a.fov * Math.PI) / 360)), `frame ${n}`).toBeLessThanOrEqual(most + 1e-12);
      expect(a.samples, `frame ${n}`).toBe(LENS_TAPS);
      // One sample has no lens to spread: the look tier stays at one.
      asked.length = 0;
      await api.frame(n, 'look');
      expect(asked[0]!.samples, `frame ${n}, look`).toBe(1);
    }
    for (const n of WIDE) {
      asked.length = 0;
      await api.frame(n, 'final');
      expect(asked[0]!.aperture, `frame ${n}`).toBe(open0(n));
      expect(asked[0]!.samples, `frame ${n}`).toBe(filmSamples(config.tiers.final.samples, n));
    }
  });

  it('takes the focus blur away whole at blur=0, and no sample more', async () => {
    const { api, asked } = open('?mode=capture&scene=blockout&look=all&blur=0');
    for (const n of [...CLOSE, ...WIDE]) {
      asked.length = 0;
      await api.frame(n, 'final');
      expect(asked[0]!.aperture, `frame ${n}`).toBe(0);
      expect(asked[0]!.samples, `frame ${n}`).toBe(filmSamples(config.tiers.final.samples, n));
    }
  });

  it('keeps the rule by number', () => {
    // 85 mm at f/2.8, focused at 0.3 m: a far point lies over 12 in 100 of the frame's width each way.
    const fov = (2 * Math.atan(36 / ASPECT / (2 * 85)) * 180) / Math.PI;
    const a = apertureDiameterMm(85, 2.8) / 2000;
    expect(blurShare(a, 0.3, 0.3, fov, ASPECT)).toBeCloseTo(0.1195, 3);
    expect(boundedAperture(a, 0.3, 0.3, fov, ASPECT, null)).toBe(a);
    expect(boundedAperture(a, 0.3, 0.3, fov, ASPECT, 0.2)).toBe(a);
    expect(blurShare(boundedAperture(a, 0.3, 0.3, fov, ASPECT, 1 / 60), 0.3, 0.3, fov, ASPECT)).toBeCloseTo(1 / 60, 12);
    // The focus far behind the subject (a rack): the subject's own blur is bounded too.
    expect(blurShare(boundedAperture(a, 3, 0.12, fov, ASPECT, 1 / 60), 3, 0.12, fov, ASPECT)).toBeCloseTo(1 / 60, 12);
    // Points no further apart than 3.5 pixels of 1920: a sixtieth of the width asks 263, held to the taps.
    expect(LENS_APART).toBe(3.5 / 1920);
    expect(lensSamples(1 / 60, 1024)).toBe(263);
    expect(lensSamples(1 / 60, 128)).toBe(128);
    expect(lensSamples(0.0167, LENS_TAPS)).toBe(256);
    expect(lensSamples(0.03, LENS_TAPS)).toBe(256);
    expect(lensSamples(1 / 120, 1024)).toBe(66);
    expect(lensSamples(0.0009, 1024)).toBe(1);
    expect(lensSamples(0, 128)).toBe(1);
  });
});
