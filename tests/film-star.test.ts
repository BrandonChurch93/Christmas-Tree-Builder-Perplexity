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
import { STAR_FALL, filmLookAt, starFall, starFallFrom } from '../src/film/looks';
import { buildTimeline } from '../src/film/timeline';
import { createBlockout } from '../src/scenes/blockout';
import { createFilmDriver, roomOverStar } from '../src/scenes/filmDriver';
import { firstView } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { between, openedFor } from '../src/scenes/walls';
import { crownRings, type Ring } from '../src/scenes/whole';
import { ROOM_SIZE, inWorld, roomPlan, wallPieces, type RoomBox } from '../src/world/rooms/plan';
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
        // The star is drawn on every frame of the shot (the lead's ruling of Dec 12, 12:48 PM MT): falling, which
        // is over its seat and turning, before its cue, and not from it on; its glow is on from its cue on, and
        // not before; the tree does not turn under it.
        expect(fr.moment.topper === null, `frame ${f}`).toBe(false);
        expect(fr.look.topperTurn > 0, `frame ${f}`).toBe(f < seats);
        if (f < seats) expect(fr.look.topperAbove, `frame ${f}`).toBeGreaterThan(0);
        expect(fr.moment.topper!.topperGlow, `frame ${f}`).toBe(f >= seats);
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

// The star comes down (the lead's ruling of Dec 12, 12:48 PM MT): the cut asks for it ("The star topper comes down,
// seats on beat 3 and lights"), the approved draft has it, and until this ruling the film drew a bare top for the
// shot's first second and the star whole on frame 810. Its height over its seat and its turn are the draft's own
// sums, worked out again here with Math; the scene raises and turns the star by them and by nothing else.
// The room governs the room (the lead's ruling of Dec 12, 1:10 PM MT): the star starts at the smaller of the draft's
// 0.55 m and the room over the seated star less 0.024 m, so it is never above the ceiling. The film's own tree is
// the 7.5 ft one, whose star has 0.24 m; the 6 ft tree's has the draft's 0.55 m.
describe('S09, the star coming down', () => {
  const timeline = buildTimeline(shots as unknown as ShotsFile, config);
  const driver = createFilmDriver(config, timeline);
  const s09 = timeline.shots.find((s) => s.code === 'S09')!;
  const seats = s09.cues[1]!.frame;
  const lookAt = (f: number) => driver(f / fps).look;
  const draft = readFileSync('references/drafts/film-draft-02/src/film.js', 'utf8');
  /** The draft's line 71, word for word: the height over the seat, `tau` seconds after the star seats. */
  const draftY = (tau: number, from = 0.55): number => (tau < 0 ? from * (1 - (1 + tau) * (1 + tau)) : -0.03 * Math.exp(-7 * tau) * Math.sin(tau * 28));
  /**
   * What a film's S09 has over its seated star, worked here from the room's own ceiling piece and the tree's own top
   * and not asked of the driver: the underside of the ceiling, the seated star's top, and the height the fall starts
   * at by the ruling, the smaller of 0.55 m and the room between the two less 0.024 m.
   */
  const roomOf = (film: ReturnType<typeof createFilmDriver>, frame: number) => {
    const { design } = film(frame / fps);
    const ceiling = wallPieces(roomPlan(design.room)).find((p) => p.name === 'ceiling')!;
    const under = ceiling.at[1] - ceiling.size[1] / 2;
    const top = topperBox(treeOf(design.species, design.heightFt, config.seed), design.topper, design.topperSize);
    return { design, under, top, from: Math.min(0.55, under - top.top - 0.024) };
  };
  /** The film's own: the 7.5 ft tree in the living room. */
  const own = roomOf(driver, s09.startFrame);
  /** The draft's line 101 less its seated 0.34: the turn. */
  const draftSpin = (tau: number): number => (tau < 0 ? tau * tau * 9 : 0);

  it('has the approved draft\'s own numbers, read from its source, and the cut asks for it', () => {
    expect(draft).toContain(`st.starY = tau < 0 ? ${STAR_FALL.from} * (1 - (1 + tau) * (1 + tau)) : -${STAR_FALL.bounce} * Math.exp(-${STAR_FALL.bounceRate} * tau) * Math.sin(tau * ${STAR_FALL.bounceTurn})`);
    expect(draft).toContain(`st.starSpin = 0.34 + (tau < 0 ? tau * tau * ${STAR_FALL.turn} : 0)`);
    // The draft's tau is the seconds since bar 14, beat 3, and its shot begins on bar 14: two beats before, and a
    // beat is 60 / 120 = 0.5 s, so the `1 + tau` of its sum is the seconds since the shot began.
    expect(draft).toContain('if (t >= tb(14)) { const tau = t - tb(14, 3); st.starY =');
    expect(timeline.grid.bpm).toBe(120);
    expect(2 * (60 / timeline.grid.bpm)).toBe(STAR_FALL.fallSeconds);
    // The cut's own seat is that one second into the shot too, on its second cue.
    expect((seats - s09.startFrame) / fps).toBe(STAR_FALL.fallSeconds);
    expect(s09.cues.length).toBe(2);
    // The seated turn the draft adds, 0.34, is where its own lens stands round the trunk: atan(0.62 / 1.75).
    expect(draft).toContain("case 'S09': { c = { pos: [0.62, lerp(0.5, 0.62, u), 1.75]");
    expect(Math.abs(Math.atan(0.62 / 1.75) - 0.34)).toBeLessThan(0.001);
    // The cut's own words for the shot.
    const cut = (shots as unknown as { shots: { code: string; shows: string }[] }).shots.find((x) => x.code === 'S09')!;
    expect(cut.shows).toBe('The star topper comes down, seats on beat 3 and lights.');
  });

  it('starts as high as the room has, the draft\'s 0.55 m at the most: 0.24 m over its seat on the 7.5 ft tree and 0.55 m on the 6 ft tree', () => {
    // The 7.5 ft tree: 7.5 * 0.3048 = 2.286 m; the seated star's foot 0.04 m under the tree's top, the Medium star
    // 0.19 m high, so its top at 2.286 - 0.04 + 0.19 = 2.436 m; the ceiling at 2.7 m; 2.7 - 2.436 = 0.264 m over it,
    // less 0.024 m = 0.24 m, which is less than 0.55 m.
    expect(own.design.heightFt).toBe(7.5);
    expect(own.design.room).toBe('living');
    expect(own.under).toBeCloseTo(2.7, 12);
    expect(own.top.top).toBeCloseTo(2.436, 12);
    expect(own.from).toBeCloseTo(0.24, 12);
    // The 6 ft tree: 6 * 0.3048 = 1.8288 m, the star's top at 1.9788 m, 0.7212 m under the ceiling, less 0.024 m =
    // 0.6972 m, which is more than the draft's 0.55 m: there the draft's own height stands.
    const short = filmAt(6);
    const low = roomOf(short.driver, short.s09.startFrame);
    expect(low.top.top).toBeCloseTo(1.9788, 12);
    expect(low.under - low.top.top - 0.024).toBeCloseTo(0.6972, 12);
    expect(low.from).toBe(0.55);
    expect(short.driver(short.s09.startFrame / fps).look.topperAbove).toBeCloseTo(0.55, 12);
    expect(lookAt(s09.startFrame).topperAbove).toBeCloseTo(0.24, 12);
    // The rule itself, with its own two numbers: the smaller of the two, and never under nothing.
    expect(STAR_FALL.from).toBe(0.55);
    expect(STAR_FALL.underCeiling).toBe(0.024);
    expect(starFallFrom(1)).toBe(0.55);
    expect(starFallFrom(0.55 + 0.024)).toBeCloseTo(0.55, 12);
    expect(starFallFrom(0.264)).toBeCloseTo(0.24, 12);
    expect(starFallFrom(0.024)).toBe(0);
    expect(starFallFrom(0.01)).toBe(0);
    // The driver asks it of the room the shot is in and of the tree that stands there.
    expect(roomOverStar(own.design, config.seed)).toBeCloseTo(own.under - own.top.top, 12);
    expect(roomOverStar(low.design, config.seed)).toBeCloseTo(low.under - low.top.top, 12);
    // Every room's ceiling is at the one height the rule reads.
    for (const room of config.catalogue.rooms) {
      const ceiling = wallPieces(roomPlan(room.id)).find((p) => p.name === 'ceiling')!;
      expect(ceiling.at[1] - ceiling.size[1] / 2, room.id).toBeCloseTo(ROOM_SIZE.height, 12);
    }
    // Asked with no room (filmLookAt, which knows no design and so no ceiling), the look has the draft's height.
    expect(filmLookAt(timeline, s09.startFrame / fps, config).topperAbove).toBeCloseTo(0.55, 12);
  });

  for (const heightFt of HEIGHTS) {
    it(`${heightFt} ft: the star's top is under the ceiling on every frame of S09, by the 0.024 m at the least`, () => {
      const { driver: film, s09: shot } = filmAt(heightFt);
      const room = roomOf(film, shot.startFrame);
      expect(room.design.heightFt).toBe(heightFt);
      let highest = -Infinity;
      for (let f = shot.startFrame; f < shot.endFrame; f += 1) {
        const top = room.top.top + film(f / fps).look.topperAbove;
        expect(top, `frame ${f}`).toBeLessThanOrEqual(room.under - 0.024 + 1e-12);
        highest = Math.max(highest, top);
      }
      // It is highest on the shot's first frame, where it starts: the seated top and the height the ruling gives.
      expect(highest).toBeCloseTo(room.top.top + room.from, 12);
      expect(highest).toBe(room.top.top + film(shot.startFrame / fps).look.topperAbove);
      // And the draft's own 0.55 m would stand the 7.5 ft tree's star 0.286 m through the ceiling: 2.436 + 0.55 =
      // 2.986 m against 2.7 m. That is the fault the ruling cures.
      if (heightFt === 7.5) expect(room.top.top + 0.55 - room.under).toBeCloseTo(0.286, 12);
      else expect(room.top.top + 0.55).toBeLessThan(room.under - 0.024);
    });
  }

  it('stands 0.24 m over its seat on frame 780, 0.18 m on 795 and on its seat on 810, only ever falling on the way, by the draft\'s own sum', () => {
    // Frame 780 is one second before the seat: 0.24 * (1 - 0 * 0) = 0.24. Frame 795 is half a second before it:
    // 0.24 * (1 - 0.5 * 0.5) = 0.24 * 0.75 = 0.18. Frame 810 is the seat: -0.03 * 1 * sin(0) = 0.
    expect([s09.startFrame, seats, s09.endFrame]).toEqual([780, 810, 840]);
    expect(lookAt(780).topperAbove).toBeCloseTo(0.24, 12);
    expect(lookAt(795).topperAbove).toBeCloseTo(0.18, 12);
    expect(lookAt(810).topperAbove).toBeCloseTo(0, 12);
    for (let f = s09.startFrame; f < seats; f += 1) {
      const above = lookAt(f).topperAbove;
      expect(above, `frame ${f}`).toBeCloseTo(draftY((f - seats) / fps, own.from), 12);
      // Over its seat, and lower on every frame, by more each time: let go, it falls faster all the way down.
      expect(above, `frame ${f}`).toBeGreaterThan(0);
      if (f > s09.startFrame) expect(above, `frame ${f}`).toBeLessThan(lookAt(f - 1).topperAbove);
      if (f > s09.startFrame + 1) expect(lookAt(f - 1).topperAbove - above, `frame ${f}`).toBeGreaterThan(lookAt(f - 2).topperAbove - lookAt(f - 1).topperAbove);
    }
    // The last step onto the seat is the longest: from 0.24 * (1 - (29 / 30) squared) = 0.0157 m.
    expect(lookAt(seats - 1).topperAbove).toBeCloseTo(0.24 * (1 - (29 / 30) * (29 / 30)), 12);
    // On the 6 ft tree the draft's own heights, word for word: 0.55 on 780, 0.4125 on 795, 0.036 on 809.
    const short = filmAt(6);
    expect(short.driver(780 / fps).look.topperAbove).toBeCloseTo(0.55, 12);
    expect(short.driver(795 / fps).look.topperAbove).toBeCloseTo(0.4125, 12);
    for (let f = short.s09.startFrame; f < short.seats; f += 1) expect(short.driver(f / fps).look.topperAbove, `frame ${f}`).toBeCloseTo(draftY((f - short.seats) / fps), 12);
    expect(short.driver((short.seats - 1) / fps).look.topperAbove).toBeCloseTo(0.55 * (1 - (29 / 30) * (29 / 30)), 12);
  });

  it('dips under its seat as it lands and springs over it, never by more than the bounce, and has come to rest by the shot\'s end', () => {
    let lowest = Infinity, highest = -Infinity;
    for (let f = seats; f < s09.endFrame; f += 1) {
      const tau = (f - seats) / fps;
      const above = lookAt(f).topperAbove;
      expect(above, `frame ${f}`).toBeCloseTo(draftY(tau), 12);
      // Never past the bounce's own depth as it has died by then, under or over.
      expect(Math.abs(above), `frame ${f}`).toBeLessThanOrEqual(STAR_FALL.bounce * Math.exp(-STAR_FALL.bounceRate * tau) + 1e-15);
      expect(above, `frame ${f}`).toBeGreaterThanOrEqual(-STAR_FALL.bounce);
      lowest = Math.min(lowest, above);
      highest = Math.max(highest, above);
    }
    // The sum's own lowest point is where 28 cos(28 tau) = 7 sin(28 tau), tan(28 tau) = 4: tau = atan(4) / 28 =
    // 0.047 s, between the first and the second frame after the seat, and there it is
    // -0.03 * exp(-7 * 0.047) * sin(atan(4)) = -0.0209 m. No frame is under that, and the lowest frame is near it.
    const turnAt = Math.atan(4) / 28;
    const deepest = -0.03 * Math.exp(-7 * turnAt) * Math.sin(Math.atan(4));
    expect(turnAt * fps).toBeGreaterThan(1);
    expect(turnAt * fps).toBeLessThan(2);
    expect(deepest).toBeCloseTo(-0.0209, 4);
    expect(lowest).toBeGreaterThanOrEqual(deepest);
    expect(lowest).toBeLessThan(deepest * 0.9);
    // It dips first: under its seat on the first frame after it. Then it springs over the seat, by less than it dipped.
    expect(lookAt(seats + 1).topperAbove).toBeLessThan(0);
    expect(highest).toBeGreaterThan(0.005);
    expect(highest).toBeLessThan(-lowest);
    // After the bounce: on the shot's last frame, 29 frames on, the bounce has died to 0.03 * exp(-7 * 29 / 30) =
    // 0.000035 m at the most, a thirtieth of a millimetre.
    expect(0.03 * Math.exp((-7 * 29) / 30)).toBeLessThan(0.00004);
    expect(Math.abs(lookAt(s09.endFrame - 1).topperAbove)).toBeLessThan(0.00004);
  });

  it('turns as it comes down, 9 radians from the first frame to the seat, and is still from there', () => {
    // 9 * 1 * 1 = 9 on frame 780; 9 * 0.5 * 0.5 = 2.25 on frame 795; nothing from the seat on.
    expect(lookAt(780).topperTurn).toBeCloseTo(9, 12);
    expect(lookAt(795).topperTurn).toBeCloseTo(2.25, 12);
    for (let f = s09.startFrame; f < seats; f += 1) {
      expect(lookAt(f).topperTurn, `frame ${f}`).toBeCloseTo(draftSpin((f - seats) / fps), 12);
      expect(lookAt(f).topperTurn, `frame ${f}`).toBeGreaterThan(0);
      if (f > s09.startFrame) expect(lookAt(f).topperTurn, `frame ${f}`).toBeLessThan(lookAt(f - 1).topperTurn);
    }
    for (let f = seats; f < s09.endFrame; f += 1) expect(lookAt(f).topperTurn, `frame ${f}`).toBe(0);
  });

  it('is nowhere before S09, and after it the bounce goes on by the film\'s own seconds, less than a hair', () => {
    for (let f = 0; f < s09.startFrame; f += 1) {
      const look = lookAt(f);
      expect(look.topper, `frame ${f}`).toBe(false);
      expect(look.topperAbove, `frame ${f}`).toBe(0);
      expect(look.topperTurn, `frame ${f}`).toBe(0);
    }
    const s11 = timeline.shots.find((s) => s.code === 'S11')!;
    let withStar = 0;
    for (let f = s09.endFrame; f < timeline.frames; f += 1) {
      const look = lookAt(f);
      expect(look.topperTurn, `frame ${f}`).toBe(0);
      if (!look.topper) { expect(look.topperAbove, `frame ${f}`).toBe(0); continue; }
      withStar += 1;
      const tau = (f - seats) / fps;
      expect(look.topperAbove, `frame ${f}`).toBeCloseTo(draftY(tau), 12);
      expect(Math.abs(look.topperAbove), `frame ${f}`).toBeLessThanOrEqual(STAR_FALL.bounce * Math.exp(-STAR_FALL.bounceRate * tau) + 1e-15);
      // From S11 on, five seconds after the seat: 0.03 * exp(-35) = 2e-17 m at the most.
      if (f >= s11.startFrame) expect(Math.abs(look.topperAbove), `frame ${f}`).toBeLessThan(1e-15);
    }
    expect((s11.startFrame - seats) / fps).toBe(5);
    expect(0.03 * Math.exp(-35)).toBeLessThan(1e-15);
    expect(withStar).toBeGreaterThan(0);
    // S10, the shot after: 0.03 * exp(-7) = 0.000027 m at the most on its first frame.
    expect(Math.abs(lookAt(s09.endFrame).topperAbove)).toBeLessThan(0.03 * Math.exp(-7) + 1e-15);
  });

  it('is the same each time: a film built again, asked backwards, gives every frame of the shot the same height and turn', () => {
    const again = createFilmDriver(config, buildTimeline(shots as unknown as ShotsFile, config));
    for (let f = s09.endFrame - 1; f >= s09.startFrame; f -= 1) {
      const a = lookAt(f), b = again(f / fps).look;
      expect(b.topperAbove, `frame ${f}`).toBe(a.topperAbove);
      expect(b.topperTurn, `frame ${f}`).toBe(a.topperTurn);
      const tau = (f - seats) / fps;
      expect(starFall(tau, own.from)).toEqual(starFall(tau, own.from));
      // The same sum from the height the room gives (the look's own seconds differ from these in the last digit).
      expect(starFall(tau, own.from).above).toBeCloseTo(a.topperAbove, 12);
    }
  });

  it('is drawn there by the scene: the star and its fixing raised by the height and turned by the turn about the trunk\'s line, and on the seat in the app', () => {
    const b = createBlockout(config, firstView(config.catalogue, config.defaults, config.seed));
    b.film = driver;
    /** The topper's meshes, with where each stands in the world, and the group that holds them. */
    const star = (): { at: Map<string, V3>; group: THREE.Object3D | null } => {
      b.scene.updateMatrixWorld(true);
      const at = new Map<string, V3>();
      let group: THREE.Object3D | null = null;
      b.scene.traverse((o) => {
        if (o.userData.part !== 'topper' || !(o as THREE.Mesh).isMesh) return;
        const e = o.matrixWorld.elements;
        at.set(o.name, [e[12]!, e[13]!, e[14]!]);
        group = o.parent;
      });
      return { at, group };
    };
    b.setTime((s09.startFrame - 1) / fps);
    expect(star().at.size).toBe(0);
    // Seated, on the frame the star seats: where the trim part stands it.
    b.setTime(seats / fps);
    const seated = star();
    expect([...seated.at.keys()].sort()).toEqual(['topper Gold Star (stand-in)', 'topper fixing (stand-in)']);
    const first = driver(seats / fps);
    const tree = treeOf(first.design.species, first.design.heightFt, config.seed);
    const top = topperBox(tree, first.design.topper, first.design.topperSize);
    expect(seated.at.get('topper Gold Star (stand-in)')![1]).toBeCloseTo((top.top + top.bottom) / 2, 9);
    for (let f = s09.startFrame; f < s09.endFrame; f += 1) {
      b.setTime(f / fps);
      const look = b.filmFrame!.look;
      const now = star();
      expect(now.at.size, `frame ${f}`).toBe(2);
      for (const [name, p] of now.at) {
        const rest = seated.at.get(name)!;
        // Both stand on the trunk's line, so the turn moves neither aside: only up, by the height.
        expect(p[0], `${name}, frame ${f}`).toBeCloseTo(rest[0], 9);
        expect(p[2], `${name}, frame ${f}`).toBeCloseTo(rest[2], 9);
        expect(p[1] - rest[1], `${name}, frame ${f}`).toBeCloseTo(look.topperAbove, 9);
      }
      expect(now.group!.rotation.y, `frame ${f}`).toBe(look.topperTurn);
      expect(now.group!.rotation.x, `frame ${f}`).toBe(0);
      expect(now.group!.rotation.z, `frame ${f}`).toBe(0);
      // The same part all the way down: it is not built again on the frame it lights.
      expect(now.group, `frame ${f}`).toBe(seated.group);
    }
    // In the app, with no film, the star is on its seat and not turned, whatever the film drew last.
    b.setTime(s09.startFrame / fps);
    expect(star().group!.position.y).toBeCloseTo(own.from, 12);
    expect(own.from).toBeCloseTo(0.24, 12);
    b.film = null;
    b.setTime(s09.startFrame / fps);
    const app = star();
    expect(app.group!.position.y).toBe(0);
    expect(app.group!.rotation.y).toBe(0);
    expect(app.at.get('topper Gold Star (stand-in)')![1]).toBeCloseTo((top.top + top.bottom) / 2, 9);
  });

  for (const heightFt of HEIGHTS) {
    it(`${heightFt} ft: the whole star is inside the frame from the shot's first frame and comes down the picture to its place`, () => {
      const { driver: film, s09: shot, seats: lit } = filmAt(heightFt);
      const first = film(shot.startFrame / fps);
      const tree = treeOf(first.design.species, first.design.heightFt, config.seed);
      const top = topperBox(tree, first.design.topper, first.design.topperSize);
      const mid = (top.bottom + top.top) / 2;
      let before = -Infinity;
      for (let f = shot.startFrame; f <= lit; f += 1) {
        const fr = film(f / fps);
        const down = (h: number): number => placeInFilmFrame(fr.camera, ASPECT, [0, h + fr.look.topperAbove, 0])!.y;
        // Its top is under the top edge and its foot over the bottom edge: the star is in the picture, whole.
        expect(down(top.top), `frame ${f}`).toBeGreaterThan(0);
        expect(down(top.bottom), `frame ${f}`).toBeLessThan(1);
        // And lower in the picture on every frame until it is on its seat, 0.34 of the height down.
        expect(down(mid), `frame ${f}`).toBeGreaterThan(before);
        before = down(mid);
      }
      expect(before).toBeCloseTo(STAR_DOWN, 6);
      // On the first frame its middle stands over its seat's place by a travel that is seen. On the 6 ft tree,
      // with the draft's 0.55 m: at least 0.15 of the frame's height, 81 px at 540 high. On the 7.5 ft tree, whose
      // star starts 0.24 m up under the ceiling: at least 0.06 of it, 32 px, and less than the short tree's, which
      // is the known difference from the draft.
      const start = film(shot.startFrame / fps);
      const from = placeInFilmFrame(start.camera, ASPECT, [0, mid + start.look.topperAbove, 0])!.y;
      expect(0.15 * 540).toBe(81);
      expect(0.06 * 540).toBeCloseTo(32.4, 9);
      if (heightFt === 6) expect(STAR_DOWN - from).toBeGreaterThan(0.15);
      else {
        expect(STAR_DOWN - from).toBeGreaterThan(0.06);
        expect(STAR_DOWN - from).toBeLessThan(0.15);
      }
    });
  }
});
