// S12, the hero orbit, in the living room's plan (the lead's ruling 5a of Dec 12): the lens gives way, not the chair.
// On no frame of the shot does the armchair's box meet the tree's outline, from below its lowest branches to its
// top, and nothing of the hearth stands between the lens and the tree. Every frame is asked of the film's own
// driver; the pictures of the boxes and of the outline are worked out here, not read off a render.
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import { S12_ARC, placeInFilmFrame, type FilmCamera } from '../src/film/cameras';
import type { ShotsFile } from '../src/film/cut';
import { buildTimeline } from '../src/film/timeline';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { treeOf } from '../src/scenes/trees';
import { LOW_TOP } from '../src/scenes/clearance';
import { crownRings, type Ring } from '../src/scenes/whole';
import { inWorld, roomPlan, type RoomBox } from '../src/world/rooms/plan';
import { topperBox } from '../src/world/trim/standin';

type P = [number, number];
type V3 = [number, number, number];

const config = raw as unknown as Config;
const timeline = buildTimeline(shots as unknown as ShotsFile, config);
const driver = createFilmDriver(config, timeline);
const fps = config.film.fps;
const ASPECT = config.formats.hd.width / config.formats.hd.height;
const s12 = timeline.shots.find((s) => s.code === 'S12')!;
const plan = roomPlan('living');
const box = (name: string): RoomBox => plan.boxes.find((b) => b.name === name)!;

/** The convex hull of points in the picture, counter clockwise. */
function hull(points: P[]): P[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: P, a: P, b: P): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: P[]): P[] => {
    const out: P[] = [];
    for (const q of list) {
      while (out.length >= 2 && cross(out[out.length - 2]!, out[out.length - 1]!, q) <= 0) out.pop();
      out.push(q);
    }
    return out.slice(0, -1);
  };
  return half(p).concat(half(p.reverse()));
}

/**
 * How far apart two convex shapes are along the best line that parts them, in the picture's units; negative where
 * no edge of either parts them, which is where they meet.
 */
function apart(a: P[], b: P[]): number {
  let best = -Infinity;
  for (const [x, y] of [[a, b], [b, a]] as const) {
    for (let i = 0; i < x.length; i += 1) {
      const p = x[i]!;
      const q = x[(i + 1) % x.length]!;
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (!(l > 0)) continue;
      // The outward side of a counter clockwise edge.
      const n: P = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
      let near = Infinity;
      for (const v of y) near = Math.min(near, (v[0] - p[0]) * n[0] + (v[1] - p[1]) * n[1]);
      best = Math.max(best, near);
    }
  }
  return best;
}

/** A point in the picture, x across in frame heights and y down; every point asked for stands ahead of the lens. */
function picture(camera: FilmCamera, point: V3): P {
  const at = placeInFilmFrame(camera, ASPECT, point);
  expect(at, 'ahead of the lens').not.toBeNull();
  return [at!.x * ASPECT, at!.y];
}

/** The eight corners of a box of the plan, in the world. */
function corners(b: RoomBox): V3[] {
  const out: V3[] = [];
  for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) out.push(inWorld(plan, [b.at[0] + x * b.size[0], b.at[1] + y * b.size[1], b.at[2] + z * b.size[2]]));
  return out;
}

/** The twelve edges of a box, as pairs of its corners in the order `corners` gives them. */
const EDGES: [number, number][] = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

/** The part of a box that stands nearer the lens than the trunk: the box cut by the upright plane through the trunk, square to the lens's line over the floor. */
function nearPart(camera: FilmCamera, b: RoomBox): V3[] {
  const l = Math.hypot(camera.position[0], camera.position[2]);
  const toLens = (p: V3): number => (p[0] * camera.position[0] + p[2] * camera.position[2]) / l;
  const c = corners(b);
  const out: V3[] = c.filter((p) => toLens(p) > 0);
  for (const [i, j] of EDGES) {
    const [p, q] = [c[i]!, c[j]!];
    const [dp, dq] = [toLens(p), toLens(q)];
    if (dp > 0 === dq > 0) continue;
    const t = dp / (dp - dq);
    out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]);
  }
  return out;
}

/** The tree's outline in the picture: each band between two rings is a convex body, drawn as the hull of its rings. */
function outline(camera: FilmCamera, rings: readonly [Ring, Ring][]): P[][] {
  // A ring is drawn with 32 corners that stand outside its circle, so the shape holds the whole circle.
  const N = 32;
  const out = 1 / Math.cos(Math.PI / N);
  return rings.map(([lo, hi]) => {
    const points: P[] = [];
    for (const ring of [lo, hi]) {
      for (let k = 0; k < N; k += 1) {
        const a = (k / N) * 2 * Math.PI;
        points.push(picture(camera, [Math.cos(a) * ring.r * out, ring.y, Math.sin(a) * ring.r * out]));
      }
    }
    return hull(points);
  });
}

describe('S12 in the living room\'s plan', () => {
  const first = driver(s12.startFrame / fps);
  const tree = treeOf(first.design.species, first.design.heightFt, config.seed);
  // From 0.03 m below the lowest branch tips (the crown's own pad) to the top of the topper the tree carries.
  const crown = crownRings(tree);
  const bands: [Ring, Ring][] = [];
  for (let i = 0; i + 1 < crown.length; i += 1) bands.push([crown[i]!, crown[i + 1]!]);
  const top = topperBox(tree, first.design.topper, first.design.topperSize);
  const topReach = Math.hypot(top.width, top.depth) / 2;
  bands.push([{ y: top.bottom, r: topReach }, { y: top.top, r: topReach }]);

  it('reads the outline from below the lowest branches to the top of the star', () => {
    expect(first.design.species).toBe('fraser');
    expect(crown[0]!.y).toBeLessThan(tree.lowest);
    expect(crown[0]!.y).toBeGreaterThan(0);
    expect(top.top).toBeGreaterThan(tree.height);
  });

  it('keeps the armchair\'s box off the tree\'s outline on every frame, and the wood stack\'s', () => {
    const least: Record<string, number> = { armchair: Infinity, 'wood stack': Infinity };
    for (let f = s12.startFrame; f < s12.endFrame; f += 1) {
      const frame = driver(f / fps);
      expect(frame.design.species).toBe(first.design.species);
      expect(frame.design.heightFt).toBe(first.design.heightFt);
      const tree2d = outline(frame.camera, bands);
      for (const name of Object.keys(least)) {
        const shape = hull(corners(box(name)).map((p) => picture(frame.camera, p)));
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

  it('lets nothing of the hearth stand between the lens and the tree', () => {
    // The slab's top is 0.10 m (row 73), under the lowest band of the outline, which starts 0.03 m below the lowest
    // branch tips at 0.188 m: no band spans it, so the slab is held clear of every band. A slab that reaches into
    // that band is let off that one band and no other.
    const slabTop = box('hearth slab').at[1] + box('hearth slab').size[1] / 2;
    expect(slabTop).toBeLessThanOrEqual(LOW_TOP);
    const over = bands.map(([lo, hi]) => lo.y > slabTop && hi.y > slabTop);
    expect(over.filter((o) => !o).length).toBe(slabTop > Math.min(...bands.flatMap(([lo, hi]) => [lo.y, hi.y])) ? 1 : 0);
    for (let f = s12.startFrame; f < s12.endFrame; f += 1) {
      const frame = driver(f / fps);
      const tree2d = outline(frame.camera, bands);
      for (const name of ['hearth', 'hearth slab', 'mantel', 'fire tools', 'wood stack']) {
        const near = nearPart(frame.camera, box(name));
        if (near.length < 3) continue;
        const shape = hull(near.map((p) => picture(frame.camera, p)));
        tree2d.forEach((band, i) => {
          if (name === 'hearth slab' && !over[i]) return;
          expect(apart(shape, band), `${name}, frame ${f}`).toBeGreaterThan(0);
        });
      }
    }
  });

  it('keeps the lens, the height, the way and the presents, and gives the arc\'s size', () => {
    expect(s12.lens.focalMm).toBe(24);
    // What is clear of the chair and the hearth: 45 degrees, not under the 35 the ruling allows.
    expect(S12_ARC.to - S12_ARC.from).toBe(45);
    expect(S12_ARC.to - S12_ARC.from).toBeGreaterThanOrEqual(35);
    let before = -Infinity;
    let presents = 0;
    for (let f = s12.startFrame; f < s12.endFrame; f += 1) {
      const frame = driver(f / fps);
      expect(frame.camera.position[1]).toBe(0.3);
      const angle = (Math.atan2(frame.camera.position[0], frame.camera.position[2]) * 180) / Math.PI;
      expect(angle, `frame ${f}`).toBeGreaterThan(before);
      expect(angle).toBeGreaterThanOrEqual(S12_ARC.from - 1e-9);
      expect(angle).toBeLessThanOrEqual(S12_ARC.to + 1e-9);
      before = angle;
      if (frame.design.gifts > 0 && frame.design.base !== null) presents += 1;
    }
    expect(presents).toBe(s12.frames);
    // The move's words in the cut say the same number.
    const words = (shots as unknown as ShotsFile).shots.find((s) => s.code === 'S12')!.lens!.move;
    expect(words).toContain(`${S12_ARC.to - S12_ARC.from} degrees`);
  });
});
