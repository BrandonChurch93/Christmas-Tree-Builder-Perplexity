// The blockout tells its tree where the topper's sleeve begins (kit/REQUESTS.md row 117): the foot of the box the
// trimmings' door hands for the moment's topper (topperBoxOf), never under the tree's own seat (topperSeat), and
// nothing for a moment with no topper. The real fir ends its leader there in the drawing; the stand-in tree does
// nothing with it. The tree part is watched here, not drawn.
import { afterEach, describe, expect, it, vi } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import { setLook } from '../src/core/lookSettings';
import type { ShotsFile } from '../src/film/cut';
import { buildTimeline } from '../src/film/timeline';
import { createBlockout, topperFootOf } from '../src/scenes/blockout';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { firstView } from '../src/scenes/themes';
import { topperSeat } from '../src/world/tree/build';
import type { GrownTree } from '../src/world/tree/grow';
import { topperBoxOf } from '../src/world/trim/build';
import { setTrimLook } from '../src/world/trim/trimSettings';

const told = vi.hoisted(() => ({ list: [] as { tree: { species: string; height: number; highest: number }; foot: number | null | undefined }[] }));

vi.mock('../src/world/tree/build', async (original) => {
  const real = await original<typeof import('../src/world/tree/build')>();
  return {
    ...real,
    buildTree: (...args: Parameters<typeof real.buildTree>) => {
      const built = real.buildTree(...args);
      const own = built.setTopperFoot.bind(built);
      built.setTopperFoot = (height?: number | null) => {
        told.list.push({ tree: args[0], foot: height });
        own(height);
      };
      return built;
    },
  };
});

const config = raw as unknown as Config;
const fps = config.film.fps;
const first = firstView(config.catalogue, config.defaults, config.seed);
const feet = (): (number | null | undefined)[] => told.list.map((t) => t.foot);

afterEach(() => {
  setLook('fraser', false);
  setLook('lights', false);
  setTrimLook(null);
});

describe('the blockout and the foot of the topper (row 117)', () => {
  it('tells the tree the foot of the topper\'s box once for each tree and topper', () => {
    told.list.length = 0;
    expect(first.topper).not.toBeNull();
    const scene = createBlockout(config, first);
    // The first tree is told once, where it is built: the foot of the box of the design's topper.
    expect(told.list.length).toBe(1);
    const tree = told.list[0]!.tree as GrownTree;
    const foot = topperBoxOf(tree, first.topper!, first.topperSize).bottom;
    expect(feet()).toEqual([foot]);
    // No look word: no tree has a seat of its own, so the foot is the stand-in box's as it is.
    expect(topperSeat(tree)).toBeNull();
    expect(topperFootOf(tree, { topper: first.topper!, topperSize: first.topperSize })).toBe(foot);
    expect(topperFootOf(tree, null)).toBeNull();
    // Moments drawn with nothing changed tell nothing again.
    scene.setTime(1);
    scene.setTime(2);
    expect(told.list.length).toBe(1);
    // On the page a design always has a topper (the film alone has moments with none: the third test). Another
    // topper is told by its own box; the first one again by its own.
    const next = config.catalogue.toppers.find((t) => t !== first.topper)!;
    scene.setDesign({ ...first, topper: next });
    expect(feet()).toEqual([foot, topperBoxOf(tree, next, first.topperSize).bottom]);
    scene.setDesign(first);
    expect(feet()).toEqual([foot, topperBoxOf(tree, next, first.topperSize).bottom, foot]);
    // Another size is another box, told once.
    const size = config.catalogue.topperSizes.find((s) => s !== first.topperSize)!;
    scene.setDesign({ ...first, topperSize: size });
    scene.setTime(3);
    expect(told.list.length).toBe(4);
    expect(feet()[3]).toBe(topperBoxOf(tree, first.topper!, size).bottom);
    // A tree built anew is told the foot on it, though the topper is the one that stood.
    const feetFt = config.catalogue.heightsFt.find((h) => h !== first.heightFt)!;
    scene.setDesign({ ...first, topperSize: size, heightFt: feetFt });
    expect(told.list.length).toBe(5);
    const other = told.list[4]!.tree as GrownTree;
    expect(other.height).not.toBe(tree.height);
    expect(feet()[4]).toBe(topperBoxOf(other, first.topper!, size).bottom);
    scene.dispose();
  });

  it('never hands the real fir less than its seat, with the real star and with the stand-in\'s topper', () => {
    setLook('fraser', true);
    for (const trim of [true, false]) {
      setTrimLook(trim);
      told.list.length = 0;
      const scene = createBlockout(config, { ...first, species: 'fraser' });
      expect(told.list.length).toBe(1);
      const tree = told.list[0]!.tree as GrownTree;
      const seat = topperSeat(tree)!;
      expect(seat).not.toBeNull();
      const box = topperBoxOf(tree, first.topper!, first.topperSize).bottom;
      expect(feet()[0], `trim ${trim}`).toBe(Math.max(box, seat));
      expect(feet()[0]!, `trim ${trim}`).toBeGreaterThanOrEqual(seat);
      // Under the tree's height: the leader is cut, and the cut is inside the sleeve.
      if (trim) expect(feet()[0]!).toBeLessThan(tree.height);
      // A box that began under the seat would be handed the seat: here on a tree made with its top whorl at its
      // tip, whose seat is over its height. The stand-in's topper begins under such a seat. The real star begins
      // under it as well for as long as it keeps a seat of its own, and at it once it takes the tree's seat for
      // its foot (row 118): the height handed is the seat either way.
      const made = { ...tree, highest: tree.height };
      const madeBox = topperBoxOf(made, first.topper!, first.topperSize).bottom;
      expect(topperSeat(made)!).toBeGreaterThan(tree.height);
      if (trim) expect(madeBox, 'the real star').toBeLessThanOrEqual(topperSeat(made)!);
      else expect(madeBox, 'the stand-in\'s topper').toBeLessThan(topperSeat(made)!);
      expect(topperFootOf(made, { topper: first.topper!, topperSize: first.topperSize })).toBe(topperSeat(made));
      scene.dispose();
    }
  });

  it('keeps the leader whole in the film until the shot the star comes down in, and short from that shot\'s first frame', () => {
    told.list.length = 0;
    const tl = buildTimeline(shots as unknown as ShotsFile, config);
    const film = createBlockout(config, first);
    film.film = createFilmDriver(config, tl);
    const s09 = tl.shots.find((s) => s.code === 'S09')!;
    film.setTime(0);
    film.setTime((s09.startFrame - 1) / fps);
    expect(feet().at(-1)).toBeNull();
    const before = told.list.length;
    film.setTime(s09.startFrame / fps);
    expect(told.list.length).toBe(before + 1);
    const at = told.list.at(-1)!;
    expect(typeof at.foot).toBe('number');
    expect(at.foot).toBe(topperFootOf(at.tree as GrownTree, { topper: film.filmFrame!.design.topper!, topperSize: film.filmFrame!.design.topperSize }));
    // The star is still over its seat in that frame: the leader is short before the star is on it.
    expect(film.filmFrame!.look.topperAbove).toBeGreaterThan(0);
    // Through the shot nothing more is told: the star comes down on a leader that is already short.
    for (let f = s09.startFrame + 1; f < s09.endFrame; f += 1) film.setTime(f / fps);
    expect(told.list.length).toBe(before + 1);
    film.dispose();
  });
});
