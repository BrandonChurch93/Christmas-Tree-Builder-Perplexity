// What the blockout tells the built tree and the room by row 121 (kit/REQUESTS.md). In a drawn moment the scene
// calls the tree's setRoomLight beside its setLevel, with the visitor's lamps and the room's first switch as shares
// (the two numbers the trimmings are handed); and it tells the room the detail number the tree is told by setDetail,
// at the same moments (a tree built anew, a change of level) and once to a room built anew. Each call is made by
// name where the part carries it and left out where it does not. The doors are wrapped here: once as they are and
// once with the names, so both sides are watched. Nothing is drawn.
import { describe, expect, it, vi } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { createBlockout } from '../src/scenes/blockout';
import { levelAsk } from '../src/scenes/levels';
import { firstView } from '../src/scenes/themes';

type Call = [part: string, name: string, value: unknown];
const seen = vi.hoisted(() => ({ withCalls: false, calls: [] as [string, string, unknown][] }));

vi.mock('../src/world/tree/build', async (original) => {
  const real = await original<typeof import('../src/world/tree/build')>();
  return {
    ...real,
    buildTree: (...args: Parameters<typeof real.buildTree>) => {
      const tree = real.buildTree(...args);
      const level = tree.setLevel.bind(tree);
      const detail = tree.setDetail.bind(tree);
      const watched = Object.assign(tree, {
        setLevel: (to: number) => {
          seen.calls.push(['tree', 'setLevel', to]);
          level(to);
        },
        setDetail: (to: number) => {
          seen.calls.push(['tree', 'setDetail', to]);
          detail(to);
        },
      });
      // The tree of this branch may or may not carry the name already: without the names it is taken off, so the
      // side "does not carry it" is watched on either.
      if (!seen.withCalls) return Object.assign(watched, { setRoomLight: undefined });
      return Object.assign(watched, { setRoomLight: (light: { lamps: number; fire: number }) => void seen.calls.push(['tree', 'setRoomLight', light]) });
    },
  };
});

vi.mock('../src/world/rooms/standin', async (original) => {
  const real = await original<typeof import('../src/world/rooms/standin')>();
  return {
    ...real,
    buildStandInRoom: (...args: Parameters<typeof real.buildStandInRoom>) => {
      const room = real.buildStandInRoom(...args);
      if (!seen.withCalls) return Object.assign(room, { setDetail: undefined });
      return Object.assign(room, { setDetail: (to: number) => void seen.calls.push(['room', 'setDetail', to]) });
    },
  };
});

const config = raw as unknown as Config;
const first = firstView(config.catalogue, config.defaults, config.seed);
const reset = (withCalls: boolean): void => {
  seen.withCalls = withCalls;
  seen.calls.length = 0;
};
const namesOf = (part: string, from = 0): string[] => (seen.calls.slice(from) as Call[]).filter((c) => c[0] === part).map((c) => c[1]);
const valuesOf = (part: string, name: string, from = 0): unknown[] => (seen.calls.slice(from) as Call[]).filter((c) => c[0] === part && c[1] === name).map((c) => c[2]);
const last = (part: string, name: string): unknown => valuesOf(part, name).at(-1);

describe('the scene\'s calls to the tree and the room (row 121)', () => {
  it('passes with a tree and a room that do not carry the names: the tree is told its detail and its level and nothing else, the room is not told the detail', () => {
    reset(false);
    const scene = createBlockout(config, first);
    scene.setTime(1);
    scene.setLevel('low');
    scene.setTime(1.1);
    scene.setDesign({ ...first, room: config.catalogue.rooms.find((r) => r.id !== first.room)!.id });
    scene.setTime(1.2);
    expect(new Set(namesOf('tree'))).toEqual(new Set(['setDetail', 'setLevel']));
    expect(namesOf('room')).toEqual([]);
    scene.dispose();
  });

  it('calls the tree\'s setRoomLight beside its setLevel in every drawn moment, with the lamps and the first switch as shares, the two numbers a trimming is handed', () => {
    reset(true);
    const scene = createBlockout(config, first);
    let from = seen.calls.length;
    scene.setTime(1);
    // One drawn moment: the room's light and then the level, once each.
    expect(namesOf('tree', from)).toEqual(['setRoomLight', 'setLevel']);
    expect(last('tree', 'setRoomLight')).toEqual({ lamps: Math.min(1, Math.max(0, first.lamps / 100)), fire: first.switches[0] ? 1 : 0 });
    // Lights out: the lamps' share is 0 from the moment the switch is thrown (the view is set, not played); the fire stays.
    scene.setView({ ...scene.view, lightsOut: true });
    scene.setTime(1.1);
    expect(last('tree', 'setRoomLight')).toEqual({ lamps: 0, fire: first.switches[0] ? 1 : 0 });
    // The first switch off: the fire's share is 0.
    scene.setDesign({ ...first, switches: [false, first.switches[1]!] });
    scene.setTime(1.2);
    expect((last('tree', 'setRoomLight') as { fire: number }).fire).toBe(0);
    // A setting of the lamps between: the share, not the 0 to 100.
    scene.setView({ ...scene.view, lightsOut: false });
    scene.setDesign({ ...first, lamps: 40 });
    from = seen.calls.length;
    scene.setTime(1.3);
    expect(valuesOf('tree', 'setRoomLight', from)).toEqual([{ lamps: 0.4, fire: first.switches[0] ? 1 : 0 }]);
    scene.dispose();
  });

  it('tells the room the detail the tree is told, at the same moments: a tree built anew, a change of level, and once to a room built anew', () => {
    reset(true);
    const scene = createBlockout(config, first);
    scene.setTime(1);
    const high = levelAsk(config.levels, scene.level).detail;
    // The first moment builds the tree before the room: the room built after it is told the number that stands, once.
    expect(valuesOf('tree', 'setDetail')).toEqual([high]);
    expect(valuesOf('room', 'setDetail')).toEqual([high]);
    // A drawn moment tells neither again.
    let from = seen.calls.length;
    scene.setTime(1.1);
    expect(namesOf('room', from)).toEqual([]);
    expect(namesOf('tree', from)).not.toContain('setDetail');
    // A change of level: the tree and then the room, the one number.
    for (const level of ['low', 'medium', 'high'] as const) {
      from = seen.calls.length;
      scene.setLevel(level);
      const detail = levelAsk(config.levels, level).detail;
      expect(seen.calls.slice(from).filter((c) => c[1] === 'setDetail')).toEqual([['tree', 'setDetail', detail], ['room', 'setDetail', detail]]);
    }
    scene.setLevel('low');
    const low = levelAsk(config.levels, 'low').detail;
    expect(low).not.toBe(high);
    // A tree built anew: the tree and the room that stands, the number of the level that stands.
    from = seen.calls.length;
    scene.setDesign({ ...first, heightFt: config.catalogue.heightsFt.find((h) => h !== first.heightFt)! });
    scene.setTime(1.2);
    expect(seen.calls.slice(from).filter((c) => c[1] === 'setDetail')).toEqual([['tree', 'setDetail', low], ['room', 'setDetail', low]]);
    // A room built anew: told once, the number the tree was told; the tree is not told again.
    from = seen.calls.length;
    scene.setDesign({ ...first, heightFt: scene.design.heightFt, room: config.catalogue.rooms.find((r) => r.id !== first.room)!.id });
    scene.setTime(1.3);
    expect(seen.calls.slice(from).filter((c) => c[1] === 'setDetail')).toEqual([['room', 'setDetail', low]]);
    scene.dispose();
  });
});
