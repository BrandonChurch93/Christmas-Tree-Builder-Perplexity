// The outline of the fir ((1710) 3): the scene's answer to whether a point of the window lies over the fir as it is
// drawn now, for the words of a press that met no branch. The box of the whole tree (treeBox) has corners where no
// fir stands; the outline has none. Plain numbers in Node: no picture is drawn or read.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { setLook } from '../src/core/lookSettings';
import type { Design } from '../src/app/design';
import { openingView } from '../src/app/view';
import { placeInFilmFrame } from '../src/film/cameras';
import { createBlockout } from '../src/scenes/blockout';
import { FIR_BANDS, firBands, firOver, firReach, firShapes, hullOf, inShape, overFir, type FirShape } from '../src/scenes/firOutline';
import { firstView } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { screenBoxOf, wholeRings } from '../src/scenes/whole';
import { setOrnamentLook } from '../src/world/ornaments/ornamentSettings';
import { LIMB_FLOATS, TWIG_FLOATS, type GrownTree } from '../src/world/tree/grow';
import { STAND } from '../src/world/trim/standin';

const config = raw as unknown as Config;
const cat = config.catalogue;
const figures: string[] = [];

type Lens = Parameters<typeof placeInFilmFrame>[0];
interface Win {
  width: number;
  height: number;
}

/** The shoots and limbs of the tree as grown and turned, as points in the picture a few millimetres apart: x, y, and metres from the lens. */
function grown(tree: GrownTree, turn: number, camera: Lens, win: Win): number[] {
  const co = Math.cos(turn), si = Math.sin(turn);
  const out: number[] = [];
  const line = (ax: number, ay: number, az: number, bx: number, by: number, bz: number): void => {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) / 0.004));
    for (let i = 0; i <= n; i += 1) {
      const t = i / n;
      const x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t;
      if (y < STAND.height) continue;
      const at = placeInFilmFrame(camera, win.width / win.height, [x * co + z * si, y, z * co - x * si]);
      if (at) out.push(at.x * win.width, at.y * win.height, at.away);
    }
  };
  for (let i = 0; i < tree.limbCount; i += 1) {
    const o = i * LIMB_FLOATS;
    line(tree.limbs[o]!, tree.limbs[o + 1]!, tree.limbs[o + 2]!, tree.limbs[o + 3]!, tree.limbs[o + 4]!, tree.limbs[o + 5]!);
  }
  for (let i = 0; i < tree.twigCount; i += 1) {
    const o = i * TWIG_FLOATS;
    const len = tree.twigs[o + 6]!;
    line(
      tree.twigs[o]!, tree.twigs[o + 1]!, tree.twigs[o + 2]!,
      tree.twigs[o]! + tree.twigs[o + 3]! * len, tree.twigs[o + 1]! + tree.twigs[o + 4]! * len, tree.twigs[o + 2]! + tree.twigs[o + 5]! * len,
    );
  }
  return out;
}

/** Points in cells, to find the nearest one to a place. */
function cells(points: readonly number[], cell = 8): (x: number, y: number) => { d: number; away: number } {
  const grid = new Map<number, number[]>();
  const key = (cx: number, cy: number): number => (cx + 4096) * 16384 + (cy + 4096);
  for (let k = 0; k < points.length; k += 3) {
    const id = key(Math.floor(points[k]! / cell), Math.floor(points[k + 1]! / cell));
    const had = grid.get(id);
    if (had) had.push(points[k]!, points[k + 1]!, points[k + 2]!);
    else grid.set(id, [points[k]!, points[k + 1]!, points[k + 2]!]);
  }
  return (x, y) => {
    const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
    let best = Infinity, away = 0;
    for (let ring = 0; ring < 400; ring += 1) {
      if (best <= (ring - 1) * cell) break;
      for (let dx = -ring; dx <= ring; dx += 1) {
        for (let dy = -ring; dy <= ring; dy += 1) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
          const had = grid.get(key(cx + dx, cy + dy));
          if (!had) continue;
          for (let k = 0; k < had.length; k += 3) {
            const d = Math.hypot(had[k]! - x, had[k + 1]! - y);
            if (d < best) {
              best = d;
              away = had[k + 2]!;
            }
          }
        }
      }
    }
    return { d: best, away };
  };
}

/** The outer edge of the outlines taken together, as points a pixel apart, inside the window. */
function edge(shapes: readonly FirShape[], win: Win): number[] {
  const boxes = shapes.map((s) => {
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    for (let k = 0; k < s.length; k += 2) {
      l = Math.min(l, s[k]!); r = Math.max(r, s[k]!); t = Math.min(t, s[k + 1]!); b = Math.max(b, s[k + 1]!);
    }
    return { l, t, r, b };
  });
  const over = (x: number, y: number): boolean => shapes.some((s, i) => x >= boxes[i]!.l && x <= boxes[i]!.r && y >= boxes[i]!.t && y <= boxes[i]!.b && inShape(s, x, y));
  const out: number[] = [];
  shapes.forEach((s, i) => {
    const n = s.length >> 1;
    const mx = (boxes[i]!.l + boxes[i]!.r) / 2, my = (boxes[i]!.t + boxes[i]!.b) / 2;
    for (let a = 0; a < n; a += 1) {
      const b = (a + 1) % n;
      const ax = s[2 * a]!, ay = s[2 * a + 1]!, bx = s[2 * b]!, by = s[2 * b + 1]!;
      const len = Math.hypot(bx - ax, by - ay);
      if (!(len > 0)) continue;
      // Square to the edge, away from the middle of the outline.
      let nx = (by - ay) / len, ny = -(bx - ax) / len;
      if (nx * ((ax + bx) / 2 - mx) + ny * ((ay + by) / 2 - my) < 0) {
        nx = -nx;
        ny = -ny;
      }
      for (let d = 0; d <= len; d += 1) {
        const x = ax + ((bx - ax) * d) / len, y = ay + ((by - ay) * d) / len;
        if (x < 0 || x > win.width || y < 0 || y > win.height) continue;
        if (!over(x + nx * 0.75, y + ny * 0.75)) out.push(x, y);
      }
    }
  });
  return out;
}

describe('the outline of the fir: a point of the window over the fir, and not merely in the box of the tree', () => {
  beforeAll(() => {
    setOrnamentLook(true);
    setLook('fraser', true);
  });

  afterAll(() => {
    setOrnamentLook(null);
    setLook('fraser', false);
    console.log(figures.map((l) => 'FIR ' + l).join('\n'));
  });

  it('an outline without a dent holds what lies inside it and nothing beside it', () => {
    const square = hullOf([0, 0, 4, 0, 4, 4, 0, 4, 2, 2, 1, 3, 4, 4]);
    expect(square.length).toBe(8);
    expect(inShape(square, 2, 2)).toBe(true);
    expect(inShape(square, 4, 4)).toBe(true);
    expect(inShape(square, 4.01, 2)).toBe(false);
    expect(inShape(square, -0.01, -0.01)).toBe(false);
    expect(inShape(hullOf([0, 0, 1, 1]), 0.5, 0.5)).toBe(false);
    expect(overFir([square], { x: Number.NaN, y: 1 })).toBe(false);
  });

  it('by plain numbers and a camera written here: the crown true, a gap between two boughs true, the air beside the leader false', () => {
    const tree = treeOf('fraser', 7.5, config.seed);
    const camera: Lens = { position: [0, 1.25, 2.6], target: [0, 1.2, 0], fov: 30, shift: [0, 0] };
    const win = { width: 1440, height: 900 };
    const bands = firBands(tree);
    expect(bands.length).toBeGreaterThan(FIR_BANDS * 0.9);
    expect(bands[0]!.low).toBe(STAND.height);
    expect(firBands(tree)).toBe(bands);
    const shapes = firShapes(tree, 0, camera, win);
    const px = (x: number, y: number, z: number): { x: number; y: number } => {
      const at = placeInFilmFrame(camera, win.width / win.height, [x, y, z])!;
      return { x: at.x * win.width, y: at.y * win.height };
    };
    // The middle of the crown, the tip of the leader and the bare trunk under the lowest bough.
    expect(overFir(shapes, px(0, tree.height * 0.55, 0))).toBe(true);
    expect(overFir(shapes, px(0, tree.height - 0.01, 0))).toBe(true);
    expect(overFir(shapes, px(0, (STAND.height + tree.lowest) / 2, 0))).toBe(true);
    // Beside the leader, a hand's breadth out: air.
    const metre = Math.hypot(px(0, 1.2, 0).x - px(0.1, 1.2, 0).x, px(0, 1.2, 0).y - px(0.1, 1.2, 0).y) * 10;
    for (const side of [-1, 1]) {
      expect(overFir(shapes, px(side * 0.2, tree.height - 0.05, 0))).toBe(false);
    }
    // The upper corners of the box of the tree, as the interface asked till now.
    const box = screenBoxOf(wholeRings(tree, null, null, config.seed), camera, win);
    expect(overFir(shapes, { x: box.left + 2, y: box.top + 2 })).toBe(false);
    expect(overFir(shapes, { x: box.right - 2, y: box.top + 2 })).toBe(false);
    // A gap between two boughs: along a line of the picture, the widest stretch with a shoot on its left and one on
    // its right; its middle lies farther from every shoot and limb than the needles reach, and over the fir.
    const drawn = grown(tree, 0, camera, win);
    const near = cells(drawn);
    let gap = { x: 0, y: 0, clear: 0 };
    for (let y = Math.ceil(px(0, tree.height * 0.8, 0).y); y < px(0, tree.lowest + 0.1, 0).y; y += 3) {
      const xs: number[] = [];
      for (let k = 0; k < drawn.length; k += 3) if (Math.abs(drawn[k + 1]! - y) <= 1.5) xs.push(drawn[k]!);
      xs.sort((a, b) => a - b);
      for (let i = 1; i < xs.length; i += 1) {
        const x = (xs[i - 1]! + xs[i]!) / 2;
        if (xs[i]! - xs[i - 1]! < 2 * gap.clear) continue;
        const clear = near(x, y).d;
        if (clear > gap.clear) gap = { x, y, clear };
      }
    }
    expect(firReach(tree)).toBe(0.024);
    expect(gap.clear).toBeGreaterThan(firReach(tree) * metre);
    expect(overFir(shapes, gap)).toBe(true);
    expect(firOver(tree, 0, camera, win, gap)).toBe(true);
    figures.push(`by a camera written in the test (7.5 ft, 1440 by 900, ${metre.toFixed(0)} px a metre at the trunk): the gap between two boughs found at ${gap.x.toFixed(0)}, ${gap.y.toFixed(0)} is ${gap.clear.toFixed(1)} px clear of every shoot and limb (the needles reach ${(firReach(tree) * metre).toFixed(1)} px) and lies over the fir`);
    // No shoot or limb of the tree lies outside the outline, whatever the turn.
    for (const turn of [0, 1.1, 2.9, 4.4]) {
      const turned = firShapes(tree, turn, camera, win);
      const pts = grown(tree, turn, camera, win);
      let outside = 0;
      for (let k = 0; k < pts.length; k += 3) if (!overFir(turned, { x: pts[k]!, y: pts[k + 1]! })) outside += 1;
      expect(outside).toBe(0);
    }
  }, 240_000);

  for (const ft of [6, 7.5]) {
    it(`the scene's firAt, the ${ft} ft fir: the crown true, the upper corners of the box false, null without a window; and how far the outline lies from the tree as grown`, () => {
      const design: Design = { ...firstView(cat, config.defaults, config.seed), heightFt: ft };
      const scene = createBlockout(config, design);
      try {
        const tree = treeOf(design.species, ft, config.seed);
        expect(scene.firAt({ x: 10, y: 10 })).toBeNull();
        expect(scene.firOutline()).toBeNull();
        for (const [width, height, closer, name] of [[1440, 900, 0, 'the first view'], [1440, 900, 1, 'the nearest view'], [390, 844, 0, 'the first view'], [390, 844, 1, 'the nearest view']] as const) {
          // `d`: pixels from the nearest shoot or limb; `past`: pixels past the reach of that shoot's needles as seen there.
          let worst = { d: 0, past: 0, x: 0, y: 0, turn: 0 };
          // The same in the upper third of the fir, where the fault of the box showed.
          let high = 0;
          const all: number[] = [];
          let metre = 0, shoots = 0, outside = 0, asks = 0, spent = 0, differ = 0, zero = 0;
          for (const turn of [0, 72, 144, 216, 288]) {
            scene.setWindow({ width, height });
            scene.setView({ ...openingView(cat), closer, turn });
            const outline = scene.firOutline()!;
            const win = outline.window;
            const lens = win.height / (2 * Math.tan((outline.camera.fov * Math.PI) / 360));
            const box = scene.treeBox()!;
            if (closer === 0) {
              // The fault of row 174: a press just inside an upper corner of the box. And the middle of the crown.
              expect(scene.firAt({ x: box.left + 3, y: box.top + 3 })).toBe(false);
              expect(scene.firAt({ x: box.right - 3, y: box.top + 3 })).toBe(false);
              expect(scene.firAt({ x: (box.left + box.right) / 2, y: scene.lineAt(scene.view, tree.height * 0.55)! })).toBe(true);
            }
            // The outline lies inside the box of the tree.
            for (const s of outline.shapes) {
              for (let k = 0; k < s.length; k += 2) {
                expect(s[k]!).toBeGreaterThanOrEqual(box.left - 1e-6);
                expect(s[k]!).toBeLessThanOrEqual(box.right + 1e-6);
                expect(s[k + 1]!).toBeGreaterThanOrEqual(box.top - 1e-6);
                expect(s[k + 1]!).toBeLessThanOrEqual(box.bottom + 1e-6);
              }
            }
            const pts = grown(tree, outline.turn, outline.camera, win);
            const near = cells(pts);
            for (let k = 0; k < pts.length; k += 3) {
              if (pts[k]! < 0 || pts[k]! > width || pts[k + 1]! < 0 || pts[k + 1]! > height) continue;
              shoots += 1;
              if (!overFir(outline.shapes, { x: pts[k]!, y: pts[k + 1]! })) outside += 1;
            }
            const rim = edge(outline.shapes, win);
            const upper = scene.lineAt(scene.view, (tree.height * 2) / 3) ?? 0;
            for (let k = 0; k < rim.length; k += 2) {
              const at = near(rim[k]!, rim[k + 1]!);
              const past = at.d - (firReach(tree) * lens) / at.away;
              all.push(past);
              if (rim[k + 1]! < upper && past > high) high = past;
              if (past > worst.past) worst = { d: at.d, past, x: rim[k]!, y: rim[k + 1]!, turn };
            }
            const a = placeInFilmFrame(outline.camera, width / height, [0, tree.height / 2, 0]);
            const b = placeInFilmFrame(outline.camera, width / height, [0, tree.height / 2 + 0.1, 0]);
            if (a && b) metre = Math.hypot((a.x - b.x) * width, (a.y - b.y) * height) * 10;
            // The scene answers as its outline does, all over the window and a little past it.
            for (let gx = -2; gx <= 42; gx += 1) {
              for (let gy = -2; gy <= 27; gy += 1) {
                const at = { x: (gx / 40) * width + 0.37, y: (gy / 25) * height + 0.61 };
                const began = performance.now();
                const said = scene.firAt(at);
                spent += performance.now() - began;
                asks += 1;
                if (said !== overFir(outline.shapes, at)) differ += 1;
                // (1738): a reach of 0, or one that is no number above 0, is the answer without a reach.
                if (scene.firAt(at, 0) !== said || scene.firAt(at, undefined) !== said) zero += 1;
              }
            }
          }
          expect(outside).toBe(0);
          expect(differ).toBe(0);
          expect(zero).toBe(0);
          all.sort((p, q) => p - q);
          if (all.length === 0) {
            figures.push(`${ft} ft, ${width} by ${height}, ${name}, five turns: no part of the outline's edge lies in the window; ${outside} of ${shoots} points of shoots and limbs in the window lie outside it; one answer takes ${(spent / asks).toFixed(2)} ms here over ${asks} asks`);
            continue;
          }
          figures.push(
            `${ft} ft, ${width} by ${height}, ${name}, five turns: the outline lies at worst ${worst.past.toFixed(1)} px past the needles of the nearest shoot or limb as grown (${worst.d.toFixed(1)} px from the shoot itself; turn ${worst.turn}, at ${worst.x.toFixed(0)}, ${worst.y.toFixed(0)}); ` +
              `half of the outline within ${all[all.length >> 1]!.toFixed(1)} px of the needles, 95 in 100 within ${all[Math.floor(all.length * 0.95)]!.toFixed(1)} px; in the upper third of the fir at worst ${high.toFixed(1)} px; ${metre.toFixed(0)} px a metre at the trunk; ` +
              `${outside} of ${shoots} points of shoots and limbs in the window lie outside it; one answer takes ${(spent / asks).toFixed(2)} ms here over ${asks} asks`,
          );
        }
        scene.setWindow(null);
        expect(scene.firAt({ x: 10, y: 10 })).toBeNull();
      } finally {
        scene.dispose();
      }
    }, 300_000);
  }

  it('a band behind the lens: the whole picture without a reach, every point within the reach of the picture with one', () => {
    // A camera written here that stands inside the crown: boughs reach behind it.
    const tree = treeOf('fraser', 7.5, config.seed);
    const camera: Lens = { position: [0, 1.2, 0.2], target: [0, 1.2, -1], fov: 30, shift: [0, 0] };
    const win = { width: 1280, height: 720 };
    const whole = firShapes(tree, 0, camera, win).filter((s) => s.length === 8 && s[0] === 0 && s[1] === 0 && s[2] === win.width && s[5] === win.height);
    expect(whole.length).toBeGreaterThan(0);
    const ask = (x: number, y: number, near?: number): boolean => firOver(tree, 0, camera, win, { x, y }, undefined, near);
    // Without a reach, and with one of 0: the picture and nothing past its edge.
    for (const near of [undefined, 0]) {
      expect(ask(0, 0, near)).toBe(true);
      expect(ask(win.width, win.height, near)).toBe(true);
      expect(ask(-0.5, 5, near)).toBe(false);
      expect(ask(5, win.height + 0.5, near)).toBe(false);
    }
    // With 44: past an edge by 43 true, by 45 false; past a corner the reach is measured to the corner.
    expect(ask(-43, 5, 44)).toBe(true);
    expect(ask(-45, 5, 44)).toBe(false);
    expect(ask(win.width + 43, 5, 44)).toBe(true);
    expect(ask(5, -45, 44)).toBe(false);
    expect(ask(-31, -31, 44)).toBe(true);
    expect(ask(-32, -32, 44)).toBe(false);
    expect(ask(win.width + 26.3, win.height + 35.1, 44)).toBe(true);
    expect(ask(win.width + 26.5, win.height + 35.3, 44)).toBe(false);
  }, 60_000);

  // (1738): the press beside the fir. firAt(at, reach) answers whether the fir lies within `reach` CSS pixels of the
  // point. Each outline grows by a round of 12 corners that holds the reach, so it holds every point within the reach
  // of the outline as it is without, and none farther than the reach over the cosine of 15 degrees.
  for (const ft of [6, 7.5]) {
    it(`the scene's firAt with a reach of 44 px, the ${ft} ft fir: true within 44 px of the outline, false farther than 45.56 px from it, the air round the leader's tip among the points; and what one ask costs`, () => {
      const REACH = 44;
      const BOUND = REACH / Math.cos(Math.PI / 12);
      expect(BOUND - REACH).toBeLessThan(1.56);
      const design: Design = { ...firstView(cat, config.defaults, config.seed), heightFt: ft };
      const scene = createBlockout(config, design);
      try {
        expect(scene.firAt({ x: 10, y: 10 }, REACH)).toBeNull();
        for (const [width, height] of [[1280, 720], [390, 844], [844, 390]] as const) {
          for (const [closer, name] of [[0, 'the first view'], [1, 'the nearest view']] as const) {
            let asks = 0, near = 0, far = 0, between = 0, wrongNear = 0, wrongFar = 0, tip = 0, behind = 0, odd = 0;
            let farthestTrue = 0, nearestFalse = Infinity, plain = 0, reached = 0, timed = 0;
            for (const turn of [0, 144]) {
              scene.setWindow({ width, height });
              scene.setView({ ...openingView(cat), closer, turn });
              const outline = scene.firOutline()!;
              const shapes = outline.shapes;
              const boxes = shapes.map((s) => {
                let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
                for (let k = 0; k < s.length; k += 2) {
                  l = Math.min(l, s[k]!); r = Math.max(r, s[k]!); t = Math.min(t, s[k + 1]!); b = Math.max(b, s[k + 1]!);
                }
                return { l, t, r, b };
              });
              // A band behind the lens takes the whole picture: counted, so that it is seen whether a view has one.
              for (const s of shapes) if (s.length === 8 && s[0] === 0 && s[1] === 0 && s[2] === width && s[5] === height) behind += 1;
              // Pixels from a point to the outline as it is without a reach: 0 inside it.
              const away = (x: number, y: number): number => {
                let best = Infinity;
                for (let i = 0; i < shapes.length; i += 1) {
                  const bx = boxes[i]!;
                  if (Math.hypot(Math.max(bx.l - x, 0, x - bx.r), Math.max(bx.t - y, 0, y - bx.b)) >= best) continue;
                  const s = shapes[i]!;
                  if (inShape(s, x, y)) return 0;
                  const n = s.length >> 1;
                  for (let a = 0; a < n; a += 1) {
                    const b = (a + 1) % n;
                    const ax = s[2 * a]!, ay = s[2 * a + 1]!, ex = s[2 * b]! - ax, ey = s[2 * b + 1]! - ay;
                    const len = ex * ex + ey * ey;
                    const t = len > 0 ? Math.min(1, Math.max(0, ((x - ax) * ex + (y - ay) * ey) / len)) : 0;
                    best = Math.min(best, Math.hypot(x - ax - ex * t, y - ay - ey * t));
                  }
                }
                return best;
              };
              const points: number[] = [];
              // All over the window and a little past it, as the rows above ask.
              for (let gx = -2; gx <= 42; gx += 1) for (let gy = -2; gy <= 27; gy += 1) points.push((gx / 40) * width + 0.37, (gy / 25) * height + 0.61);
              const grid = points.length;
              // Rounds about points of the outline's edge, where the answer turns.
              const rim = edge(shapes, { width, height });
              for (let k = 0; k < rim.length; k += 2 * 23) {
                for (const r of [30, 43, 45, 47, 60]) {
                  for (let i = 0; i < 8; i += 1) points.push(rim[k]! + Math.sin((i / 8) * 2 * Math.PI + k) * r, rim[k + 1]! + Math.cos((i / 8) * 2 * Math.PI + k) * r);
                }
              }
              // The air round the leader's tip: the top of the outline, wherever it lies, and rounds about it.
              let top = { x: 0, y: Infinity };
              for (const s of shapes) for (let k = 0; k < s.length; k += 2) if (s[k + 1]! < top.y) top = { x: s[k]!, y: s[k + 1]! };
              const from = points.length;
              for (const r of [20, 40, 43, 43.9, 45.6, 47, 50, 70]) {
                for (let i = 0; i < 16; i += 1) points.push(top.x + Math.sin((i / 16) * 2 * Math.PI) * r, top.y - Math.cos((i / 16) * 2 * Math.PI) * r);
              }
              // Straight above the top the outline is exactly that far: nothing of it lies higher.
              if (behind === 0) {
                expect(away(top.x, top.y - 43)).toBeCloseTo(43, 6);
                expect(scene.firAt({ x: top.x, y: top.y - 43 }, REACH)).toBe(true);
                expect(scene.firAt({ x: top.x, y: top.y - 45.6 }, REACH)).toBe(false);
                expect(scene.firAt({ x: top.x, y: top.y - 43 })).toBe(false);
              }
              for (let k = 0; k < points.length; k += 2) {
                const at = { x: points[k]!, y: points[k + 1]! };
                const d = away(at.x, at.y);
                const said = scene.firAt(at, REACH);
                asks += 1;
                if (k >= from) tip += 1;
                if (said) farthestTrue = Math.max(farthestTrue, d);
                else nearestFalse = Math.min(nearestFalse, d);
                if (d <= REACH - 1e-9) {
                  near += 1;
                  if (said !== true) wrongNear += 1;
                } else if (d > BOUND + 1e-9) {
                  far += 1;
                  if (said !== false) wrongFar += 1;
                } else between += 1;
                // A reach that is no number above 0 is no reach.
                if (k < 200 && (scene.firAt(at, -5) !== scene.firAt(at) || scene.firAt(at, Number.NaN) !== scene.firAt(at) || scene.firAt(at, Infinity) !== scene.firAt(at))) odd += 1;
              }
              // What one ask costs, with the reach and without, turn about, over the points of the window.
              for (let k = 0; k < grid; k += 2) {
                const at = { x: points[k]!, y: points[k + 1]! };
                let began = performance.now();
                scene.firAt(at);
                plain += performance.now() - began;
                began = performance.now();
                scene.firAt(at, REACH);
                reached += performance.now() - began;
                timed += 1;
              }
            }
            expect(wrongNear).toBe(0);
            expect(wrongFar).toBe(0);
            expect(odd).toBe(0);
            expect(near).toBeGreaterThan(0);
            figures.push(
              `reach 44, ${ft} ft, ${width} by ${height}, ${name}, two turns: ${asks} points asked (${tip} of them round the leader's tip): ${near} within 44 px of the outline, ${wrongNear} of them not true; ` +
                `${far} farther than ${BOUND.toFixed(2)} px, ${wrongFar} of them not false; ${between} between the two; the farthest true ${farthestTrue.toFixed(2)} px, the nearest false ${Number.isFinite(nearestFalse) ? nearestFalse.toFixed(2) + ' px' : 'none'}; ` +
                `bands behind the lens ${behind}; one ask ${(plain / timed).toFixed(2)} ms without the reach, ${(reached / timed).toFixed(2)} ms with it, over ${timed} asks each`,
            );
          }
        }
      } finally {
        scene.dispose();
      }
    }, 300_000);
  }
});
