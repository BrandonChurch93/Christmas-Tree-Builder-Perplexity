// The frame interface's ways in that brief 3 added (src/capture/api.ts), held in Node: the photo of photo mode, the
// quality level, the film's interface hook and the loop of the card. The blockout is the real one. Nothing is drawn:
// the renderer here only keeps its size and notes each frame it is asked for.
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import { setLook } from '../src/core/lookSettings';
import { realRoomOn, roomFromAddress, setRoomLook } from '../src/world/rooms/roomSettings';
import { realTrimOn, setTrimLook } from '../src/world/trim/trimSettings';
import { ornamentSettings, ornamentsFromAddress, realOrnamentsOn, setOrnamentLook } from '../src/world/ornaments/ornamentSettings';
import { DOOR_WHY } from '../src/world/ornaments/door';
import { createOneStudy } from '../src/world/ornaments/study';
import type { FrameRequest, FrameSource, Renderer } from '../src/core/renderer';
import { installApi, type CtbApi, type FilmInterface } from '../src/capture/api';
import type { ShotsFile } from '../src/film/cut';
import { loopOf } from '../src/film/loop';
import { LEAST_SAMPLES, filmSamples } from '../src/film/looks';
import { buildTimeline } from '../src/film/timeline';
import { createBlockout } from '../src/scenes/blockout';
import { createFilmDriver, shownDesign } from '../src/scenes/filmDriver';
import { photoGuide } from '../src/scenes/framing';
import { LEVEL_ORDER, levelAsk } from '../src/scenes/levels';
import { firstView } from '../src/scenes/themes';

const config = raw as unknown as Config;
const first = firstView(config.catalogue, config.defaults, config.seed);
const tl = buildTimeline(shots as unknown as ShotsFile, config);
type Scene = ReturnType<typeof createBlockout>;

interface Drawn { size: { width: number; height: number }; time: number; frameIndex: number; samples: number; aspect: number; turn: number; position: number[]; window: unknown; photo: unknown }

function open(): { api: CtbApi; scene: Scene; drawn: Drawn[]; renderer: Renderer; canvas: HTMLCanvasElement } {
  const scene = createBlockout(config, first);
  const drawn: Drawn[] = [];
  let width = 960, height = 540;
  const ctx = { drawingBufferWidth: 1, drawingBufferHeight: 1, RGBA: 0, UNSIGNED_BYTE: 0, readPixels: () => undefined, getParameter: () => 0, getExtension: () => null };
  const renderer = {
    gl: { getContext: () => ctx, setRenderTarget: () => undefined },
    get size() { return { width, height }; },
    setSize(w: number, h: number) { width = w; height = h; },
    render(src: FrameSource, req: FrameRequest) {
      src.setTime(req.time);
      drawn.push({ size: { width, height }, time: req.time, frameIndex: req.frameIndex, samples: req.samples, aspect: src.camera.aspect, turn: scene.view.turn, position: src.camera.position.toArray(), window: scene.window, photo: scene.photoFrame });
      return { width, height, samples: req.samples };
    },
    finish() { /* nothing waits */ },
    graphics: 'none',
    software: true,
    smoothOne: false,
  } as unknown as Renderer;
  const canvas = { style: { width: '480px', height: '270px' }, toDataURL: () => 'data:image/png;base64,' } as unknown as HTMLCanvasElement;
  (globalThis as { window?: unknown }).window = { devicePixelRatio: 1 };
  const api = installApi({ config, canvas, renderer, scene, mode: 'capture', level: 'high' });
  return { api, scene, drawn, renderer, canvas };
}

describe('the photo of photo mode', () => {
  it('is drawn at the size of each of the three frames, for the guide alone', async () => {
    const { api, drawn } = open();
    api.setWindow({ width: 1440, height: 900 });
    for (const name of ['hd', 'square', 'tall'] as const) {
      const f = config.formats[name];
      const shot = await api.photo(name);
      expect([shot.width, shot.height], name).toEqual([f.width, f.height]);
      const at = drawn[drawn.length - 1]!;
      expect(at.size, name).toEqual({ width: f.width, height: f.height });
      expect(at.window, name).toEqual({ width: f.width, height: f.height });
      // The guide alone, and the window the visitor stands in, so the picture is seen from that window's eye.
      expect(at.photo, name).toEqual({ x: 0, y: 0, width: f.width, height: f.height, standing: { width: 1440, height: 900 } });
      expect(at.samples).toBe(config.tiers.look.samples);
      expect(shot.png.startsWith('data:image/png')).toBe(true);
    }
    const own = await api.photo({ width: 800, height: 600 }, 'preview');
    expect([own.width, own.height]).toEqual([800, 600]);
    expect(drawn[drawn.length - 1]!.samples).toBe(config.tiers.preview.samples);
  });

  it('puts the size, the window, the guide and the canvas back after it', async () => {
    const { api, scene, renderer, canvas } = open();
    const window = { width: 1440, height: 900 };
    const guide = photoGuide(window, 1);
    api.setWindow(window);
    api.setPhotoFrame(guide);
    scene.setTime(0);
    const before = scene.camera.position.toArray();
    await api.photo('tall');
    expect(renderer.size).toEqual({ width: 960, height: 540 });
    expect(scene.window).toEqual(window);
    expect(scene.photoFrame).toEqual(guide);
    expect([canvas.style.width, canvas.style.height]).toEqual(['480px', '270px']);
    scene.setTime(0);
    expect(scene.camera.position.toArray()).toEqual(before);
    // With no guide on the screen the scene goes back to none.
    api.setPhotoFrame(null);
    await api.photo('square');
    expect(scene.photoFrame).toBeNull();
    expect(scene.window).toEqual(window);
  });

  it('refuses a frame it does not know and still leaves the scene as it was', async () => {
    const { api, scene, renderer } = open();
    api.setWindow({ width: 1280, height: 720 });
    await expect(api.photo('poster' as 'hd')).rejects.toThrow('unknown photo frame');
    await expect(api.photo({ width: 0, height: 10 })).rejects.toThrow('unknown photo frame');
    expect(renderer.size).toEqual({ width: 960, height: 540 });
    expect(scene.window).toEqual({ width: 1280, height: 720 });
    // A guide that is no rectangle is no guide.
    api.setPhotoFrame({ x: 0, y: 0, width: 'wide', height: 10 });
    expect(scene.photoFrame).toBeNull();
  });
});

describe('the quality level through the frame interface', () => {
  it('sets each level on the scene and hands back what the config asks of it', () => {
    const { api, scene } = open();
    expect(api.info().level).toBe('high');
    const design = api.info().design;
    for (const level of LEVEL_ORDER) {
      const ask = api.setLevel(level);
      expect(ask).toEqual(levelAsk(config.levels, level));
      expect(ask.level).toBe(level);
      expect(ask.pixelRatioMax).toBe(config.levels[level].pixelRatioMax);
      expect(scene.level).toBe(level);
      expect(api.info().level).toBe(level);
      expect(api.info().levelAsk).toEqual(ask);
    }
    // The level changes how much is drawn, never what the design is.
    expect(api.info().design).toEqual(design);
  });

  it('refuses a level the config does not have and keeps the one it had', () => {
    const { api, scene } = open();
    api.setLevel('low');
    for (const bad of ['ultra', '', null, 2, undefined]) expect(() => api.setLevel(bad), String(bad)).toThrow('unknown level');
    expect(scene.level).toBe('low');
    expect(api.info().level).toBe('low');
  });
});

describe('the interface of the film through the frame interface', () => {
  const interfaceFrame = 450; // S05, an interface shot
  const cleanFrame = 390; // S04, a clean shot

  it('draws every frame clean while no function is set', async () => {
    const { api } = open();
    expect((await api.frame(interfaceFrame, 'look')).interface).toBe(false);
    expect((await api.frame(cleanFrame, 'look')).interface).toBe(false);
  });

  it('hands a function the state of each frame, waits for it, and says which frames carry the interface', async () => {
    const { api } = open();
    const seen: { ui: unknown; seconds: number; design: unknown }[] = [];
    let waited = 0;
    const show: FilmInterface = async (frame) => {
      seen.push(frame);
      await new Promise((done) => setTimeout(done, 5));
      waited += 1;
    };
    api.setFilmInterface(show);
    const shown = await api.frame(interfaceFrame, 'look');
    expect(waited).toBe(1);
    expect(shown.interface).toBe(true);
    expect(seen[0]!.ui).toEqual((api.filmState(interfaceFrame) as { interface: unknown }).interface);
    expect(seen[0]!.ui).not.toBeNull();
    expect(seen[0]!.seconds).toBe(interfaceFrame / config.film.fps);
    expect(seen[0]!.design).not.toBeNull();
    // The design handed over is the frame's own: what hangs and shines at that frame, not the whole design.
    expect(seen[0]!.design).toEqual(shownDesign(createFilmDriver(config, tl)(interfaceFrame / config.film.fps)));
    expect((seen[0]!.design as { ornaments: unknown[] }).ornaments.length).toBe(0);
    expect((seen[0]!.design as { lights: number }).lights).toBeGreaterThan(0);
    // A clean frame is told so with a null, so the function can hide the interface, and is reported clean.
    const clean = await api.frame(cleanFrame, 'look');
    expect(waited).toBe(2);
    expect(clean.interface).toBe(false);
    expect(seen[1]!.ui).toBeNull();
    // Taken away again, nothing is called.
    api.setFilmInterface(null);
    expect((await api.frame(interfaceFrame, 'look')).interface).toBe(false);
    expect(waited).toBe(2);
  });

  it('tells the scene the size of the picture in CSS pixels before the interface of an interface frame is drawn, so an ornament can be placed in it, and puts the window back after', async () => {
    const { api, scene } = open();
    const s07 = tl.shots.find((x) => x.code === 'S07')!;
    const clean = tl.shots.find((x) => x.kind !== 'interface')!;
    const seen: { window: unknown; at: number | null; place: unknown }[] = [];
    api.setFilmInterface(({ ui }) => {
      const at = ui?.picked?.at ?? null;
      seen.push({ window: scene.window, at, place: at === null ? null : scene.place?.(at) ?? null });
    });
    expect(scene.window).toBeNull();
    // Half way through S07 its ornament hangs: the window is the canvas's CSS size and the ornament has a place in it.
    const frame = s07.startFrame + Math.floor((s07.endFrame - s07.startFrame) / 2);
    await api.frame(frame);
    expect(seen[0]!.window).toEqual({ width: 480, height: 270 });
    expect(seen[0]!.at).not.toBeNull();
    const place = seen[0]!.place as { x: number; y: number } | null;
    expect(place).not.toBeNull();
    expect(place!.x).toBeGreaterThan(0);
    expect(place!.x).toBeLessThan(480);
    expect(place!.y).toBeGreaterThan(0);
    expect(place!.y).toBeLessThan(270);
    // The place is counted in the film camera's picture: it moves as the camera of S07 goes round the tree.
    await api.frame(s07.endFrame - 1);
    const later = seen[1]!.place as { x: number; y: number } | null;
    expect(later).not.toBeNull();
    expect(Math.abs(later!.x - place!.x)).toBeGreaterThan(1);
    // A clean frame after it: the window is as it was before, and a window set by hand is kept.
    await api.frame(clean.startFrame);
    expect(seen[2]!.window).toBeNull();
    expect(scene.window).toBeNull();
    api.setWindow({ width: 800, height: 600 });
    await api.frame(frame);
    expect(seen[3]!.window).toEqual({ width: 480, height: 270 });
    await api.still({});
    expect(scene.window).toEqual({ width: 800, height: 600 });
  });

  it('says whether a function is set', () => {
    const { api } = open();
    expect(api.info().filmInterface).toBe(false);
    api.setFilmInterface(() => undefined);
    expect(api.info().filmInterface).toBe(true);
    api.setFilmInterface(null);
    expect(api.info().filmInterface).toBe(false);
  });

  it('refuses what is neither a function nor null, and keeps the function it had', async () => {
    const { api } = open();
    let calls = 0;
    api.setFilmInterface(() => { calls += 1; });
    for (const bad of ['show', 1, {}, undefined, true]) expect(() => api.setFilmInterface(bad as unknown as FilmInterface), String(bad)).toThrow('setFilmInterface takes a function or null');
    expect((await api.frame(interfaceFrame, 'look')).interface).toBe(true);
    expect(calls).toBe(1);
  });

  it('refuses a frame outside the film', async () => {
    const { api } = open();
    await expect(api.frame(config.film.frames, 'look')).rejects.toThrow('outside 0 to');
    await expect(api.frame(-1, 'look')).rejects.toThrow('outside 0 to');
    await expect(api.frame(1.5, 'look')).rejects.toThrow('outside 0 to');
  });
});

describe('the loop of the card through the frame interface', () => {
  const loop = loopOf(config)!;

  it('takes its length from the config and reports it', () => {
    const { api } = open();
    const told = (api.film() as { loop: { frames: number; seconds: number; bars: number } }).loop;
    const bar = (config.film.beatsPerBar * 60) / config.film.bpm;
    expect(told).toEqual(loop);
    expect(told.seconds).toBe(told.bars * bar);
    expect(told.frames).toBe(told.seconds * config.card.fps);
    expect(told.seconds).toBeGreaterThanOrEqual(config.card.seconds[0]);
    expect(told.seconds).toBeLessThanOrEqual(config.card.seconds[1]);
  });

  it('draws the frame after the last as the first: the same turn, the same camera, the same time', async () => {
    const { api, drawn } = open();
    const a = await api.loop(0, 'look');
    const first = drawn[drawn.length - 1]!;
    const b = await api.loop(loop.frames, 'look');
    const again = drawn[drawn.length - 1]!;
    expect([b.frame, b.turn]).toEqual([a.frame, a.turn]);
    expect(again).toEqual(first);
    const last = await api.loop(loop.frames - 1, 'look');
    const before = await api.loop(-1, 'look');
    expect([before.frame, before.turn]).toEqual([last.frame, last.turn]);
    expect(last.frame).toBe(loop.frames - 1);
    // One step of the turn lies between the last frame and the first, as between any two.
    const step = 360 / loop.frames;
    expect((a.turn - last.turn + 360) % 360).toBeCloseTo(step, 9);
    const second = await api.loop(1, 'look');
    expect((second.turn - a.turn + 360) % 360).toBeCloseTo(step, 9);
    // Every frame is drawn at the scene's time 0 from one still camera.
    expect(drawn.every((d) => d.time === 0)).toBe(true);
    expect(drawn.every((d) => JSON.stringify(d.position) === JSON.stringify(first.position))).toBe(true);
  });

  it('leaves the view as it was and refuses a frame that is no whole number', async () => {
    const { api, scene } = open();
    api.setView({ ...scene.view, turn: 40 });
    const view = scene.view;
    await api.loop(17, 'look');
    expect(scene.view).toEqual(view);
    expect(scene.fixedCamera).toBeNull();
    await expect(api.loop(0.5, 'look')).rejects.toThrow('not a whole number');
  });
});

describe('the look switch through the frame interface', () => {
  it('says the ornaments are on while the real ornaments are drawn, and off again after', () => {
    const { api } = open();
    // Off: Node has no address, so nothing is asked for.
    expect(realOrnamentsOn()).toBe(false);
    expect((api.info().lookSwitch as Record<string, unknown>).ornaments).toBe(false);
    try {
      setOrnamentLook(true);
      expect(api.info().lookSwitch).toEqual({ fraser: false, room: false, ornaments: true, lights: false, trim: false, shade: null });
      // Every part a comma list names is said to be on, which is what the determinism check asks of the page.
      setLook('fraser', true);
      setRoomLook(true);
      const said = api.info().lookSwitch as unknown as Record<string, unknown>;
      expect('fraser,room,ornaments'.split(',').every((part) => said[part] === true)).toBe(true);
    } finally {
      setOrnamentLook(null);
      setLook('fraser', false);
      setRoomLook(null);
    }
    expect(api.info().lookSwitch).toEqual({ fraser: false, room: false, ornaments: false, lights: false, trim: false, shade: null });
  });

  it('says which real parts are on, and keeps a place for the shade digest', () => {
    const { api } = open();
    expect(api.info().lookSwitch).toEqual({ fraser: false, room: false, ornaments: false, lights: false, trim: false, shade: null });
    setLook('fraser', true);
    try {
      expect(api.info().lookSwitch).toEqual({ fraser: true, room: false, ornaments: false, lights: false, trim: false, shade: null });
    } finally {
      setLook('fraser', false);
    }
    expect(api.info().lookSwitch).toEqual({ fraser: false, room: false, ornaments: false, lights: false, trim: false, shade: null });
  });

  it('says the lights and the trimmings beside the tree, the room and the ornaments, so that a measure can name every real unit (row 143)', () => {
    const { api } = open();
    // Off: Node has no address, so nothing is asked for.
    expect(realTrimOn()).toBe(false);
    expect(api.info().lookSwitch).toEqual({ fraser: false, room: false, ornaments: false, lights: false, trim: false, shade: null });
    try {
      // Each by itself: the word of one does not follow another's.
      setLook('lights', true);
      expect(api.info().lookSwitch).toEqual({ fraser: false, room: false, ornaments: false, lights: true, trim: false, shade: null });
      setLook('lights', false);
      setTrimLook(true);
      expect(api.info().lookSwitch).toEqual({ fraser: false, room: false, ornaments: false, lights: false, trim: true, shade: null });
      // Every real unit on, as the measure asks it: each of the five names is said to be on.
      setLook('fraser', true);
      setLook('lights', true);
      setRoomLook(true);
      setOrnamentLook(true);
      const said = api.info().lookSwitch as unknown as Record<string, unknown>;
      expect('fraser,room,ornaments,lights,trim'.split(',').map((part) => said[part])).toEqual([true, true, true, true, true]);
    } finally {
      setLook('fraser', false);
      setLook('lights', false);
      setRoomLook(null);
      setOrnamentLook(null);
      setTrimLook(null);
    }
    expect(api.info().lookSwitch).toEqual({ fraser: false, room: false, ornaments: false, lights: false, trim: false, shade: null });
  });

  it('says the room is on while the real room is drawn: off, the room alone, the tree and the room', () => {
    const { api } = open();
    // Off: Node has no address, so nothing is asked for.
    expect(realRoomOn()).toBe(false);
    expect(api.info().lookSwitch).toEqual({ fraser: false, room: false, ornaments: false, lights: false, trim: false, shade: null });
    try {
      // The room alone.
      setRoomLook(true);
      expect(realRoomOn()).toBe(true);
      expect(api.info().lookSwitch).toEqual({ fraser: false, room: true, ornaments: false, lights: false, trim: false, shade: null });
      // The tree and the room, as ?look=fraser,room asks.
      setLook('fraser', true);
      expect(api.info().lookSwitch).toEqual({ fraser: true, room: true, ornaments: false, lights: false, trim: false, shade: null });
      // Every part a comma list names is said to be on, which is what the determinism check asks of the page.
      const said = api.info().lookSwitch as unknown as Record<string, unknown>;
      expect('fraser,room'.split(',').every((part) => said[part] === true)).toBe(true);
      // The tree alone again: the room's word follows the room, not the tree.
      setRoomLook(false);
      expect(api.info().lookSwitch).toEqual({ fraser: true, room: false, ornaments: false, lights: false, trim: false, shade: null });
    } finally {
      setLook('fraser', false);
      setRoomLook(null);
    }
    expect(api.info().lookSwitch).toEqual({ fraser: false, room: false, ornaments: false, lights: false, trim: false, shade: null });
    // The address decides where nothing is set by hand: the room's own reading of ?look=.
    expect([roomFromAddress('?look=room'), roomFromAddress('?look=fraser,room'), roomFromAddress('?look=all'), roomFromAddress('?look=fraser'), roomFromAddress('')]).toEqual([true, true, true, false, false]);
  });
});

describe('the real ornaments through the frame interface', () => {
  it('hands on what the real balls drew while they hang, and null while the stand-ins do', () => {
    // Off: Node has no address, so nothing is asked for and the stand-ins hang.
    expect(realOrnamentsOn()).toBe(false);
    expect(open().api.info().ornaments).toBeNull();
    setOrnamentLook(true);
    try {
      const { api, scene } = open();
      const said = api.info().ornaments as { levels: number[]; taken: number[]; perBall: number[] } | null;
      // The first view hangs glass balls in the Mirror finish, so real ones are built, and the scene's own count is handed on as it is.
      expect(first.ornaments.some((o) => o.finish === 'Mirror')).toBe(true);
      expect(said).not.toBeNull();
      expect(said).toBe(scene.ornaments);
      // Nothing is drawn here (the renderer only notes its frames): no ball at any level yet, no picture of the room taken.
      expect(said!.levels).toEqual([0, 0, 0]);
      expect(said!.taken).toEqual([0, 0]);
      // A ball is lighter at each level further off.
      expect(said!.perBall[0]).toBeGreaterThan(said!.perBall[1]);
      expect(said!.perBall[1]).toBeGreaterThan(said!.perBall[2]);
    } finally {
      setOrnamentLook(null);
    }
    expect(open().api.info().ornaments).toBeNull();
    // The address decides where nothing is set by hand: the ornaments' own reading of ?look=.
    expect(['?look=ornaments', '?look=fraser,room,ornaments', '?look=all', '?look=fraser,room', ''].map(ornamentsFromAddress)).toEqual([true, true, true, false, false]);
  });

  it('tells the scene that a still and a film frame are drawn whole, and that a live frame is not', async () => {
    const { api, scene, renderer } = open();
    // What happens, in order: the scene is told (on, off) and the renderer draws.
    const events: string[] = [];
    const tell = scene.setWhole!.bind(scene);
    scene.setWhole = (on: boolean) => { events.push(on ? 'on' : 'off'); tell(on); };
    const draw = renderer.render.bind(renderer);
    let fail = false;
    renderer.render = (src: FrameSource, req: FrameRequest) => {
      events.push('draw');
      if (fail) throw new Error('the drawing failed');
      return draw(src, req);
    };
    // A still: told before its one draw and told off after it.
    await api.still({ tier: 'preview' });
    expect(events).toEqual(['on', 'draw', 'off']);
    // A film frame the same.
    events.length = 0;
    await api.frame(0, 'preview');
    expect(events).toEqual(['on', 'draw', 'off']);
    // A live frame is one draw and the scene is told nothing: a part that spreads its work does one frame's share.
    events.length = 0;
    const live = await api.live({ time: 1 });
    expect(events).toEqual(['draw']);
    expect(live.samples).toBe(1);
    // A drawing that fails still leaves the scene told off.
    events.length = 0;
    fail = true;
    await expect(api.still({ tier: 'preview' })).rejects.toThrow('the drawing failed');
    expect(events).toEqual(['on', 'draw', 'off']);
  });

  it('draws a film frame with the larger of its tier\'s samples and the film\'s least for that frame', async () => {
    // The rule by itself: a row lifts a tier under it, never lowers one over it, and a tier of one sample keeps one.
    const tiers = config.tiers;
    for (const row of LEAST_SAMPLES) {
      const shot = tl.shots.find((sh) => sh.code === row.shot)!;
      // Each row lies whole in its own shot, and asks more than the preview and no more than the final tier.
      expect(row.from, row.shot).toBeGreaterThanOrEqual(shot.startFrame);
      expect(row.to, row.shot).toBeLessThan(shot.endFrame);
      expect(row.from, row.shot).toBeLessThanOrEqual(row.to);
      expect(row.samples, row.shot).toBeGreaterThan(tiers.preview.samples);
      expect(row.samples, row.shot).toBeLessThanOrEqual(tiers.final.samples);
      for (const f of [row.from, row.to]) {
        expect(filmSamples(tiers.look.samples, f), `frame ${f}`).toBe(1);
        expect(filmSamples(tiers.preview.samples, f), `frame ${f}`).toBe(row.samples);
        expect(filmSamples(tiers.final.samples, f), `frame ${f}`).toBe(tiers.final.samples);
      }
      for (const f of [row.from - 1, row.to + 1]) expect(filmSamples(tiers.preview.samples, f), `frame ${f}`).toBe(tiers.preview.samples);
    }
    // The final tier is over every row: no frame of the film is drawn with any other count at it.
    for (let f = 0; f < config.film.frames; f += 1) expect(filmSamples(tiers.final.samples, f), `frame ${f}`).toBe(tiers.final.samples);
    // The one row today: S10 from its first frame, while the room behind the ball stands out of focus under the open
    // lens, and on while its focus goes from the glass to the room in it (decision (647)).
    expect(LEAST_SAMPLES).toEqual([{ shot: 'S10', from: 840, to: 930, samples: 16 }]);

    // And the frame interface draws by it: frame 920 at each tier, and the frames beside the row at the preview's own.
    const { api, drawn } = open();
    const asked = async (frame: number, tier: 'look' | 'preview' | 'final'): Promise<number> => {
      const out = await api.frame(frame, tier);
      expect(out.samples).toBe(drawn[drawn.length - 1]!.samples);
      return out.samples;
    };
    expect(await asked(920, 'look')).toBe(1);
    expect(await asked(920, 'preview')).toBe(16);
    // At the final tier the close of S10's push takes every lens point of its bounded blur (LENS_TAPS, src/film/lens.ts:
    // decision (787), point 4); a wide frame keeps the tier's own.
    expect(await asked(920, 'final')).toBe(256);
    expect(await asked(150, 'final')).toBe(32);
    expect(await asked(839, 'preview')).toBe(4);
    expect(await asked(931, 'preview')).toBe(4);
    // A proof may ask for more than the frame is drawn with, never for less; and a count that is no count is refused.
    const proof = async (frame: number, samples: number): Promise<number> => (await api.frame(frame, 'preview', samples)).samples;
    expect(await proof(585, 16)).toBe(16);
    expect(await proof(585, 2)).toBe(4);
    expect(await proof(920, 8)).toBe(16);
    expect(await proof(920, 32)).toBe(32);
    for (const bad of [0, 2.5, -4, Number.NaN]) await expect(api.frame(585, 'preview', bad)).rejects.toThrow('whole number from 1 up');
    // A still keeps its tier's own count whatever frame it names.
    await api.still({ tier: 'preview', frameIndex: 920 });
    expect(drawn[drawn.length - 1]!.samples).toBe(4);
  });
});

describe('the door for one ornament through the frame interface (row 99)', () => {
  const page = (scene: Parameters<typeof installApi>[0]['scene']): CtbApi => {
    const ctx = { drawingBufferWidth: 1, drawingBufferHeight: 1, RGBA: 0, UNSIGNED_BYTE: 0, readPixels: () => undefined, getParameter: () => 0, getExtension: () => null };
    const renderer = { gl: { getContext: () => ctx, setRenderTarget: () => undefined }, size: { width: 256, height: 256 }, setSize: () => undefined, render: () => ({ width: 256, height: 256, samples: 1 }), finish: () => undefined, graphics: 'none', software: true, smoothOne: false } as unknown as Renderer;
    const canvas = { style: {}, toDataURL: () => 'data:image/png;base64,' } as unknown as HTMLCanvasElement;
    (globalThis as { window?: unknown }).window = { devicePixelRatio: 1 };
    return installApi({ config, canvas, renderer, scene, mode: 'capture', level: 'high' });
  };

  it('hands new words to the door in the page that stands, answers as the door answers, and tells the answer in info()', () => {
    const scene = createOneStudy('?finish=Mirror&colour=Red&size=Small');
    const api = page(scene);
    expect(api.info().door).toEqual({ built: true, drew: { design: null, family: 'glass', finish: 'Mirror', colour: 'Red', hex: '#B3121E', size: 'Small', ground: ornamentSettings.door.ground } });
    // The words as the search of an address, and as a record of them: one answer.
    const asSearch = api.door('?finish=Mirror&colour=Ice%20Blue&size=Large&ground=f4efe6');
    expect(asSearch).toEqual({ built: true, drew: { design: null, family: 'glass', finish: 'Mirror', colour: 'Ice Blue', hex: '#9CC6DA', size: 'Large', ground: 'F4EFE6' } });
    expect(api.info().door).toEqual(asSearch);
    expect(api.door({ finish: 'Mirror', colour: 'Ice Blue', size: 'Large', ground: 'f4efe6' })).toEqual(asSearch);
    // A word left out of a record is a word left out: Medium, on the door's own ground.
    expect(api.door({ finish: 'Mirror', colour: 'Gold' })).toMatchObject({ built: true, drew: { size: 'Medium', ground: ornamentSettings.door.ground } });
    // It refuses as the door refuses, each word by its reason, and info() holds the refusal: never the picture before.
    for (const [words, word, why] of [
      [{ design: 'Snow Scene', finish: 'Mirror', colour: 'Red' }, 'design', DOOR_WHY.notBuilt],
      [{ design: 'Pineapple', finish: 'Mirror', colour: 'Red' }, 'design', DOOR_WHY.none],
      [{ finish: 'Crackle', colour: 'Red' }, 'finish', DOOR_WHY.notBuilt],
      [{ colour: 'Red' }, 'finish', DOOR_WHY.missing],
      [{ finish: 'Mirror', colour: 7 }, 'colour', DOOR_WHY.missing],
      [{ finish: 'Mirror', colour: 'Teal' }, 'colour', DOOR_WHY.none],
      [{ finish: 'Mirror', colour: 'Red', size: 'Huge' }, 'size', DOOR_WHY.none],
      [{ finish: 'Mirror', colour: 'Red', ground: '#fff' }, 'ground', DOOR_WHY.ground],
      ['', 'finish', DOOR_WHY.missing],
    ] as const) {
      const refused = api.door(words as string | Record<string, unknown>);
      expect(refused, JSON.stringify(words)).toEqual({ built: false, word, why });
      expect(api.info().door).toEqual(refused);
      expect(scene.counts.triangles).toBe(0);
    }
    expect(api.door({ finish: 'Mirror', colour: 'Navy' })).toMatchObject({ built: true });
    // A design that is built is drawn by its name: the ball with ribs.
    expect(api.door({ design: 'Ribbed', finish: 'Mirror', colour: 'Red' })).toMatchObject({ built: true, drew: { design: 'Ribbed', family: 'glass', finish: 'Mirror', colour: 'Red' } });
    expect(scene.counts.triangles).toBeGreaterThan(0);
    scene.dispose();
  });

  it('is no call of a scene that is no door: it throws there, and info() says null', () => {
    const { api } = open();
    expect(api.info().door).toBeNull();
    expect(() => api.door('?finish=Mirror&colour=Red')).toThrow(/not the door/);
  });
});
