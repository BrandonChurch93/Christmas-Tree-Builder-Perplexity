import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { growTree, hangPoint, reachAt, HANG_MIN_GAP, SKIRT_DROP, type GrownTree } from '../src/world/tree/grow';
import { strandReach } from '../src/world/lights/strand';
import { ROOM_SIZE, TREE_CLEARANCE } from '../src/world/rooms/plan';
import { buildStandInOrnaments, ornamentCentre, ornamentShape, ORNAMENT_HOOK, ORNAMENT_SHAPES, ORNAMENT_WIDTH, type OrnamentSpec } from '../src/world/ornaments/standin';
import {
  baseEdge, baseHeightAt, baseProfile, buildStandInBase, buildStandInGarland, buildStandInGifts, buildStandInTopper, cascadeStrands,
  CASCADE_APART, GARLAND_FLOATS, GARLAND_OUT, GARLAND_PIECES, GIFT_GAP, layNamedGarland, packGifts, STAND, TOPPER_HEIGHT, TOPPER_SEAT, TOPPER_SHAPES, topperBox,
  type Gift,
} from '../src/world/trim/standin';

const config = raw as unknown as Config;
const cat = config.catalogue;
const trees: GrownTree[] = cat.species.flatMap((s) => cat.heightsFt.map((h) => growTree(s.id, h, config.seed)));
const tall = trees.find((t) => t.species === 'fraser' && t.heightFt === 7.5)!;
const label = (t: GrownTree): string => `${t.species} ${t.heightFt} ft`;

/** The box an instance fills in the world. */
function instanceBox(mesh: THREE.InstancedMesh, i: number): THREE.Box3 {
  const m = new THREE.Matrix4();
  mesh.getMatrixAt(i, m);
  mesh.geometry.computeBoundingBox();
  return mesh.geometry.boundingBox!.clone().applyMatrix4(m);
}

function flagged(group: THREE.Object3D, part: string): void {
  expect(group.userData.standIn).toBe(true);
  expect(group.userData.part).toBe(part);
  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) expect(o.userData.standIn, o.name).toBe(true);
  });
}

describe('the stand-in ornaments', () => {
  it('has a width for every size and a shape for every family in the catalogue', () => {
    expect(ORNAMENT_WIDTH).toEqual({ Small: 0.05, Medium: 0.067, Large: 0.09 });
    for (const size of cat.ornamentSizes) expect(ORNAMENT_WIDTH[size], size).toBeGreaterThan(0);
    for (const f of cat.ornamentFamilies) {
      const shape = ORNAMENT_SHAPES[f.id];
      expect(shape, f.id).toBeDefined();
      expect(Math.max(shape!.size[0], shape!.size[2]), f.id).toBeLessThanOrEqual(1);
    }
  });

  it('draws each one at its real size, straight below its hang point, in its colour', () => {
    const specs: OrnamentSpec[] = [];
    for (let at = 0; at < tall.hangCount; at += 1) {
      specs.push({ at, family: cat.ornamentFamilies[at % cat.ornamentFamilies.length]!.id, size: cat.ornamentSizes[at % cat.ornamentSizes.length]!, colour: cat.colours[at % cat.colours.length]![1]! });
    }
    const built = buildStandInOrnaments(tall, specs);
    flagged(built.group, 'ornaments');
    expect(built.count).toBe(tall.hangCount);
    expect(built.meshes).toBe(cat.ornamentFamilies.length + 1);
    let seen = 0;
    const colour = new THREE.Color();
    for (const mesh of built.group.children as THREE.InstancedMesh[]) {
      const family = mesh.userData.family as string;
      if (family === 'pin') {
        expect(mesh.count).toBe(tall.hangCount);
        // Each pin runs from one hang point straight down to the top of the ornament below it, and every hang point has one.
        const pinned = new Set<number>();
        for (let i = 0; i < mesh.count; i += 1) {
          const box = instanceBox(mesh, i);
          const top = new THREE.Vector3((box.max.x + box.min.x) / 2, box.max.y, (box.max.z + box.min.z) / 2);
          let nearest = Infinity;
          let which = -1;
          for (const s of specs) {
            const d = top.distanceTo(hangPoint(tall, s.at) as unknown as THREE.Vector3);
            if (d < nearest) {
              nearest = d;
              which = s.at;
            }
          }
          expect(nearest, `pin ${i}`).toBeLessThan(1e-5);
          expect(box.max.y - box.min.y, `pin ${i}`).toBeCloseTo(ORNAMENT_HOOK, 5);
          expect(box.max.x - box.min.x, `pin ${i}`).toBeLessThan(0.005);
          pinned.add(which);
        }
        expect(pinned.size).toBe(tall.hangCount);
        continue;
      }
      const mine = specs.filter((s) => s.family === family);
      expect(mesh.count, family).toBe(mine.length);
      const shape = ornamentShape(family);
      mine.forEach((s, i) => {
        const box = instanceBox(mesh, i);
        const w = ORNAMENT_WIDTH[s.size]!;
        const p = hangPoint(tall, s.at);
        expect(box.max.x - box.min.x, `${family} ${s.size} across`).toBeCloseTo(w * shape.size[0], 5);
        expect(box.max.y - box.min.y, `${family} ${s.size} down`).toBeCloseTo(w * shape.size[1], 5);
        expect(box.max.z - box.min.z, `${family} ${s.size} through`).toBeCloseTo(w * shape.size[2], 5);
        // Its top hangs one hook below the hang point, and its middle is straight below it.
        expect(box.max.y).toBeCloseTo(p.y - ORNAMENT_HOOK, 5);
        expect((box.max.x + box.min.x) / 2).toBeCloseTo(p.x, 5);
        expect((box.max.z + box.min.z) / 2).toBeCloseTo(p.z, 5);
        const c = ornamentCentre(tall, s);
        expect((box.max.y + box.min.y) / 2).toBeCloseTo(c[1], 5);
        mesh.getColorAt(i, colour);
        expect(`#${colour.getHexString().toUpperCase()}`).toBe(s.colour.toUpperCase());
        seen += 1;
      });
    }
    expect(seen).toBe(tall.hangCount);
    expect(built.triangles).toBeGreaterThan(tall.hangCount * 8);
    built.dispose();
  });

  it('never lets two small ornaments touch, on any tree, even with every hang point taken', () => {
    expect(HANG_MIN_GAP).toBeGreaterThan(ORNAMENT_WIDTH.Small!);
    for (const tree of trees) {
      const centres = Array.from({ length: tree.hangCount }, (_, at) => ornamentCentre(tree, { at, family: 'glass', size: 'Small' }));
      let nearest = Infinity;
      for (let i = 0; i < centres.length; i += 1) {
        for (let j = i + 1; j < centres.length; j += 1) {
          nearest = Math.min(nearest, Math.hypot(centres[i]![0] - centres[j]![0], centres[i]![1] - centres[j]![1], centres[i]![2] - centres[j]![2]));
        }
      }
      expect(nearest, label(tree)).toBeGreaterThan(ORNAMENT_WIDTH.Small!);
    }
  });

  it('leaves out an ornament whose hang point is not on the tree, and falls back for a family it does not know', () => {
    const spec = { family: 'glass', size: 'Medium', colour: '#B3121E' };
    const built = buildStandInOrnaments(tall, [{ ...spec, at: -1 }, { ...spec, at: tall.hangCount }, { ...spec, at: 2.5 }, { ...spec, at: 7 }, { ...spec, at: 9, family: 'unknown' }]);
    expect(built.count).toBe(2);
    expect((built.group.children as THREE.InstancedMesh[]).map((m) => [m.userData.family, m.count])).toEqual([['glass', 2], ['pin', 2]]);
    built.dispose();
    const none = buildStandInOrnaments(tall, []);
    expect([none.count, none.meshes, none.triangles]).toEqual([0, 0, 0]);
  });
});

describe('the stand-in garland', () => {
  const rowsToTry = [cat.garlandRows.min, cat.garlandRows.default, cat.garlandRows.max];

  it('has a piece for every garland in the catalogue', () => {
    for (const g of cat.garlands) expect(GARLAND_PIECES[g], g).toBeDefined();
  });

  it('lies on the outline of the tree, outside the strand, for every garland, drape, row count and tree', () => {
    for (const tree of trees) {
      for (const g of cat.garlands) {
        const piece = GARLAND_PIECES[g]!;
        for (const drape of cat.garlandDrapes) {
          let before = 0;
          for (const rows of rowsToTry) {
            const run = layNamedGarland(tree, g, drape, rows);
            const what = `${label(tree)}, ${g}, ${drape}, ${rows} rows`;
            expect(run.count, what).toBeGreaterThan(20);
            expect(run.pieces.length).toBe(run.count * GARLAND_FLOATS);
            expect(run.runs, what).toBe(drape === 'Swag' ? rows : drape === 'Cascade' ? cascadeStrands(rows) : 1);
            // More rows is more garland.
            expect(run.length, what).toBeGreaterThan(before * 1.2);
            before = run.length;
            let worst = Infinity;
            let off = 0;
            for (let i = 0; i < run.count; i += 1) {
              const o = i * GARLAND_FLOATS;
              const y = run.pieces[o + 1]!;
              const r = Math.hypot(run.pieces[o]!, run.pieces[o + 2]!);
              expect(y).toBeGreaterThanOrEqual(tree.lowest);
              expect(y).toBeLessThanOrEqual(tree.highest);
              off = Math.max(off, Math.abs(r - (reachAt(tree, y) + GARLAND_OUT)));
              // Its inner side clears the wire, and a bulb that sits off the wire by its 12 mm.
              worst = Math.min(worst, r - piece.size[2] / 2 - (strandReach(tree, y) + 0.012));
              expect(Math.hypot(run.pieces[o + 3]!, run.pieces[o + 4]!, run.pieces[o + 5]!)).toBeCloseTo(1, 5);
            }
            // A piece is set between two close points of the line, so it may sit a hair inside the outline.
            expect(off, what).toBeLessThan(1e-4);
            expect(worst, what).toBeGreaterThan(0.02);
          }
        }
      }
    }
  });

  it('winds a spiral once round the tree for each row', () => {
    for (const rows of rowsToTry) {
      const run = layNamedGarland(tall, 'Wood Beads', 'Spiral', rows);
      let turned = 0;
      let last = Math.atan2(run.pieces[0]!, run.pieces[2]!);
      for (let i = 1; i < run.count; i += 1) {
        const a = Math.atan2(run.pieces[i * GARLAND_FLOATS]!, run.pieces[i * GARLAND_FLOATS + 2]!);
        let d = a - last;
        if (d > Math.PI) d -= 2 * Math.PI;
        if (d < -Math.PI) d += 2 * Math.PI;
        turned += d;
        last = a;
      }
      expect(turned / (2 * Math.PI), `${rows} rows`).toBeGreaterThan(rows - 0.1);
      expect(turned / (2 * Math.PI), `${rows} rows`).toBeLessThan(rows + 0.02);
    }
  });

  it('starts the strands of a cascade where the tree is wide enough to hold them side by side', () => {
    for (const tree of trees) {
      for (let rows = cat.garlandRows.min; rows <= cat.garlandRows.max; rows += 1) {
        const run = layNamedGarland(tree, 'Tinsel', 'Cascade', rows);
        if (run.count === 0) continue;
        expect(run.runs).toBe(cascadeStrands(rows));
        let top = -Infinity;
        let r = 0;
        for (let i = 0; i < run.count; i += 1) {
          const y = run.pieces[i * GARLAND_FLOATS + 1]!;
          if (y > top) {
            top = y;
            r = Math.hypot(run.pieces[i * GARLAND_FLOATS]!, run.pieces[i * GARLAND_FLOATS + 2]!);
          }
        }
        expect((2 * Math.PI * r) / cascadeStrands(rows), `${label(tree)}, ${rows} rows`).toBeGreaterThanOrEqual(CASCADE_APART - 1e-6);
      }
    }
  });

  it('never sets two pieces into each other, and gives the same garland twice', () => {
    for (const g of cat.garlands) {
      const piece = GARLAND_PIECES[g]!;
      for (const drape of cat.garlandDrapes) {
        for (const rows of [cat.garlandRows.default, cat.garlandRows.max]) {
          const run = layNamedGarland(tall, g, drape, rows);
          expect(Array.from(layNamedGarland(tall, g, drape, rows).pieces)).toEqual(Array.from(run.pieces));
          let nearest = Infinity;
          for (let i = 0; i < run.count; i += 1) {
            const a = i * GARLAND_FLOATS;
            for (let j = i + 1; j < run.count; j += 1) {
              const b = j * GARLAND_FLOATS;
              const d = Math.hypot(run.pieces[a]! - run.pieces[b]!, run.pieces[a + 1]! - run.pieces[b + 1]!, run.pieces[a + 2]! - run.pieces[b + 2]!);
              if (d < nearest) nearest = d;
            }
          }
          // Two pieces in a row are a piece and its gap apart, measured along the garland; straight across a curve is a hair less.
          expect(nearest, `${g}, ${drape}, ${rows} rows`).toBeGreaterThan(piece.size[0] * 0.97);
        }
      }
    }
  });

  it('builds one flagged mesh with a piece at every place', () => {
    const run = layNamedGarland(tall, 'Crystal Beads', 'Swag', 5);
    const built = buildStandInGarland(tall, 'Crystal Beads', 'Swag', 5);
    flagged(built.group, 'garland');
    expect(built.count).toBe(run.count);
    expect(built.meshes).toBe(1);
    const mesh = built.group.children[0] as THREE.InstancedMesh;
    expect(mesh.count).toBe(run.count);
    const m = new THREE.Matrix4();
    const x = new THREE.Vector3();
    const y = new THREE.Vector3();
    const z = new THREE.Vector3();
    for (let i = 0; i < run.count; i += 1) {
      const o = i * GARLAND_FLOATS;
      mesh.getMatrixAt(i, m);
      m.extractBasis(x, y, z);
      // The bead is its real size, at its place, and squared up to the garland: along it, then up, then out from the trunk.
      expect([x.length(), y.length(), z.length()].map((v) => Math.round(v * 1e6) / 1e6)).toEqual([0.014, 0.014, 0.014]);
      expect([m.elements[12]!, m.elements[13]!, m.elements[14]!].map((v) => Math.round(v * 1e5))).toEqual([run.pieces[o]!, run.pieces[o + 1]!, run.pieces[o + 2]!].map((v) => Math.round(v * 1e5)));
      expect(x.normalize().dot(new THREE.Vector3(run.pieces[o + 3]!, run.pieces[o + 4]!, run.pieces[o + 5]!))).toBeCloseTo(1, 4);
      expect(z.normalize().dot(new THREE.Vector3(run.pieces[o]!, 0, run.pieces[o + 2]!).normalize())).toBeGreaterThan(0.8);
      expect(Math.abs(x.dot(z)) + Math.abs(x.dot(y.normalize())) + Math.abs(y.dot(z))).toBeLessThan(1e-4);
    }
    built.dispose();
  });
});

describe('the stand-in topper', () => {
  it('has a shape for every topper and a height for every size in the catalogue, larger sizes taller', () => {
    for (const t of cat.toppers) expect(TOPPER_SHAPES[t], t).toBeDefined();
    const heights = cat.topperSizes.map((s) => TOPPER_HEIGHT[s]!);
    for (let i = 0; i < heights.length; i += 1) {
      expect(heights[i]).toBeGreaterThan(0);
      if (i > 0) expect(heights[i]).toBeGreaterThan(heights[i - 1]!);
    }
  });

  it('sits on the leader and covers its top, on every tree, under the ceiling', () => {
    for (const tree of trees) {
      for (const t of cat.toppers) {
        for (const size of cat.topperSizes) {
          const what = `${label(tree)}, ${t}, ${size}`;
          const box = topperBox(tree, t, size);
          expect(box.bottom, what).toBeCloseTo(tree.height - TOPPER_SEAT, 9);
          expect(box.top, what).toBeLessThan(ROOM_SIZE.height - 0.03);
          const built = buildStandInTopper(tree, t, size);
          flagged(built.group, 'topper');
          expect(built.meshes).toBe(2);
          const [body, fixing] = built.group.children as THREE.Mesh[];
          const b = new THREE.Box3().setFromObject(body!);
          const f = new THREE.Box3().setFromObject(fixing!);
          // The body stands over the trunk line, its foot below the top of the leader and most of it above.
          expect(Math.abs(b.min.x + b.max.x), what).toBeLessThan(1e-6);
          expect(Math.abs(b.min.z + b.max.z), what).toBeLessThan(1e-6);
          expect(b.min.y, what).toBeCloseTo(box.bottom, 5);
          expect(b.max.y, what).toBeCloseTo(box.top, 5);
          expect(b.max.x - b.min.x, what).toBeCloseTo(box.width, 5);
          expect(b.max.y, what).toBeGreaterThan(tree.height + 0.5 * TOPPER_HEIGHT[size]! - TOPPER_SEAT);
          // The fixing runs down the leader from inside the body.
          expect(f.max.y, what).toBeGreaterThanOrEqual(b.min.y);
          expect(f.min.y, what).toBeLessThan(tree.height - TOPPER_SEAT - 0.02);
          expect(Math.abs(f.min.x + f.max.x) + Math.abs(f.min.z + f.max.z), what).toBeLessThan(1e-6);
          built.dispose();
        }
      }
    }
  });
});

describe('the stand-in base', () => {
  it('gives every base in the catalogue its own shape, which hides the stand and stays under the branches', () => {
    for (const tree of trees) {
      const colours = new Set<number>();
      for (const base of cat.bases) {
        const what = `${label(tree)}, ${base}`;
        const p = baseProfile(base, tree);
        colours.add(p.colour);
        expect(baseHeightAt(p, STAND.radius), what).toBeGreaterThanOrEqual(STAND.height);
        expect(baseHeightAt(p, 0), what).toBe(p.height);
        expect(baseHeightAt(p, baseEdge(p) + 0.001), what).toBe(0);
        expect(p.height, what).toBeLessThan(tree.lowest);
        // A collar or a crate is as tall at its edge as in its middle, so it must stay under the lowest branch tips.
        if (baseHeightAt(p, baseEdge(p) * 0.7) === p.height) expect(p.height, what).toBeLessThanOrEqual(tree.lowest - SKIRT_DROP);
        expect(baseEdge(p), what).toBeLessThan(TREE_CLEARANCE);
        const built = buildStandInBase(tree, base);
        flagged(built.group, 'base');
        const box = new THREE.Box3().setFromObject(built.group);
        expect(box.min.y, what).toBeCloseTo(0, 6);
        expect(box.max.y, what).toBeCloseTo(p.height, 6);
        expect(box.max.x, what).toBeCloseTo(p.kind === 'box' ? p.bottom : Math.max(p.bottom, p.top), 5);
        expect(Math.abs(box.min.x + box.max.x) + Math.abs(box.min.z + box.max.z), what).toBeLessThan(1e-6);
        built.dispose();
      }
      expect(colours.size).toBe(cat.bases.length);
    }
  });
});

/** The four corners of a gift's footprint on the floor, by the test's own sums. */
function corners(g: Gift, grow = 0): [number, number][] {
  const c = Math.cos(g.turn);
  const s = Math.sin(g.turn);
  const hw = g.width / 2 + grow;
  const hd = g.depth / 2 + grow;
  return ([[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]] as const).map(([lx, lz]) => [g.x + lx * c + lz * s, g.z - lx * s + lz * c]);
}

/** True when two turned footprints overlap: the separating line test on the sides of both. */
function overlap(a: [number, number][], b: [number, number][]): boolean {
  for (const shape of [a, b]) {
    for (let i = 0; i < 4; i += 1) {
      const p = shape[i]!;
      const q = shape[(i + 1) % 4]!;
      const nx = q[1] - p[1];
      const nz = p[0] - q[0];
      const span = (pts: [number, number][]): [number, number] => {
        const d = pts.map(([x, z]) => x * nx + z * nz);
        return [Math.min(...d), Math.max(...d)];
      };
      const [a0, a1] = span(a);
      const [b0, b1] = span(b);
      if (a1 < b0 || b1 < a0) return false;
    }
  }
  return true;
}

/** How near a gift's footprint comes to the trunk. */
function nearestToTrunk(g: Gift): number {
  const c = Math.cos(g.turn);
  const s = Math.sin(g.turn);
  // The trunk, seen from the gift's own sides.
  const lx = -g.x * c + g.z * s;
  const lz = -g.x * s - g.z * c;
  return Math.hypot(Math.max(Math.abs(lx) - g.width / 2, 0), Math.max(Math.abs(lz) - g.depth / 2, 0));
}

describe('the stand-in gifts', () => {
  it('stand outside the base, inside the clear floor, under the branch tips, and never cut into each other', () => {
    for (const tree of trees) {
      for (const base of cat.bases) {
        const edge = baseEdge(baseProfile(base, tree));
        for (let count = cat.gifts.min; count <= cat.gifts.max; count += 1) {
          const what = `${label(tree)}, ${base}, ${count} gifts`;
          const gifts = packGifts(tree, edge, count, config.seed);
          expect(gifts, what).toHaveLength(count);
          gifts.forEach((g, i) => {
            expect(nearestToTrunk(g), `${what}, gift ${i}`).toBeGreaterThanOrEqual(edge + GIFT_GAP - 1e-9);
            for (const [x, z] of corners(g)) expect(Math.hypot(x, z), `${what}, gift ${i}`).toBeLessThanOrEqual(TREE_CLEARANCE);
            expect(g.height, `${what}, gift ${i}`).toBeLessThanOrEqual(tree.lowest - SKIRT_DROP);
            expect(Math.min(g.width, g.depth, g.height)).toBeGreaterThan(0.05);
            // After the first, they go to its right and to its left in turn.
            if (i > 0) expect(Math.sign(g.x), `${what}, gift ${i}`).toBe(i % 2 === 1 ? 1 : -1);
            for (let j = i + 1; j < gifts.length; j += 1) {
              // Grown by half the gap each, they still do not overlap: so they stand at least the gap apart.
              expect(overlap(corners(g, GIFT_GAP / 2), corners(gifts[j]!, GIFT_GAP / 2)), `${what}, gifts ${i} and ${j}`).toBe(false);
              expect([g.width, g.depth, g.height]).not.toEqual([gifts[j]!.width, gifts[j]!.depth, gifts[j]!.height]);
            }
          });
          // The first stands in front of the tree; adding a gift never moves the ones already there.
          if (count > 0) {
            expect(gifts[0]!.z, what).toBeGreaterThan(edge);
            expect(Math.abs(gifts[0]!.x), what).toBeLessThan(1e-9);
            expect(packGifts(tree, edge, count - 1, config.seed), what).toEqual(gifts.slice(0, count - 1));
          }
        }
      }
    }
    const edge = baseEdge(baseProfile(cat.bases[0]!, tall));
    expect(packGifts(tall, edge, 4, config.seed)).toEqual(packGifts(tall, edge, 4, config.seed));
    expect(packGifts(tall, edge, 4, config.seed + 1)).not.toEqual(packGifts(tall, edge, 4, config.seed));
  });

  it('builds a box and two ribbons a gift, on the floor, where the rule put it', () => {
    const edge = baseEdge(baseProfile('Linen Skirt', tall));
    const gifts = packGifts(tall, edge, cat.gifts.max, config.seed);
    const paper = cat.papers[0]!;
    const built = buildStandInGifts(gifts, [paper[1], paper[2]]);
    flagged(built.group, 'gifts');
    expect([built.count, built.meshes]).toEqual([gifts.length, 2]);
    const [boxes, ribbons] = built.group.children as THREE.InstancedMesh[];
    expect([boxes!.count, ribbons!.count]).toEqual([gifts.length, gifts.length * 2]);
    const colour = new THREE.Color();
    gifts.forEach((g, i) => {
      const box = instanceBox(boxes!, i);
      const xs = corners(g).map((c) => c[0]);
      const zs = corners(g).map((c) => c[1]);
      expect(box.min.y).toBeCloseTo(0, 6);
      expect(box.max.y).toBeCloseTo(g.height, 5);
      expect(box.min.x).toBeCloseTo(Math.min(...xs), 5);
      expect(box.max.x).toBeCloseTo(Math.max(...xs), 5);
      expect(box.min.z).toBeCloseTo(Math.min(...zs), 5);
      expect(box.max.z).toBeCloseTo(Math.max(...zs), 5);
      // The box is turned the way the rule turned it: one named corner is where the test's own sums put it.
      const placed = new THREE.Matrix4();
      boxes!.getMatrixAt(i, placed);
      const corner = new THREE.Vector3(0.5, 0, 0.5).applyMatrix4(placed);
      expect(corner.x).toBeCloseTo(corners(g)[2]![0], 5);
      expect(corner.z).toBeCloseTo(corners(g)[2]![1], 5);
      boxes!.getColorAt(i, colour);
      expect(`#${colour.getHexString().toUpperCase()}`).toBe(paper[1].toUpperCase());
      ribbons!.getColorAt(i * 2 + 1, colour);
      expect(`#${colour.getHexString().toUpperCase()}`).toBe(paper[2].toUpperCase());
      for (const r of [instanceBox(ribbons!, i * 2), instanceBox(ribbons!, i * 2 + 1)]) {
        expect(r.min.y).toBeCloseTo(0, 6);
        expect(r.max.y).toBeGreaterThan(box.max.y);
        expect(r.max.y).toBeLessThan(box.max.y + 0.01);
      }
    });
    built.dispose();
    const none = buildStandInGifts([], [paper[1], paper[2]]);
    expect([none.count, none.meshes, none.triangles]).toEqual([0, 0, 0]);
  });
});
