// STAND-IN. Garland, topper, base and gifts as plain unlit shapes (kit/08-BUILD-ORDER.md, Phase 2).
// Only the fit rules of kit/02-SUBJECT.md are real here: the garland lies outside the lights, the topper covers the
// leader, the base hides the stand, gifts sit outside the base's edge and never cut into each other.
// Every size, colour and path number below is a first value, flagged STAND-IN. The real trimmings replace these in
// Phases 3 and 4. The garland does not yet keep clear of ornaments: that is settled with the placing rule.
import * as THREE from 'three';
import * as exact from '../../core/exact';
import { stream } from '../../core/random';
import { reachAt, SKIRT_DROP, type GrownTree } from '../tree/grow';
import { shadedStandIn, trianglesOf } from '../standinShade';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = [
  'tree-stand', 'garland-crystal-beads', 'topper-gold-star', 'base-linen-skirt', 'gifts', 'garland-wood-beads',
  'garland-popcorn', 'garland-tinsel', 'garland-velvet-ribbon', 'garland-plaid-ribbon', 'garland-drapes',
  'topper-lit-star', 'topper-angel', 'topper-velvet-bow', 'topper-snowflake', 'topper-glass-spire',
  'topper-punched-star', 'topper-starburst', 'base-velvet-skirt', 'base-basket-collar', 'base-zinc-collar',
  'base-wood-crate', 'base-fur-and-gifts', 'gift-papers',
] as const;

type Outline = Pick<GrownTree, 'species' | 'height' | 'reach' | 'lowest' | 'highest'>;

/** One stand-in part of the trimmings, as the scene holds it. */
export interface StandInPart {
  group: THREE.Group;
  triangles: number;
  meshes: number;
  /** How bright the unlit shapes are drawn: 1 is their own colour, 0 is dark. */
  setLevel(level: number): void;
  dispose(): void;
}

function part(name: string, extra: Record<string, unknown> = {}): { group: THREE.Group; material: THREE.MeshBasicMaterial } {
  const group = new THREE.Group();
  group.name = `${name} (stand-in)`;
  group.userData = { standIn: true, part: name, ...extra };
  return { group, material: new THREE.MeshBasicMaterial({ vertexColors: true }) };
}

function finish(group: THREE.Group, material: THREE.MeshBasicMaterial, geometries: THREE.BufferGeometry[], triangles: number): StandInPart {
  return {
    group,
    triangles,
    meshes: group.children.length,
    setLevel(level) {
      material.color.setScalar(level);
    },
    dispose() {
      for (const g of geometries) g.dispose();
      material.dispose();
    },
  };
}

// ---------------------------------------------------------------------------------------------- the garland

/** The garland rests this far outside the tips of the branches, so it lies outside the strand, which is inside them. */
export const GARLAND_OUT = 0.01;
/** The garland starts this far above the lowest whorl and ends this far below the highest. */
export const GARLAND_FOOT = 0.02;
export const GARLAND_HEAD = 0.05;
/** It is not laid where the branches reach less than this far from the trunk. */
export const GARLAND_THIN = 0.08;
/** A swag hangs from points about this far apart round the tree and dips this far between two of them. */
export const SWAG_SPAN = 0.32;
export const SWAG_DIP = 0.06;
/** A cascade is this many strands for a number of rows, each turning this share of a turn on its way down. */
export const cascadeStrands = (rows: number): number => rows + 3;
export const CASCADE_TURN = 0.3;
/** Two strands of a cascade start at least this far apart round the tree. */
export const CASCADE_APART = 0.07;

export interface GarlandPiece {
  shape: 'bead' | 'strip';
  /** Its size along the garland, up, and through, in metres. */
  size: readonly [number, number, number];
  /** The gap to the next piece. */
  gap: number;
  colours: readonly number[];
}

export const GARLAND_PIECES: Readonly<Record<string, GarlandPiece>> = {
  'Wood Beads': { shape: 'bead', size: [0.02, 0.02, 0.02], gap: 0.002, colours: [0xb08a5a] },
  'Crystal Beads': { shape: 'bead', size: [0.014, 0.014, 0.014], gap: 0.003, colours: [0xdfe8f0] },
  Popcorn: { shape: 'bead', size: [0.022, 0.02, 0.02], gap: 0.001, colours: [0xf2ead8] },
  Tinsel: { shape: 'strip', size: [0.04, 0.045, 0.012], gap: 0, colours: [0xc9ced6, 0xaab2bc] },
  'Velvet Ribbon': { shape: 'strip', size: [0.05, 0.05, 0.004], gap: 0, colours: [0x8e1b2a] },
  'Plaid Ribbon': { shape: 'strip', size: [0.05, 0.05, 0.004], gap: 0, colours: [0x7a2a2a, 0x1f4a34] },
};

export const GARLAND_FLOATS = 6; // x y z, then the way the garland runs there (unit length)

export interface GarlandRun {
  /** `count` pieces, `GARLAND_FLOATS` numbers each. */
  pieces: Float32Array;
  count: number;
  /** Metres of garland. */
  length: number;
  /** Separate lengths of garland: 1 for a spiral, one a row for a swag, the strands of a cascade. */
  runs: number;
  standIn: boolean;
  /** The drape and the rows it was laid by, as layGarland took them: a real piece that hangs otherwise than its stand-in reads them here (./beadRest.ts). */
  drape: string;
  rows: number;
}

function lengthOf(sample: (u: number) => [number, number, number], steps: number): number {
  let prev = sample(0);
  let run = 0;
  for (let i = 1; i <= steps; i += 1) {
    const p = sample(i / steps);
    run += exact.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]);
    prev = p;
  }
  return run;
}

/**
 * Sets pieces along a line, `spacing` apart, and returns the line's length. A closed line (a ring) takes a whole
 * number of pieces, spread a little wider than `spacing`, so its last piece never crowds its first.
 */
function walk(sample: (u: number) => [number, number, number], steps: number, spacing: number, closed: boolean, out: number[]): number {
  const length = lengthOf(sample, steps);
  const gap = closed ? length / Math.max(1, Math.floor(length / spacing)) : spacing;
  const pieces = closed ? Math.max(1, Math.floor(length / spacing)) : Math.max(0, Math.floor(length / spacing + 0.5));
  let prev = sample(0);
  let run = 0;
  let placed = 0;
  let next = gap / 2;
  for (let i = 1; i <= steps && placed < pieces; i += 1) {
    const p = sample(i / steps);
    const dx = p[0] - prev[0];
    const dy = p[1] - prev[1];
    const dz = p[2] - prev[2];
    const seg = exact.hypot(dx, dy, dz);
    while (seg > 0 && placed < pieces && next <= run + seg) {
      const t = (next - run) / seg;
      out.push(prev[0] + dx * t, prev[1] + dy * t, prev[2] + dz * t, dx / seg, dy / seg, dz / seg);
      placed += 1;
      next += gap;
    }
    run += seg;
    prev = p;
  }
  return length;
}

/**
 * Lays a garland on a tree: where each piece sits and which way the garland runs there.
 * Every piece is on the outline of the tree at its own height, `GARLAND_OUT` outside the tips.
 * The same tree, drape, rows and spacing always give the same garland.
 */
export function layGarland(tree: Outline, drape: string, rows: number, spacing: number): GarlandRun {
  const n = Number.isFinite(rows) ? Math.max(1, Math.round(rows)) : 1;
  const foot = tree.lowest + GARLAND_FOOT;
  // It stops where the tree is too thin to carry a garland outside its lights.
  let head = tree.highest - GARLAND_HEAD;
  while (head > foot + 0.1 && reachAt(tree, head) < GARLAND_THIN) head -= 0.005;
  head = Math.max(foot + 0.1, head);
  const at = (angle: number, y: number): [number, number, number] => {
    const yy = Math.min(head, Math.max(foot, y));
    const r = reachAt(tree, yy) + GARLAND_OUT;
    return [exact.sin(angle) * r, yy, exact.cos(angle) * r];
  };
  const out: number[] = [];
  let length = 0;
  let runs = 0;
  const step = Math.max(0.004, spacing);
  if (drape === 'Swag') {
    for (let k = 0; k < n; k += 1) {
      const y = foot + ((head - foot) * (k + 0.5)) / n;
      const round = 2 * Math.PI * (reachAt(tree, y) + GARLAND_OUT);
      const pins = Math.max(3, Math.round(round / SWAG_SPAN));
      const phase = k * 0.6180339887 * 2 * Math.PI;
      length += walk(
        (u) => {
          // A smooth dip between two points, level where it rests on them, so no piece is bent round a corner.
          const dip = exact.sin(Math.PI * u * pins);
          return at(phase + u * 2 * Math.PI, y - SWAG_DIP * dip * dip);
        },
        Math.max(48, Math.ceil(round / 0.004)),
        step,
        true,
        out,
      );
      runs += 1;
    }
  } else if (drape === 'Cascade') {
    const strands = cascadeStrands(n);
    // The strands start where the tree is wide enough to hold them side by side.
    let top = head;
    while (top > foot + 0.2 && 2 * Math.PI * (reachAt(tree, top) + GARLAND_OUT) < strands * CASCADE_APART) top -= 0.01;
    for (let k = 0; k < strands; k += 1) {
      const start = (k / strands) * 2 * Math.PI;
      length += walk((u) => at(start + u * CASCADE_TURN * 2 * Math.PI, top - (top - foot) * u), Math.ceil((top - foot) / 0.003), step, false, out);
      runs += 1;
    }
  } else {
    length += walk((u) => at(u * n * 2 * Math.PI, foot + (head - foot) * u), n * 900, step, false, out);
    runs = 1;
  }
  return { pieces: Float32Array.from(out), count: out.length / GARLAND_FLOATS, length, runs, standIn: true, drape, rows: n };
}

export function garlandPiece(garland: string): GarlandPiece {
  return GARLAND_PIECES[garland] ?? GARLAND_PIECES['Wood Beads']!;
}

/** Lays the named garland with its own spacing: the length of a piece and its gap. */
export function layNamedGarland(tree: Outline, garland: string, drape: string, rows: number): GarlandRun {
  const piece = garlandPiece(garland);
  return layGarland(tree, drape, rows, piece.size[0] + piece.gap);
}

export function buildStandInGarland(tree: Outline, garland: string, drape: string, rows: number): StandInPart & { count: number } {
  const { group, material } = part('garland', { garland, drape, rows });
  const piece = garlandPiece(garland);
  const run = layNamedGarland(tree, garland, drape, rows);
  const geometry = shadedStandIn(piece.shape === 'bead' ? new THREE.IcosahedronGeometry(0.5, 0) : new THREE.BoxGeometry(1, 1, 1));
  const mesh = new THREE.InstancedMesh(geometry, material, run.count);
  mesh.name = `garland ${garland} (stand-in)`;
  mesh.userData = { standIn: true, part: 'garland' };
  mesh.frustumCulled = false;
  const m = new THREE.Matrix4();
  const x = new THREE.Vector3();
  const y = new THREE.Vector3();
  const z = new THREE.Vector3();
  const scale = new THREE.Vector3(piece.size[0], piece.size[1], piece.size[2]);
  const colour = new THREE.Color();
  for (let i = 0; i < run.count; i += 1) {
    const o = i * GARLAND_FLOATS;
    const px = run.pieces[o]!;
    const py = run.pieces[o + 1]!;
    const pz = run.pieces[o + 2]!;
    x.set(run.pieces[o + 3]!, run.pieces[o + 4]!, run.pieces[o + 5]!);
    // Through the garland is out from the trunk, squared up to the way the garland runs.
    z.set(px, 0, pz);
    if (z.lengthSq() < 1e-12) z.set(0, 0, 1);
    z.normalize().addScaledVector(x, -z.dot(x));
    if (z.lengthSq() < 1e-12) z.set(0, 1, 0).addScaledVector(x, -x.y);
    z.normalize();
    y.crossVectors(z, x);
    mesh.setMatrixAt(i, m.makeBasis(x, y, z).scale(scale).setPosition(px, py, pz));
    mesh.setColorAt(i, colour.set(piece.colours[i % piece.colours.length]!));
  }
  group.add(mesh);
  return { ...finish(group, material, [geometry], trianglesOf(geometry) * run.count), count: run.count };
}

// ---------------------------------------------------------------------------------------------- the topper

/** How tall a topper of each size is, in metres, before its own shape stretches it. */
export const TOPPER_HEIGHT: Readonly<Record<string, number>> = { Small: 0.14, Medium: 0.19, Large: 0.25 };
/** The topper sits down over the top of the leader by this much, and its fixing reaches this far down the leader. */
export const TOPPER_SEAT = 0.04;
export const TOPPER_FIXING = 0.08;
const FIXING_WIDTH = 0.026;

export interface TopperShape {
  make: () => THREE.BufferGeometry;
  /** Its size across, up and through, in topper heights. */
  size: readonly [number, number, number];
  colour: number;
}

const star = (): THREE.BufferGeometry => new THREE.OctahedronGeometry(0.5, 0);

export const TOPPER_SHAPES: Readonly<Record<string, TopperShape>> = {
  'Gold Star': { make: star, size: [1, 1, 0.3], colour: 0xd9ae6a },
  'Lit Star': { make: star, size: [1, 1, 0.3], colour: 0xffe2a0 },
  Angel: { make: () => new THREE.ConeGeometry(0.5, 1, 8), size: [0.6, 1, 0.6], colour: 0xf0e6d2 },
  'Velvet Bow': { make: () => new THREE.BoxGeometry(1, 1, 1), size: [1.2, 0.6, 0.35], colour: 0x8e1b2a },
  Snowflake: { make: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 12).rotateX(Math.PI / 2), size: [1, 1, 0.12], colour: 0xe8eef5 },
  'Glass Spire': { make: star, size: [0.3, 1.5, 0.3], colour: 0xcfd8e0 },
  'Punched Star': { make: star, size: [1, 1, 0.3], colour: 0xb8b8b0 },
  Starburst: { make: () => new THREE.OctahedronGeometry(0.5, 1), size: [1, 1, 1], colour: 0xd9ae6a },
};

export function topperShape(topper: string): TopperShape {
  return TOPPER_SHAPES[topper] ?? TOPPER_SHAPES['Gold Star']!;
}

/** Where a topper stands on a tree: its foot, its top and its width, in metres. Its foot is below the top of the leader. */
export function topperBox(tree: Pick<GrownTree, 'height'>, topper: string, size: string): { bottom: number; top: number; width: number; depth: number } {
  const h = TOPPER_HEIGHT[size] ?? TOPPER_HEIGHT.Medium!;
  const shape = topperShape(topper);
  const bottom = tree.height - TOPPER_SEAT;
  return { bottom, top: bottom + h * shape.size[1], width: h * shape.size[0], depth: h * shape.size[2] };
}

export function buildStandInTopper(tree: Pick<GrownTree, 'height'>, topper: string, size: string): StandInPart {
  const { group, material } = part('topper', { topper, size });
  const shape = topperShape(topper);
  const box = topperBox(tree, topper, size);
  const body = shadedStandIn(shape.make());
  const bodyMesh = new THREE.Mesh(body, material);
  bodyMesh.name = `topper ${topper} (stand-in)`;
  bodyMesh.scale.set(box.width, box.top - box.bottom, box.depth);
  bodyMesh.position.set(0, (box.top + box.bottom) / 2, 0);
  const fixing = shadedStandIn(new THREE.BoxGeometry(1, 1, 1));
  const fixingMesh = new THREE.Mesh(fixing, material);
  fixingMesh.name = 'topper fixing (stand-in)';
  fixingMesh.scale.set(FIXING_WIDTH, TOPPER_FIXING + TOPPER_SEAT, FIXING_WIDTH);
  fixingMesh.position.set(0, tree.height - TOPPER_FIXING + (TOPPER_FIXING + TOPPER_SEAT) / 2 - TOPPER_SEAT, 0);
  for (const mesh of [bodyMesh, fixingMesh]) {
    mesh.userData = { standIn: true, part: 'topper' };
    group.add(mesh);
  }
  // A plain mesh has no colour of its own to set, so the shade is tinted once, here.
  for (const g of [body, fixing]) {
    const c = g.getAttribute('color');
    const tint = new THREE.Color(g === body ? shape.colour : 0x6b5a3c);
    for (let i = 0; i < c.count; i += 1) c.setXYZ(i, c.getX(i) * tint.r, c.getY(i) * tint.g, c.getZ(i) * tint.b);
  }
  return finish(group, material, [body, fixing], trianglesOf(body) + trianglesOf(fixing));
}

// ---------------------------------------------------------------------------------------------- the base

/** The tree's stand, which the base must hide: how far it reaches from the trunk and how tall it is. Not drawn yet. */
export const STAND = { radius: 0.24, height: 0.1 } as const;

export interface BaseProfile {
  kind: 'round' | 'box';
  /** Round: its radius on the floor and at its top. Box: half its side. */
  bottom: number;
  top: number;
  height: number;
  colour: number;
}

/** The plain shape of each base. A collar or a crate is as tall as the tree's lowest branches allow. */
export function baseProfile(base: string, tree: Pick<GrownTree, 'lowest'>): BaseProfile {
  const collar = Math.min(0.26, Math.max(STAND.height + 0.01, tree.lowest - SKIRT_DROP - 0.02));
  switch (base) {
    case 'Velvet Skirt':
      return { kind: 'round', bottom: 0.55, top: 0.09, height: 0.16, colour: 0x7a1626 };
    case 'Basket Collar':
      return { kind: 'round', bottom: 0.27, top: 0.31, height: collar, colour: 0xa87f4f };
    case 'Zinc Collar':
      return { kind: 'round', bottom: 0.29, top: 0.29, height: collar, colour: 0x8f979c };
    case 'Wood Crate':
      return { kind: 'box', bottom: 0.27, top: 0.27, height: collar, colour: 0x8a6a45 };
    case 'Fur and Gifts':
      return { kind: 'round', bottom: 0.6, top: 0.12, height: 0.16, colour: 0xece6da };
    default:
      return { kind: 'round', bottom: 0.55, top: 0.09, height: 0.16, colour: 0xd8cdb8 };
  }
}

/** How far a base reaches from the trunk on the floor, at its farthest. Gifts stay outside this. */
export function baseEdge(p: BaseProfile): number {
  return p.kind === 'box' ? p.bottom * Math.SQRT2 : Math.max(p.bottom, p.top);
}

/** How high a base stands over the floor at a distance from the trunk, taking its nearest side. 0 outside it. */
export function baseHeightAt(p: BaseProfile, r: number): number {
  if (p.kind === 'box') return r <= p.bottom ? p.height : 0;
  if (r <= Math.min(p.bottom, p.top)) return p.height;
  if (r >= p.bottom) return 0;
  return (p.height * (p.bottom - r)) / (p.bottom - p.top);
}

export function buildStandInBase(tree: Pick<GrownTree, 'lowest'>, base: string): StandInPart {
  const { group, material } = part('base', { base });
  const p = baseProfile(base, tree);
  const geometry = shadedStandIn(
    p.kind === 'box' ? new THREE.BoxGeometry(p.bottom * 2, p.height, p.bottom * 2) : new THREE.CylinderGeometry(p.top, p.bottom, p.height, 24),
  );
  const tint = new THREE.Color(p.colour);
  const c = geometry.getAttribute('color');
  for (let i = 0; i < c.count; i += 1) c.setXYZ(i, c.getX(i) * tint.r, c.getY(i) * tint.g, c.getZ(i) * tint.b);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = `base ${base} (stand-in)`;
  mesh.userData = { standIn: true, part: 'base' };
  mesh.position.set(0, p.height / 2, 0);
  group.add(mesh);
  return finish(group, material, [geometry], trianglesOf(geometry));
}

// ---------------------------------------------------------------------------------------------- the gifts

/** Gifts keep this far from the base's edge and from each other, and never sit closer to the trunk than the ring. */
export const GIFT_GAP = 0.02;
export const GIFT_RING = 0.5;
/** The most gifts the rule is made for (`catalogue.gifts.max`). Each has its own size whatever the count. */
export const GIFT_SIZES = 8;
const RIBBON_WIDTH = 0.022;
const RIBBON_PROUD = 0.004;

export interface Gift {
  /** The middle of its footprint on the floor. */
  x: number;
  z: number;
  /** Its turn about the upright, in radians. */
  turn: number;
  width: number;
  depth: number;
  height: number;
}

/**
 * The packing rule. Gifts stand on the floor in front of the tree, outside the base's edge, the first in the middle
 * and the next ones to its right and left in turn, so adding a gift never moves the ones already there.
 * Each keeps to its own wedge of floor, wide enough for it at any turn, so no two can touch.
 * A gift is never taller than the lowest branch tips, since it may stand under them.
 */
export function packGifts(tree: Pick<GrownTree, 'lowest'>, edge: number, count: number, seed: number): Gift[] {
  const n = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  const rng = stream(seed, 'gifts');
  const tallest = Math.max(0.09, Math.min(0.24, tree.lowest - SKIRT_DROP - 0.02));
  const inner = Math.max(edge + GIFT_GAP, GIFT_RING);
  const gifts: Gift[] = [];
  let right = 0;
  let left = 0;
  for (let i = 0; i < n; i += 1) {
    const width = rng.range(0.14, 0.26);
    const depth = rng.range(0.12, 0.2);
    const height = rng.range(0.07, tallest);
    const turn = rng.range(-0.5, 0.5);
    const half = exact.hypot(width, depth) / 2;
    const r = inner + half;
    const wedge = 2 * exact.asin(Math.min(1, (half + GIFT_GAP / 2) / r));
    let angle = 0;
    if (i === 0) {
      right = wedge / 2;
      left = -wedge / 2;
    } else if (i % 2 === 1) {
      angle = right + wedge / 2;
      right += wedge;
    } else {
      angle = left - wedge / 2;
      left -= wedge;
    }
    gifts.push({ x: exact.sin(angle) * r, z: exact.cos(angle) * r, turn: turn + angle, width, depth, height });
  }
  return gifts;
}

export function buildStandInGifts(gifts: readonly Gift[], paper: readonly [THREE.ColorRepresentation, THREE.ColorRepresentation]): StandInPart & { count: number } {
  const { group, material } = part('gifts', { gifts: gifts.length });
  if (gifts.length === 0) return { ...finish(group, material, [], 0), count: 0 };
  const geometry = shadedStandIn(new THREE.BoxGeometry(1, 1, 1));
  const boxes = new THREE.InstancedMesh(geometry, material, gifts.length);
  boxes.name = 'gift boxes (stand-in)';
  const ribbons = new THREE.InstancedMesh(geometry, material, gifts.length * 2);
  ribbons.name = 'gift ribbons (stand-in)';
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const at = new THREE.Vector3();
  const size = new THREE.Vector3();
  const wrap = new THREE.Color(paper[0]);
  const ribbon = new THREE.Color(paper[1]);
  gifts.forEach((g, i) => {
    q.setFromAxisAngle(up, g.turn);
    at.set(g.x, g.height / 2, g.z);
    boxes.setMatrixAt(i, m.compose(at, q, size.set(g.width, g.height, g.depth)));
    boxes.setColorAt(i, wrap);
    at.y = (g.height + RIBBON_PROUD) / 2;
    ribbons.setMatrixAt(i * 2, m.compose(at, q, size.set(g.width + RIBBON_PROUD * 2, g.height + RIBBON_PROUD, RIBBON_WIDTH)));
    ribbons.setMatrixAt(i * 2 + 1, m.compose(at, q, size.set(RIBBON_WIDTH, g.height + RIBBON_PROUD, g.depth + RIBBON_PROUD * 2)));
    ribbons.setColorAt(i * 2, ribbon);
    ribbons.setColorAt(i * 2 + 1, ribbon);
  });
  for (const mesh of [boxes, ribbons]) {
    mesh.userData = { standIn: true, part: 'gifts' };
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return { ...finish(group, material, [geometry], trianglesOf(geometry) * gifts.length * 3), count: gifts.length };
}

// ---------------------------------------------------------------------------------------------------------------
// How near the trimmings come to an ornament. The placing rule asks; nothing here decides a place by itself.

/** The room an ornament takes: an upright cylinder (`ornamentSpace` in `../ornaments/standin`). */
type HangRoom = { x: number; z: number; top: number; bottom: number; radius: number };

/**
 * Whether a base comes within `clear` of an ornament's room. Measured as the wire is (`wireNear`): the room is widened
 * by `clear` on every side, and the base, taken as solid from the floor up, may not reach into it.
 */
export function baseNear(p: BaseProfile, room: HangRoom, clear: number): boolean {
  if (!(p.height > 0)) return false;
  const low = Math.max(room.bottom - clear, 0);
  const high = Math.min(room.top + clear, p.height);
  if (low > high) return false;
  const reach = room.radius + clear;
  if (p.kind === 'box') {
    return exact.hypot(Math.max(Math.abs(room.x) - p.bottom, 0), Math.max(Math.abs(room.z) - p.bottom, 0)) < reach;
  }
  // A round base is widest, over the heights it shares with the room, at one end of them.
  const wide = (y: number): number => p.bottom + ((p.top - p.bottom) * y) / p.height;
  return exact.hypot(room.x, room.z) < reach + Math.max(wide(low), wide(high));
}

/** The same for one gift: a box on the floor, turned about the upright, with its ribbon standing proud of it. */
export function giftNear(g: Gift, room: HangRoom, clear: number): boolean {
  if (room.bottom - clear > g.height + RIBBON_PROUD || room.top + clear < 0) return false;
  const dx = room.x - g.x;
  const dz = room.z - g.z;
  const c = exact.cos(g.turn);
  const s = exact.sin(g.turn);
  // Into the gift's own frame: the stand-in turns it by `turn` about the upright.
  const across = dx * c - dz * s;
  const deep = dx * s + dz * c;
  const out = exact.hypot(Math.max(Math.abs(across) - g.width / 2 - RIBBON_PROUD, 0), Math.max(Math.abs(deep) - g.depth / 2 - RIBBON_PROUD, 0));
  return out < room.radius + clear;
}

/** Whether any gift of a packed set comes within `clear` of the room. */
export function giftsNear(gifts: readonly Gift[], room: HangRoom, clear: number): boolean {
  for (const g of gifts) if (giftNear(g, room, clear)) return true;
  return false;
}

// The same at every turn of the tree. The tree turns on its stand with all that hangs on it, and the base and the
// gifts stay where they are in the room. So as the tree turns, the middle of an ornament's room goes round the trunk
// line on a ring, at its own height. These ask whether the room comes near at any place on that ring, in closed
// form: no turn is stepped through, so no turn is missed.

/** How far from the trunk line the middle of a room hangs: the radius of the ring it goes round as the tree turns. */
export function ringOf(room: Pick<HangRoom, 'x' | 'z'>): number {
  return exact.hypot(room.x, room.z);
}

/**
 * Whether a base comes within `clear` of an ornament's room at any turn of the tree. A round base is the same at
 * every turn. A crate comes nearest the ring with its corners, so it is taken as round out to them.
 */
export function baseSwept(p: BaseProfile, room: HangRoom, clear: number): boolean {
  if (p.kind !== 'box') return baseNear(p, room, clear);
  if (!(p.height > 0)) return false;
  const low = Math.max(room.bottom - clear, 0);
  const high = Math.min(room.top + clear, p.height);
  if (low > high) return false;
  return ringOf(room) < room.radius + clear + p.bottom * Math.SQRT2;
}

/**
 * Whether a gift comes within `clear` of an ornament's room at any turn of the tree. The gift's footprint, with its
 * ribbon, lies between the nearest and the farthest it reaches from the trunk line, and reaches every distance
 * between the two. So the ring misses it only by passing inside the one or outside the other.
 */
export function giftSwept(g: Gift, room: HangRoom, clear: number): boolean {
  if (room.bottom - clear > g.height + RIBBON_PROUD || room.top + clear < 0) return false;
  const c = exact.cos(g.turn);
  const s = exact.sin(g.turn);
  // The trunk line in the gift's own frame, as `giftNear` takes the room's middle into it.
  const across = Math.abs(g.z * s - g.x * c);
  const deep = Math.abs(g.x * s + g.z * c);
  const halfWidth = g.width / 2 + RIBBON_PROUD;
  const halfDepth = g.depth / 2 + RIBBON_PROUD;
  const nearest = exact.hypot(Math.max(across - halfWidth, 0), Math.max(deep - halfDepth, 0));
  const farthest = exact.hypot(across + halfWidth, deep + halfDepth);
  const ring = ringOf(room);
  const out = ring < nearest ? nearest - ring : ring > farthest ? ring - farthest : 0;
  return out < room.radius + clear;
}

/** Whether any gift of a packed set comes within `clear` of the room at any turn of the tree. */
export function giftsSwept(gifts: readonly Gift[], room: HangRoom, clear: number): boolean {
  for (const g of gifts) if (giftSwept(g, room, clear)) return true;
  return false;
}

/**
 * The same for a garland. Each piece is taken as the smallest capsule along the garland's run that holds its declared
 * size, so the answer stays true when real pieces replace the stand-in ones, as long as they keep to that size.
 */
export function garlandNear(
  run: Pick<GarlandRun, 'pieces' | 'count'>,
  piece: Pick<GarlandPiece, 'shape' | 'size'>,
  room: HangRoom,
  clear: number,
): boolean {
  const [along, up, through] = piece.size;
  const thick = piece.shape === 'bead' ? Math.max(up, through) / 2 : exact.hypot(up, through) / 2;
  const half = piece.shape === 'bead' ? Math.max(along / 2 - thick, 0) : along / 2;
  const low = room.bottom - clear - thick;
  const high = room.top + clear + thick;
  const reach = room.radius + clear + thick;
  const p = run.pieces;
  for (let i = 0; i < run.count; i += 1) {
    const o = i * GARLAND_FLOATS;
    const ay = p[o + 1]! - p[o + 4]! * half;
    const by = p[o + 1]! + p[o + 4]! * half;
    if ((ay < low && by < low) || (ay > high && by > high)) continue;
    // The part of the piece's middle line that is level with the room.
    let from = 0;
    let to = 1;
    const rise = by - ay;
    if (rise !== 0) {
      const a = (low - ay) / rise;
      const b = (high - ay) / rise;
      from = Math.max(0, Math.min(a, b));
      to = Math.min(1, Math.max(a, b));
    }
    if (from > to) continue;
    // Seen from above: the nearest point of that part to the room's upright line.
    const ax = p[o]! - p[o + 3]! * half - room.x;
    const az = p[o + 2]! - p[o + 5]! * half - room.z;
    const bx = p[o + 3]! * half * 2;
    const bz = p[o + 5]! * half * 2;
    const len = bx * bx + bz * bz;
    const t = Math.max(from, Math.min(to, len > 0 ? -(ax * bx + az * bz) / len : from));
    if (exact.hypot(ax + bx * t, az + bz * t) < reach) return true;
  }
  return false;
}
