// Row 71 of kit/REQUESTS.md: the scene tells the app when a load starts, how far it is and when it ends, by a call
// the app hands it. Today the one load is the wait for a room's light (row 39). The room part is wrapped here with a
// ready() that resolves when the test says so; the blockout is the real one. Nothing is drawn.
import { readdirSync, readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { createBlockout } from '../src/scenes/blockout';
import type { SceneLoad } from '../src/scenes/scene';
import { firstView } from '../src/scenes/themes';

/** One room built with the call: its plan's id, and the two ends of the promise its ready() gave. */
interface Late { id: string; arrive: () => void; fail: (why: Error) => void }
const seen = vi.hoisted(() => ({ withCall: false, late: [] as Late[], asBuilt: false, builtWithReady: [] as boolean[] }));

vi.mock('../src/world/rooms/standin', async (original) => {
  const real = await original<typeof import('../src/world/rooms/standin')>();
  return {
    ...real,
    buildStandInRoom: (...args: Parameters<typeof real.buildStandInRoom>) => {
      const room = real.buildStandInRoom(...args);
      // The stand-in as the room part builds it, untouched: whether it has the call is noted for the test to read.
      if (seen.asBuilt) {
        seen.builtWithReady.push(typeof (room as { ready?: unknown }).ready === 'function');
        return room;
      }
      // The room without the call is made here, whatever the room part has by now.
      delete (room as { ready?: unknown }).ready;
      if (!seen.withCall) return room;
      const late: Late = { id: args[0].id, arrive: () => undefined, fail: () => undefined };
      const light = new Promise<void>((arrive, fail) => {
        late.arrive = arrive;
        late.fail = fail;
      });
      seen.late.push(late);
      return Object.assign(room, { ready: () => light });
    },
  };
});

const config = raw as unknown as Config;
const first = firstView(config.catalogue, config.defaults, config.seed);
/** The room the first view opens in, and two others, by the catalogue's own list. */
const home = first.room;
const [away, third] = config.catalogue.rooms.map((r) => r.id).filter((id) => id !== home) as [string, string];
/** One step: what was due when this was asked has run. */
const step = (): Promise<void> => Promise.resolve();
/** Every step already due is let run. */
const turn = async (): Promise<void> => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};
/** A load as the scene tells it for a room today: no share, since the room's wait says only when it is over. */
const start = (value: string): SceneLoad => ({ part: 'room', value, share: null, done: false });
const end = (value: string): SceneLoad => ({ part: 'room', value, share: null, done: true });

function open(): { scene: ReturnType<typeof createBlockout>; told: SceneLoad[] } {
  const scene = createBlockout(config, first);
  const told: SceneLoad[] = [];
  scene.loads = (load) => told.push(load);
  return { scene, told };
}

beforeEach(() => {
  seen.withCall = seen.asBuilt = false;
  seen.late.length = seen.builtWithReady.length = 0;
});

describe('the rooms the test moves between', () => {
  it('are three of the catalogue', () => {
    expect(new Set([home, away, third]).size).toBe(3);
    for (const id of [home, away, third]) expect(config.catalogue.rooms.some((r) => r.id === id)).toBe(true);
  });
});

describe('a room without ready()', () => {
  it('loads nothing, and the app is told nothing: not when the call is handed in, not when another room is chosen', async () => {
    const { scene, told } = open();
    scene.setDesign({ ...first, room: away });
    scene.setDesign({ ...first, room: home });
    await turn();
    expect(told).toEqual([]);
    scene.dispose();
  });
});

describe('the stand-in room as the room part builds it', () => {
  it('has ready() and is there when it is given back: it loads nothing, and the app is told nothing', async () => {
    seen.asBuilt = true;
    const { scene, told } = open();
    expect(told).toEqual([]);
    await turn();
    scene.setDesign({ ...first, room: away });
    expect(told).toEqual([]);
    await turn();
    scene.setDesign({ ...first, room: home });
    await turn();
    // A call handed in anew is told nothing either: no load is on its way.
    const later: SceneLoad[] = [];
    scene.loads = (load) => later.push(load);
    await turn();
    expect(told).toEqual([]);
    expect(later).toEqual([]);
    // The case is the one meant: each of the three rooms built had the call, and the scene has no wait left.
    expect(seen.builtWithReady).toEqual([true, true, true]);
    expect(scene.ready!()).toBeNull();
    scene.dispose();
  });
});

describe('a room with ready()', () => {
  it('is told once as it starts and once when its light is there, in that order, by the name the design has it under', async () => {
    seen.withCall = true;
    const { scene, told } = open();
    // Nothing in the call itself: a load is what is still on its way one step after it was asked, and is told then.
    expect(told).toEqual([]);
    await step();
    expect(told).toEqual([start(home)]);
    await turn();
    expect(told).toEqual([start(home)]);
    seen.late[0]!.arrive();
    await turn();
    expect(told).toEqual([start(home), end(home)]);
    // Drawing on, a change that builds no room, and time passing tell nothing more.
    scene.setTime(1);
    scene.setDesign({ ...first, ornaments: [] });
    await turn();
    expect(told.length).toBe(2);
    // The next room chosen: a start one step after it is built, and an end when its light is there.
    scene.setDesign({ ...first, room: away });
    expect(told.slice(2)).toEqual([]);
    await step();
    expect(told.slice(2)).toEqual([start(away)]);
    seen.late[1]!.arrive();
    await turn();
    expect(told.slice(2)).toEqual([start(away), end(away)]);
    expect(seen.late.map((l) => l.id)).toEqual([home, away]);
    scene.dispose();
  });

  it('has no wait left when the app hears that the room is there', async () => {
    seen.withCall = true;
    const scene = createBlockout(config, first);
    const waits: (boolean | null)[] = [];
    scene.loads = (load) => waits.push(load.done ? scene.ready!() === null : null);
    expect(scene.ready!()).not.toBeNull();
    seen.late[0]!.arrive();
    await turn();
    // One start (null), then the end, told with the scene's wait already gone.
    expect(waits).toEqual([null, true]);
    scene.dispose();
  });

  it('ends once when the room is left before its light came, and says nothing when that light comes late', async () => {
    seen.withCall = true;
    const { scene, told } = open();
    await step();
    scene.setDesign({ ...first, room: away });
    // The room let go ends in the call itself, before the room taken up starts one step later.
    expect(told).toEqual([start(home), end(home)]);
    await step();
    expect(told).toEqual([start(home), end(home), start(away)]);
    seen.late[0]!.arrive();
    await turn();
    expect(told.length).toBe(3);
    // And a third, with the second still on its way and the first failing late.
    scene.setDesign({ ...first, room: third });
    seen.late[0]!.fail(new Error('too late to matter'));
    seen.late[1]!.fail(new Error('the light sheet did not load'));
    await turn();
    expect(told.slice(3)).toEqual([end(away), start(third)]);
    seen.late[2]!.arrive();
    await turn();
    expect(told.slice(5)).toEqual([end(third)]);
    // Every start has one end after it, and there is nothing else: three rooms, six words.
    expect(told.length).toBe(6);
    for (const id of [home, away, third]) {
      const words = told.filter((l) => l.value === id);
      expect(words).toEqual([start(id), end(id)]);
    }
    scene.dispose();
  });

  it('ends when the light fails, and whoever waits on the scene still hears why', async () => {
    seen.withCall = true;
    const { scene, told } = open();
    const wait = scene.ready!()!;
    seen.late[0]!.fail(new Error('the light sheet did not load'));
    await expect(wait).rejects.toThrow('the light sheet did not load');
    await turn();
    expect(told).toEqual([start(home), end(home)]);
    // Row 39 stands: the failure stays for the next who asks.
    await expect(scene.ready!()).rejects.toThrow('the light sheet did not load');
    expect(told.length).toBe(2);
    scene.dispose();
  });

  it('tells nothing of a room whose light was there before the call was handed in', async () => {
    seen.withCall = true;
    const scene = createBlockout(config, first);
    seen.late[0]!.arrive();
    await turn();
    const told: SceneLoad[] = [];
    scene.loads = (load) => told.push(load);
    await turn();
    expect(told).toEqual([]);
    scene.dispose();
  });

  it('is the same scene with no call handed in, or with it taken away: the wait of row 39 as it was, and nobody told', async () => {
    seen.withCall = true;
    const scene = createBlockout(config, first);
    expect(scene.loads).toBeNull();
    expect(scene.ready!()).not.toBeNull();
    // The load's first step is behind it and nobody was there to tell: the call handed in now is told at once.
    await step();
    const told: SceneLoad[] = [];
    scene.loads = (load) => told.push(load);
    expect(told).toEqual([start(home)]);
    scene.loads = null;
    scene.setDesign({ ...first, room: away });
    expect(scene.ready!()).not.toBeNull();
    seen.late[0]!.arrive();
    seen.late[1]!.arrive();
    await turn();
    expect(scene.ready!()).toBeNull();
    // Only the start told when the call was handed in; nothing after it was taken away.
    expect(told).toEqual([start(home)]);
    scene.dispose();
  });

  it('tells nothing once the scene is gone', async () => {
    seen.withCall = true;
    const { scene, told } = open();
    await step();
    scene.dispose();
    seen.late[0]!.arrive();
    await turn();
    expect(told).toEqual([start(home)]);
    // And a scene gone within the first step of its room's load has told nothing at all.
    const short = open();
    short.scene.dispose();
    seen.late[1]!.arrive();
    await turn();
    expect(short.told).toEqual([]);
  });

  it('tells nothing of a room let go within the step it was asked in', async () => {
    seen.withCall = true;
    const { scene, told } = open();
    scene.setDesign({ ...first, room: away });
    expect(told).toEqual([]);
    await step();
    // The first room was never a load to the app: no start, so no end. The room held is told alone.
    expect(told).toEqual([start(away)]);
    seen.late[0]!.arrive();
    await turn();
    expect(told).toEqual([start(away)]);
    seen.late[1]!.arrive();
    await turn();
    expect(told).toEqual([start(away), end(away)]);
    scene.dispose();
  });
});

describe('the scene and the interface', () => {
  // Every place a file names a module, with the words before it: `import ... from '...'`, `export ... from '...'`,
  // `import '...'` and `import('...')`.
  const NAMED = /\b(import\s+type\b[^;'"]*?\bfrom|import\b[^;'"]*?\bfrom|export\b[^;'"]*?\bfrom|import\s*\(?)\s*['"]([^'"]+)['"]/g;
  const namedIn = (source: string): { how: string; path: string }[] => [...source.matchAll(NAMED)].map((m) => ({ how: m[1]!, path: m[2]! }));
  const isType = (how: string): boolean => /^import\s+type\b/.test(how);
  const ofUi = (path: string): boolean => /(^|\/)ui(\/|$)/.test(path);
  const scenes = new URL('../src/scenes/', import.meta.url);

  it('are joined by the app alone: what the scene\'s two files name of src/ui is a type and no more', () => {
    for (const name of ['blockout.ts', 'scene.ts']) {
      const named = namedIn(readFileSync(new URL(name, scenes), 'utf8'));
      expect(named.length, name).toBeGreaterThan(0);
      // A type is gone from the built program: nothing of the interface runs in these two.
      for (const x of named.filter((n) => ofUi(n.path))) expect(isType(x.how), `${name}: ${x.path}`).toBe(true);
    }
  });

  it('names the interface\'s mount and its loading in no file of src/scenes, by type or by value', () => {
    // The files are the folder's own list, read here.
    const files = readdirSync(scenes, { recursive: true }).map(String).filter((f) => f.endsWith('.ts'));
    expect(files).toContain('blockout.ts');
    expect(files).toContain('scene.ts');
    for (const name of files) {
      const named = namedIn(readFileSync(new URL(name, scenes), 'utf8'));
      expect(named.filter((x) => ofUi(x.path) && /\/(mount|busy)$/.test(x.path)), name).toEqual([]);
    }
  });

  it('would catch an import that runs, by the same reading', () => {
    // The reading on four lines written here: a type passes; a value, a side import and a late import do not.
    const lines = ["import type { A } from '../ui/layout';", "import { b } from '../ui/busy';", "import '../ui/mount';", "const m = await import('../ui/mount');"];
    const read = lines.map((line) => namedIn(line));
    for (const found of read) expect(found.length).toBe(1);
    expect(read.map((found) => found[0]!.path)).toEqual(['../ui/layout', '../ui/busy', '../ui/mount', '../ui/mount']);
    expect(read.map((found) => ofUi(found[0]!.path))).toEqual([true, true, true, true]);
    expect(read.map((found) => isType(found[0]!.how))).toEqual([true, false, false, false]);
  });
});
