// The tree's stand, drawn as the approved picture T1 has it: a dark green steel cup that takes the trunk's foot,
// held by screws near its rim, on four bent tube legs. It is drawn only where no base covers it.
// Every size and the colour come from the look settings; nothing here moves with time or draws a random number.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as exact from '../../core/exact';
import { lookSettings } from '../../core/lookSettings';
import type { GrownTree } from './grow';

export interface StandShape {
  geometry: THREE.BufferGeometry;
  triangles: number;
  /** How far the feet reach from the trunk and how high the cup's rim stands, in metres. */
  reach: number;
  height: number;
}

/** A round tube along a line of points. */
function tube(points: readonly (readonly [number, number, number])[], radius: number, steps: number): THREE.BufferGeometry {
  const at = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const path = at.length === 2 ? new THREE.LineCurve3(at[0]!, at[1]!) : new THREE.CatmullRomCurve3(at, false, 'catmullrom', 0.25);
  return new THREE.TubeGeometry(path, steps, radius, 6, false);
}

/** The stand under a trunk of this radius (metres): one shape, standing on the floor about the trunk's line. */
export function standShape(trunk: number): StandShape {
  const S = lookSettings.stand;
  const cup = trunk + S.cupWall;
  const rim = S.cupFoot + S.cupHeight;
  const pieces: THREE.BufferGeometry[] = [];

  // The cup: its wall, its floor and the ring of its rim about the trunk.
  const wall = new THREE.CylinderGeometry(cup, cup, S.cupHeight, 20, 1, true);
  wall.translate(0, S.cupFoot + S.cupHeight / 2, 0);
  const under = new THREE.CircleGeometry(cup, 20);
  under.rotateX(Math.PI / 2);
  under.translate(0, S.cupFoot, 0);
  const ring = new THREE.RingGeometry(trunk * 0.8, cup, 20);
  ring.rotateX(-Math.PI / 2);
  ring.translate(0, rim, 0);
  pieces.push(wall, under, ring);

  for (let i = 0; i < S.legs; i += 1) {
    const turn = ((i + 0.5) / S.legs) * Math.PI * 2;
    const c = exact.cos(turn);
    const s = exact.sin(turn);
    const out = (r: number, y: number): [number, number, number] => [c * r, y, s * r];
    // A leg leaves the cup high, slopes out and down to its knee, turns down to its foot, and a strut ties the foot back to the cup low.
    const high = S.cupFoot + S.cupHeight * S.legFrom;
    const knee = S.cupFoot + S.cupHeight * S.legKnee;
    const v = (p: readonly [number, number, number]): THREE.Vector3 => new THREE.Vector3(p[0], p[1], p[2]);
    const slope = (high - knee) / (S.reach - cup * 0.9);
    const leg = new THREE.CurvePath<THREE.Vector3>();
    leg.add(new THREE.LineCurve3(v(out(cup * 0.9, high)), v(out(S.reach * 0.86, knee + slope * S.reach * 0.14))));
    leg.add(new THREE.QuadraticBezierCurve3(v(out(S.reach * 0.86, knee + slope * S.reach * 0.14)), v(out(S.reach, knee)), v(out(S.reach, knee - 0.035))));
    leg.add(new THREE.LineCurve3(v(out(S.reach, knee - 0.035)), v(out(S.reach, 0))));
    pieces.push(new THREE.TubeGeometry(leg, 16, S.tube, 6, false));
    pieces.push(tube([out(S.reach, S.tube * 1.4), out(cup * 0.9, S.cupFoot + S.tube * 1.5)], S.tube, 1));
    // A screw through the cup's wall near the rim, with its cross handle, between two legs.
    const screwTurn = (i / S.legs) * Math.PI * 2;
    const sc = exact.cos(screwTurn);
    const ss = exact.sin(screwTurn);
    const y = rim - S.screwBelow;
    const end = cup + S.screwOut;
    pieces.push(tube([[sc * cup * 0.9, y, ss * cup * 0.9], [sc * end, y, ss * end]], S.screw, 1));
    pieces.push(tube([[sc * end + ss * S.screwHandle, y, ss * end - sc * S.screwHandle], [sc * end - ss * S.screwHandle, y, ss * end + sc * S.screwHandle]], S.screw, 1));
  }

  const plain = pieces.map((g) => {
    const flat = g.index ? g.toNonIndexed() : g;
    for (const name of Object.keys(flat.attributes)) if (name !== 'position' && name !== 'normal') flat.deleteAttribute(name);
    if (flat !== g) g.dispose();
    return flat;
  });
  const geometry = mergeGeometries(plain, false);
  for (const g of plain) g.dispose();
  return { geometry, triangles: geometry.getAttribute('position').count / 3, reach: S.reach + S.tube, height: rim };
}

export interface TreeStand {
  mesh: THREE.Mesh;
  triangles: number;
  reach: number;
  height: number;
  dispose(): void;
}

/**
 * The stand for a grown tree, ready to add to a scene that draws the tree with no base: its shape about the
 * trunk's foot and its dark green paint under the scene's own lights. The caller adds the mesh where the tree
 * stands and calls dispose when the scene is let go.
 */
export function standForTree(tree: Pick<GrownTree, 'limbs'>): TreeStand {
  const S = lookSettings.stand;
  const shape = standShape(tree.limbs[6]!);
  const material = new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(S.reflect[0], S.reflect[1], S.reflect[2], THREE.LinearSRGBColorSpace), roughness: S.rough, metalness: S.metal });
  const mesh = new THREE.Mesh(shape.geometry, material);
  mesh.name = 'tree stand';
  return {
    mesh,
    triangles: shape.triangles,
    reach: shape.reach,
    height: shape.height,
    dispose() {
      shape.geometry.dispose();
      material.dispose();
    },
  };
}
