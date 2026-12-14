// The linen skirt's shape (src/world/trim/skirt.ts): the same cloth every time, inside the plain shape the stand-in
// declares for the part that stands up, flat on the floor past it, under nothing that stands on a room's floor, and
// flat under a gift.
import { describe, expect, it } from 'vitest';
import { ROOM_PLANS } from '../src/world/rooms/plan';
import { clothAt, coneAt, rimAt, skirtRule, skirtShape } from '../src/world/trim/skirt';
import { baseEdge, baseProfile, packGifts } from '../src/world/trim/standin';
import { trimSettings } from '../src/world/trim/trimSettings';

const S = trimSettings.skirt;
const tree = { lowest: 0.32 };
const profile = baseProfile('Linen Skirt', tree);
const TAU = 2 * Math.PI;

function sum(a: ArrayLike<number>): number {
  let h = 2166136261;
  const bytes = new Uint8Array((a as Float32Array).buffer, (a as Float32Array).byteOffset, (a as Float32Array).byteLength);
  for (let i = 0; i < bytes.length; i += 1) h = Math.imul(h ^ bytes[i]!, 16777619) >>> 0;
  return h;
}

describe('the linen skirt', () => {
  it('is the same cloth twice, to the byte, at each of its three shapes', () => {
    for (const level of [0, 1, 2] as const) {
      const a = skirtShape(skirtRule(profile), level);
      const b = skirtShape(skirtRule(profile), level);
      expect([sum(a.positions), sum(a.normals), sum(a.cloth), sum(a.index)]).toEqual([sum(b.positions), sum(b.normals), sum(b.cloth), sum(b.index)]);
    }
    const other = skirtShape(skirtRule(profile, [], S.seed + 1), 2);
    expect(sum(other.positions)).not.toBe(sum(skirtShape(skirtRule(profile), 2).positions));
  });

  it('stands under the cone of the profile, and past its foot no more than the named number over it', () => {
    const rule = skirtRule(profile);
    const lap = S.seam.lift;
    let worstIn = -Infinity;
    let worstOut = -Infinity;
    let lowest = Infinity;
    for (let j = 0; j < 720; j += 1) {
      const angle = (j / 720) * TAU;
      const rim = rimAt(rule, angle);
      for (let i = 0; i <= 400; i += 1) {
        const r = S.hole + ((rim - S.hole) * i) / 400;
        // The lapped edge is lifted by the cloth's second thickness at most: taken everywhere, the worst case.
        const h = clothAt(rule, r, angle, rim) + lap;
        lowest = Math.min(lowest, h - lap);
        const over = h - coneAt(profile, r);
        if (r <= profile.bottom - S.rim.overWithin) worstIn = Math.max(worstIn, over);
        else worstOut = Math.max(worstOut, over);
      }
    }
    expect(worstIn, 'the part that stands up reaches over the cone').toBeLessThanOrEqual(0);
    expect(worstOut, 'the flat part stands higher over the cone than trimSettings.skirt.rim.over').toBeLessThanOrEqual(S.rim.over);
    expect(lowest, 'the cloth dips under its own thickness').toBeGreaterThanOrEqual(S.thick - 1e-9);
  });

  it('has real folds: the part that stands up is not a smooth cone', () => {
    const rule = skirtRule(profile);
    let most = 0;
    let least = Infinity;
    for (let j = 0; j < 720; j += 1) {
      const h = clothAt(rule, 0.25, (j / 720) * TAU);
      most = Math.max(most, h);
      least = Math.min(least, h);
    }
    expect(most - least).toBeGreaterThan(0.008);
  });

  it('is rumpled where it lies: ridges stand on the flat part, the edge stands in ripples and runs in and out', () => {
    const rule = skirtRule(profile);
    // The flat part, clear of the hem: round the cloth at one distance, the cloth stands at unlike heights.
    let most = 0;
    let least = Infinity;
    for (let j = 0; j < 1440; j += 1) {
      const h = clothAt(rule, 0.66, (j / 1440) * TAU);
      most = Math.max(most, h);
      least = Math.min(least, h);
    }
    expect(most - least, 'the flat part is smooth').toBeGreaterThan(0.008);
    // The edge itself: how high it stands, and how far it lies from the trunk, both unlike round the cloth.
    let high = 0;
    let low = Infinity;
    let far = 0;
    let near = Infinity;
    let turns = 0;
    let rising = true;
    let last = 0;
    for (let j = 0; j <= 1440; j += 1) {
      const angle = (j / 1440) * TAU;
      const rim = rimAt(rule, angle);
      const h = clothAt(rule, rim - S.rim.hem, angle, rim);
      high = Math.max(high, h);
      low = Math.min(low, h);
      far = Math.max(far, rim);
      near = Math.min(near, rim);
      if (j > 0 && Math.abs(h - last) > 1e-7) {
        const up = h > last;
        if (up !== rising) turns += 1;
        rising = up;
      }
      last = h;
    }
    expect(high - low, 'the edge lies flat').toBeGreaterThan(0.012);
    expect(far - near, 'the edge is a circle').toBeGreaterThan(0.05);
    // More rises and falls than the three large waves alone could give (at most 16).
    expect(turns, 'the edge has no ripples').toBeGreaterThan(20);
  });

  it('keeps its rim inside its reach, and its reach short of everything that stands on a floor of the three rooms', () => {
    const rule = skirtRule(profile);
    for (let j = 0; j < 720; j += 1) {
      const rim = rimAt(rule, (j / 720) * TAU);
      expect(rim).toBeLessThanOrEqual(S.reach);
      expect(rim).toBeGreaterThanOrEqual(S.reach - S.rim.in - 1e-9);
    }
    expect(S.reach).toBeGreaterThan(baseEdge(profile));
    for (const plan of Object.values(ROOM_PLANS)) {
      for (const box of plan.boxes) {
        if (box.flat) continue;
        // Only what stands low enough for a cloth on the floor to meet it.
        if (box.at[1] - box.size[1] / 2 > S.rim.over) continue;
        const dx = Math.max(Math.abs(box.at[0] - plan.tree[0]) - box.size[0] / 2, 0);
        const dz = Math.max(Math.abs(box.at[2] - plan.tree[1]) - box.size[2] / 2, 0);
        expect(Math.sqrt(dx * dx + dz * dz), `the cloth runs under the ${box.name} of the ${plan.id} room`).toBeGreaterThan(S.reach);
      }
    }
  });

  it('lies flat under every gift that packGifts stands on it', () => {
    const gifts = packGifts(tree, baseEdge(profile), 8, 20261210);
    const rule = skirtRule(profile, gifts);
    for (const g of gifts) {
      const c = Math.cos(g.turn);
      const s = Math.sin(g.turn);
      for (const [a, d] of [[0, 0], [0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]] as const) {
        // A corner of the footprint, from the gift's own frame as giftNear reads it.
        const x = g.x + a * g.width * c + d * g.depth * s;
        const z = g.z - a * g.width * s + d * g.depth * c;
        const r = Math.hypot(x, z);
        if (r > rimAt(rule, Math.atan2(x, z))) continue;
        expect(clothAt(rule, r, Math.atan2(x, z))).toBeCloseTo(S.thick, 9);
      }
    }
    // And with no gift the same place carries the rule's own height, which is not flat everywhere.
    const bare = skirtRule(profile);
    let lifted = 0;
    for (let j = 0; j < 360; j += 1) lifted = Math.max(lifted, clothAt(bare, 0.6, (j / 360) * TAU) - S.thick);
    expect(lifted).toBeGreaterThan(0.0005);
  });

  it('counts its triangles by its shape, and every normal of its upper face is whole and looks up', () => {
    const rule = skirtRule(profile);
    for (const level of [0, 1, 2] as const) {
      const { rings, spokes } = S.shapes[level];
      const shape = skirtShape(rule, level);
      expect(shape.triangles).toBe(rings * spokes * 2 + spokes * 4);
      const top = (rings + 1) * (spokes + 1);
      for (let o = 0; o < top; o += 1) {
        const n = Math.hypot(shape.normals[o * 3]!, shape.normals[o * 3 + 1]!, shape.normals[o * 3 + 2]!);
        expect(n).toBeCloseTo(1, 5);
        expect(shape.normals[o * 3 + 1]!).toBeGreaterThan(0);
      }
      for (let i = 0; i < shape.positions.length; i += 1) expect(Number.isFinite(shape.positions[i]!)).toBe(true);
    }
  });
});
