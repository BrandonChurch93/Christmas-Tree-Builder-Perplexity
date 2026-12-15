// What the blockout hands a room each frame and how it finds a room's pieces (kit/REQUESTS.md rows 30 and 31), and
// the detail it last told its tree (row 34). The room part is wrapped here: once as it is today, without the calls,
// and once with them, so both sides of the room builder's push are watched. Nothing is drawn.
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import type { ShotsFile } from '../src/film/cut';
import { buildTimeline } from '../src/film/timeline';
import { TREE_GLOW_WHOLE, createBlockout, firstViewBulbs, treeGlow } from '../src/scenes/blockout';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { wallChecks } from '../src/scenes/framingChecks';
import { LEVEL_ORDER, levelAsk } from '../src/scenes/levels';
import { firstView } from '../src/scenes/themes';

const seen = vi.hoisted(() => ({
  withCalls: false,
  time: [] as number[],
  glow: [] as { strength: number; colour: [number, number, number] }[],
  lamps: [] as number[],
  pieces: [] as string[],
  byName: 0,
}));

vi.mock('../src/world/rooms/standin', async (original) => {
  const real = await original<typeof import('../src/world/rooms/standin')>();
  return {
    ...real,
    buildStandInRoom: (...args: Parameters<typeof real.buildStandInRoom>) => {
      const room = real.buildStandInRoom(...args);
      // The search by name the scene makes of a room without the call is counted.
      const find = room.group.getObjectByName.bind(room.group);
      room.group.getObjectByName = (name: string) => {
        seen.byName++;
        return find(name);
      };
      // The room without the calls is made here, whatever the room part has by now (row 36 gives the stand-in its own).
      const calls = room as unknown as Partial<Record<'setTime' | 'setTreeGlow' | 'setLamps' | 'piece' | 'ready', unknown>>;
      for (const call of ['setTime', 'setTreeGlow', 'setLamps', 'piece', 'ready'] as const) delete calls[call];
      if (!seen.withCalls) return room;
      return Object.assign(room, {
        setTime: (seconds: number) => void seen.time.push(seconds),
        setTreeGlow: (strength: number, colour: THREE.Color) => void seen.glow.push({ strength, colour: [colour.r, colour.g, colour.b] }),
        setLamps: (share: number) => void seen.lamps.push(share),
        piece: (name: string) => {
          seen.pieces.push(name);
          return room.group.children.filter((c) => c.name === `${name} (stand-in)`);
        },
      });
    },
  };
});

const config = raw as unknown as Config;
const tl = buildTimeline(shots as unknown as ShotsFile, config);
const first = firstView(config.catalogue, config.defaults, config.seed);
const reset = (withCalls: boolean): void => {
  seen.withCalls = withCalls;
  seen.time.length = seen.glow.length = seen.lamps.length = seen.pieces.length = 0;
  seen.byName = 0;
};
/** Which of the room's pieces are drawn, by name, at a frame of the film. */
const drawnAt = (frame: number): string => {
  const scene = createBlockout(config, first);
  scene.film = createFilmDriver(config, tl);
  scene.setTime(frame / config.film.fps);
  const out: string[] = [];
  scene.scene.traverse((o) => { if (o.name.endsWith('(stand-in)') && o.name.includes('wall')) out.push(`${o.name}:${o.visible}`); });
  scene.dispose();
  return out.join('|');
};

describe('the tree glow handed to a room', () => {
  const warm = new THREE.Color(1, 0.5, 0.25);
  const cold = new THREE.Color(0, 0.5, 1);
  // Row 154 (the lead's decision (326) of Dec 14): the glow follows the strand's amount. It is whole at the first
  // view's count, which is read from the first view's design and held nowhere as a number.
  const full = firstViewBulbs(config);
  it('is 1 for the first view\'s whole strand at its steady glow, the share drawn while it climbs, and 0 with no bulb', () => {
    const into = new THREE.Color(0, 0, 0);
    expect(TREE_GLOW_WHOLE).toBe(1);
    expect(full).toBe(first.lights);
    expect(full).toBeGreaterThan(0);
    expect(treeGlow([{ count: full, shown: full, mean: warm }], 0, into, full)).toBe(1);
    expect([into.r, into.g, into.b]).toEqual([1, 0.5, 0.25]);
    expect(treeGlow([{ count: full, shown: full / 4, mean: warm }], 0, into, full)).toBeCloseTo(0.25, 12);
    // A film shot that lifts the bulbs lifts the glow with them.
    expect(treeGlow([{ count: full, shown: full, mean: warm }], 0.5, into, full)).toBeCloseTo(1.5, 12);
    // No strand, or no bulb drawn: 0, and the colour is left as it was.
    into.setRGB(0.1, 0.2, 0.3);
    expect(treeGlow([], 0, into, full)).toBe(0);
    expect(treeGlow([{ count: full, shown: 0, mean: warm }], 0, into, full)).toBe(0);
    expect([into.r, into.g, into.b]).toEqual([0.1, 0.2, 0.3]);
  });
  it('follows the strand\'s amount: the plain share of the first view\'s count, with no cap over 1', () => {
    const into = new THREE.Color(0, 0, 0);
    // Light adds: a whole strand of half the bulbs gives half the glow, of a twelfth a twelfth, and a strand of
    // more bulbs than the first view's gives more than 1.
    for (const count of [full / 12, full / 2, full, (full * 4) / 3]) expect(treeGlow([{ count, shown: count, mean: warm }], 0, into, full)).toBeCloseTo(count / full, 12);
    expect(treeGlow([{ count: full * 2, shown: full * 2, mean: warm }], 0, into, full)).toBe(2);
    // Every amount the app offers, whole and at rest: its own share, and fewer bulbs never give more.
    const amounts = config.catalogue.themes.map((t) => t.lights).filter((n) => n > 0).sort((a, b) => a - b);
    expect(amounts.length).toBeGreaterThan(1);
    let last = 0;
    for (const n of amounts) {
      const glow = treeGlow([{ count: n, shown: n, mean: warm }], 0, into, full);
      expect(glow).toBeCloseTo(n / full, 12);
      expect(glow).toBeGreaterThanOrEqual(last);
      last = glow;
    }
    // While a strand climbs it is the bulbs drawn over the first view's count, never more than the strand has.
    expect(treeGlow([{ count: full / 2, shown: full / 4, mean: warm }], 0, into, full)).toBeCloseTo(0.25, 12);
    expect(treeGlow([{ count: full / 2, shown: full, mean: warm }], 0, into, full)).toBeCloseTo(0.5, 12);
    // Where the first view has no strand no count is given, and a strand's own count is the whole.
    expect(treeGlow([{ count: 400, shown: 400, mean: warm }], 0, into)).toBe(1);
    expect(treeGlow([{ count: 400, shown: 100, mean: warm }], 0, into, 0)).toBeCloseTo(0.25, 12);
  });
  it('takes two strands that pass each other as one strand, its colour the mean by bulbs drawn', () => {
    const into = new THREE.Color(0, 0, 0);
    // Together they count no more bulbs than the larger strand has.
    expect(treeGlow([{ count: full, shown: full, mean: warm }, { count: full / 2, shown: full / 2, mean: cold }], 0, into, full)).toBe(1);
    expect(treeGlow([{ count: full, shown: (full * 3) / 4, mean: warm }, { count: full, shown: full / 4, mean: cold }], 0, into, full)).toBe(1);
    expect(into.r).toBeCloseTo(0.75, 12);
    expect(into.g).toBeCloseTo(0.5, 12);
    expect(into.b).toBeCloseTo(0.4375, 12);
  });
});

describe('the blockout and a room', () => {
  it('calls a room that has the calls each frame: the clock, the glow of the strand and the lamps as a share', () => {
    reset(true);
    const scene = createBlockout(config, first);
    scene.setTime(2.5);
    expect(seen.time.at(-1)).toBe(2.5);
    expect(seen.lamps.at(-1)).toBeCloseTo(first.lamps / 100, 12);
    const lit = seen.glow.at(-1)!;
    expect(lit.strength).toBe(first.lights > 0 ? 1 : 0);
    // The lights out switch fades the lamps to nothing; the strand glows on.
    scene.setView({ ...scene.view, lightsOut: true });
    scene.setTime(3);
    expect(seen.lamps.at(-1)).toBe(0);
    expect(seen.glow.at(-1)!.strength).toBe(lit.strength);
    // A tree with no strand: no glow.
    scene.setDesign({ ...first, lights: 0 });
    scene.setTime(4);
    expect(seen.glow.at(-1)!.strength).toBe(0);
    expect(seen.time.at(-1)).toBe(4);
    // Row 154: a strand of half the first view's bulbs, at rest, glows half as much on the room, and one of a
    // fourth more a fourth more. (A third more it was while the first view held 600; of the 800 of row 161 a third
    // more is no whole count of bulbs, and the strand holds whole bulbs.)
    for (const [lights, at] of [[first.lights / 2, 30], [(first.lights * 5) / 4, 60]] as const) {
      expect(Number.isInteger(lights)).toBe(true);
      scene.setDesign({ ...first, lights });
      for (let t = at - 20; t <= at; t += 0.5) scene.setTime(t);
      expect(seen.glow.at(-1)!.strength).toBeCloseTo(lights / first.lights, 12);
    }
    scene.dispose();
  });

  it('finds the pieces to leave out by the call of a room that has it, and by name in a room that has not: the same pieces go', () => {
    const s03 = wallChecks(config, tl).find((l) => l.shot === 'S03')!;
    // The wall the orbit passes behind last: the right one in a room seen square on, the left one in a room turned
    // about the trunk (row 37). Either way a wall is left out in that frame, and that is what is watched here.
    const behind = s03.behind[s03.behind.length - 1]!;
    const frame = behind.frames[0]![0];
    reset(false);
    const before = drawnAt(frame);
    expect(seen.byName).toBeGreaterThan(0);
    expect(seen.pieces).toEqual([]);
    expect(['left', 'right']).toContain(behind.side);
    expect(before).toContain(`${behind.side} wall (stand-in):false`);
    reset(true);
    const after = drawnAt(frame);
    expect(seen.pieces).toContain(`${behind.side} wall`);
    expect(seen.byName).toBe(0);
    expect(after).toBe(before);
    reset(false);
  });

  it('draws a room without the calls as before: nothing is called and nothing is missed', () => {
    reset(false);
    const scene = createBlockout(config, first);
    scene.setTime(1);
    expect([seen.time, seen.glow, seen.lamps, seen.pieces]).toEqual([[], [], [], []]);
    scene.dispose();
  });

  it('reports the detail the tree was last told, at each level', () => {
    reset(false);
    const scene = createBlockout(config, first);
    expect(scene.treeDetail).toBe(levelAsk(config.levels, scene.level).detail);
    for (const level of LEVEL_ORDER) {
      scene.setLevel(level);
      expect(scene.treeDetail, level).toBe(levelAsk(config.levels, level).detail);
    }
    scene.setLevel('ultra' as never);
    expect(scene.treeDetail).toBe(levelAsk(config.levels, scene.level).detail);
    scene.dispose();
  });
});
