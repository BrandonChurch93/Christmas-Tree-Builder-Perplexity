// Row 39 of kit/REQUESTS.md: a room that has ready() is waited for before the scene says it is ready and before a
// film frame is drawn; a room without the call is not waited for and is asked nothing. The room part is wrapped here
// with a ready() that resolves late, when the test says so. The blockout and the frame interface are the real ones.
// Nothing is drawn: the renderer only notes each frame it is asked for.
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

/** One room built with the call: its plan's id, and the two ends of the promise its ready() gave. */
interface Late { id: string; asked: number; arrive: () => void; fail: (why: Error) => void }
const seen = vi.hoisted(() => ({ withCall: false, built: [] as string[], late: [] as Late[] }));

vi.mock('../src/world/rooms/standin', async (original) => {
  const real = await original<typeof import('../src/world/rooms/standin')>();
  return {
    ...real,
    buildStandInRoom: (...args: Parameters<typeof real.buildStandInRoom>) => {
      const room = real.buildStandInRoom(...args);
      seen.built.push(args[0].id);
      // The room without the call is made here, whatever the room part has by now (row 36 gives the stand-in its own).
      delete (room as { ready?: unknown }).ready;
      if (!seen.withCall) return room;
      const late: Late = { id: args[0].id, asked: 0, arrive: () => undefined, fail: () => undefined };
      const light = new Promise<void>((arrive, fail) => {
        late.arrive = arrive;
        late.fail = fail;
      });
      seen.late.push(late);
      return Object.assign(room, {
        ready: () => {
          late.asked++;
          return light;
        },
      });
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
/** A frame of the film in the first view's room, and one in another room: read from the cut, not written here. */
const home = tl.shots.find((s) => s.room === config.defaults.room)!;
const away = tl.shots.find((s) => s.room !== null && s.room !== config.defaults.room)!;

function open(): { api: CtbApi; scene: ReturnType<typeof createBlockout>; drawn: number[] } {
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
  return { api, scene, drawn };
}
/** Whether a promise has settled by now: every step already due is let run first. */
const settled = async (p: Promise<unknown>): Promise<'yes' | 'no' | 'failed'> => {
  let state: 'yes' | 'no' | 'failed' = 'no';
  p.then(() => (state = 'yes'), () => (state = 'failed'));
  for (let i = 0; i < 20; i++) await Promise.resolve();
  return state;
};

beforeEach(() => {
  seen.withCall = false;
  seen.built.length = seen.late.length = 0;
});

describe('a room without ready()', () => {
  it('is not waited for: the scene has no wait, is ready at once, and a film frame is drawn in the call itself', async () => {
    const { api, scene, drawn } = open();
    expect(seen.built).toEqual([config.defaults.room]);
    expect(scene.ready?.()).toBeNull();
    expect(await settled(api.ready)).toBe('yes');
    // Drawn before the call's promise is even looked at: nothing was waited for on the way.
    const frame = api.frame(home.startFrame);
    expect(drawn).toEqual([home.startFrame]);
    await frame;
    // The same for a frame that builds another room, and for a still, a loop frame and a photo.
    const other = api.frame(away.startFrame);
    expect(drawn).toEqual([home.startFrame, away.startFrame]);
    expect(seen.built).toEqual([config.defaults.room, away.room]);
    expect(scene.ready?.()).toBeNull();
    await other;
    const still = api.still({ tier: 'preview' });
    expect(drawn.length).toBe(3);
    await still;
    const loop = api.loop(0);
    expect(drawn.length).toBe(4);
    await loop;
    const photo = api.photo('hd');
    expect(drawn.length).toBe(5);
    await photo;
  });
});

describe('a room with ready()', () => {
  it('is asked once when it is built, and the scene is not ready before its light is there', async () => {
    seen.withCall = true;
    const { api, scene } = open();
    expect(seen.late.map((l) => [l.id, l.asked])).toEqual([[config.defaults.room, 1]]);
    expect(scene.ready?.()).not.toBeNull();
    expect(await settled(api.ready)).toBe('no');
    seen.late[0]!.arrive();
    expect(await settled(api.ready)).toBe('yes');
    expect(scene.ready?.()).toBeNull();
    // Asked once: drawing and waiting do not ask the room again.
    await api.frame(home.startFrame);
    await api.still({ tier: 'preview' });
    expect(seen.late.map((l) => l.asked)).toEqual([1]);
  });

  it('holds a film frame, a still, a loop frame and a photo back until the light is there, then draws each', async () => {
    seen.withCall = true;
    const { api, drawn } = open();
    const asks = [api.frame(home.startFrame), api.still({ tier: 'preview' }), api.loop(0), api.photo('hd')];
    for (const ask of asks) expect(await settled(ask)).toBe('no');
    expect(drawn).toEqual([]);
    seen.late[0]!.arrive();
    await Promise.all(asks);
    expect(drawn.length).toBe(4);
    expect(drawn).toContain(home.startFrame);
  });

  it('waits for the room a film frame builds, long after the scene was ready', async () => {
    seen.withCall = true;
    const { api, scene, drawn } = open();
    seen.late[0]!.arrive();
    await api.ready;
    await api.frame(home.startFrame);
    expect(drawn).toEqual([home.startFrame]);
    const frame = api.frame(away.startFrame);
    expect(seen.late.map((l) => l.id)).toEqual([config.defaults.room, away.room]);
    expect(await settled(frame)).toBe('no');
    expect(drawn).toEqual([home.startFrame]);
    expect(scene.ready?.()).not.toBeNull();
    seen.late[1]!.arrive();
    await frame;
    expect(drawn).toEqual([home.startFrame, away.startFrame]);
    expect(scene.ready?.()).toBeNull();
  });

  it('does not take the light of a room it has let go for the light of the room it holds', async () => {
    seen.withCall = true;
    const { api, scene, drawn } = open();
    // The first room's light never arrives before the film builds the next room: the scene waits for the next one.
    const frame = api.frame(away.startFrame);
    expect(seen.late.map((l) => l.id)).toEqual([config.defaults.room, away.room]);
    seen.late[0]!.arrive();
    expect(await settled(frame)).toBe('no');
    expect(scene.ready?.()).not.toBeNull();
    expect(drawn).toEqual([]);
    seen.late[1]!.arrive();
    await frame;
    expect(drawn).toEqual([away.startFrame]);
  });

  it('tells whoever waits when the light fails, and draws nothing in that room', async () => {
    seen.withCall = true;
    const { api, drawn } = open();
    const frame = api.frame(home.startFrame);
    seen.late[0]!.fail(new Error('the light sheet did not load'));
    await expect(frame).rejects.toThrow('the light sheet did not load');
    await expect(api.ready).rejects.toThrow('the light sheet did not load');
    await expect(api.frame(home.startFrame)).rejects.toThrow('the light sheet did not load');
    expect(drawn).toEqual([]);
  });
});
