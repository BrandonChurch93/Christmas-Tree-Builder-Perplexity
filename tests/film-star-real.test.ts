// Row 108: S09 and the framing for the star that is drawn. With the trimmings' word on the Gold Star is the real
// brass star (src/world/trim/realStar.ts), taller and wider than its stand-in and seated lower on the leader. The
// scene's readers ask the trimmings' own call for the topper that is drawn (topperBoxOf), so the film's aim, the
// room under the ceiling, the photo's whole, the dressed outline and the framing's widest topper follow it. With
// the word off every answer is the stand-in's, which tests/film-star.test.ts and tests/framing.test.ts hold.
// What is seen of the star is worked out here from the stand-in tree's own twigs and limbs, as that file does,
// not read off a render: the real fir's needles are not in it.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type * as THREE from 'three';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import { STAR_DOWN, placeInFilmFrame } from '../src/film/cameras';
import type { ShotsFile } from '../src/film/cut';
import { STAR_FALL, starFallFrom } from '../src/film/looks';
import { buildTimeline } from '../src/film/timeline';
import { createBlockout } from '../src/scenes/blockout';
import { createFilmDriver, roomOverStar } from '../src/scenes/filmDriver';
import { FRAME_MARGIN, TOPPER_HALF, TOPPER_ROOM, frameTree, placeInFrame, topperHalf } from '../src/scenes/framing';
import { dressedShape } from '../src/scenes/framingChecks';
import { firstView } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { photoWholeOf, wholeRings } from '../src/scenes/whole';
import { ROOM_SIZE } from '../src/world/rooms/plan';
import { limbGeometry, twigGeometry } from '../src/world/tree/standin';
import { topperBoxOf } from '../src/world/trim/build';
import { realStarBox } from '../src/world/trim/realStar';
import { starOf } from '../src/world/trim/starShape';
import { topperBox } from '../src/world/trim/standin';
import { setTrimLook } from '../src/world/trim/trimSettings';

type V3 = [number, number, number];

const config = raw as unknown as Config;
const cat = config.catalogue;
const ASPECT = config.formats.hd.width / config.formats.hd.height;
const fps = config.film.fps;
const HEIGHTS = [6, 7.5] as const;

/** The film with every tree of the catalogue's themes at one height: the two heights the catalogue has. */
function filmAt(heightFt: number) {
  const c = JSON.parse(JSON.stringify(raw)) as Config;
  (c.defaults as { heightFt: number }).heightFt = heightFt;
  for (const t of c.catalogue.themes as { heightFt?: number }[]) if (t.heightFt !== undefined) t.heightFt = heightFt;
  const timeline = buildTimeline(shots as unknown as ShotsFile, c);
  const s09 = timeline.shots.find((s) => s.code === 'S09')!;
  return { driver: createFilmDriver(c, timeline), s09, seats: s09.cues[1]!.frame };
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Does the straight line from the lens to a point meet a triangle on its way? */
function meets(eye: V3, point: V3, a: V3, b: V3, c: V3): boolean {
  const d = sub(point, eye), e1 = sub(b, a), e2 = sub(c, a), h = cross(d, e2), det = dot(e1, h);
  if (Math.abs(det) < 1e-14) return false;
  const s = sub(eye, a), u = dot(s, h) / det;
  if (u < 0 || u > 1) return false;
  const q = cross(s, e1), v = dot(d, q) / det;
  if (v < 0 || u + v > 1) return false;
  const t = dot(e2, q) / det;
  return t > 1e-6 && t < 1 - 1e-6;
}

/** Every triangle the stand-in tree is drawn with, twigs and limbs, in the upper half of the tree. */
function trianglesOf(geometries: THREE.BufferGeometry[], above: number): [V3, V3, V3][] {
  const out: [V3, V3, V3][] = [];
  for (const g of geometries) {
    const pos = g.getAttribute('position').array as ArrayLike<number>;
    const index = g.index!.array;
    for (let i = 0; i < index.length; i += 3) {
      const t = [0, 1, 2].map((k): V3 => { const j = index[i + k]! * 3; return [pos[j]!, pos[j + 1]!, pos[j + 2]!]; }) as [V3, V3, V3];
      if (Math.max(t[0][1], t[1][1], t[2][1]) > above) out.push(t);
    }
  }
  return out;
}

/**
 * The real star's face as points: a star of five points, its top tip one radius over its middle and its valleys
 * at the inner radius between the tips (starOf). A grid of points inside that outline, on the plane through the
 * trunk's line; `upper` are the ones at or over its middle.
 */
function starFace(treeHeight: number, size: string, above = 0): { all: V3[]; upper: V3[] } {
  const m = starOf(size);
  const corners: [number, number][] = [];
  for (let k = 0; k < 10; k += 1) {
    const a = (k * Math.PI) / 5;
    const r = k % 2 === 0 ? m.radius : m.inner;
    corners.push([Math.sin(a) * r, Math.cos(a) * r]);
  }
  const inside = (x: number, y: number): boolean => {
    let odd = false;
    for (let i = 0, j = corners.length - 1; i < corners.length; j = i, i += 1) {
      const [xi, yi] = corners[i]!, [xj, yj] = corners[j]!;
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) odd = !odd;
    }
    return odd;
  };
  const all: V3[] = [];
  const N = 14;
  const mid = treeHeight + m.centre + above;
  for (let i = -N; i <= N; i += 1) for (let j = -N; j <= N; j += 1) {
    const x = (i / N) * m.radius, y = (j / N) * m.radius;
    if (inside(x + 1e-7, y + 1e-7)) all.push([x, mid + y, 0]);
  }
  return { all, upper: all.filter((p) => p[1] >= mid) };
}
const seenShare = (eye: V3, points: V3[], tris: [V3, V3, V3][]): number => points.filter((p) => !tris.some((t) => meets(eye, p, t[0], t[1], t[2]))).length / points.length;

beforeAll(() => setTrimLook(true));
afterAll(() => setTrimLook(null));

describe('the topper\'s box, as the topper is drawn (row 108)', () => {
  it('is the real star\'s for the Gold Star with the trimmings\' word on, and the stand-in\'s for every other topper and with the word off', () => {
    const tree = treeOf('fraser', 7.5, config.seed);
    for (const size of cat.topperSizes) {
      for (const topper of cat.toppers) {
        const drawn = topperBoxOf(tree, topper, size);
        expect(drawn, `${topper} ${size}`).toEqual(topper === 'Gold Star' ? realStarBox(tree, size) : topperBox(tree, topper, size));
      }
      setTrimLook(false);
      for (const topper of cat.toppers) expect(topperBoxOf(tree, topper, size), `${topper} ${size}, word off`).toEqual(topperBox(tree, topper, size));
      setTrimLook(true);
    }
    // The Medium star: its top 0.231 m over the tree's tip where the stand-in's is 0.150 m, its foot 0.054 m under
    // the tip where the stand-in's is 0.040 m, and 0.284 m wide where the stand-in is 0.190 m.
    const real = topperBoxOf(tree, 'Gold Star', 'Medium');
    const standIn = topperBox(tree, 'Gold Star', 'Medium');
    expect(real.top - tree.height).toBeCloseTo(0.2308, 4);
    expect(standIn.top - tree.height).toBeCloseTo(0.15, 9);
    expect(tree.height - real.bottom).toBeCloseTo(0.054, 9);
    expect(tree.height - standIn.bottom).toBeCloseTo(0.04, 9);
    expect(real.width).toBeCloseTo(0.2839, 4);
    expect(standIn.width).toBeCloseTo(0.19, 9);
  });
});

describe('S09 with the real star', () => {
  for (const heightFt of HEIGHTS) {
    it(`${heightFt} ft: the star's box stands in the middle of the width and 0.34 of the height down from the frame it seats, whole inside the frame on every frame of the shot`, () => {
      const { driver, s09, seats } = filmAt(heightFt);
      const first = driver(s09.startFrame / fps);
      expect(first.design.topper).toBe('Gold Star');
      const tree = treeOf(first.design.species, first.design.heightFt, config.seed);
      const top = topperBoxOf(tree, first.design.topper, first.design.topperSize);
      expect(top).toEqual(realStarBox(tree, first.design.topperSize));
      const mid = (top.bottom + top.top) / 2;
      let before = -Infinity;
      for (let f = s09.startFrame; f < s09.endFrame; f += 1) {
        const fr = driver(f / fps);
        const at = (p: V3) => placeInFilmFrame(fr.camera, ASPECT, [p[0], p[1] + fr.look.topperAbove, p[2]])!;
        const middle = at([0, mid, 0]);
        expect(middle.x, `frame ${f}`).toBeCloseTo(0.5, 9);
        // Its top, its foot and its two side tips, each at least 8 percent of the frame's width from every edge
        // from the frame it seats; while it comes down its top is under the top edge.
        for (const p of [[0, top.top, 0], [0, top.bottom, 0], [-top.width / 2, mid, 0], [top.width / 2, mid, 0]] as V3[]) {
          const q = at(p);
          const edge = f >= seats ? 0.08 : 0;
          expect(q.x, `frame ${f}`).toBeGreaterThan(edge);
          expect(q.x, `frame ${f}`).toBeLessThan(1 - edge);
          expect(q.y, `frame ${f}`).toBeGreaterThan(edge * ASPECT);
          expect(q.y, `frame ${f}`).toBeLessThan(1 - edge * ASPECT);
        }
        if (f <= seats) {
          // Lower in the picture on every frame until it is on its seat.
          expect(middle.y, `frame ${f}`).toBeGreaterThan(before);
          before = middle.y;
        }
        if (f === seats) expect(middle.y).toBeCloseTo(STAR_DOWN, 6);
        if (f >= seats) expect(Math.abs(middle.y - STAR_DOWN), `frame ${f}`).toBeLessThan(0.02);
      }
    });

    it(`${heightFt} ft: the real star's top is under the ceiling on every frame of S09, by the 0.024 m at the least`, () => {
      const { driver, s09 } = filmAt(heightFt);
      const { design } = driver(s09.startFrame / fps);
      const tree = treeOf(design.species, design.heightFt, config.seed);
      const top = realStarBox(tree, design.topperSize).top;
      const over = ROOM_SIZE.height - top;
      expect(roomOverStar(design, config.seed)).toBeCloseTo(over, 12);
      const from = starFallFrom(over);
      expect(driver(s09.startFrame / fps).look.topperAbove).toBeCloseTo(from, 12);
      for (let f = s09.startFrame; f < s09.endFrame; f += 1) {
        expect(top + driver(f / fps).look.topperAbove, `frame ${f}`).toBeLessThanOrEqual(ROOM_SIZE.height - STAR_FALL.underCeiling + 1e-12);
      }
      if (heightFt === 7.5) {
        // The film's own tree: the real star's top at 2.286 + 0.231 = 2.517 m, 0.183 m under the ceiling, so it
        // starts 0.159 m over its seat. Asked of the stand-in's box, as the readers did before this row, it would
        // start 0.24 m up with its top 0.057 m inside the ceiling.
        expect(top).toBeCloseTo(2.5168, 4);
        expect(from).toBeCloseTo(0.1592, 4);
        const standIn = starFallFrom(ROOM_SIZE.height - topperBox(tree, design.topper, design.topperSize).top);
        expect(standIn).toBeCloseTo(0.24, 12);
        expect(top + standIn - ROOM_SIZE.height).toBeCloseTo(0.0568, 4);
      } else expect(from).toBe(STAR_FALL.from);
    });

    it(`${heightFt} ft: the real star is seen over the twigs round the top of the leader`, () => {
      const { driver, s09, seats } = filmAt(heightFt);
      const { design } = driver(s09.startFrame / fps);
      const tree = treeOf(design.species, design.heightFt, config.seed);
      const tris = trianglesOf([twigGeometry(tree), limbGeometry(tree)], tree.height / 2);
      const face = starFace(tree.height, design.topperSize);
      // 239 points inside the star's outline, 136 of them at or over its middle.
      expect(face.all.length).toBe(239);
      expect(face.upper.length).toBe(136);
      for (const f of [seats, seats + 3, s09.endFrame - 1]) {
        const eye = driver(f / fps).camera.position as V3;
        // Measured Dec 13: 78 points in 100 of the whole face and 99 of its upper half on the 6 ft tree, 81 and 100
        // on the 7.5 ft tree. The bars are seven in ten and nine in ten: the star's two low tips and its sleeve
        // stand in the leader's own twigs from any lens on the floor.
        expect(seenShare(eye, face.all, tris), `frame ${f}`).toBeGreaterThan(0.7);
        expect(seenShare(eye, face.upper, tris), `frame ${f}`).toBeGreaterThan(0.9);
      }
    });
  }
});

describe('the framing with the real star (row 108)', () => {
  it('takes the widest topper from the boxes that are drawn: the real Large Gold Star\'s 0.187 m with the word on, the stand-in\'s 0.15 m with it off', () => {
    expect(topperHalf()).toBeCloseTo(starOf('Large').width / 2, 12);
    expect(topperHalf()).toBeCloseTo(0.1866, 4);
    setTrimLook(false);
    expect(topperHalf()).toBe(TOPPER_HALF);
    setTrimLook(true);
  });

  it('keeps every real star under the room kept over the tree\'s tip, and passes the widest between the pills with the margin at its side wherever the topper rises between them', () => {
    let risen = 0;
    for (const s of cat.species) for (const h of cat.heightsFt) {
      const t = treeOf(s.id, h, config.seed);
      for (const size of cat.topperSizes) expect(topperBoxOf(t, 'Gold Star', size).top, `${s.id} ${h} ${size}`).toBeLessThanOrEqual(t.height + TOPPER_ROOM);
      for (const [w, hh] of [[390, 844], [430, 932], [360, 640], [768, 1024], [820, 1180]] as const) {
        const f = frameTree(w, hh, t.height);
        const b = f.free.between;
        if (!b) continue;
        const at = (x: number): number => placeInFrame(f.camera, w / hh, [x, t.height, 0]).x;
        const zone = placeInFrame(f.camera, w / hh, [0, t.height + TOPPER_ROOM, 0]).y;
        // The tree's tip stays under the pills' lower edge; where the room kept for a topper rises over it, the
        // widest topper that is drawn stands between the pills.
        expect(placeInFrame(f.camera, w / hh, [0, t.height, 0]).y, `${s.id} ${h} ft at ${w}x${hh}`).toBeGreaterThanOrEqual(f.free.top - 1e-6);
        if (zone >= f.free.top + FRAME_MARGIN - 1e-6) continue;
        risen += 1;
        expect(at(-topperHalf()), `${s.id} ${h} ft at ${w}x${hh}`).toBeGreaterThanOrEqual(b[0] + FRAME_MARGIN - 1e-9);
        expect(at(topperHalf()), `${s.id} ${h} ft at ${w}x${hh}`).toBeLessThanOrEqual(b[1] - FRAME_MARGIN + 1e-9);
      }
    }
    expect(risen).toBeGreaterThan(20);
  });

  it('hands the photo\'s whole, the dressed outline and the framing\'s shape the real star\'s top and width', () => {
    const tree = treeOf('fraser', 7.5, config.seed);
    for (const size of cat.topperSizes) {
      const real = realStarBox(tree, size);
      const whole = photoWholeOf(tree, { topper: 'Gold Star', topperSize: size }, null, config.seed);
      expect(whole.above, size).toBeCloseTo(real.top - tree.height, 12);
      expect(whole.above, size).toBeLessThanOrEqual(TOPPER_ROOM);
      const rings = wholeRings(tree, { topper: 'Gold Star', topperSize: size }, null, config.seed);
      expect(Math.max(...rings.map((r) => r.y)), size).toBeCloseTo(real.top, 12);
      expect(rings.some((r) => Math.abs(r.y - real.top) < 1e-12 && Math.abs(r.r - Math.hypot(real.width, real.depth) / 2) < 1e-12), size).toBe(true);
    }
    const shape = dressedShape(tree, ['Gold Star'], cat.topperSizes, []);
    const large = realStarBox(tree, 'Large');
    expect(Math.max(...shape.map((p) => p[1]))).toBeCloseTo(large.top, 12);
    expect(shape.some((p) => Math.abs(p[1] - large.top) < 1e-12 && Math.abs(Math.hypot(p[0], p[2]) - large.width / 2) < 1e-9)).toBe(true);
  });
});

describe('the scene with the real star (rows 107 and 108)', () => {
  it('draws the real star where its box says, raised by the film\'s height as it comes down in S09', () => {
    const timeline = buildTimeline(shots as unknown as ShotsFile, config);
    const driver = createFilmDriver(config, timeline);
    const s09 = timeline.shots.find((s) => s.code === 'S09')!;
    const seats = s09.cues[1]!.frame;
    const b = createBlockout(config, firstView(cat, config.defaults, config.seed));
    b.film = driver;
    const star = (): THREE.Mesh[] => {
      b.scene.updateMatrixWorld(true);
      const out: THREE.Mesh[] = [];
      b.scene.traverse((o) => {
        if (o.userData.part === 'topper' && (o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh);
      });
      return out;
    };
    b.setTime((s09.startFrame - 1) / fps);
    expect(star().length).toBe(0);
    const tree = treeOf(driver(seats / fps).design.species, driver(seats / fps).design.heightFt, config.seed);
    for (const f of [s09.startFrame, seats - 1, seats, s09.endFrame - 1]) {
      b.setTime(f / fps);
      const meshes = star();
      expect(meshes.map((m) => m.name), `frame ${f}`).toEqual(['topper Gold Star']);
      expect(meshes[0]!.userData.real, `frame ${f}`).toBe(true);
      const e = meshes[0]!.matrixWorld.elements;
      expect(e[13], `frame ${f}`).toBeCloseTo(tree.height + b.filmFrame!.look.topperAbove, 9);
      expect(Math.hypot(e[12]!, e[14]!), `frame ${f}`).toBeLessThan(1e-9);
    }
    b.dispose();
  });
});
