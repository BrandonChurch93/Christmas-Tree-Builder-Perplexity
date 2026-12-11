// STAND-IN. Snow on the tree for the blockout: one plain white cap on the upper side of a twig, four flat faces
// that rise from just above the twig's blade to a ridge over it. Light snow caps a share of the twigs that are open
// to the sky, from part of the way along to the tip; heavy snow caps every one of them and more of the inner ones,
// wider than the twig's own blade and nearly from its base. No grains, no sparkle, no white needle tops, no snow
// that bridges from one twig to the next.
// It is unlit: no light in the scene reaches it. Each corner carries a fixed shade (the ridge lightest, twigs
// deeper in the crown a little darker), set once when it is made. It decides no place: nothing keeps clear of it.
// The real snow replaces this file in Phase 4 (kit/03-METHOD.md, The tree).
import * as THREE from 'three';
import { hash01 } from '../../core/random';
import { reachAt, TWIG_FLOATS, type GrownTree } from './grow';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = ['tree-snow'] as const;

/** How one snow level is drawn while it is a stand-in. Lengths are shares of the twig's own length. */
export interface SnowRule {
  /** Of the twigs that can hold snow, this share carries a cap. */
  share: number;
  /** A twig is open to the sky when its tip lies at least this far out from the trunk, as a share of the outline's reach at its height. */
  open: number;
  /** The cap begins this far along the twig and runs to its tip. */
  from: number;
  /** The cap's width where it is widest, on a twig that lies level. The stand-in twig's own blade is 0.56 wide. */
  wide: number;
  /** How high the cap's ridge stands over the twig. */
  deep: number;
}

/** The snow levels by the catalogue's ids; null lays no snow. First numbers, open to tuning. */
export const STANDIN_SNOW: Readonly<Record<string, SnowRule | null>> = {
  none: null,
  light: { share: 0.6, open: 0.6, from: 0.4, wide: 0.34, deep: 0.07 },
  heavy: { share: 1, open: 0.35, from: 0.1, wide: 0.66, deep: 0.16 },
};

/** The one flat colour snow is drawn in while it is a stand-in. */
export const STANDIN_SNOW_COLOUR = 0xeef3f8;
/** A twig that stands steeper than this holds no snow: the least share of its length that must lie level. */
export const SNOW_HOLD_LEAST = 0.35;
/** The cap's rim stands this far above the twig's blade, in metres, so the two never lie in one plane. */
export const SNOW_RIM_ABOVE = 0.0015;
/** The cap is widest, and its ridge highest, this far along its own run. */
const CAP_BELLY = 0.55;
/** The stream of the seeded hash that picks which twigs light snow caps. */
const SNOW_STREAM = 911;
/** Corners of one cap (start, left, right, tip, ridge) and its faces. */
export const SNOW_CAP_CORNERS = 5;
export const SNOW_CAP_TRIANGLES = 4;

type V3 = [number, number, number];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => {
  const n = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};
/** Two unit vectors square to `dir` and to each other, as the stand-in twig's blades lie: the first level, the second on the twig's upper side. */
function sides(dir: V3): [V3, V3] {
  const level = Math.abs(dir[1]) > 0.999 ? unit(cross(dir, [1, 0, 0])) : unit(cross(dir, [0, 1, 0]));
  return [level, unit(cross(level, dir))];
}

/** The twigs of a tree that carry a cap at a snow level, by their place in the tree's list. Every twig light snow caps, heavy snow caps too. */
export function snowTwigs(tree: GrownTree, level: string): number[] {
  const rule = STANDIN_SNOW[level] ?? null;
  if (rule === null) return [];
  const capped: number[] = [];
  for (let i = 0; i < tree.twigCount; i += 1) {
    const o = i * TWIG_FLOATS;
    const dy = tree.twigs[o + 4]!;
    if (1 - dy * dy < SNOW_HOLD_LEAST * SNOW_HOLD_LEAST) continue;
    const len = tree.twigs[o + 6]!;
    const x = tree.twigs[o]! + tree.twigs[o + 3]! * len;
    const y = tree.twigs[o + 1]! + dy * len;
    const z = tree.twigs[o + 2]! + tree.twigs[o + 5]! * len;
    if (Math.sqrt(x * x + z * z) / Math.max(0.08, reachAt(tree, y)) < rule.open) continue;
    if (hash01(i, SNOW_STREAM) >= rule.share) continue;
    capped.push(i);
  }
  return capped;
}

/** Every cap of a snow level on a tree, in one mesh: five corners and four faces a cap, in the order of `snowTwigs`. */
export function snowGeometry(tree: GrownTree, level: string): THREE.BufferGeometry {
  const rule = STANDIN_SNOW[level] ?? null;
  const capped = snowTwigs(tree, level);
  const pos = new Float32Array(capped.length * SNOW_CAP_CORNERS * 3);
  const nor = new Float32Array(capped.length * SNOW_CAP_CORNERS * 3);
  const col = new Float32Array(capped.length * SNOW_CAP_CORNERS * 3);
  const index: number[] = [];
  capped.forEach((i, k) => {
    if (rule === null) return;
    const o = i * TWIG_FLOATS;
    const base: V3 = [tree.twigs[o]!, tree.twigs[o + 1]!, tree.twigs[o + 2]!];
    const dir: V3 = [tree.twigs[o + 3]!, tree.twigs[o + 4]!, tree.twigs[o + 5]!];
    const len = tree.twigs[o + 6]!;
    const [level_, up] = sides(dir);
    // A twig that lies level holds the widest cap; a steep one a narrower one.
    const hold = Math.sqrt(Math.max(0, 1 - dir[1] * dir[1]));
    const half = (len * rule.wide * (0.6 + 0.4 * hold)) / 2;
    const belly = rule.from + (1 - rule.from) * CAP_BELLY;
    const along = (t: number, across: number, above: number): V3 => [
      base[0] + dir[0] * len * t + level_[0] * across + up[0] * above,
      base[1] + dir[1] * len * t + level_[1] * across + up[1] * above,
      base[2] + dir[2] * len * t + level_[2] * across + up[2] * above,
    ];
    const corners: V3[] = [
      along(rule.from, 0, SNOW_RIM_ABOVE),
      along(belly, half, SNOW_RIM_ABOVE),
      along(belly, -half, SNOW_RIM_ABOVE),
      along(1, 0, SNOW_RIM_ABOVE),
      along(belly, 0, SNOW_RIM_ABOVE + len * rule.deep),
    ];
    const tip = corners[3]!;
    // Snow deeper in the crown is drawn a little darker, as the twigs there are.
    const out = Math.min(1, Math.sqrt(tip[0] * tip[0] + tip[2] * tip[2]) / Math.max(0.08, reachAt(tree, tip[1])));
    const crown = 0.72 + 0.28 * out;
    const first = k * SNOW_CAP_CORNERS;
    corners.forEach((c, v) => {
      const q = (first + v) * 3;
      pos.set(c, q);
      nor.set(up, q);
      col.fill((v === 4 ? 1 : 0.8) * crown, q, q + 3);
    });
    index.push(first, first + 1, first + 4, first, first + 4, first + 2, first + 1, first + 3, first + 4, first + 4, first + 3, first + 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(index);
  return g;
}

export interface StandInSnow {
  group: THREE.Group;
  triangles: number;
  meshes: number;
  /** Twigs that carry a cap. */
  count: number;
  /** How bright the unlit snow is drawn: 1 is its own colour, 0 is dark. */
  setLevel(level: number): void;
  dispose(): void;
}

/** The snow of one level on one tree, flagged as a stand-in; null where the level lays no snow on it. */
export function buildStandInSnow(tree: GrownTree, level: string): StandInSnow | null {
  const count = snowTwigs(tree, level).length;
  if (count === 0) return null;
  const caps = snowGeometry(tree, level);
  const colour = new THREE.Color(STANDIN_SNOW_COLOUR);
  const material = new THREE.MeshBasicMaterial({ color: colour, vertexColors: true, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(caps, material);
  mesh.name = 'snow caps (stand-in)';
  const group = new THREE.Group();
  group.name = `snow ${level} on ${tree.species} ${tree.heightFt} ft (stand-in)`;
  group.userData = { standIn: true, part: 'snow', snow: level, species: tree.species, heightFt: tree.heightFt };
  group.add(mesh);
  return {
    group,
    triangles: caps.index!.count / 3,
    meshes: 1,
    count,
    setLevel(to) {
      material.color.copy(colour).multiplyScalar(to);
    },
    dispose() {
      caps.dispose();
      material.dispose();
    },
  };
}
