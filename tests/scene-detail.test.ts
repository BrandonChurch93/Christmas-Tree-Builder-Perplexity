// The blockout tells its tree the detail the quality level asks for (src/scenes/levels.ts, levelAsk): where it takes
// a level, and where it builds a tree anew. The stand-in tree does nothing with it; a tree with real needles sheds
// close twigs by it. The tree part is watched here, not drawn.
import { describe, expect, it, vi } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { createBlockout } from '../src/scenes/blockout';
import { LEVEL_ORDER, levelAsk } from '../src/scenes/levels';
import { firstView } from '../src/scenes/themes';

const asked = vi.hoisted(() => ({ list: [] as { species: string; detail: number }[] }));

vi.mock('../src/world/tree/build', async (original) => {
  const real = await original<typeof import('../src/world/tree/build')>();
  return {
    ...real,
    buildTree: (...args: Parameters<typeof real.buildTree>) => {
      const built = real.buildTree(...args);
      const own = built.setDetail.bind(built);
      built.setDetail = (detail: number) => {
        asked.list.push({ species: args[0].species, detail });
        own(detail);
      };
      return built;
    },
  };
});

const config = raw as unknown as Config;
const first = firstView(config.catalogue, config.defaults, config.seed);

describe('the blockout and the detail of a quality level', () => {
  it('tells the tree the ask of the level it takes, and of the level that stands when a tree is built anew', () => {
    asked.list.length = 0;
    const scene = createBlockout(config, first);
    // The first tree is told the level the scene starts at.
    expect(asked.list).toEqual([{ species: first.species, detail: levelAsk(config.levels, scene.level).detail }]);
    // Each level taken is passed on as its ask.
    for (const level of LEVEL_ORDER) {
      asked.list.length = 0;
      scene.setLevel(level);
      expect(scene.level).toBe(level);
      expect(asked.list, level).toEqual([{ species: first.species, detail: levelAsk(config.levels, level).detail }]);
    }
    // The asks differ between the heaviest and the lightest level, so the call carries something.
    expect(levelAsk(config.levels, 'high').detail).toBe(1);
    expect(levelAsk(config.levels, 'low').detail).toBeLessThan(1);
    // Another tree, built while the low level stands, is told the low level's ask and not the first one's.
    scene.setLevel('low');
    asked.list.length = 0;
    const other = config.catalogue.species.map((s) => s.id).find((id) => id !== first.species)!;
    scene.setDesign({ ...first, species: other, ornaments: [] });
    expect(asked.list).toEqual([{ species: other, detail: levelAsk(config.levels, 'low').detail }]);
    // A name that is no level changes nothing and tells the tree nothing.
    asked.list.length = 0;
    scene.setLevel('ultra' as never);
    expect(scene.level).toBe('low');
    expect(asked.list).toEqual([]);
    scene.dispose();
  });
});
