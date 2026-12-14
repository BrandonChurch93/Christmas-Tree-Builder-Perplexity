// Decision (252) point 4 a, the scene's side: the scene tells the ornaments by name (`stale`) when the room their
// picture shows has changed: the room, either of its switches, or the lamps. At the low level that word is what
// takes the balls' picture anew (tests/world-balls-once.test.ts), so a steady frame must tell nothing, and a change
// the one level does not carry (the lamps near their top, where the dressed level stands at 1) must be told all
// the same. The ornaments' door is wrapped here to count the words; the blockout is the real one. Nothing is drawn.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { DRESSED_LIFT, createBlockout, roomLevel } from '../src/scenes/blockout';
import { firstView } from '../src/scenes/themes';

const seen = vi.hoisted(() => ({ stale: 0, levels: [] as number[] }));

vi.mock('../src/world/ornaments/build', async (original) => {
  const real = await original<typeof import('../src/world/ornaments/build')>();
  return {
    ...real,
    buildOrnaments: (...args: Parameters<typeof real.buildOrnaments>) => {
      const part = real.buildOrnaments(...args);
      const setLevel = part.setLevel.bind(part);
      return Object.assign(part, {
        stale: () => { seen.stale += 1; },
        setLevel: (level: number) => {
          seen.levels.push(level);
          setLevel(level);
        },
      });
    },
  };
});

const config = raw as unknown as Config;
const first = firstView(config.catalogue, config.defaults, config.seed);

beforeEach(() => {
  seen.stale = 0;
  seen.levels.length = 0;
});

describe('the scene\'s word to the ornaments that the room in their picture has changed', () => {
  it('tells nothing when the scene opens and nothing in a steady frame', () => {
    const scene = createBlockout(config, first);
    for (let f = 1; f <= 120; f += 1) scene.setTime(f / 60);
    expect(seen.stale).toBe(0);
    scene.dispose();
  });

  it('tells a change of the lamps, of each switch, of the room and of the lights going out, once each', () => {
    const scene = createBlockout(config, first);
    let time = 1;
    /** Three frames, and how many words have come since the scene opened. */
    const frames = (): number => {
      for (let f = 0; f < 3; f += 1) scene.setTime((time += 1 / 60));
      return seen.stale;
    };
    expect(frames()).toBe(0);
    let design = { ...first, lamps: first.lamps > 50 ? 30 : 70 };
    scene.setDesign(design);
    expect(frames()).toBe(1);
    design = { ...design, switches: [!design.switches[0], design.switches[1]!] };
    scene.setDesign(design);
    expect(frames()).toBe(2);
    design = { ...design, switches: [design.switches[0]!, !design.switches[1]] };
    scene.setDesign(design);
    expect(frames()).toBe(3);
    design = { ...design, room: config.catalogue.rooms.find((room) => room.id !== design.room)!.id };
    scene.setDesign(design);
    expect(frames()).toBe(4);
    // Lights out, set and not played: the lamps stand at 0 from that frame on.
    scene.setView({ ...scene.view, lightsOut: true });
    expect(frames()).toBe(5);
    // The same design once more is no change.
    scene.setDesign({ ...design });
    expect(frames()).toBe(5);
    scene.dispose();
  });

  it('tells a change of the lamps that the level does not carry: near their top the dressed level stands at 1 for both', () => {
    const scene = createBlockout(config, { ...first, lamps: 97 });
    scene.setTime(1);
    scene.setDesign({ ...first, lamps: 100 });
    scene.setTime(1.1);
    // The level the ornaments were handed did not move, so their own rule (a new level is a new picture) says nothing.
    expect(roomLevel(97) * 0.9 + 0.04 + DRESSED_LIFT).toBeGreaterThan(1);
    expect(seen.levels.length).toBeGreaterThan(1);
    expect(new Set(seen.levels)).toEqual(new Set([1]));
    expect(seen.stale).toBe(1);
    scene.dispose();
  });
});
