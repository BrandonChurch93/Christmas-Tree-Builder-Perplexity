// The lens of the study's word `bulb`: one bulb of the strand from near, picked by rule so that the view holds when
// the strand is laid another way. The bulb picked points up, sits in the middle of the crown's height on the lens's
// side, and has more air round it and between it and the lens than any other such bulb.
import * as THREE from 'three';
import * as exact from '../../core/exact';
import { lookSettings } from '../../core/lookSettings';
import { airToWood } from '../lights/lay';
import type { GrownTree } from '../tree/grow';

export interface BulbLens {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  aperture: number;
  /** Which bulb of the strand the lens looks at. */
  bulb: number;
  /** The least air, in metres, round the glass and the line of sight to it (no more than the settings' `clear`). */
  air: number;
}

/**
 * Where the lens stands for a bulb of `mesh` (the mesh buildBulbs hands back: one instance a bulb, its matrix the
 * bulb's place and direction). Glass and socket together take `share` of the picture's height. Null when no bulb
 * of the strand suits.
 */
export function bulbLens(tree: GrownTree, mesh: THREE.InstancedMesh, share: number): BulbLens | null {
  const M = lookSettings.lights.micro;
  const L = lookSettings.lights.study.lens;
  const m = new THREE.Matrix4();
  const other = new THREE.Matrix4();
  const side = new THREE.Vector3(L.side[0], 0, L.side[1]).normalize();
  // Of the bulbs that suit, the one with the most air round the line from it to a lens: the lens is tried straight
  // out from the trunk and turned and lifted from there, each way made square to the bulb so that it is seen from
  // its side, and then leant toward its tip. Air is the way to the nearest wood: a twig's needles stand about their
  // own length round it.
  const at = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const out = new THREE.Vector3();
  const from = new THREE.Vector3();
  const bestAt = new THREE.Vector3();
  const bestDir = new THREE.Vector3();
  const bestFrom = new THREE.Vector3();
  const over = (L.over * Math.PI) / 180;
  let best = -1;
  let bestAir = -Infinity;
  for (let i = 0; i < mesh.count; i += 1) {
    mesh.getMatrixAt(i, m);
    const e = m.elements;
    at.set(e[12]!, e[13]!, e[14]!);
    dir.set(e[4]!, e[5]!, e[6]!);
    const r = Math.sqrt(at.x * at.x + at.z * at.z);
    if (dir.lengthSq() < 1e-12 || r < 1e-4) continue;
    dir.normalize();
    if (dir.y < L.up || at.y < tree.height * L.band[0] || at.y > tree.height * L.band[1]) continue;
    if ((at.x * side.x + at.z * side.z) / r < L.facing) continue;
    let alone = true;
    for (let j = 0; j < mesh.count && alone; j += 1) {
      if (j === i) continue;
      mesh.getMatrixAt(j, other);
      const o = other.elements;
      const dx = o[12]! - at.x;
      const dy = o[13]! - at.y;
      const dz = o[14]! - at.z;
      if (dx * dx + dy * dy + dz * dz < L.alone * L.alone) alone = false;
    }
    if (!alone) continue;
    for (const turn of L.turns) {
      for (const lift of L.lifts) {
        const a = exact.atan2(at.x, at.z) + (turn * Math.PI) / 180;
        const l = (lift * Math.PI) / 180;
        out.set(exact.sin(a) * exact.cos(l), exact.sin(l), exact.cos(a) * exact.cos(l));
        from.copy(out).addScaledVector(dir, -out.dot(dir));
        if (from.lengthSq() < 0.25) continue;
        // A little over the rim: the way to the lens leans toward the bulb's tip.
        from.normalize().multiplyScalar(exact.cos(over)).addScaledVector(dir, exact.sin(over));
        if (Math.abs(from.y) > L.level) continue;
        // The glass itself and the whole line of sight to it want air: a bulb that sits in among the needles of
        // its twig is seen through them.
        let air: number = L.clear;
        for (let d = 0; d <= L.sight[0] && air > bestAir; d += L.sight[1]) {
          air = Math.min(air, airToWood(tree, at.x + from.x * d, at.y + from.y * d, at.z + from.z * d));
        }
        if (air > bestAir) {
          bestAir = air;
          best = i;
          bestAt.copy(at);
          bestDir.copy(dir);
          bestFrom.copy(from);
        }
      }
    }
  }
  if (best < 0) return null;
  // Glass and socket together, and their middle: the glass's middle is the bulb's place.
  const whole = M.glass.length + M.socket.length;
  const middle = bestAt.clone().addScaledVector(bestDir, -M.socket.length / 2);
  const distance = whole / (share * 2 * exact.tan((L.fov * Math.PI) / 360));
  const lens = middle.clone().addScaledVector(bestFrom, distance);
  return { position: [lens.x, lens.y, lens.z], target: [middle.x, middle.y, middle.z], fov: L.fov, aperture: 0, bulb: best, air: bestAir };
}
