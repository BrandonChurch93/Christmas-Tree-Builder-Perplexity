// STAND-IN helper. Stand-ins are unlit, so a shape carries a fixed shade in its vertex colours to read as a solid:
// a face that looks up is brightest, a face that looks down darkest. It is not light, and nothing in a scene changes it.
import * as THREE from 'three';

/** The fixed shade of a face by the way it looks, from about 0.45 (down) to 1 (up). */
export function standInShade(nx: number, ny: number, nz: number): number {
  return Math.min(1, Math.max(0.4, 0.72 + 0.25 * ny + 0.06 * nx + 0.08 * nz));
}

/** Gives a shape flat faces and their fixed shade. Returns a new geometry; the one handed in is disposed. */
export function shadedStandIn(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  geometry.dispose();
  flat.computeVertexNormals();
  const normal = flat.getAttribute('normal');
  const colour = new Float32Array(normal.count * 3);
  for (let i = 0; i < normal.count; i += 1) colour.fill(standInShade(normal.getX(i), normal.getY(i), normal.getZ(i)), i * 3, i * 3 + 3);
  flat.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  if (flat.hasAttribute('uv')) flat.deleteAttribute('uv');
  return flat;
}

/** The triangles of a shape made by `shadedStandIn`. */
export function trianglesOf(geometry: THREE.BufferGeometry): number {
  return geometry.getAttribute('position').count / 3;
}
