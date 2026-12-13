// Row 111, the lead's word of Dec 13 (7:00 AM MT): the preloader's last mark waits for the real balls. The live app
// takes the balls' first picture of the room a face a frame and draws no ball before it is whole, so the scene's
// ready() hands one more wait after the room's: over in the frame the real balls are first drawn as they will
// stand (the widest ball's own picture whole too, where the view takes one). It is handed to
// a page that shows loads (the app, which hands the scene its `loads` call before it asks) and to no other: on a
// tool's page nothing draws but the tool's own call, which asks ready() before it draws. With no real ball it hands
// nothing. The ornaments' door is wrapped here so the test says when the balls are drawn; the room's, so its light
// can come late. The blockout and the frame interface are the real ones. Nothing is drawn.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import type { FrameRequest, FrameSource, Renderer } from '../src/core/renderer';
import { installApi, type CtbApi } from '../src/capture/api';
import { BALLS_WAIT_FRAMES, createBlockout } from '../src/scenes/blockout';
import { firstView } from '../src/scenes/themes';

/** One build of the ornaments with real balls: the word that they are drawn, and whether they were let go. */
interface Balls { draw: () => void; gone: boolean }
const seen = vi.hoisted(() => ({ real: false, lateRoom: false, balls: [] as Balls[], rooms: [] as { arrive: () => void }[] }));

vi.mock('../src/world/ornaments/build', async (original) => {
  const real = await original<typeof import('../src/world/ornaments/build')>();
  return {
    ...real,
    buildOrnaments: (...args: Parameters<typeof real.buildOrnaments>) => {
      const part = real.buildOrnaments(...args);
      if (!seen.real) return part;
      // As the real balls hand it (src/world/ornaments/balls.ts): over when they are first drawn, or let go.
      const balls: Balls = { draw: () => undefined, gone: false };
      const firstDrawn = new Promise<void>((over) => { balls.draw = over; });
      seen.balls.push(balls);
      const dispose = part.dispose.bind(part);
      return Object.assign(part, {
        firstDrawn,
        dispose: () => {
          balls.gone = true;
          balls.draw();
          dispose();
        },
      });
    },
  };
});

vi.mock('../src/world/rooms/standin', async (original) => {
  const real = await original<typeof import('../src/world/rooms/standin')>();
  return {
    ...real,
    buildStandInRoom: (...args: Parameters<typeof real.buildStandInRoom>) => {
      const room = real.buildStandInRoom(...args);
      delete (room as { ready?: unknown }).ready;
      if (!seen.lateRoom) return room;
      const late = { arrive: () => undefined as void };
      const light = new Promise<void>((arrive) => { late.arrive = arrive; });
      seen.rooms.push(late);
      return Object.assign(room, { ready: () => light });
    },
  };
});

const config = raw as unknown as Config;
const first = firstView(config.catalogue, config.defaults, config.seed);

/** What the scene's ready() hands now: a wait, or null. */
const ask = (scene: ReturnType<typeof createBlockout>): Promise<void> | null => scene.ready!();

/** Whether a promise has settled by now: every step already due is let run first. */
const settled = async (p: Promise<unknown>): Promise<boolean> => {
  let over = false;
  void p.then(() => (over = true), () => (over = true));
  for (let i = 0; i < 20; i++) await Promise.resolve();
  return over;
};

/** The frame interface of a tool's page over a scene: the renderer only notes each frame it is asked for. */
function tool(scene: ReturnType<typeof createBlockout>): { api: CtbApi; drawn: number[] } {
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
  return { api: installApi({ config, canvas, renderer, scene, mode: 'capture', level: 'high' }), drawn };
}

beforeEach(() => {
  seen.real = false;
  seen.lateRoom = false;
  seen.balls.length = 0;
  seen.rooms.length = 0;
});

describe('the scene\'s wait for the real balls (row 111)', () => {
  it('hands nothing while no ball is real, to the app as to a tool', () => {
    const scene = createBlockout(config, first);
    expect(ask(scene)).toBeNull();
    scene.loads = () => undefined;
    expect(ask(scene)).toBeNull();
    scene.setTime(1);
    expect(ask(scene)).toBeNull();
    scene.dispose();
  });

  it('hands the app a wait that is over in the step the balls are first drawn, and nothing after it', async () => {
    seen.real = true;
    const scene = createBlockout(config, first);
    expect(seen.balls).toHaveLength(1);
    // The app hands in its call before it asks (src/main.ts), and asks until the scene hands nothing.
    scene.loads = () => undefined;
    const wait = ask(scene);
    expect(wait).not.toBeNull();
    expect(ask(scene)).toBe(wait);
    // Five frames of the live app, a face each: no ball is drawn, the wait stands.
    for (let f = 1; f <= 5; f += 1) scene.setTime(f / 60);
    expect(await settled(wait!)).toBe(false);
    expect(ask(scene)).toBe(wait);
    // The sixth draws them.
    scene.setTime(6 / 60);
    seen.balls[0]!.draw();
    expect(await settled(wait!)).toBe(true);
    expect(ask(scene)).toBeNull();
    scene.setTime(7 / 60);
    expect(ask(scene)).toBeNull();
    scene.dispose();
  });

  it('hands the room\'s wait first and the balls\' after it, so the app\'s one loop waits for both', async () => {
    seen.real = true;
    seen.lateRoom = true;
    const scene = createBlockout(config, first);
    scene.loads = () => undefined;
    const room = ask(scene);
    expect(room).not.toBeNull();
    // The balls are drawn while the room's light is still on its way: the room's wait is the one that stands.
    seen.balls[0]!.draw();
    expect(await settled(room!)).toBe(false);
    expect(ask(scene)).toBe(room);
    seen.rooms[0]!.arrive();
    expect(await settled(room!)).toBe(true);
    expect(ask(scene)).toBeNull();
    scene.dispose();

    // And the other way about: the light is there, the balls are not drawn yet.
    seen.balls.length = 0;
    seen.rooms.length = 0;
    const other = createBlockout(config, first);
    other.loads = () => undefined;
    const light = ask(other);
    seen.rooms[0]!.arrive();
    expect(await settled(light!)).toBe(true);
    const balls = ask(other);
    expect(balls).not.toBeNull();
    expect(balls).not.toBe(light);
    expect(await settled(balls!)).toBe(false);
    seen.balls[0]!.draw();
    expect(await settled(balls!)).toBe(true);
    expect(ask(other)).toBeNull();
    other.dispose();
  });

  it('ends by itself after BALLS_WAIT_FRAMES drawn moments: balls that cannot be drawn keep no visitor out', async () => {
    seen.real = true;
    const scene = createBlockout(config, first);
    scene.loads = () => undefined;
    const wait = ask(scene)!;
    // The scene draws its first moment as it is made, so the bound is reached within that many frames, not after.
    let frames = 0;
    while (ask(scene) !== null && frames < 200) {
      frames += 1;
      scene.setTime(frames / 60);
    }
    expect(frames).toBeGreaterThan(BALLS_WAIT_FRAMES - 4);
    expect(frames).toBeLessThanOrEqual(BALLS_WAIT_FRAMES + 1);
    expect(await settled(wait)).toBe(true);
    // The scene says the wait ended by itself, and after how many drawn moments.
    expect(scene.ballsWait).toEqual({ over: 'end', moments: BALLS_WAIT_FRAMES });
    // The balls drawn late change nothing more: not the wait, and not what is told of it.
    seen.balls[0]!.draw();
    await Promise.resolve();
    expect(ask(scene)).toBeNull();
    expect(scene.ballsWait).toEqual({ over: 'end', moments: BALLS_WAIT_FRAMES });
    scene.dispose();
  });

  it('says what became of the wait: none with no real ball, running, ended by the balls; a tool reads it in info()', async () => {
    const plain = createBlockout(config, first);
    expect(plain.ballsWait).toBeNull();
    expect(tool(plain).api.info().ballsWait).toBeNull();
    plain.dispose();
    seen.real = true;
    const scene = createBlockout(config, first);
    scene.loads = () => undefined;
    const { api } = tool(scene);
    for (let f = 1; f <= 7; f += 1) scene.setTime(f / 60);
    const running = scene.ballsWait!;
    expect(running.over).toBeNull();
    expect(running.moments).toBeGreaterThanOrEqual(7);
    expect(running.moments).toBeLessThan(BALLS_WAIT_FRAMES);
    expect(api.info().ballsWait).toEqual(running);
    seen.balls[0]!.draw();
    await Promise.resolve();
    expect(scene.ballsWait).toEqual({ over: 'balls', moments: running.moments });
    // More frames do not count on once it is over.
    for (let f = 8; f <= 20; f += 1) scene.setTime(f / 60);
    expect(api.info().ballsWait).toEqual({ over: 'balls', moments: running.moments });
    scene.dispose();
  });

  it('does not count a frame drawn whole toward that bound', () => {
    seen.real = true;
    const scene = createBlockout(config, first);
    scene.loads = () => undefined;
    scene.setWhole!(true);
    for (let f = 1; f <= 3 * BALLS_WAIT_FRAMES; f += 1) scene.setTime(f / 60);
    scene.setWhole!(false);
    expect(ask(scene)).not.toBeNull();
    scene.dispose();
  });

  it('lets the wait go with the balls: a design with other ornaments ends it and stands with a wait of its own', async () => {
    seen.real = true;
    const scene = createBlockout(config, first);
    scene.loads = () => undefined;
    const wait = ask(scene)!;
    scene.setDesign({ ...first, ornaments: first.ornaments.slice(1) });
    scene.setTime(1);
    expect(seen.balls).toHaveLength(2);
    expect(seen.balls[0]!.gone).toBe(true);
    expect(await settled(wait)).toBe(true);
    const next = ask(scene);
    expect(next).not.toBeNull();
    expect(next).not.toBe(wait);
    seen.balls[1]!.draw();
    expect(await settled(next!)).toBe(true);
    expect(ask(scene)).toBeNull();
    // A scene let go leaves nobody waiting.
    scene.setDesign({ ...first, ornaments: first.ornaments.slice(2) });
    scene.setTime(2);
    const third = ask(scene)!;
    scene.dispose();
    expect(await settled(third)).toBe(true);
  });
});

describe('the tools and the balls\' wait (src/capture/api.ts asks ready() before it draws)', () => {
  it('hands a tool\'s page nothing, so its three askers draw in their own turn with the balls undrawn', async () => {
    seen.real = true;
    const scene = createBlockout(config, first);
    const { api, drawn } = tool(scene);
    // No `loads` is handed in on a tool's page (src/main.ts leaves before the interface is made).
    expect(ask(scene)).toBeNull();
    expect(await settled(api.ready)).toBe(true);
    // A still, a frame as the live app draws it, and a film frame: each is over without a ball ever drawn.
    const still = api.still({ samples: 1 });
    expect(await settled(still)).toBe(true);
    const live = api.live({ time: 1 });
    expect(await settled(live)).toBe(true);
    const frame = api.frame(0, 'preview', 1);
    expect(await settled(frame)).toBe(true);
    expect(drawn.length).toBeGreaterThanOrEqual(3);
    expect(ask(scene)).toBeNull();
    scene.dispose();
  });
});
