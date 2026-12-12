// S09, the star (the lead's ruling 5 of Dec 12, 5:01 AM MT): the star is the shot. From the frame it seats to the
// shot's end it stands inside the frame, in the middle of the width and about a third of the way down, where Film
// Draft 02 has it, on the 6 ft tree and on the 7.5 ft tree, through the draft's own field of view (the lead's ruling
// of Dec 12, 7:27 AM MT: 28 mm); and it is seen: the lens stands where its sight line
// passes over the twigs round the top of the leader, not through them. Every frame is asked of the film's own
// driver; what is seen is worked out here from the tree's own twigs and limbs, not read off a render.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type * as THREE from 'three';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import { STAR_DOWN, STAR_LENS_BEARING, STAR_LENS_OUTSIDE, STAR_LENS_UP, placeInFilmFrame, type FilmCamera } from '../src/film/cameras';
import type { ShotsFile } from '../src/film/cut';
import { buildTimeline } from '../src/film/timeline';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { treeOf } from '../src/scenes/trees';
import { between, openedFor } from '../src/scenes/walls';
import { crownRings, type Ring } from '../src/scenes/whole';
import { inWorld, roomPlan, type RoomBox } from '../src/world/rooms/plan';
import { limbGeometry, twigGeometry } from '../src/world/tree/standin';
import { topperBox } from '../src/world/trim/standin';

type P = [number, number];
type V3 = [number, number, number];

const config = raw as unknown as Config;
const ASPECT = config.formats.hd.width / config.formats.hd.height;
const fps = config.film.fps;
const plan = roomPlan('living');
const box = (name: string): RoomBox => plan.boxes.find((b) => b.name === name)!;

/** The film with every tree of the catalogue's themes at one height: the two heights the catalogue has. */
function filmAt(heightFt: number) {
  const c = JSON.parse(JSON.stringify(raw)) as Config;
  (c.defaults as { heightFt: number }).heightFt = heightFt;
  for (const t of c.catalogue.themes as { heightFt?: number }[]) if (t.heightFt !== undefined) t.heightFt = heightFt;
  const timeline = buildTimeline(shots as unknown as ShotsFile, c);
  const s09 = timeline.shots.find((s) => s.code === 'S09')!;
  return { driver: createFilmDriver(c, timeline), s09, seats: s09.cues[1]!.frame };
}
const HEIGHTS = [6, 7.5] as const;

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
 * The star's face as points: the stand-in star is an eight sided body as wide as it is tall and thin from front to
 * back, so from the front its outline is a square on its corner. A grid of points inside that outline, on the
 * plane through its middle; `upper` are the ones in its upper half.
 */
function starFace(top: { bottom: number; top: number; width: number }): { all: V3[]; upper: V3[] } {
  const mid = (top.bottom + top.top) / 2, tall = (top.top - top.bottom) / 2, wide = top.width / 2;
  const all: V3[] = [];
  const N = 12;
  for (let i = -N; i <= N; i += 1) for (let j = -N; j <= N; j += 1) if (Math.abs(i) + Math.abs(j) <= N) all.push([(i / N) * wide, mid + (j / N) * tall, 0]);
  return { all, upper: all.filter((p) => p[1] >= mid) };
}
const seenShare = (eye: V3, points: V3[], tris: [V3, V3, V3][]): number => points.filter((p) => !tris.some((t) => meets(eye, p, t[0], t[1], t[2]))).length / points.length;

/** The convex hull of points in the picture, counter clockwise. */
function hull(points: P[]): P[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o: P, a: P, b: P): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: P[]): P[] => {
    const out: P[] = [];
    for (const q of list) {
      while (out.length >= 2 && turn(out[out.length - 2]!, out[out.length - 1]!, q) <= 0) out.pop();
      out.push(q);
    }
    return out.slice(0, -1);
  };
  return half(p).concat(half(p.reverse()));
}

/** How far apart two convex shapes are along the best line that parts them; negative where they meet. */
function apart(a: P[], b: P[]): number {
  let best = -Infinity;
  for (const [x, y] of [[a, b], [b, a]] as const) {
    for (let i = 0; i < x.length; i += 1) {
      const p = x[i]!;
      const q = x[(i + 1) % x.length]!;
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (!(l > 0)) continue;
      const n: P = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
      let near = Infinity;
      for (const v of y) near = Math.min(near, (v[0] - p[0]) * n[0] + (v[1] - p[1]) * n[1]);
      best = Math.max(best, near);
    }
  }
  return best;
}

/** A point in the picture, x across in frame heights and y down. */
function picture(camera: FilmCamera, point: V3): P {
  const at = placeInFilmFrame(camera, ASPECT, point);
  expect(at, 'ahead of the lens').not.toBeNull();
  return [at!.x * ASPECT, at!.y];
}

/** The tree's outline in the picture: each band between two rings is a convex body, drawn as the hull of its rings. */
function outline(camera: FilmCamera, bands: readonly [Ring, Ring][]): P[][] {
  const N = 32;
  const out = 1 / Math.cos(Math.PI / N);
  return bands.map(([lo, hi]) => {
    const points: P[] = [];
    for (const ring of [lo, hi]) for (let k = 0; k < N; k += 1) {
      const a = (k / N) * 2 * Math.PI;
      points.push(picture(camera, [Math.cos(a) * ring.r * out, ring.y, Math.sin(a) * ring.r * out]));
    }
    return hull(points);
  });
}

describe('S09, the star', () => {
  for (const heightFt of HEIGHTS) {
    const { driver, s09, seats } = filmAt(heightFt);
    const first = driver(s09.startFrame / fps);
    const tree = treeOf(first.design.species, first.design.heightFt, config.seed);
    const top = topperBox(tree, first.design.topper, first.design.topperSize);
    const mid = (top.bottom + top.top) / 2;

    it(`${heightFt} ft: the star stands inside the frame from the frame it seats to the shot's end, in the middle of the width and a third of the way down`, () => {
      expect(first.design.heightFt).toBe(heightFt);
      expect(seats).toBeGreaterThan(s09.startFrame);
      for (let f = s09.startFrame; f < s09.endFrame; f += 1) {
        const fr = driver(f / fps);
        // The star is on the tree from its cue on, and not before; the tree does not turn under it.
        expect(fr.moment.topper === null, `frame ${f}`).toBe(f < seats);
        expect(fr.moment.turn, `frame ${f}`).toBe(0);
        const at = (p: V3) => placeInFilmFrame(fr.camera, ASPECT, p)!;
        // Its middle: the middle of the width; and 0.35 of the height down, as Film Draft 02 has it at frame 813
        // (read off that frame: the star's middle 190 pixels down a picture 540 high, 190 / 540 = 0.352).
        const middle = at([0, mid, 0]);
        expect(middle.x, `frame ${f}`).toBeCloseTo(0.5, 9);
        expect(Math.abs(middle.y - 190 / 540), `frame ${f}`).toBeLessThan(0.02);
        // All of it: its top, its foot and its two side points, each at least 8 percent of the frame's width from
        // every edge (the shot sheet's own line; 8 percent of the width is 0.08 * 16 / 9 of the height).
        const edge = 0.08;
        for (const p of [[0, top.top, 0], [0, top.bottom, 0], [-top.width / 2, mid, 0], [top.width / 2, mid, 0]] as V3[]) {
          const q = at(p);
          expect(q.x, `frame ${f}`).toBeGreaterThan(edge);
          expect(q.x, `frame ${f}`).toBeLessThan(1 - edge);
          expect(q.y, `frame ${f}`).toBeGreaterThan(edge * ASPECT);
          expect(q.y, `frame ${f}`).toBeLessThan(1 - edge * ASPECT);
        }
        // The star's middle stands where the camera's own number puts it, and that number is the ruling's 0.34.
        expect(middle.y, `frame ${f}`).toBeCloseTo(STAR_DOWN, 6);
        expect(STAR_DOWN).toBe(0.34);
      }
    });

    it(`${heightFt} ft: the lens is 28 mm, the draft's field within two degrees, and the frame holds the tree from under three tenths of its height up`, () => {
      // The lead's ruling of Dec 12, 7:27 AM MT: 28 mm at f/4 from the place that stands, the star's middle 0.34 of
      // the height down. Not the 20 mm first listed (53.7 degrees tall) and not the 50 mm of the ruling of 5:58 AM
      // (22.9): the approved frame is the draft's, whose own camera is 38 degrees tall.
      // A frame 36 mm wide at 16 to 9 is 36 * 9 / 16 = 20.25 mm tall, so 28 mm sees 2 * atan(10.125 / 28) = 39.76
      // degrees up and down.
      const fov = (2 * Math.atan((36 * 9) / 16 / 2 / 28) * 180) / Math.PI;
      expect(s09.lens.focalMm).toBe(28);
      expect(s09.lens.fStop).toBe(4);
      expect(first.camera.fov).toBeCloseTo(fov, 9);
      // The draft's own number, read off its own line.
      const line = /case 'S09': \{ c = \{[^}]*fov: ([0-9.]+) \}/.exec(readFileSync('references/drafts/film-draft-02/src/film.js', 'utf8'));
      expect(line, "the draft's camera of S09").not.toBeNull();
      expect(Number(line![1])).toBe(38);
      expect(Math.abs(first.camera.fov - Number(line![1]))).toBeLessThan(2);
      for (let f = seats; f < s09.endFrame; f += 1) {
        const fr = driver(f / fps);
        const y = (h: number): number => placeInFilmFrame(fr.camera, ASPECT, [0, h, 0])!.y;
        // The star from its foot to its top, as a share of the frame's height, worked out here from the lens's
        // place alone: a point on the trunk line h up stands atan((h - eye) / out) over the level, the lens looks
        // up by the angle that puts the star's middle 0.34 down, and a point a degrees over the lens's own line
        // stands tan(a) / (2 tan(fov / 2)) of the frame's height over its middle.
        const [ex, ey, ez] = fr.camera.position;
        const out = Math.hypot(ex, ez);
        const half = Math.tan((fov * Math.PI) / 360);
        const over = (h: number): number => Math.atan((h - ey) / out);
        const up = over(mid) - Math.atan((1 - 2 * 0.34) * half);
        const down = (h: number): number => 0.5 - Math.tan(over(h) - up) / (2 * half);
        const tall = y(top.bottom) - y(top.top);
        expect(tall, `frame ${f}`).toBeCloseTo(down(top.bottom) - down(top.top), 9);
        // The stand-in's Medium star is 0.19 m: over 5 in 100 of the frame's height and under 8 at both heights
        // (the draft's is about 11.5 by the lead's read; the star itself is the topper unit's, row 74).
        expect(tall, `frame ${f}`).toBeGreaterThan(0.05);
        expect(tall, `frame ${f}`).toBeLessThan(0.08);
        // The frame holds the tree from under three tenths of its height up: the room and the tree under the star
        // are the shot. The tree's middle stands in the lower half of the frame, and its lowest branches are
        // under the frame.
        expect(y(tree.height * 0.3), `frame ${f}`).toBeLessThan(1);
        expect(y(tree.height * 0.3), `frame ${f}`).toBeCloseTo(down(tree.height * 0.3), 9);
        expect(y(tree.height / 2), `frame ${f}`).toBeGreaterThan(0.5);
        expect(y(tree.height / 2), `frame ${f}`).toBeLessThan(1);
        expect(y(tree.lowest), `frame ${f}`).toBeGreaterThan(1);
      }
    });

    it(`${heightFt} ft: the star is seen over the twigs round the top of the leader, and from beside the stand it was not`, () => {
      const tris = trianglesOf([twigGeometry(tree), limbGeometry(tree)], tree.height / 2);
      const face = starFace(top);
      // 313 points: 1 + 2 * 12 * 13 inside a square on its corner 12 steps from middle to point.
      expect(face.all.length).toBe(1 + 2 * 12 * 13);
      for (const f of [seats, seats + 3, s09.endFrame - 1]) {
        const eye = driver(f / fps).camera.position;
        // Six points in ten of the whole face, and eight in ten of its upper half: the foot of a star is in the
        // leader's own twigs from any lens on the floor, as a real star's is.
        expect(seenShare(eye, face.all, tris), `frame ${f}`).toBeGreaterThan(0.6);
        expect(seenShare(eye, face.upper, tris), `frame ${f}`).toBeGreaterThan(0.8);
      }
      // Where the lens stood before this ruling: 0.5 m outside the tree's reach on the line through (0.62, 1.75),
      // 0.2 m up. From there under four points in ten were seen, which is why the star was not in the picture.
      const out = tree.reach + 0.5;
      const side = Math.hypot(0.62, 1.75);
      const before: V3 = [(0.62 / side) * out, 0.2, (1.75 / side) * out];
      expect(seenShare(before, face.all, tris)).toBeLessThan(0.4);
    });

    it(`${heightFt} ft: the lens stands on the floor in front of the tree, inside the room, with nothing of the room before the star`, () => {
      for (let f = s09.startFrame; f < s09.endFrame; f += 1) {
        const fr = driver(f / fps);
        const [x, y, z] = fr.camera.position;
        expect(Math.hypot(x, z), `frame ${f}`).toBeCloseTo(tree.reach + STAR_LENS_OUTSIDE, 9);
        expect(Math.atan2(x, z) * (180 / Math.PI), `frame ${f}`).toBeCloseTo(STAR_LENS_BEARING, 9);
        // 0.2 m up, less the settle of at most 0.02 m as the star seats.
        expect(y, `frame ${f}`).toBeLessThanOrEqual(STAR_LENS_UP);
        expect(y, `frame ${f}`).toBeGreaterThanOrEqual(STAR_LENS_UP - 0.02);
        expect(openedFor(plan, fr.camera.position), `frame ${f}`).toEqual([]);
        expect(between(plan, fr.camera.position, [0, mid, 0]), `frame ${f}`).toEqual([]);
        expect(between(plan, fr.camera.position, [0, tree.lowest, 0]), `frame ${f}`).toEqual([]);
      }
    });

    it(`${heightFt} ft: the armchair and the wood stack stand clear of the tree's outline on every frame`, () => {
      const crown = crownRings(tree);
      const bands: [Ring, Ring][] = [];
      for (let i = 0; i + 1 < crown.length; i += 1) bands.push([crown[i]!, crown[i + 1]!]);
      const reach = Math.hypot(top.width, top.depth) / 2;
      bands.push([{ y: top.bottom, r: reach }, { y: top.top, r: reach }]);
      const least: Record<string, number> = { armchair: Infinity, 'wood stack': Infinity };
      for (let f = s09.startFrame; f < s09.endFrame; f += 1) {
        const fr = driver(f / fps);
        const tree2d = outline(fr.camera, bands);
        for (const name of Object.keys(least)) {
          const b = box(name);
          const corners: V3[] = [];
          for (const i of [-0.5, 0.5]) for (const j of [-0.5, 0.5]) for (const k of [-0.5, 0.5]) corners.push(inWorld(plan, [b.at[0] + i * b.size[0], b.at[1] + j * b.size[1], b.at[2] + k * b.size[2]]));
          const shape = hull(corners.map((p) => picture(fr.camera, p)));
          for (const band of tree2d) {
            const gap = apart(shape, band);
            expect(gap, `${name}, frame ${f}`).toBeGreaterThan(0);
            least[name] = Math.min(least[name]!, gap);
          }
        }
      }
      // The least room between them over the shot, in pixels of the 1080 high picture: more than a hair.
      expect(least.armchair! * 1080).toBeGreaterThan(8);
      expect(least['wood stack']! * 1080).toBeGreaterThan(8);
    });
  }
});
