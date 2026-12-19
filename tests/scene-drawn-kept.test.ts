// Row 169, the cheaper form (the lead's (1598), 2): the drawn middles of the ornaments that hang are found when the
// tree is dressed and kept, so that a change pays for what changed and no pointer pays for the tree. Held by
// counting the work (how many middles are measured, a walk over the tree's drawn stems each), not by the clock.
import { afterAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { familyOf, type Design, type Ornament } from '../src/app/design';
import { placeInFilmFrame } from '../src/film/cameras';
import { createBlockout } from '../src/scenes/blockout';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { frameTree } from '../src/scenes/framing';
import { keepDrawn, middlesMeasured, pickAt, placeDrawn, placeOf, type PointedOrnament, type Sight } from '../src/scenes/pointing';
import { seenRule } from '../src/scenes/seenPlace';
import { firstView } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { drawnCentre, isReal } from '../src/world/ornaments/build';
import { setOrnamentLook } from '../src/world/ornaments/ornamentSettings';
import { buildTimeline } from '../src/film/timeline';
import type { ShotsFile } from '../src/film/cut';
import shots from '../cut/shots.json';

const config = raw as unknown as Config;
const cat = config.catalogue;
const design = firstView(cat, config.defaults, config.seed);
const win = { width: 1440, height: 900 };
const RULE = seenRule(cat);
const pointed = (o: Ornament): PointedOrnament => ({ at: o.at, family: familyOf(o.design, cat), size: o.size, design: o.design, finish: o.finish });
const ball = (at: number, size = 'Medium'): PointedOrnament => ({ at, family: 'glass', size, design: 'Mercury', finish: 'Mirror' });
/** The work done by a step: how many middles it measured. */
const work = (step: () => void): number => {
  const before = middlesMeasured();
  step();
  return middlesMeasured() - before;
};
/** Twenty pointers across the window, each a pick by the drawn balls and a drawn place of every hung ornament. */
function point(s: Sight): void {
  for (let n = 0; n < 20; n += 1) pickAt(s, 40 + n * 70, 100 + n * 37, 22, RULE, 1, true);
  for (const o of s.ornaments) placeDrawn(s, o.at);
}

afterAll(() => setOrnamentLook(null));

describe('row 169, the cheaper form: a change pays for what changed and no pointer pays for the tree', () => {
  // A tree of its own, so that nothing is kept for it from another test.
  const tree = treeOf(design.species, design.heightFt, config.seed + 31);
  const camera = frameTree(win.width, win.height, tree.height).camera;
  const base = design.ornaments.filter((o) => o.at < tree.hangCount).map(pointed);
  const taken = new Set(base.map((o) => o.at));
  const free = Array.from({ length: tree.hangCount }, (_, i) => i).filter((at) => !taken.has(at));
  const sight = (ornaments: readonly PointedOrnament[]): Sight => ({ tree, ornaments, turn: 0, camera, window: win });

  it('the tree dressed: every real ball is measured once, and then no pointer measures any', () => {
    setOrnamentLook(true);
    const real = base.filter((o) => isReal(o)).length;
    expect(real).toBeGreaterThan(10);
    expect(keepDrawn(tree, base)).toBe(real);
    expect(keepDrawn(tree, base)).toBe(0);
    expect(work(() => point(sight(base)))).toBe(0);
  });

  it('after one hang one ball is measured, not all; after one move one; after one remove none; and the pointer none each time', () => {
    setOrnamentLook(true);
    const hang = [...base, ball(free[0]!)];
    expect(keepDrawn(tree, hang)).toBe(1);
    expect(work(() => point(sight(hang)))).toBe(0);
    const move = [...base, ball(free[1]!)];
    expect(keepDrawn(tree, move)).toBe(1);
    expect(work(() => point(sight(move)))).toBe(0);
    // Moved back: the place it left was let go to the asked ones, not lost.
    expect(keepDrawn(tree, hang)).toBe(0);
    expect(keepDrawn(tree, base)).toBe(0);
    expect(work(() => point(sight(base)))).toBe(0);
    // Another size at the same place is another ball: its cap and its half height are its own.
    expect(keepDrawn(tree, [...base, ball(free[0]!, 'Large')])).toBe(1);
    expect(keepDrawn(tree, base)).toBe(0);
  });

  it('Fill tree measures the balls it adds, at the change; Start over none; the tree dressed again none; and the pointer none', () => {
    setOrnamentLook(true);
    const added = free.slice(10, 10 + 160 - base.length).map((at) => ball(at));
    const filled = [...base, ...added];
    expect(filled.length).toBe(160);
    expect(keepDrawn(tree, filled)).toBe(added.length);
    expect(work(() => point(sight(filled)))).toBe(0);
    expect(keepDrawn(tree, [])).toBe(0);
    expect(work(() => point(sight([])))).toBe(0);
    expect(keepDrawn(tree, filled)).toBe(0);
    expect(work(() => point(sight(filled)))).toBe(0);
  });

  it('a ball that would hang is measured once by the question, and not again when it is hung', () => {
    setOrnamentLook(true);
    keepDrawn(tree, base);
    const s = sight(base);
    const at = free.find((f) => f > 200 && placeOf(s, f) !== null)!;
    const would = { family: 'shaped', size: 'Large', design: 'Teardrop', finish: 'Mirror' };
    expect(work(() => placeDrawn(s, at, would))).toBe(1);
    expect(work(() => { for (let n = 0; n < 50; n += 1) placeDrawn(s, at, would); })).toBe(0);
    expect(keepDrawn(tree, [...base, { at, ...would }])).toBe(0);
    keepDrawn(tree, base);
  });

  it('the kept middle is the drawn middle itself, and nothing is measured or kept where nothing is drawn real', () => {
    setOrnamentLook(true);
    keepDrawn(tree, base);
    const s = sight(base);
    let seen = 0;
    for (const o of base) {
      const p = placeDrawn(s, o.at);
      if (!p) continue;
      // The world's own word for the place, asked anew and put through the lens here.
      const c = drawnCentre(tree, o);
      const at3 = placeInFilmFrame(camera, win.width / win.height, [c[0], c[1], c[2]])!;
      expect([p.x, p.y], `point ${o.at}`).toEqual([at3.x * win.width, at3.y * win.height]);
      seen += 1;
    }
    expect(seen).toBeGreaterThan(10);
    setOrnamentLook(false);
    expect(keepDrawn(tree, base)).toBe(0);
    expect(work(() => point(sight(base)))).toBe(0);
    const standIns = base.map((o) => ({ at: o.at, family: o.family, size: o.size }));
    setOrnamentLook(true);
    expect(keepDrawn(tree, standIns)).toBe(0);
    expect(work(() => point(sight(standIns)))).toBe(0);
  });

  it('the scene does it where it dresses the tree: all at the first dressing, one after one hang, none by its pick and its drawn place', () => {
    setOrnamentLook(true);
    const real = design.ornaments.filter((o) => isReal(pointed(o))).length;
    let scene!: ReturnType<typeof createBlockout>;
    // A tree no other test has dressed: another height of the catalogue's.
    const heightFt = cat.heightsFt.find((h) => h !== design.heightFt)!;
    const own: Design = { ...design, heightFt };
    const ownTree = treeOf(own.species, own.heightFt, config.seed);
    const fits = own.ornaments.filter((o) => o.at < ownTree.hangCount);
    const dressed: Design = { ...own, ornaments: fits };
    expect(work(() => { scene = createBlockout(config, dressed); })).toBe(fits.filter((o) => isReal(pointed(o))).length);
    expect(real).toBeGreaterThan(0);
    scene.setWindow(win);
    const ask = (): void => {
      for (let n = 0; n < 20; n += 1) scene.pick!(40 + n * 70, 100 + n * 37);
      for (const o of scene.design.ornaments) scene.placeDrawn!(o.at);
    };
    expect(work(ask)).toBe(0);
    const takenOwn = new Set(fits.map((o) => o.at));
    const at = Array.from({ length: ownTree.hangCount }, (_, i) => i).find((i) => !takenOwn.has(i))!;
    const one: Ornament = { ...fits.find((o) => isReal(pointed(o)))!, at };
    expect(work(() => scene.setDesign({ ...dressed, ornaments: [...fits, one].sort((a, b) => a.at - b.at) }))).toBe(1);
    expect(work(ask)).toBe(0);
    expect(work(() => scene.setDesign(dressed))).toBe(0);
    expect(work(ask)).toBe(0);
  });

  it('a frame of the film measures none: the film asks for no drawn place', () => {
    setOrnamentLook(true);
    const scene = createBlockout(config, { ...design, ornaments: [] });
    scene.setWindow({ width: 1920, height: 1080 });
    scene.film = createFilmDriver(config, buildTimeline(shots as unknown as ShotsFile, config));
    expect(work(() => { for (const frame of [990, 1100, 1830, 1896, 1925, 1943]) scene.setTime(frame / config.film.fps); })).toBe(0);
    expect(scene.filmFrame).not.toBeNull();
  });
});
