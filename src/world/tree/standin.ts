// STAND-IN. The grown tree drawn in plain shapes for the blockout: every limb as a tapered tube, every twig as
// two crossed flat blades in one flat colour for the species. No needles, no bark, no snow, no sway.
// It is unlit: no light in the scene reaches it. So that its shape still reads, each corner carries a fixed
// shade (darker toward the trunk, a little darker on faces that look sideways), set once when it is made.
// The real twigs, needles and their shading replace this file's meshes in Phase 3 (kit/03-METHOD.md, The tree).
import * as THREE from 'three';
import { hash01 } from '../../core/random';
import { lookSettings } from '../../core/lookSettings';
import { buildFraserTwigs } from './fraser';
import { LIMB_FLOATS, reachAt, TWIG_FLOATS, type GrownTree } from './grow';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = [
  'fraser-twigs', 'fraser-bark', 'fraser-trunk', 'tree-noble', 'tree-spruce', 'tree-aluminum',
  'tree-heights',
] as const;

/** Flat colours a species is drawn in while it is a stand-in. */
export const STANDIN_TREE_COLOURS: Readonly<Record<string, { twig: number; limb: number }>> = {
  fraser: { twig: 0x2d5a38, limb: 0x4b3b2d },
  noble: { twig: 0x3f6b62, limb: 0x4b3b2d },
  spruce: { twig: 0x6c8c98, limb: 0x51443a },
  aluminum: { twig: 0xc3c9d0, limb: 0xa3a9b0 },
};

const LIMB_SIDES = 5;
/** A twig blade is this wide for its length, and its cross blade this wide. */
const BLADE_WIDE = 0.56;
const BLADE_THIN = 0.2;
/** The blade is widest this far along the twig. */
const BLADE_BELLY = 0.42;

type V3 = [number, number, number];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => {
  const n = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};
/** Two unit vectors square to `dir` and to each other. The first is level where it can be. */
function sides(dir: V3): [V3, V3] {
  const level = Math.abs(dir[1]) > 0.999 ? unit(cross(dir, [1, 0, 0])) : unit(cross(dir, [0, 1, 0]));
  return [level, unit(cross(level, dir))];
}

/** Every limb of the tree as a tapered tube, in one mesh. Thick end first, open ends. */
export function limbGeometry(tree: GrownTree): THREE.BufferGeometry {
  const count = tree.limbCount;
  const pos = new Float32Array(count * LIMB_SIDES * 2 * 3);
  const nor = new Float32Array(count * LIMB_SIDES * 2 * 3);
  const col = new Float32Array(count * LIMB_SIDES * 2 * 3);
  const index: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const o = i * LIMB_FLOATS;
    const a: V3 = [tree.limbs[o]!, tree.limbs[o + 1]!, tree.limbs[o + 2]!];
    const b: V3 = [tree.limbs[o + 3]!, tree.limbs[o + 4]!, tree.limbs[o + 5]!];
    const ra = tree.limbs[o + 6]!;
    const rb = tree.limbs[o + 7]!;
    const [u, v] = sides(unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]));
    const first = i * LIMB_SIDES * 2;
    for (let s = 0; s < LIMB_SIDES; s += 1) {
      const t = (s / LIMB_SIDES) * Math.PI * 2;
      const c = Math.cos(t);
      const d = Math.sin(t);
      const n: V3 = [u[0] * c + v[0] * d, u[1] * c + v[1] * d, u[2] * c + v[2] * d];
      const p = (first + s * 2) * 3;
      pos.set([a[0] + n[0] * ra, a[1] + n[1] * ra, a[2] + n[2] * ra, b[0] + n[0] * rb, b[1] + n[1] * rb, b[2] + n[2] * rb], p);
      nor.set([n[0], n[1], n[2], n[0], n[1], n[2]], p);
      const shade = 0.55 + 0.45 * (0.5 + 0.5 * n[1]);
      col.fill(shade, p, p + 6);
      const here = first + s * 2;
      const next = first + ((s + 1) % LIMB_SIDES) * 2;
      index.push(here, next, here + 1, next, next + 1, here + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(index);
  return g;
}

/** The fixed shade of a point of the crown: 1 at the outline, darker toward the trunk. */
function crownShade(tree: GrownTree, x: number, y: number, z: number): number {
  const depth = Math.min(1, Math.hypot(x, z) / Math.max(0.08, reachAt(tree, y)));
  return 0.26 + 0.74 * Math.pow(depth, 1.5);
}

/** Every twig of the tree as two crossed flat blades (four triangles), in one mesh. */
export function twigGeometry(tree: GrownTree): THREE.BufferGeometry {
  const count = tree.twigCount;
  const pos = new Float32Array(count * 8 * 3);
  const nor = new Float32Array(count * 8 * 3);
  const col = new Float32Array(count * 8 * 3);
  const index: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const o = i * TWIG_FLOATS;
    // One twig differs a little from the next, so the crown is not one flat patch.
    const vary = 0.86 + 0.28 * hash01(i, 77);
    const base: V3 = [tree.twigs[o]!, tree.twigs[o + 1]!, tree.twigs[o + 2]!];
    const dir: V3 = [tree.twigs[o + 3]!, tree.twigs[o + 4]!, tree.twigs[o + 5]!];
    const len = tree.twigs[o + 6]!;
    const [level, up] = sides(dir);
    const tip: V3 = [base[0] + dir[0] * len, base[1] + dir[1] * len, base[2] + dir[2] * len];
    const belly: V3 = [base[0] + dir[0] * len * BLADE_BELLY, base[1] + dir[1] * len * BLADE_BELLY, base[2] + dir[2] * len * BLADE_BELLY];
    const blades: [V3, V3, number][] = [
      [level, up, (len * BLADE_WIDE) / 2],
      [up, level, (len * BLADE_THIN) / 2],
    ];
    blades.forEach(([across, face], k) => {
      const first = i * 8 + k * 4;
      const p = first * 3;
      pos.set(
        [
          base[0], base[1], base[2],
          belly[0] + across[0] * blades[k]![2], belly[1] + across[1] * blades[k]![2], belly[2] + across[2] * blades[k]![2],
          tip[0], tip[1], tip[2],
          belly[0] - across[0] * blades[k]![2], belly[1] - across[1] * blades[k]![2], belly[2] - across[2] * blades[k]![2],
        ],
        p,
      );
      const facing = 0.8 + 0.2 * Math.abs(face[1]);
      for (let v = 0; v < 4; v += 1) {
        const q = p + v * 3;
        nor.set(face, q);
        col.fill(crownShade(tree, pos[q]!, pos[q + 1]!, pos[q + 2]!) * facing * vary, q, q + 3);
      }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(index);
  return g;
}

export interface StandInTree {
  group: THREE.Group;
  triangles: number;
  /** How bright the unlit tree is drawn: 1 is its own colour, 0 is dark. */
  setLevel(level: number): void;
  dispose(): void;
}

/**
 * The whole tree. Its limbs are stand-ins for every species. Its twigs are stand-in blades, except the Fraser fir's,
 * which are drawn as real needles (src/world/tree/fraser.ts) while the look settings say so. The group stays flagged
 * as a stand-in while any part of it is one.
 */
export function buildStandInTree(tree: GrownTree): StandInTree {
  const colours = STANDIN_TREE_COLOURS[tree.species] ?? STANDIN_TREE_COLOURS.fraser!;
  const limbs = limbGeometry(tree);
  const limbColour = new THREE.Color(colours.limb);
  const limbMat = new THREE.MeshBasicMaterial({ color: limbColour, vertexColors: true });
  const limbMesh = new THREE.Mesh(limbs, limbMat);
  limbMesh.name = 'tree limbs (stand-in)';
  const group = new THREE.Group();
  group.name = `tree ${tree.species} ${tree.heightFt} ft (stand-in)`;
  group.userData = { standIn: true, part: 'tree', species: tree.species, heightFt: tree.heightFt };
  group.add(limbMesh);
  if (tree.species === 'fraser' && lookSettings.fraser.real) {
    const real = buildFraserTwigs(tree, lookSettings.fraser.modelSeed);
    group.add(real.mesh);
    return {
      group,
      triangles: limbs.index!.count / 3 + real.trianglesFar,
      setLevel(level) {
        limbMat.color.copy(limbColour).multiplyScalar(level);
        real.setLevel(level);
      },
      dispose() {
        limbs.dispose();
        limbMat.dispose();
        real.dispose();
      },
    };
  }
  const twigs = twigGeometry(tree);
  const twigColour = new THREE.Color(colours.twig);
  const twigMat = new THREE.MeshBasicMaterial({ color: twigColour, vertexColors: true, side: THREE.DoubleSide });
  const twigMesh = new THREE.Mesh(twigs, twigMat);
  twigMesh.name = 'tree twigs (stand-in)';
  group.add(twigMesh);
  return {
    group,
    triangles: limbs.index!.count / 3 + twigs.index!.count / 3,
    setLevel(level) {
      limbMat.color.copy(limbColour).multiplyScalar(level);
      twigMat.color.copy(twigColour).multiplyScalar(level);
    },
    dispose() {
      limbs.dispose();
      twigs.dispose();
      limbMat.dispose();
      twigMat.dispose();
    },
  };
}
