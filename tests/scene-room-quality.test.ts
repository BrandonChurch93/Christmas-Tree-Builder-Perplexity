// Row 92 of kit/REQUESTS.md: the scene tells the room the quality level when the room is built and when the level
// changes, where the room has setQuality; the film and the maker's captures (a still, a loop frame) tell the room
// high and ask ready() after that, before a frame is drawn. The visitor's photo is drawn at the level. The room part is wrapped here with a setQuality that notes each call and a ready() that
// resolves when the test says so. The blockout and the frame interface are the real ones. Nothing is drawn: the
// renderer only notes each frame it is asked for.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import type { FrameRequest, FrameSource, Renderer } from '../src/core/renderer';
import { installApi, type CtbApi } from '../src/capture/api';
import type { ShotsFile } from '../src/film/cut';
import { buildTimeline } from '../src/film/timeline';
import { createBlockout } from '../src/scenes/blockout';
import { firstView } from '../src/scenes/themes';

/** What the rooms were told and asked, in order ("living high", "living ready"), and the ends of each ready() given. */
const seen = vi.hoisted(() => ({ quality: false, ready: true, log: [] as string[], waits: [] as (() => void)[], loads: [] as string[] }));

vi.mock('../src/world/rooms/standin', async (original) => {
  const real = await original<typeof import('../src/world/rooms/standin')>();
  return {
    ...real,
    buildStandInRoom: (...args: Parameters<typeof real.buildStandInRoom>) => {
      const room = real.buildStandInRoom(...args);
      const id = args[0].id;
      seen.log.push(`${id} built`);
      // The room as it is before the room part's side lands: without the call, whatever the part has by now.
      delete (room as { setQuality?: unknown }).setQuality;
      delete (room as { ready?: unknown }).ready;
      const calls: Record<string, unknown> = {};
      if (seen.quality) calls.setQuality = (level: string) => void seen.log.push(`${id} ${level}`);
      if (seen.ready) {
        calls.ready = () => {
          seen.log.push(`${id} ready`);
          return new Promise<void>((arrive) => seen.waits.push(arrive));
        };
      }
      return Object.assign(room, calls);
    },
  };
});

const config = raw as unknown as Config;
const first = firstView(config.catalogue, config.defaults, config.seed);
// The cut stands in one room since the light show (shots S13 to S18 of the cut). These tests need a film frame that
// builds another room, so the cut they and the scene read has one shot of it set in another.
vi.mock('../cut/shots.json', async (original) => {
  const real = (await original()) as { default: { shots: { code: string; room: string | null }[] } };
  return { default: { ...real.default, shots: real.default.shots.map((s) => (s.code === 'S17' ? { ...s, room: 'Blue Hour Cabin' } : s)) } };
});
const tl = buildTimeline(shots as unknown as ShotsFile, config);
const home = tl.shots.find((s) => s.room === config.defaults.room)!;
const away = tl.shots.find((s) => s.room !== null && s.room !== config.defaults.room)!;
const here = config.defaults.room;

function open(level: 'high' | 'low' = 'high'): { api: CtbApi; scene: ReturnType<typeof createBlockout>; drawn: number[] } {
  const scene = createBlockout(config, first);
  const drawn: number[] = [];
  const ctx = { drawingBufferWidth: 1, drawingBufferHeight: 1, RGBA: 0, UNSIGNED_BYTE: 0, readPixels: () => undefined, getParameter: () => 0, getExtension: () => null };
  const renderer = {
    gl: { getContext: () => ctx, setRenderTarget: () => undefined },
    size: { width: 960, height: 540 },
    setSize: () => undefined,
    render(src: FrameSource, req: FrameRequest) {
      src.setTime(req.time);
      drawn.push(req.frameIndex);
      return { width: 960, height: 540, samples: req.samples };
    },
    finish: () => undefined,
    graphics: 'none',
    software: true,
    smoothOne: false,
  } as unknown as Renderer;
  const canvas = { style: { width: '480px', height: '270px' }, toDataURL: () => 'data:image/png;base64,' } as unknown as HTMLCanvasElement;
  (globalThis as { window?: unknown }).window = { devicePixelRatio: 1 };
  const api = installApi({ config, canvas, renderer, scene, mode: 'capture', level: 'high' });
  if (level !== 'high') api.setLevel(level);
  return { api, scene, drawn };
}
/** Whether a promise has settled by now: every step already due is let run first. */
const settled = async (p: Promise<unknown>): Promise<'yes' | 'no' | 'failed'> => {
  let state: 'yes' | 'no' | 'failed' = 'no';
  p.then(() => (state = 'yes'), () => (state = 'failed'));
  for (let i = 0; i < 20; i++) await Promise.resolve();
  return state;
};
/** Every ready() given so far arrives, and the steps due are let run. */
const arrive = async (): Promise<void> => {
  for (const wait of seen.waits.splice(0)) wait();
  for (let i = 0; i < 20; i++) await Promise.resolve();
};
/** What was noted since the last call. */
const noted = (): string[] => seen.log.splice(0);

beforeEach(() => {
  seen.quality = true;
  seen.ready = true;
  seen.log.length = seen.waits.length = seen.loads.length = 0;
});

describe('a room without setQuality', () => {
  it('is told nothing and asked nothing more, at any level, in a capture and in the film', async () => {
    seen.quality = false;
    const { api, scene, drawn } = open('low');
    await arrive();
    expect(noted()).toEqual([`${here} built`, `${here} ready`]);
    scene.setLevel('medium');
    scene.setCapture(true);
    scene.setCapture(false);
    expect(scene.ready?.()).toBeNull();
    // A capture and a film frame are drawn in the call itself: nothing was waited for on the way.
    const still = api.still({ tier: 'preview' });
    const frame = api.frame(home.startFrame);
    expect(drawn.length).toBe(2);
    await Promise.all([still, frame]);
    await api.photo('hd');
    await api.loop(0);
    expect(noted()).toEqual([]);
  });
});

describe('a room with setQuality', () => {
  it('is told the level when it is built, in the same task and before ready() is asked', () => {
    open();
    expect(noted()).toEqual([`${here} built`, `${here} high`, `${here} ready`]);
  });

  it('is told a change of level once, and the scene waits for the swap', async () => {
    const { scene } = open();
    await arrive();
    noted();
    expect(scene.ready?.()).toBeNull();
    scene.setLevel('low');
    expect(noted()).toEqual([`${here} low`, `${here} ready`]);
    expect(scene.ready?.()).not.toBeNull();
    // The same level again is no change. Medium is one: the room is told, whichever set it then reads.
    scene.setLevel('low');
    expect(noted()).toEqual([]);
    await arrive();
    expect(scene.ready?.()).toBeNull();
    scene.setLevel('medium');
    expect(noted()).toEqual([`${here} medium`, `${here} ready`]);
    scene.setLevel('high');
    expect(noted()).toEqual([`${here} high`, `${here} ready`]);
    await arrive();
    expect(scene.ready?.()).toBeNull();
  });

  it('says nothing of a load to the app for a swap', async () => {
    const { scene } = open();
    await arrive();
    scene.loads = (load) => seen.loads.push(`${load.part} ${load.done}`);
    scene.setLevel('low');
    for (let i = 0; i < 20; i++) await Promise.resolve();
    await arrive();
    expect(seen.loads).toEqual([]);
  });

  it('at high tells nothing more for a capture or a film frame', async () => {
    const { api, drawn } = open();
    await arrive();
    noted();
    const asks = [api.still({ tier: 'preview' }), api.photo('hd'), api.loop(0), api.frame(home.startFrame)];
    expect(drawn.length).toBe(4);
    await Promise.all(asks);
    expect(noted()).toEqual([]);
  });

  it('at a lower level tells the room high for a still and a loop frame, draws after the swap, and tells the level again after', async () => {
    const { api, scene, drawn } = open('low');
    await arrive();
    noted();
    for (const ask of [() => api.still({ tier: 'preview' }), () => api.loop(0)]) {
      const before = drawn.length;
      const shot = ask();
      expect(noted()).toEqual([`${here} high`, `${here} ready`]);
      expect(await settled(shot)).toBe('no');
      expect(drawn.length).toBe(before);
      await arrive();
      await shot;
      expect(drawn.length).toBe(before + 1);
      // The capture is over: the room is told the level again, and the scene waits for that swap too.
      expect(noted()).toEqual([`${here} low`, `${here} ready`]);
      expect(scene.ready?.()).not.toBeNull();
      await arrive();
      expect(scene.ready?.()).toBeNull();
    }
    expect(scene.level).toBe('low');
  });

  it('draws the photo at the level: at a lower level the room is never told high and ready() is not asked again', async () => {
    const { api, scene, drawn } = open('low');
    await arrive();
    noted();
    // Drawn in the call itself: the visitor's tap waits for no swap.
    const photo = api.photo('hd');
    expect(drawn.length).toBe(1);
    await photo;
    expect(noted()).toEqual([]);
    expect(scene.ready?.()).toBeNull();
    // A photo asked beside a still is drawn with what the still waits for, and tells nothing of its own.
    const asks = [api.still({ tier: 'preview' }), api.photo('hd')];
    await arrive();
    await Promise.all(asks);
    await arrive();
    expect(noted()).toEqual([`${here} high`, `${here} ready`, `${here} low`, `${here} ready`]);
  });

  it('tells the level again when a capture throws', async () => {
    const { api, scene } = open('low');
    await arrive();
    noted();
    // A loop frame needs a scene that can be turned; one that cannot throws after the wait.
    (scene as { setView?: unknown }).setView = undefined;
    const loop = api.loop(0);
    await arrive();
    await expect(loop).rejects.toThrow();
    expect(noted()).toEqual([`${here} high`, `${here} ready`, `${here} low`, `${here} ready`]);
  });

  it('counts captures asked together: high once, and the level again when the last is over', async () => {
    const { api, drawn } = open('low');
    await arrive();
    noted();
    const asks = [api.still({ tier: 'preview' }), api.loop(0), api.still({ tier: 'preview' })];
    expect(noted()).toEqual([`${here} high`, `${here} ready`]);
    await arrive();
    await Promise.all(asks);
    expect(drawn.length).toBe(3);
    expect(noted()).toEqual([`${here} low`, `${here} ready`]);
  });

  it('at a lower level tells the room high for the film, before a film frame is drawn, and the level again for the app', async () => {
    const { api, scene, drawn } = open('low');
    await arrive();
    noted();
    const frame = api.frame(home.startFrame);
    expect(noted()).toEqual([`${here} high`, `${here} ready`]);
    expect(await settled(frame)).toBe('no');
    expect(drawn).toEqual([]);
    await arrive();
    await frame;
    expect(drawn).toEqual([home.startFrame]);
    // The next frame of the film tells nothing: the room has its full set.
    await api.frame(home.startFrame + 1);
    expect(noted()).toEqual([]);
    // A room the film builds is told high and never the level: no file of the lighter set is read.
    const other = api.frame(away.startFrame);
    expect(noted()).toEqual([`${away.room} built`, `${away.room} high`, `${away.room} ready`]);
    await arrive();
    await other;
    expect(drawn).toEqual([home.startFrame, home.startFrame + 1, away.startFrame]);
    // The app's own picture again: the room is told the level.
    const live = api.live();
    await arrive();
    await live;
    expect(noted().filter((line) => !line.endsWith('built'))).toEqual([`${here} low`, `${here} ready`]);
    expect(scene.level).toBe('low');
  });

  it('a room with setQuality and no ready() is told and not waited for', async () => {
    seen.ready = false;
    const { api, scene, drawn } = open('low');
    expect(noted()).toEqual([`${here} built`, `${here} high`, `${here} low`]);
    expect(scene.ready?.()).toBeNull();
    const still = api.still({ tier: 'preview' });
    expect(drawn.length).toBe(1);
    await still;
    expect(noted()).toEqual([`${here} high`, `${here} low`]);
  });
});
