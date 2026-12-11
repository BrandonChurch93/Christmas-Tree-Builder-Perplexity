// STAND-IN. Ornaments as plain unlit shapes at the right sizes (kit/08-BUILD-ORDER.md, Phase 2): one plain shape a
// family, hung straight below its hang point on a plain pin. No cap, no hook, no finish, no reflection, no swing.
// The real ornaments replace these in Phases 3 and 4.
import * as THREE from 'three';
import { hangPoint, type GrownTree } from '../tree/grow';
import { shadedStandIn, trianglesOf } from '../standinShade';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = [
  'glass-balls', 'ornament-cap', 'ornament-hook', 'finish-mirror', 'finish-satin', 'finish-glitter',
  'design-teardrop', 'design-spire', 'design-onion', 'design-icicle', 'design-bell', 'design-acorn', 'design-star',
  'design-heart', 'design-nutcracker', 'design-reindeer', 'design-gingerbread', 'design-santa', 'design-snowman',
  'design-angel', 'design-rocking-horse', 'design-robin', 'design-pine-cone', 'design-orange-slice',
  'design-cinnamon', 'design-berries', 'design-wood-star', 'design-straw-star', 'design-reflector',
  'design-stencil', 'design-starburst', 'design-clip-bird', 'design-striped-top', 'design-glass-cone',
  'design-photo-frame', 'design-year', 'design-first-christmas', 'design-tiny-globe', 'design-handprint',
  'design-monogram', 'finish-mercury', 'finish-crackle', 'finish-frosted', 'finish-pearl', 'finish-clear',
  'ornament-colours', 'ornament-sizes',
] as const;

/** How wide an ornament of each size is, in metres (kit/02-SUBJECT.md, Scale: small 50 mm, medium 67 mm, large 90 mm). */
export const ORNAMENT_WIDTH: Readonly<Record<string, number>> = { Small: 0.05, Medium: 0.067, Large: 0.09 };
/** From the hang point down to the top of the ornament: where the hook and the cap will be. */
export const ORNAMENT_HOOK = 0.02;
const PIN_WIDTH = 0.003;
const PIN_COLOUR = 0x8a7a5a;

export interface OrnamentShape {
  make: () => THREE.BufferGeometry;
  /** Its size across, down and through, in widths of the ornament. Never wider than 1. */
  size: readonly [number, number, number];
}

/** The plain shape of each family. Each is made one unit across, then sized. */
export const ORNAMENT_SHAPES: Readonly<Record<string, OrnamentShape>> = {
  glass: { make: () => new THREE.SphereGeometry(0.5, 12, 6), size: [1, 1, 1] },
  shaped: { make: () => new THREE.OctahedronGeometry(0.5, 0), size: [0.8, 1.5, 0.8] },
  figures: { make: () => new THREE.BoxGeometry(1, 1, 1), size: [0.6, 1.3, 0.45] },
  natural: { make: () => new THREE.ConeGeometry(0.5, 1, 8).rotateX(Math.PI), size: [0.75, 1.2, 0.75] },
  vintage: { make: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 12), size: [1, 0.7, 1] },
  personal: { make: () => new THREE.BoxGeometry(1, 1, 1), size: [0.9, 0.9, 0.16] },
};

/** What the scene tells the stand-in about one ornament. */
export interface OrnamentSpec {
  /** Its hang point on the tree. */
  at: number;
  /** Its family, by id. */
  family: string;
  size: string;
  /** Its colour as #RRGGBB. */
  colour: string;
}

export function ornamentWidth(size: string): number {
  return ORNAMENT_WIDTH[size] ?? ORNAMENT_WIDTH.Medium!;
}

export function ornamentShape(family: string): OrnamentShape {
  return ORNAMENT_SHAPES[family] ?? ORNAMENT_SHAPES.glass!;
}

/** Where the middle of an ornament hangs: straight below its hang point, under the pin, by half its own height. */
export function ornamentCentre(tree: GrownTree, o: Pick<OrnamentSpec, 'at' | 'family' | 'size'>): [number, number, number] {
  const p = hangPoint(tree, o.at);
  const tall = ornamentWidth(o.size) * ornamentShape(o.family).size[1];
  return [p.x, p.y - ORNAMENT_HOOK - tall / 2, p.z];
}

/** The room one ornament takes: an upright cylinder from its hang point down to its lowest point. */
export interface OrnamentSpace {
  x: number;
  z: number;
  top: number;
  bottom: number;
  radius: number;
}

/**
 * The room an ornament takes on the tree, hook and all, so the placing rule can keep two apart.
 * No shape is wider than its ornament's width however it is turned, so the radius is half that width.
 */
export function ornamentSpace(tree: GrownTree, o: Pick<OrnamentSpec, 'at' | 'family' | 'size'>): OrnamentSpace {
  const p = hangPoint(tree, o.at);
  const wide = ornamentWidth(o.size);
  return { x: p.x, z: p.z, top: p.y, bottom: p.y - ORNAMENT_HOOK - wide * ornamentShape(o.family).size[1], radius: wide / 2 };
}

export interface StandInOrnaments {
  group: THREE.Group;
  /** Ornaments drawn: those whose hang point exists on this tree. */
  count: number;
  triangles: number;
  meshes: number;
  /** How bright the unlit shapes are drawn: 1 is their own colour, 0 is dark. */
  setLevel(level: number): void;
  dispose(): void;
}

export function buildStandInOrnaments(tree: GrownTree, ornaments: readonly OrnamentSpec[]): StandInOrnaments {
  const group = new THREE.Group();
  group.name = 'ornaments (stand-in)';
  group.userData = { standIn: true, part: 'ornaments' };
  const material = new THREE.MeshBasicMaterial({ vertexColors: true });
  const geometries: THREE.BufferGeometry[] = [];
  const matrix = new THREE.Matrix4();
  const colour = new THREE.Color();
  let triangles = 0;

  const hung = ornaments.filter((o) => Number.isInteger(o.at) && o.at >= 0 && o.at < tree.hangCount);
  const families = new Map<string, OrnamentSpec[]>();
  for (const o of hung) {
    const family = ORNAMENT_SHAPES[o.family] ? o.family : 'glass';
    const list = families.get(family) ?? [];
    list.push(o);
    families.set(family, list);
  }
  const instanced = (name: string, family: string, geometry: THREE.BufferGeometry, count: number): THREE.InstancedMesh => {
    geometries.push(geometry);
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.name = `${name} (stand-in)`;
    mesh.userData = { standIn: true, part: 'ornaments', family };
    mesh.frustumCulled = false;
    group.add(mesh);
    triangles += trianglesOf(geometry) * count;
    return mesh;
  };

  for (const [family, list] of families) {
    const shape = ornamentShape(family);
    const mesh = instanced(`ornaments ${family}`, family, shadedStandIn(shape.make()), list.length);
    list.forEach((o, i) => {
      const w = ornamentWidth(o.size);
      const c = ornamentCentre(tree, { at: o.at, family, size: o.size });
      mesh.setMatrixAt(i, matrix.makeScale(w * shape.size[0], w * shape.size[1], w * shape.size[2]).setPosition(c[0], c[1], c[2]));
      mesh.setColorAt(i, colour.set(o.colour));
    });
  }
  if (hung.length > 0) {
    const pins = instanced('ornament pins', 'pin', shadedStandIn(new THREE.BoxGeometry(1, 1, 1)), hung.length);
    hung.forEach((o, i) => {
      const p = hangPoint(tree, o.at);
      pins.setMatrixAt(i, matrix.makeScale(PIN_WIDTH, ORNAMENT_HOOK, PIN_WIDTH).setPosition(p.x, p.y - ORNAMENT_HOOK / 2, p.z));
      pins.setColorAt(i, colour.set(PIN_COLOUR));
    });
  }

  return {
    group,
    count: hung.length,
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
