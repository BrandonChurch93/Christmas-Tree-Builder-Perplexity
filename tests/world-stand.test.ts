// The tree's stand (src/world/tree/stand.ts): a cup about the trunk's foot on four tube legs, as the approved
// picture of the tree has it (references/approved/T1.jpg). It stands on the floor, keeps to its stated size and
// is the same shape every time.
import { describe, expect, it } from 'vitest';
import { lookSettings } from '../src/core/lookSettings';
import { standForTree, standShape } from '../src/world/tree/stand';

const TRUNK = 0.036;

describe('the stand under the tree', () => {
  it('stands on the floor and keeps inside the size it states', () => {
    const stand = standShape(TRUNK);
    const at = stand.geometry.getAttribute('position');
    let low = Infinity;
    let high = -Infinity;
    let far = 0;
    for (let i = 0; i < at.count; i += 1) {
      low = Math.min(low, at.getY(i));
      high = Math.max(high, at.getY(i));
      far = Math.max(far, Math.sqrt(at.getX(i) ** 2 + at.getZ(i) ** 2));
    }
    expect(low).toBeGreaterThanOrEqual(-1e-6);
    expect(low).toBeLessThan(0.005);
    expect(high).toBeLessThanOrEqual(stand.height + 1e-6);
    expect(far).toBeLessThanOrEqual(stand.reach + 1e-6);
    expect(far).toBeGreaterThan(stand.reach - 0.01);
    stand.geometry.dispose();
  });

  it('takes the trunk into its cup: the rim is wider than the trunk and stands at the stated height', () => {
    const S = lookSettings.stand;
    const stand = standShape(TRUNK);
    expect(stand.height).toBeCloseTo(S.cupFoot + S.cupHeight, 9);
    const at = stand.geometry.getAttribute('position');
    let rim = 0;
    for (let i = 0; i < at.count; i += 1) {
      if (Math.abs(at.getY(i) - stand.height) < 1e-6) rim = Math.max(rim, Math.sqrt(at.getX(i) ** 2 + at.getZ(i) ** 2));
    }
    expect(rim).toBeCloseTo(TRUNK + S.cupWall, 5);
    stand.geometry.dispose();
  });

  it('has four legs and stays a small shape', () => {
    expect(lookSettings.stand.legs).toBe(4);
    const stand = standShape(TRUNK);
    expect(stand.triangles).toBeGreaterThan(200);
    expect(stand.triangles).toBeLessThan(2000);
    stand.geometry.dispose();
  });

  it('is the same shape every time', () => {
    const a = standShape(TRUNK);
    const b = standShape(TRUNK);
    expect(Array.from(a.geometry.getAttribute('position').array)).toEqual(Array.from(b.geometry.getAttribute('position').array));
    a.geometry.dispose();
    b.geometry.dispose();
  });

  it('gives a scene the stand of a grown tree in one call: the same shape about the trunk of that tree', () => {
    const limbs = new Float32Array(8);
    limbs[6] = TRUNK;
    const stand = standForTree({ limbs });
    const shape = standShape(TRUNK);
    expect(stand.triangles).toBe(shape.triangles);
    expect(stand.height).toBe(shape.height);
    expect(stand.mesh.geometry.getAttribute('position').count).toBe(shape.triangles * 3);
    stand.dispose();
    shape.geometry.dispose();
  });
});
