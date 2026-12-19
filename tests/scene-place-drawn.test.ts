// Row 169 (kit/REQUESTS.md): the second question beside `placeOf`. `placeOf` answers the NUMBER's place of an
// ornament (its stand-in's); a real ball is drawn higher, close under its twig, by a lift of its own. `placeDrawn`
// answers where the ornament is DRAWN: the middle the film's lens aims at (drawnCentre) and the drawn half width.
// Wherever nothing is drawn real it is `placeOf`'s answer, bit for bit; and `placeOf` itself is what it was.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import * as exact from '../src/core/exact';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { familyOf } from '../src/app/design';
import { TILT_MAX, TILT_MIN } from '../src/app/view';
import { placeInFilmFrame } from '../src/film/cameras';
import { createBlockout, viewCamera } from '../src/scenes/blockout';
import { frameTree } from '../src/scenes/framing';
import { placeDrawn, placeOf, type Placed, type PointedOrnament, type Sight } from '../src/scenes/pointing';
import { firstView } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { drawnCentre, isReal } from '../src/world/ornaments/build';
import { ornamentSettings, setOrnamentLook } from '../src/world/ornaments/ornamentSettings';
import { ornamentCentre, ornamentWidth } from '../src/world/ornaments/standin';

const config = raw as unknown as Config;
const cat = config.catalogue;
const design = firstView(cat, config.defaults, config.seed);
const tree = treeOf(design.species, design.heightFt, config.seed);
const win = { width: 1440, height: 900 };
/** The design's ornaments as the scene hands them to pointing: with the design and the finish (blockout's sightNow). */
const hung: PointedOrnament[] = design.ornaments.map((o) => ({ at: o.at, family: familyOf(o.design, cat), size: o.size, design: o.design, finish: o.finish }));
/** The same as rows 167 and 168 knew them: no design, no finish. */
const bareHung: PointedOrnament[] = hung.map((o) => ({ at: o.at, family: o.family, size: o.size }));
const taken = new Set(hung.map((o) => o.at));
const all = Array.from({ length: tree.hangCount }, (_, i) => i);
const free = all.filter((at) => !taken.has(at));
const SIZES = ['Small', 'Medium', 'Large'];

const level = frameTree(win.width, win.height, tree.height).camera;
const LENSES: [string, Sight['camera']][] = [
  ['level', level],
  ['tilted up, far', viewCamera(tree.height, { tilt: TILT_MAX, closer: 0 }, win)],
  ['tilted up, near', viewCamera(tree.height, { tilt: TILT_MAX, closer: 1 }, win)],
  ['tilted down, one notch in', viewCamera(tree.height, { tilt: TILT_MIN, closer: 0.25 }, win)],
];
const TURNS = [0, 0.7, -1.3];
const sightsOf = (ornaments: readonly PointedOrnament[]): [string, Sight][] =>
  LENSES.flatMap(([name, camera]) => TURNS.map((turn): [string, Sight] => [`${name}, turn ${turn}`, { tree, ornaments, turn, camera, window: win }]));
const sights = sightsOf(hung);

const same = (a: Placed | null, b: Placed | null): boolean =>
  a === null || b === null ? a === b : Object.is(a.x, b.x) && Object.is(a.y, b.y) && Object.is(a.r, b.r);

/** Every answer of `placeOf` in a list of sights with no third argument, as the bytes of its numbers (tests/scene-place-as.test.ts). */
function print(list: readonly Sight[]): string {
  const h = createHash('sha256');
  for (const s of list) {
    for (const at of all) {
      const p = placeOf(s, at);
      h.update(p ? new Uint8Array(new Float64Array([at, p.x, p.y, p.r]).buffer) : new Uint8Array([255]));
    }
  }
  return h.digest('hex');
}

/** A middle in the tree's own space as the lens of a sight sees it, with a radius in metres: the test's own sum. */
function through(s: Sight, c: readonly [number, number, number], radius: number): Placed | null {
  const co = exact.cos(s.turn), si = exact.sin(s.turn);
  const p = placeInFilmFrame(s.camera, s.window.width / s.window.height, [c[0] * co + c[2] * si, c[1], c[2] * co - c[0] * si]);
  if (!p || p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1) return null;
  return { x: p.x * s.window.width, y: p.y * s.window.height, r: (radius / (2 * p.away * p.half)) * s.window.height };
}

/** A real ball of each built glass kind and a real drop, as a ball that would hang. */
const REAL_BALL = { family: 'glass', design: 'Mercury', finish: 'Mirror' } as const;
const REAL_DROP = { family: 'shaped', design: 'Teardrop', finish: 'Mirror' } as const;
/** Kinds that are not built: drawn as their stand-ins whatever the look word. */
const STAND_INS = [
  { family: 'shaped', design: 'Teardrop', finish: 'Crackle' },
  { family: 'figures', design: 'no such design', finish: 'Mirror' },
] as const;
const realHung = hung.filter((o) => isReal(o));

afterAll(() => setOrnamentLook(null));

describe('row 169: where an ornament is drawn, beside the number', () => {
  it('the kinds the test stands on are what it takes them for', () => {
    expect(isReal(REAL_BALL)).toBe(true);
    expect(isReal(REAL_DROP)).toBe(true);
    for (const kind of STAND_INS) expect(isReal(kind), kind.family).toBe(false);
    expect(ornamentSettings.drop.designs).toContain('Teardrop');
    expect(realHung.length).toBeGreaterThan(0);
    expect(free.length).toBeGreaterThan(100);
  });

  it('placeOf is what it was, bit for bit, whether or not the ornaments carry a design and a finish, look word on or off', () => {
    // The sums of tests/scene-place-as.test.ts, taken from origin/main at 50500e29 before row 167 touched the file.
    for (const on of [false, true]) {
      setOrnamentLook(on);
      expect(print(sights.map(([, s]) => s)), `look ${on}`).toBe('e48a4b69b330b0487f11817c84de3937bd859fa11db621e03893b900b426a17c');
      expect(print(sightsOf(bareHung).map(([, s]) => s)), `look ${on}, bare`).toBe('e48a4b69b330b0487f11817c84de3937bd859fa11db621e03893b900b426a17c');
    }
  });

  it('with the look word off answers as placeOf, bit for bit: every point of twelve sights, and every free point with a ball that would hang', () => {
    setOrnamentLook(false);
    let asked = 0;
    for (const [name, s] of sights) {
      for (const at of all) {
        if (!same(placeDrawn(s, at), placeOf(s, at))) throw new Error(`${name}, point ${at}`);
        asked += 1;
      }
      for (const at of free.filter((_, i) => i % 7 === 0)) {
        for (const size of SIZES) {
          for (const kind of [REAL_BALL, REAL_DROP]) {
            if (!same(placeDrawn(s, at, { ...kind, size }), placeOf(s, at, { family: kind.family, size }))) throw new Error(`${name}, free point ${at}, ${kind.design} ${size}`);
            asked += 1;
          }
        }
      }
    }
    expect(asked).toBeGreaterThan(12 * tree.hangCount);
  });

  it('with the look word on a hung real ornament stands at its drawn middle (drawnCentre), as wide as it is drawn', () => {
    setOrnamentLook(true);
    let placed = 0, lifted = 0;
    for (const [name, s] of sights) {
      for (const o of realHung) {
        const number = placeOf(s, o.at);
        const drawn = placeDrawn(s, o.at);
        const c = drawnCentre(tree, o);
        const half = (ornamentWidth(o.size) * (ornamentSettings.drop.designs.includes(o.design ?? '') ? ornamentSettings.drop.wide : 1)) / 2;
        // The near side is the hang point's own, so both are null there; inside it each is null only outside the window.
        const near = placeOf({ ...s, ornaments: [] }, o.at) !== null || number !== null || drawn !== null;
        if (!near) { expect(drawn, `${name}, point ${o.at}`).toBeNull(); continue; }
        if (!same(drawn, through(s, c, half))) throw new Error(`${name}, point ${o.at}: not the drawn middle through the lens`);
        if (!drawn || !number) continue;
        placed += 1;
        // The lift is straight up and never down (hookRise).
        const up = c[1] - ornamentCentre(tree, o)[1];
        expect(up, `point ${o.at}`).toBeGreaterThanOrEqual(0);
        if (up > 1e-6) lifted += 1;
      }
    }
    expect(placed).toBeGreaterThan(realHung.length);
    expect(lifted).toBeGreaterThan(0);
  });

  it('at a level lens a lifted real ball stands higher in the window than its number and no further aside than a pixel', () => {
    setOrnamentLook(true);
    const s: Sight = { tree, ornaments: hung, turn: 0, camera: level, window: win };
    let seen = 0;
    for (const o of realHung) {
      const number = placeOf(s, o.at), drawn = placeDrawn(s, o.at);
      if (!number || !drawn) continue;
      const up = drawnCentre(tree, o)[1] - ornamentCentre(tree, o)[1];
      if (!(up > 1e-6)) { expect(same(drawn, number) || isDrop(o), `point ${o.at}`).toBe(true); continue; }
      expect(drawn.y, `point ${o.at}`).toBeLessThan(number.y);
      expect(Math.abs(drawn.x - number.x), `point ${o.at}`).toBeLessThan(1);
      seen += 1;
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('an ornament whose kind is not built answers as placeOf with the look word on, and so does one with no design and no finish named', () => {
    setOrnamentLook(true);
    let asked = 0;
    for (const [name, s] of sights) {
      for (const at of free.filter((_, i) => i % 5 === 0)) {
        for (const kind of STAND_INS) {
          for (const size of SIZES) {
            // As a ball that would hang, and once it hangs.
            if (!same(placeDrawn(s, at, { ...kind, size }), placeOf(s, at, { family: kind.family, size }))) throw new Error(`${name}, free point ${at}, ${kind.design} ${size}, would hang`);
            const with1: Sight = { ...s, ornaments: [...hung, { at, ...kind, size }] };
            if (!same(placeDrawn(with1, at), placeOf(with1, at))) throw new Error(`${name}, point ${at}, ${kind.design} ${size}, hung`);
            asked += 1;
          }
        }
      }
    }
    expect(asked).toBeGreaterThan(1000);
    for (const [name, s] of sightsOf(bareHung)) {
      for (const at of all) if (!same(placeDrawn(s, at), placeOf(s, at))) throw new Error(`${name}, point ${at}`);
    }
  });

  it('a free point asked with a real ball answers what it answers once that ball hangs there; with a ball of no design, as placeOf', () => {
    setOrnamentLook(true);
    let asked = 0, moved = 0;
    for (const [name, s] of sights) {
      for (const at of free.filter((_, i) => i % 5 === 0)) {
        if (!same(placeDrawn(s, at), placeOf(s, at))) throw new Error(`${name}, free point ${at}, no ball`);
        for (const size of SIZES) {
          for (const kind of [REAL_BALL, REAL_DROP]) {
            const would = placeDrawn(s, at, { ...kind, size });
            const once = placeOf(s, at) === null ? null : placeDrawn({ ...s, ornaments: [...hung, { at, ...kind, size }] }, at);
            if (!same(would, once)) throw new Error(`${name}, free point ${at}, ${kind.design} ${size}`);
            if (!same(placeDrawn(s, at, { family: kind.family, size }), placeOf(s, at, { family: kind.family, size }))) throw new Error(`${name}, free point ${at}, ${kind.family} ${size}, no design`);
            if (would && !same(would, placeOf(s, at, { family: kind.family, size }))) moved += 1;
            asked += 1;
          }
        }
      }
    }
    expect(asked).toBeGreaterThan(1000);
    expect(moved).toBeGreaterThan(0);
  });

  it('a real drop is answered as wide as it is drawn: 0.9 of its size, where the number takes the whole', () => {
    setOrnamentLook(true);
    const s: Sight = { tree, ornaments: hung, turn: 0, camera: level, window: win };
    let seen = 0;
    for (const at of free) {
      const drop = placeDrawn(s, at, { ...REAL_DROP, size: 'Large' });
      if (!drop) continue;
      const c = drawnCentre(tree, { at, ...REAL_DROP, size: 'Large' });
      expect(same(drop, through(s, c, (ornamentWidth('Large') * ornamentSettings.drop.wide) / 2)), `point ${at}`).toBe(true);
      // The real drop is shorter than its stand-in and hangs by its top: its middle is higher even with no lift.
      expect(c[1], `point ${at}`).toBeGreaterThan(ornamentCentre(tree, { at, family: 'shaped', size: 'Large' })[1]);
      seen += 1;
    }
    expect(seen).toBeGreaterThan(50);
  });

  it('on a taken point the ornament that hangs answers and the ball that would hang is not read', () => {
    setOrnamentLook(true);
    for (const [name, s] of sights) {
      for (const o of hung) {
        if (!same(placeDrawn(s, o.at, { ...REAL_DROP, size: 'Small' }), placeDrawn(s, o.at))) throw new Error(`${name}, point ${o.at}`);
      }
    }
  });

  it('answers null wherever the free point has no place of its own, whatever would hang, and for no such point', () => {
    setOrnamentLook(true);
    let nulls = 0;
    for (const [name, s] of sights) {
      for (const at of free) {
        if (placeOf(s, at) !== null) continue;
        if (placeDrawn(s, at, { ...REAL_BALL, size: 'Large' }) !== null) throw new Error(`${name}, free point ${at}`);
        nulls += 1;
      }
      for (const at of [-1, 0.5, tree.hangCount, Number.NaN]) expect(placeDrawn(s, at, { ...REAL_BALL, size: 'Large' })).toBeNull();
    }
    expect(nulls).toBeGreaterThan(100);
    expect(placeDrawn({ ...sights[0]![1], window: { width: 0, height: 0 } }, free[0]!)).toBeNull();
  });

  it('the kept middles follow the look word: off, on and off again answer each as it should, and asking decides nothing', () => {
    const s: Sight = { tree, ornaments: hung, turn: 0, camera: level, window: win };
    const before = JSON.stringify(s.ornaments);
    const o = realHung.find((r) => placeOf(s, r.at) !== null && drawnCentreLift(r) > 1e-6)!;
    expect(o).toBeDefined();
    setOrnamentLook(true);
    const on = placeDrawn(s, o.at);
    expect(same(on, placeDrawn(s, o.at))).toBe(true);
    setOrnamentLook(false);
    expect(same(placeDrawn(s, o.at), placeOf(s, o.at))).toBe(true);
    setOrnamentLook(true);
    expect(same(placeDrawn(s, o.at), on)).toBe(true);
    expect(same(on, placeOf(s, o.at))).toBe(false);
    expect(JSON.stringify(s.ornaments)).toBe(before);
  });

  // The lead's (1590), 2c: what one ask costs on this machine. Told, not judged: a machine's speed is no rule.
  it('the cost of an ask is told: the first for a place (a walk over the drawn stems) and every one after it', () => {
    setOrnamentLook(true);
    const s: Sight = { tree, ornaments: hung, turn: 0, camera: level, window: win };
    const places = free.filter((at) => placeOf(s, at) !== null);
    // Small first, so every walk here is a first one for its place and size; Medium after it for the kept ones.
    const t0 = performance.now();
    for (const at of places) placeDrawn(s, at, { ...REAL_BALL, size: 'Small' });
    const t1 = performance.now();
    for (let n = 0; n < 20; n += 1) for (const at of places) placeDrawn(s, at, { ...REAL_BALL, size: 'Small' });
    const t2 = performance.now();
    for (let n = 0; n < 20; n += 1) for (const at of places) placeOf(s, at, { family: 'glass', size: 'Small' });
    const t3 = performance.now();
    const first = (t1 - t0) / places.length, kept = (t2 - t1) / (20 * places.length), number = (t3 - t2) / (20 * places.length);
    // A tree nothing has been asked of yet: its first ask finds the twigs it is drawn with as well, once for the tree.
    const fresh = treeOf(design.species, design.heightFt, config.seed + 1);
    const bare: Sight = { ...s, tree: fresh, ornaments: [] };
    const at0 = Array.from({ length: fresh.hangCount }, (_, i) => i).find((at) => placeOf(bare, at) !== null)!;
    const t4 = performance.now();
    placeDrawn(bare, at0, { ...REAL_BALL, size: 'Small' });
    const t5 = performance.now();
    // And with the fir drawn real, as the page opens: the twigs it is drawn with are its sprays' own.
    let real = '';
    setLook('fraser', true);
    try {
      const fir = treeOf(design.species, design.heightFt, config.seed + 2);
      const firSight: Sight = { ...s, tree: fir, ornaments: [] };
      const seenFir = Array.from({ length: fir.hangCount }, (_, i) => i).filter((at) => placeOf(firSight, at) !== null);
      const f0 = performance.now();
      placeDrawn(firSight, seenFir[0]!, { ...REAL_BALL, size: 'Small' });
      const f1 = performance.now();
      for (const at of seenFir) placeDrawn(firSight, at, { ...REAL_BALL, size: 'Medium' });
      const f2 = performance.now();
      for (let n = 0; n < 20; n += 1) for (const at of seenFir) placeDrawn(firSight, at, { ...REAL_BALL, size: 'Medium' });
      const f3 = performance.now();
      real = `; FIR DRAWN REAL ${lookSettings.fraser.real}: ${seenFir.length} places seen; first ask of a new tree ${(f1 - f0).toFixed(2)} ms; first ask for a place ${((f2 - f1) / seenFir.length).toFixed(4)} ms; kept ask ${((f3 - f2) / (20 * seenFir.length)).toFixed(5)} ms`;
    } finally {
      setLook('fraser', false);
    }
    console.info(
      `ROW 169 COST: ${tree.hangCount} hang points, ${hung.length} hung, ${realHung.length} of them real; ${places.length} free places seen; fir drawn real ${lookSettings.fraser.real}; ` +
        `first ask for a place ${first.toFixed(4)} ms; kept ask ${kept.toFixed(5)} ms; placeOf ${number.toFixed(5)} ms; first ask of a new tree ${(t5 - t4).toFixed(2)} ms${real}`,
    );
    expect(Number.isFinite(first) && Number.isFinite(kept)).toBe(true);
  });
});

const VIEWS = [
  { tilt: 0, closer: 0, turn: 0 },
  { tilt: TILT_MAX, closer: 1, turn: 0 },
  { tilt: TILT_MAX, closer: 0.25, turn: 40 },
  { tilt: TILT_MIN, closer: 0.5, turn: -75 },
];

describe('row 169: the scene hands the drawn place on, beside its number', () => {
  it('with the look word off answers as its place, every point of four views, and null with no window', () => {
    setOrnamentLook(false);
    const scene = createBlockout(config, design);
    expect(scene.placeDrawn!(0)).toBeNull();
    scene.setWindow(win);
    for (const v of VIEWS) {
      scene.setView({ ...scene.view, ...v });
      for (const at of all) if (!same(scene.placeDrawn!(at), scene.place!(at))) throw new Error(`view ${JSON.stringify(v)}, point ${at}`);
    }
  });

  it('with the look word on answers the hung balls where they are drawn and a free point as the scene in which that ball hangs', () => {
    setOrnamentLook(true);
    const scene = createBlockout(config, design);
    scene.setWindow(win);
    const picked = Array.from({ length: 12 }, (_, k) => free[Math.floor((k * free.length) / 12)]!);
    const balls = picked.map((at, k) => ({ ...design.ornaments[k % design.ornaments.length]!, at, size: SIZES[k % 3]! }));
    const dressed = createBlockout(config, { ...design, ornaments: [...design.ornaments, ...balls] });
    dressed.setWindow(win);
    let lifted = 0, placed = 0;
    for (const v of VIEWS) {
      scene.setView({ ...scene.view, ...v });
      dressed.setView({ ...dressed.view, ...v });
      for (const o of design.ornaments) {
        const number = scene.place!(o.at), drawn = scene.placeDrawn!(o.at);
        if (number && drawn && drawn.y < number.y - 0.5) lifted += 1;
        // The number is the stand-in's still: the scene's place does not move by this row.
        expect(same(scene.placeDrawn!(o.at, { family: 'shaped', size: 'Large', design: 'Teardrop', finish: 'Mirror' }), drawn), `point ${o.at}`).toBe(true);
      }
      for (const b of balls) {
        const would = { family: familyOf(b.design, cat), size: b.size, design: b.design, finish: b.finish };
        const as = scene.placeDrawn!(b.at, would);
        if (scene.place!(b.at) === null) { expect(as).toBeNull(); continue; }
        if (!same(as, dressed.placeDrawn!(b.at))) throw new Error(`view ${JSON.stringify(v)}, free point ${b.at}`);
        if (as) placed += 1;
      }
    }
    expect(lifted).toBeGreaterThan(0);
    expect(placed).toBeGreaterThan(12);
  });

  it('is handed on by the page\'s host of src/main.ts alone; the film\'s interface and the page\'s tools keep the number ((1590), 2e)', () => {
    const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
    const rows = read('../src/main.ts').split('\n').filter((r) => r.includes('placeDrawn') && !r.trim().startsWith('//'));
    expect(rows.map((r) => r.trim())).toEqual([
      '...{ placeDrawn: (at: number, would?: { family: string; size: string; design?: string | null; finish?: string }) => scene.placeDrawn?.(at, would) ?? null },',
    ]);
    // The rows of `place` stand as row 168 left them (tests/scene-place-pass.test.ts holds their words).
    expect(read('../src/main.ts').split('\n').filter((r) => /^\s*place:/.test(r)).length).toBe(2);
    expect(read('../src/ui/film.ts')).not.toContain('placeDrawn');
    expect(read('../src/capture/api.ts')).not.toContain('placeDrawn');
  });
});

function isDrop(o: PointedOrnament): boolean {
  return ornamentSettings.drop.designs.includes(o.design ?? '');
}

/** How far over its number an ornament is drawn, in metres, with the look word on. */
function drawnCentreLift(o: PointedOrnament): number {
  setOrnamentLook(true);
  return drawnCentre(tree, o)[1] - ornamentCentre(tree, o)[1];
}
