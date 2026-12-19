// Row 169, the form the lead took in (1604) and (1606): the drawn middle of a real ornament is found by a walk over
// all the tree's drawn twigs, so nothing of it is done when the tree changes, in a drawn picture or in a frame of
// the film. A pointer measures only the ornaments it may lie on or within reach of, and keeps the measure; one not
// measured yet answers at the number. Held by counting the work (how many middles are measured), not by the clock.
import { afterAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { familyOf, type Design, type Ornament } from '../src/app/design';
import { placeInFilmFrame } from '../src/film/cameras';
import { createBlockout, viewCamera } from '../src/scenes/blockout';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { LIFT_M, MEASURED_A_PICTURE, forgetDrawn, middlesMeasured, nearUnmeasured, pickAt, pictureDrawn, placeDrawn, type PointedOrnament, type Sight } from '../src/scenes/pointing';
import { seenRule } from '../src/scenes/seenPlace';
import { firstView } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { drawnCentre, isReal } from '../src/world/ornaments/build';
import { ornamentSettings, setOrnamentLook } from '../src/world/ornaments/ornamentSettings';
import { ornamentCentre } from '../src/world/ornaments/standin';
import { buildTimeline } from '../src/film/timeline';
import type { ShotsFile } from '../src/film/cut';
import shots from '../cut/shots.json';

const config = raw as unknown as Config;
const cat = config.catalogue;
const design = firstView(cat, config.defaults, config.seed);
const win = { width: 1440, height: 900 };
const RULE = seenRule(cat);
const REACH = ((config.screens as unknown as { minTouchPx?: number }).minTouchPx ?? 44) / 2;
const pointed = (o: Ornament): PointedOrnament => ({ at: o.at, family: familyOf(o.design, cat), size: o.size, design: o.design, finish: o.finish });
const ball = (at: number, size = 'Medium'): PointedOrnament => ({ at, family: 'glass', size, design: 'Mercury', finish: 'Mirror' });
/** The work done by a step: how many middles it measured. */
const work = (step: () => void): number => {
  const before = middlesMeasured();
  step();
  return middlesMeasured() - before;
};
const figures: string[] = [];

afterAll(() => {
  setOrnamentLook(null);
  console.log(figures.map((f) => `FIGURE ${f}`).join('\n'));
});

describe('row 169: a pointer measures what it lies on, a change of the tree and a frame of the film measure nothing', () => {
  // A tree of its own, so that nothing is kept for it from another test.
  const tree = treeOf(design.species, design.heightFt, config.seed + 31);
  const base = design.ornaments.filter((o) => o.at < tree.hangCount).map(pointed);
  const taken = new Set(base.map((o) => o.at));
  const free = Array.from({ length: tree.hangCount }, (_, i) => i).filter((at) => !taken.has(at));
  const filled = [...base, ...free.slice(10, 10 + 160 - base.length).map((at) => ball(at))];
  const views = { 'the whole tree': 0, 'the nearest view': 1 } as const;
  const sight = (ornaments: readonly PointedOrnament[], closer = 0, of = tree): Sight => ({ tree: of, ornaments, turn: 0, camera: viewCamera(of.height, { tilt: 0, closer }, win), window: win });
  /** Where the world draws an ornament's middle, put through the lens here: nothing is kept by asking. */
  const drawnAt = (s: Sight, o: PointedOrnament): { x: number; y: number } | null => {
    const c = drawnCentre(s.tree, o);
    const p = placeInFilmFrame(s.camera, win.width / win.height, [c[0], c[1], c[2]]);
    return p && p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1 ? { x: p.x * win.width, y: p.y * win.height } : null;
  };
  const numberAt = (s: Sight, o: PointedOrnament): { x: number; y: number } | null => {
    const c = ornamentCentre(s.tree, o);
    const p = placeInFilmFrame(s.camera, win.width / win.height, [c[0], c[1], c[2]]);
    return p ? { x: p.x * win.width, y: p.y * win.height } : null;
  };
  const pick = (s: Sight, x: number, y: number): number | null => pickAt(s, x, y, REACH, RULE, 1, true);
  /** Every hung ornament measured, as after a pointer has been near each. */
  const measureAll = (s: Sight): void => { for (const o of s.ornaments) placeDrawn(s, o.at); };

  it('160 hang, real, on a tree of its own', () => {
    setOrnamentLook(true);
    expect(filled.length).toBe(160);
    expect(filled.filter((o) => isReal(o)).length).toBeGreaterThan(100);
  });

  it('the line a pointer searches holds every drawn middle: straight above the number, never below, by LIFT_M at most', () => {
    setOrnamentLook(true);
    let most = 0, n = 0;
    for (const b of ornamentSettings.built) {
      for (const size of cat.ornamentSizes) {
        for (let at = 0; at < tree.hangCount; at += 7) {
          const o: PointedOrnament = { at, family: b.family, size, design: b.design ?? undefined, finish: b.finishes[0]! };
          const d = drawnCentre(tree, o), c = ornamentCentre(tree, o);
          expect([d[0], d[2]]).toEqual([c[0], c[2]]);
          expect(d[1] - c[1]).toBeGreaterThanOrEqual(0);
          most = Math.max(most, d[1] - c[1]);
          n += 1;
        }
      }
    }
    forgetDrawn(tree);
    figures.push(`the lift: the largest of ${n} drawn middles stands ${(most * 1000).toFixed(1)} mm above the number; the line searched is ${LIFT_M * 1000} mm`);
    expect(most).toBeLessThan(LIFT_M);
  });

  for (const [name, closer] of Object.entries(views)) {
    it(`pin (a), the first press, ${name}: with no pointer before, a press on the middle of a drawn ball picks what it picks when all are measured, for every ball in sight and for the one with the largest lift`, () => {
      setOrnamentLook(true);
      const s = sight(filled, closer);
      forgetDrawn(tree);
      measureAll(s);
      const shown = filled.filter((o) => isReal(o)).map((o) => ({ o, p: drawnAt(s, o), n: numberAt(s, o) })).filter((e) => e.p && e.n && placeDrawn(s, e.o.at));
      const whole = shown.map((e) => pick(s, e.p!.x, e.p!.y));
      // The press means that ball, for nearly all: a ball behind another is the other's.
      const own = shown.filter((e, i) => whole[i] === e.o.at);
      expect(own.length).toBeGreaterThan(shown.length * 0.5);
      let lift = 0, liftAt = -1, most = 0;
      shown.forEach((e, i) => {
        forgetDrawn(tree);
        pictureDrawn();
        const did = work(() => expect(pick(s, e.p!.x, e.p!.y), `ball ${e.o.at}`).toBe(whole[i]));
        most = Math.max(most, did);
        expect(did).toBeGreaterThan(0);
        const up = e.n!.y - e.p!.y;
        if (whole[i] === e.o.at && up > lift) { lift = up; liftAt = e.o.at; }
      });
      expect(liftAt).toBeGreaterThanOrEqual(0);
      // The ball with the largest lift: the old pick, by the number, does not mean it there; this one does, at the first press.
      const top = shown.find((e) => e.o.at === liftAt)!;
      forgetDrawn(tree);
      pictureDrawn();
      expect(pick(s, top.p!.x, top.p!.y)).toBe(liftAt);
      figures.push(`pin (a), ${name}: ${shown.length} balls in sight, each pressed first on its drawn middle with nothing measured before: ${shown.length} answer as with all measured, ${own.length} of them the ball itself; the largest lift ${lift.toFixed(1)} px (point ${liftAt}), picked at the first press; the most one press measured: ${most}`);
    });

    it(`pin (b), the reach, ${name}: at 160 balls no pointer may lie on more than ${MEASURED_A_PICTURE} balls`, () => {
      setOrnamentLook(true);
      const s = sight(filled, closer);
      const hung = new Map(filled.map((o) => [o.at, o]));
      let on = 0, within = 0, pointers = 0;
      const ask = (x: number, y: number): void => {
        const near = nearUnmeasured(s, hung, x, y, REACH, true);
        on = Math.max(on, near.filter((e) => e.by <= 0).length);
        within = Math.max(within, near.length);
        pointers += 1;
      };
      for (let x = 6; x < win.width; x += 12) for (let y = 6; y < win.height; y += 12) ask(x, y);
      for (const o of filled) {
        const p = isReal(o) ? drawnAt(s, o) : null;
        if (p) ask(p.x, p.y);
      }
      figures.push(`pin (b), ${name}: of ${pointers} pointers the most balls one may lie on: ${on}; the most within its reach of ${REACH} px: ${within}`);
      expect(on).toBeLessThanOrEqual(MEASURED_A_PICTURE);
    });
  }

  it('pin (c), the count is a picture\'s: many pointers before one picture measure no more than 8 balls beside them; after a picture 8 more', () => {
    setOrnamentLook(true);
    const s = sight(filled, 0);
    const hung = new Map(filled.map((o) => [o.at, o]));
    forgetDrawn(tree);
    pictureDrawn();
    // Pointers beside the balls in sight, a little off each: some lie on a ball, most only near some.
    const pointers = filled.map((o) => (isReal(o) ? drawnAt(s, o) : null)).filter((p) => p !== null).map((p, n) => ({ x: p!.x + 14 + (n % 3) * 6, y: p!.y - 10 }));
    // What they ask for, told before anything is measured: the balls any of them may lie on, and all within reach.
    const on = new Set<number>(), wanted = new Set<number>();
    for (const p of pointers) {
      for (const e of nearUnmeasured(s, hung, p.x, p.y, REACH)) {
        wanted.add(e.o.at);
        if (e.by <= 0) on.add(e.o.at);
      }
    }
    expect(wanted.size).toBeGreaterThan(MEASURED_A_PICTURE + on.size);
    const did = work(() => { for (const p of pointers) pick(s, p.x, p.y); });
    expect(did).toBeLessThanOrEqual(MEASURED_A_PICTURE + on.size);
    expect(did).toBeGreaterThanOrEqual(on.size);
    // The same pointers again with no picture between: what they lie on is in hand, and the picture's count is spent.
    expect(work(() => { for (const p of pointers) pick(s, p.x, p.y); })).toBe(0);
    pictureDrawn();
    const more = work(() => { for (const p of pointers) pick(s, p.x, p.y); });
    expect(more).toBeGreaterThan(0);
    expect(more).toBeLessThanOrEqual(MEASURED_A_PICTURE);
    figures.push(`pin (c), the whole tree, 160 balls: ${pointers.length} pointers before one picture asked for ${wanted.size} balls, ${on.size} of them under a pointer and ${wanted.size - on.size} beside; measured ${did}: ${on.size} under, ${did - on.size} beside; again with no picture between 0; after a picture ${more}`);
  });

  it('pin (d): a ball moved is picked where it is drawn now and no more where it hung; another ball put on in its place is measured for itself', () => {
    setOrnamentLook(true);
    const s = sight(base, 1);
    forgetDrawn(tree);
    measureAll(s);
    const shown = base.filter((o) => isReal(o) && drawnAt(s, o));
    const from = shown.find((o) => { const p = drawnAt(s, o)!; return pick(s, p.x, p.y) === o.at; })!;
    const was = drawnAt(s, from)!;
    const rest = base.filter((o) => o !== from);
    // Moved to a free place in sight where a press on its drawn middle means it.
    const to = free.find((at) => {
      const m = { ...from, at };
      const p = drawnAt(s, m);
      const t = sight([...rest, m], 1);
      return !!p && placeDrawn(t, at) !== null && pick(t, p.x, p.y) === at;
    })!;
    const moved = { ...from, at: to };
    const after = sight([...rest, moved], 1);
    forgetDrawn(tree);
    pictureDrawn();
    const now = drawnAt(after, moved)!;
    expect(work(() => expect(pick(after, now.x, now.y)).toBe(to))).toBeGreaterThan(0);
    // Where it hung nothing hangs: a press there does not mean a ball on that place.
    measureAll(after);
    const there = pick(after, was.x, was.y);
    expect(there === null || there !== from.at || !after.ornaments.some((o) => o.at === there)).toBe(true);
    expect(pick(s, was.x, was.y)).toBe(from.at);
    // Another ball in the place the first one left: its own middle, measured anew.
    const other: PointedOrnament = { ...ball(from.at, from.size === 'Large' ? 'Small' : 'Large') };
    const put = sight([...after.ornaments, other], 1);
    const p = drawnAt(put, other)!;
    const got = placeDrawn(put, other.at)!;
    expect([got.x, got.y]).toEqual([p.x, p.y]);
  });

  it('pin (d): a new tree keeps nothing of the old one; the real units switched off, the number answers and nothing is measured; on again, the drawn', () => {
    setOrnamentLook(true);
    const other = treeOf(design.species, design.heightFt, config.seed + 32);
    const hung = base.filter((o) => o.at < other.hangCount);
    const s = sight(hung, 0, other);
    measureAll(sight(base, 0));
    measureAll(s);
    const first = hung.find((o) => { const at = isReal(o) ? drawnAt(s, o) : null; return !!at && pick(s, at.x, at.y) === o.at; })!;
    forgetDrawn(other);
    pictureDrawn();
    const p = drawnAt(s, first)!;
    expect(work(() => pick(s, p.x, p.y))).toBeGreaterThan(0);
    const real = pick(s, p.x, p.y);
    setOrnamentLook(false);
    expect(work(() => expect(pick(s, p.x, p.y)).toBe(pickAt(s, p.x, p.y, REACH, RULE, 1, false)))).toBe(0);
    setOrnamentLook(true);
    expect(work(() => expect(pick(s, p.x, p.y)).toBe(real))).toBe(0);
  });

  it('the drawn place of one ball measures that one, once; a ball that would hang, once', () => {
    setOrnamentLook(true);
    const s = sight(base, 0);
    measureAll(s);
    const one = base.find((o) => isReal(o) && placeDrawn(s, o.at) !== null)!;
    forgetDrawn(tree);
    const p = drawnAt(s, one)!;
    let got: { x: number; y: number } | null = null;
    expect(work(() => { got = placeDrawn(s, one.at); })).toBe(1);
    expect([got!.x, got!.y]).toEqual([p.x, p.y]);
    expect(work(() => { for (let n = 0; n < 50; n += 1) placeDrawn(s, one.at); })).toBe(0);
    const would = { family: 'glass', size: 'Large', design: 'Mercury', finish: 'Mirror' };
    const at = free.find((i) => placeDrawn(s, i) !== null)!;
    expect(work(() => placeDrawn(s, at, would))).toBe(1);
    expect(work(() => { for (let n = 0; n < 50; n += 1) placeDrawn(s, at, would); })).toBe(0);
  });

  it('the scene: a tree dressed, one hang, Fill tree, Start over and a new tree measure none; its pick measures and its time set opens the count again', () => {
    setOrnamentLook(true);
    let scene!: ReturnType<typeof createBlockout>;
    const heightFt = cat.heightsFt.find((h) => h !== design.heightFt)!;
    const own: Design = { ...design, heightFt };
    const ownTree = treeOf(own.species, own.heightFt, config.seed);
    const fits = own.ornaments.filter((o) => o.at < ownTree.hangCount);
    const dressed: Design = { ...own, ornaments: fits };
    expect(fits.filter((o) => isReal(pointed(o))).length).toBeGreaterThan(10);
    expect(work(() => { scene = createBlockout(config, dressed); })).toBe(0);
    scene.setWindow(win);
    const takenOwn = new Set(fits.map((o) => o.at));
    const open = Array.from({ length: ownTree.hangCount }, (_, i) => i).filter((i) => !takenOwn.has(i));
    const like = fits.find((o) => isReal(pointed(o)))!;
    const hang = (ats: readonly number[]): Design => ({ ...dressed, ornaments: [...fits, ...ats.map((at) => ({ ...like, at }))].sort((a, b) => a.at - b.at) });
    expect(work(() => scene.setDesign(hang(open.slice(0, 1))))).toBe(0);
    const full = hang(open.slice(0, 160 - fits.length));
    expect(full.ornaments.length).toBe(160);
    expect(work(() => scene.setDesign(full))).toBe(0);
    expect(work(() => scene.setDesign({ ...dressed, ornaments: [] }))).toBe(0);
    expect(work(() => scene.setDesign({ ...design, ornaments: design.ornaments }))).toBe(0);
    expect(work(() => scene.setDesign(full))).toBe(0);
    // Pointers across the picture: they measure, and no more than a picture's count beside what they lie on.
    const across = (): void => { for (let n = 0; n < 40; n += 1) scene.pick!(500 + (n % 8) * 60, 150 + n * 15); };
    scene.setTime(0);
    const first = work(across);
    expect(first).toBeGreaterThan(0);
    expect(work(across)).toBe(0);
    scene.setTime(1 / 60);
    expect(work(across)).toBeLessThanOrEqual(MEASURED_A_PICTURE);
    figures.push(`the scene: dressed, one hang, Fill tree to 160, Start over, a new tree, Fill again: 0 measured each; 40 pointers of its pick then measured ${first}`);
  });

  it('a frame of the film measures none', () => {
    setOrnamentLook(true);
    const scene = createBlockout(config, design);
    scene.setWindow({ width: 1920, height: 1080 });
    scene.film = createFilmDriver(config, buildTimeline(shots as unknown as ShotsFile, config));
    expect(work(() => {
      for (const frame of [990, 1100, 1830, 1896, 1925, 1943]) {
        scene.setTime(frame / config.film.fps);
        for (let n = 0; n < 20; n += 1) scene.pick!(200 + n * 70, 150 + n * 37);
      }
    })).toBe(0);
    expect(scene.filmFrame).not.toBeNull();
  });
});
