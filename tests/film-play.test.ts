// Row 26 of kit/REQUESTS.md: the live page held on the film (`__CTB.playFilm`). The frame the page's clock asks for,
// and what the visitor has back when the run ends. Held in Node: the blockout is the real one and the loop below
// does what the page's loop does, a scene time handed in for every frame.
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import { encodeDesign } from '../src/app/design';
import type { Config } from '../src/core/config';
import type { FrameRequest, FrameSource, Renderer } from '../src/core/renderer';
import { installApi, type CtbApi } from '../src/capture/api';
import type { ShotsFile } from '../src/film/cut';
import { filmRun, runFrame } from '../src/film/play';
import { buildTimeline } from '../src/film/timeline';
import { createBlockout } from '../src/scenes/blockout';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { photoGuide } from '../src/scenes/framing';
import { firstView } from '../src/scenes/themes';

const config = raw as unknown as Config;
const first = firstView(config.catalogue, config.defaults, config.seed);
const tl = buildTimeline(shots as unknown as ShotsFile, config);
const fps = config.film.fps;
const shot = (code: string) => tl.shots.find((s) => s.code === code)!;
type Scene = ReturnType<typeof createBlockout>;

function open(): { api: CtbApi; scene: Scene; tick: (seconds: number) => void } {
  const scene = createBlockout(config, first);
  let width = 960, height = 540;
  const ctx = { drawingBufferWidth: 1, drawingBufferHeight: 1, RGBA: 0, UNSIGNED_BYTE: 0, readPixels: () => undefined, getParameter: () => 0, getExtension: () => null };
  const renderer = {
    gl: { getContext: () => ctx, setRenderTarget: () => undefined },
    get size() { return { width, height }; },
    setSize(w: number, h: number) { width = w; height = h; },
    render(src: FrameSource, req: FrameRequest) { src.setTime(req.time); return { width, height, samples: req.samples }; },
    finish() { /* nothing waits */ },
    graphics: 'none',
    software: true,
    smoothOne: false,
  } as unknown as Renderer;
  const canvas = { style: { width: '480px', height: '270px' }, toDataURL: () => 'data:image/png;base64,' } as unknown as HTMLCanvasElement;
  (globalThis as { window?: unknown }).window = { devicePixelRatio: 1 };
  const api = installApi({ config, canvas, renderer, scene, mode: 'live', level: 'high' });
  // One frame of the page's loop: the scene is handed the page's clock, as src/main.ts hands it.
  return { api, scene, tick: (seconds) => scene.setTime(seconds) };
}
const cameraOf = (scene: Scene): number[] => [scene.camera.fov, ...scene.camera.position.toArray(), ...scene.camera.quaternion.toArray(), ...(scene.lens().shift ?? [0, 0])];
const digest = (api: CtbApi): string => encodeDesign(api.info().design as typeof first, config.catalogue);

describe('the frame the page clock asks for', () => {
  it('covers the shot a frame is in, or the rest of the film', () => {
    const s11 = shot('S11');
    expect(filmRun(tl, s11.startFrame)).toEqual({ from: s11.startFrame, to: s11.endFrame - 1, shot: 'S11' });
    expect(filmRun(tl, s11.startFrame + 7, 'shot')).toEqual({ from: s11.startFrame + 7, to: s11.endFrame - 1, shot: 'S11' });
    expect(filmRun(tl, s11.startFrame, 'film')).toEqual({ from: s11.startFrame, to: tl.frames - 1, shot: 'S11' });
    expect(filmRun(tl, tl.frames - 1)).toEqual({ from: tl.frames - 1, to: tl.frames - 1, shot: tl.shots[tl.shots.length - 1]!.code });
    for (const bad of [-1, tl.frames, 1.5, Number.NaN, '12', null, undefined]) expect(filmRun(tl, bad)).toBeNull();
  });

  it('starts at the run\'s first frame, goes on 30 a second and does not drift over the whole film', () => {
    const run = filmRun(tl, 0, 'film')!;
    expect(fps).toBe(30);
    // The page's clock stood anywhere when the run began. Every frame's own second asks for that frame, over 68 s.
    for (const started of [0, 0.016, 12.3456, 1234.5678, 86400.1]) {
      for (let k = 0; k < tl.frames; k += 1) {
        const got = runFrame(run, started, started + k / fps, fps);
        if (got !== k) throw new Error(`started ${started}: frame ${k} came out as ${String(got)}`);
      }
      // A page that draws 60 a second shows each frame twice, one that draws 24 a second skips some: never ahead, never behind.
      for (const rate of [60, 24, 144]) {
        for (let i = 0; i < tl.seconds * rate; i += 97) {
          const t = i / rate;
          const got = runFrame(run, started, started + t, fps)!;
          expect(Math.abs(got - t * fps)).toBeLessThanOrEqual(1 + 1e-3);
        }
      }
      expect(runFrame(run, started, started + (tl.frames - 0.5) / fps, fps)).toBe(tl.frames - 1);
      expect(runFrame(run, started, started + tl.frames / fps, fps)).toBeNull();
    }
    const s11 = filmRun(tl, shot('S11').startFrame + 4)!;
    expect(runFrame(s11, 50, 50, fps)).toBe(s11.from);
    expect(runFrame(s11, 50, 50 + 1 / fps, fps)).toBe(s11.from + 1);
    expect(runFrame(s11, 50, 51, fps)).toBe(s11.from + 30);
    // A tab left and come back to: the clock leapt, the frame is the one of the new time, or the run is over.
    expect(runFrame(s11, 50, 50.1, fps)).toBe(s11.from + 3);
    expect(runFrame(s11, 50, 50.1 + 1.5, fps)).toBe(s11.from + 48);
    expect(runFrame(s11, 50, 50 + (s11.to - s11.from + 1) / fps, fps)).toBeNull();
    expect(runFrame(s11, 50, 500, fps)).toBeNull();
    // A clock that stands before the start asks for nothing.
    expect(runFrame(s11, 50, 49.9, fps)).toBeNull();
  });
});

describe('the live page held on the film', () => {
  it('draws the film from the frame asked for with the film\'s cameras, and ends by itself after the shot\'s last frame', () => {
    const { api, scene, tick } = open();
    const driver = createFilmDriver(config, tl);
    const s11 = shot('S11');
    api.setWindow({ width: 1440, height: 900 });
    tick(100);
    expect(api.filmPlaying()).toBeNull();
    const before = { camera: cameraOf(scene), digest: digest(api), view: scene.view, window: scene.window };
    expect(api.playFilm(s11.startFrame)).toEqual({ frame: s11.startFrame, shot: 'S11', from: s11.startFrame, to: s11.endFrame - 1 });
    // The clock stood at 100.25 s when the loop drew its next frame: that is the run's first frame.
    for (let i = 0; i < s11.frames * 2; i += 1) {
      const t = 100.25 + i / 60;
      tick(t);
      const frame = s11.startFrame + Math.floor(i / 2 + 1e-6);
      expect(api.filmPlaying(), `tick ${i}`).toEqual({ frame, shot: 'S11', from: s11.startFrame, to: s11.endFrame - 1 });
      expect(scene.filmFrame, `tick ${i}`).not.toBeNull();
      const want = driver(frame / fps).camera;
      expect(scene.camera.position.toArray(), `tick ${i}`).toEqual(want.position);
      expect(scene.camera.fov).toBe(want.fov);
    }
    // The next frame of the loop is past the shot: the run is over and that same frame is the visitor's own picture.
    tick(100.25 + s11.frames / fps);
    expect(api.filmPlaying()).toBeNull();
    expect(scene.film).toBeNull();
    expect(scene.filmFrame).toBeNull();
    expect(cameraOf(scene)).toEqual(before.camera);
    expect(digest(api)).toBe(before.digest);
    expect(scene.view).toEqual(before.view);
    expect(scene.window).toEqual(before.window);
    scene.dispose();
  });

  it('gives the visitor back the design, the view, the camera, the free area and the photo frame when it is ended by null', () => {
    const { api, scene, tick } = open();
    const win = { width: 390, height: 844 };
    api.setWindow(win);
    api.setTheme('scandi');
    api.setView({ ...scene.view, turn: 40, tilt: -5, closer: 0.3, lightsOut: true });
    api.setFree({ left: 0, top: 0.07, right: 1, bottom: 0.948 }, -100);
    tick(20);
    const plain = { camera: cameraOf(scene), digest: digest(api), view: scene.view, lamps: scene.lamps, free: scene.free, moment: api.moment() };
    api.playFilm(shot('S03').startFrame, 'film');
    for (let i = 0; i < 200; i += 1) tick(20.5 + i / 60);
    const mid = api.filmPlaying()!;
    expect(mid.frame).toBe(shot('S03').startFrame + Math.floor(199 / 2 + 1e-6));
    expect(mid.to).toBe(tl.frames - 1);
    expect(cameraOf(scene)).not.toEqual(plain.camera);
    // What the page is told meanwhile: a view is not taken, a design is kept for after.
    api.setView({ ...scene.view, turn: 200 });
    api.playView({ ...scene.view, lightsOut: false }, 24);
    expect(api.playFilm(null)).toBeNull();
    expect(api.filmPlaying()).toBeNull();
    tick(24);
    expect(cameraOf(scene)).toEqual(plain.camera);
    expect(digest(api)).toBe(plain.digest);
    expect(scene.view).toEqual(plain.view);
    expect(scene.lamps).toBe(plain.lamps);
    expect(scene.free).toEqual(plain.free);
    expect(api.moment()).toEqual(plain.moment);
    // Null twice is harmless, and so is null with nothing playing.
    expect(api.playFilm(null)).toBeNull();
    expect(api.playFilm(null)).toBeNull();
    tick(24.1);
    expect(cameraOf(scene)).toEqual(plain.camera);
    expect(scene.view).toEqual(plain.view);

    // In photo mode too: the guide is the visitor's again, and so is its frame.
    const guide = photoGuide(win, 16 / 9);
    api.setView({ ...scene.view, photo: true });
    api.setPhotoFrame(guide);
    tick(25);
    const photo = { camera: cameraOf(scene), view: scene.view };
    api.playFilm(shot('S11').startFrame);
    tick(25.1);
    tick(25.2);
    expect(scene.filmFrame).not.toBeNull();
    api.playFilm(null);
    tick(25.3);
    expect(scene.photoFrame).toEqual(guide);
    expect(scene.view).toEqual(photo.view);
    expect(cameraOf(scene)).toEqual(photo.camera);
    scene.dispose();
  });

  it('a second call while one runs replaces the first, and the view given back is still the visitor\'s', () => {
    const { api, scene, tick } = open();
    api.setWindow({ width: 1920, height: 1080 });
    api.setView({ ...scene.view, turn: 75 });
    tick(3);
    const before = { camera: cameraOf(scene), view: scene.view };
    api.playFilm(shot('S05').startFrame);
    tick(3.1);
    tick(3.5);
    expect(api.filmPlaying()!.shot).toBe('S05');
    const second = api.playFilm(shot('S17').startFrame + 2);
    expect(second).toEqual({ frame: shot('S17').startFrame + 2, shot: 'S17', from: shot('S17').startFrame + 2, to: shot('S17').endFrame - 1 });
    // The second run starts at its own first frame, on the frame the loop draws next.
    tick(3.6);
    expect(api.filmPlaying()!.frame).toBe(shot('S17').startFrame + 2);
    tick(3.6 + 10 / fps);
    expect(api.filmPlaying()!.frame).toBe(shot('S17').startFrame + 12);
    api.playFilm(null);
    tick(4);
    expect(scene.view).toEqual(before.view);
    expect(cameraOf(scene)).toEqual(before.camera);
    scene.dispose();
  });

  it('plays through to the film\'s last frame with \'film\', names the shot it is in, and ends when the clock leaps past the end', () => {
    const { api, scene, tick } = open();
    api.setWindow({ width: 1440, height: 900 });
    tick(1);
    const before = cameraOf(scene);
    const last = tl.shots[tl.shots.length - 1]!;
    api.playFilm(last.startFrame - 3, 'film');
    tick(2);
    expect(api.filmPlaying()).toEqual({ frame: last.startFrame - 3, shot: tl.shots[tl.shots.length - 2]!.code, from: last.startFrame - 3, to: tl.frames - 1 });
    tick(2 + 3 / fps);
    expect(api.filmPlaying()!.shot).toBe(last.code);
    tick(2 + (tl.frames - 1 - (last.startFrame - 3)) / fps);
    expect(api.filmPlaying()!.frame).toBe(tl.frames - 1);
    // The tab was left for a minute: the run is over when the page comes back.
    tick(62);
    expect(api.filmPlaying()).toBeNull();
    expect(cameraOf(scene)).toEqual(before);
    scene.dispose();
  });

  it('refuses a frame outside the film, and a still or a film frame asked for meanwhile ends the run', async () => {
    const { api, scene, tick } = open();
    api.setWindow({ width: 1440, height: 900 });
    tick(1);
    const view = scene.view;
    for (const bad of [-1, tl.frames, 2.5, Number.NaN]) expect(() => api.playFilm(bad)).toThrow('outside 0 to');
    expect(api.filmPlaying()).toBeNull();
    api.playFilm(shot('S11').startFrame);
    tick(1.5);
    await api.still({ tier: 'preview', time: 0 });
    expect(api.filmPlaying()).toBeNull();
    expect(scene.view).toEqual(view);
    api.playFilm(shot('S11').startFrame);
    tick(2);
    await api.frame(10);
    expect(api.filmPlaying()).toBeNull();
    scene.dispose();
  });
});
