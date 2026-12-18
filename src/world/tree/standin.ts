// STAND-IN. The grown tree drawn in plain shapes for the blockout: every limb as a tapered tube, every twig as
// two crossed flat blades in one flat colour for the species. No needles, no bark, no snow, no sway.
// It is unlit: no light in the scene reaches it. So that its shape still reads, each corner carries a fixed
// shade (darker toward the trunk, a little darker on faces that look sideways), set once when it is made.
// The real twigs, needles and their shading replace this file's meshes in Phase 3 (kit/03-METHOD.md, The tree).
import * as THREE from 'three';
import { lookOn } from '../../core/lookSettings';
import { hash01 } from '../../core/random';
import { LIMB_FLOATS, reachAt, TWIG_FLOATS, type GrownTree } from './grow';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = [
  'fraser-twigs', 'fraser-needles', 'fraser-bark', 'fraser-trunk', 'tree-noble', 'tree-spruce', 'tree-aluminum',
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
  // The look word `limbout`, a trial that is OFF and outside the word all (decision (1063), point 5). The two side
  // directions of a tube are left-handed about its axis (sides: level = axis x up, then level x axis), so each
  // triangle's front faced the axis: a material that draws fronts alone showed the far wall from within, lit as
  // the side turned from the lens and one tube's breadth too deep. With the word each triangle is wound the other
  // way and its front faces outward, as its normal does. No triangle more.
  const out = lookOn('limbout');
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
      if (out) index.push(here, here + 1, next, next, here + 1, next + 1);
      else index.push(here, next, here + 1, next, next + 1, here + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(index);
  return g;
}

/**
 * For every limb tube, 1 where a shoot of its own lies along it: a twig begins where the tube begins and runs the
 * tube's way (one year's wood with its needles, grow.ts, growForked). 0 for old wood, which has shed its needles,
 * though a side shoot may begin at its node. Counted Dec 18 on the 7.5 ft fir with the look on: 3,325 of 3,676
 * tubes carry their own shoot; 351 are old wood (207 of them with a side shoot at their start).
 */
export function ownShoots(tree: GrownTree): Uint8Array {
  const begins = new Map<string, number[]>();
  for (let i = 0; i < tree.twigCount; i += 1) {
    const o = i * TWIG_FLOATS;
    const key = `${tree.twigs[o]},${tree.twigs[o + 1]},${tree.twigs[o + 2]}`;
    const list = begins.get(key);
    if (list) list.push(o);
    else begins.set(key, [o]);
  }
  const own = new Uint8Array(tree.limbCount);
  for (let i = 0; i < tree.limbCount; i += 1) {
    const o = i * LIMB_FLOATS;
    const l = tree.limbs;
    const d: V3 = [l[o + 3]! - l[o]!, l[o + 4]! - l[o + 1]!, l[o + 5]! - l[o + 2]!];
    const length = Math.hypot(d[0], d[1], d[2]);
    for (const q of begins.get(`${l[o]},${l[o + 1]},${l[o + 2]}`) ?? []) {
      if ((tree.twigs[q + 3]! * d[0] + tree.twigs[q + 4]! * d[1] + tree.twigs[q + 5]! * d[2]) / Math.max(length, 1e-9) > 0.9999) own[i] = 1;
    }
  }
  return own;
}

/**
 * The limbs' mesh as two that draw the same triangles between them (lookSettings.ts, THE CARD UNDER AND THE TWIG
 * PAINTED; the trial word neartwig): `shoot`, the tubes a shoot of their own lies along (ownShoots:
 * one year's wood, grow.ts), drawn with `paint`, and `old`, every other tube, drawn with the whole mesh's own
 * material. Both read the whole mesh's corners: no corner more, only the two lists of triangles. With `widest`
 * (the trial word twigslim) the painted tubes read corners of their own, as many, nearer their axis.
 */
export function splitLimbs(tree: GrownTree, whole: THREE.Mesh, paint: THREE.Material, widest: number | null = null): { old: THREE.Mesh; shoot: THREE.Mesh } {
  const own = ownShoots(tree);
  // The trial word twigslim (lookSettings.ts, THE TWIG THINNER THAN A NEEDLE): the painted tubes' corners, each
  // drawn toward its tube's axis until the tube is no thicker than `widest`. A corner stands off the axis by the
  // tube's radius along its own normal (limbGeometry), so it goes back along that normal.
  let slim: THREE.BufferAttribute | null = null;
  if (widest !== null) {
    const at = Float32Array.from(whole.geometry.getAttribute('position').array);
    const normal = whole.geometry.getAttribute('normal').array;
    for (let i = 0; i < tree.limbCount; i += 1) {
      if (!own[i]) continue;
      for (let end = 0; end < 2; end += 1) {
        const cut = tree.limbs[i * LIMB_FLOATS + 6 + end]! - widest;
        if (cut <= 0) continue;
        for (let side = 0; side < LIMB_SIDES; side += 1) {
          const p = ((i * LIMB_SIDES + side) * 2 + end) * 3;
          for (let k = 0; k < 3; k += 1) at[p + k] = at[p + k]! - normal[p + k]! * cut;
        }
      }
    }
    slim = new THREE.BufferAttribute(at, 3);
  }
  const index = whole.geometry.index!.array;
  const each = LIMB_SIDES * 6;
  const lists: [number[], number[]] = [[], []];
  for (let i = 0; i < tree.limbCount; i += 1) {
    const list = lists[own[i] ? 1 : 0];
    for (let k = 0; k < each; k += 1) list.push(index[i * each + k]!);
  }
  const part = (list: number[], material: THREE.Material | THREE.Material[], name: string): THREE.Mesh => {
    const g = new THREE.BufferGeometry();
    for (const attribute of ['position', 'normal', 'color']) g.setAttribute(attribute, whole.geometry.getAttribute(attribute));
    if (slim && material === paint) g.setAttribute('position', slim);
    g.setIndex(list);
    const mesh = new THREE.Mesh(g, material);
    mesh.name = name;
    mesh.castShadow = whole.castShadow;
    mesh.receiveShadow = whole.receiveShadow;
    mesh.frustumCulled = whole.frustumCulled;
    mesh.renderOrder = whole.renderOrder;
    mesh.layers.mask = whole.layers.mask;
    mesh.position.copy(whole.position);
    mesh.quaternion.copy(whole.quaternion);
    mesh.scale.copy(whole.scale);
    mesh.visible = false;
    return mesh;
  };
  return { old: part(lists[0], whole.material, 'tree limbs (old wood)'), shoot: part(lists[1], paint, 'tree limbs (shoot wood)') };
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

/** The whole stand-in tree: its limbs and its twigs, flagged as a stand-in. */
export function buildStandInTree(tree: GrownTree): StandInTree {
  const colours = STANDIN_TREE_COLOURS[tree.species] ?? STANDIN_TREE_COLOURS.fraser!;
  const limbs = limbGeometry(tree);
  const twigs = twigGeometry(tree);
  const limbColour = new THREE.Color(colours.limb);
  const twigColour = new THREE.Color(colours.twig);
  const limbMat = new THREE.MeshBasicMaterial({ color: limbColour, vertexColors: true });
  const twigMat = new THREE.MeshBasicMaterial({ color: twigColour, vertexColors: true, side: THREE.DoubleSide });
  const limbMesh = new THREE.Mesh(limbs, limbMat);
  const twigMesh = new THREE.Mesh(twigs, twigMat);
  limbMesh.name = 'tree limbs (stand-in)';
  twigMesh.name = 'tree twigs (stand-in)';
  const group = new THREE.Group();
  group.name = `tree ${tree.species} ${tree.heightFt} ft (stand-in)`;
  group.userData = { standIn: true, part: 'tree', species: tree.species, heightFt: tree.heightFt };
  group.add(limbMesh, twigMesh);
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
