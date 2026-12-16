// The cloth in taller folds that rise to the trunk (decision (733), point 4 (b); src/world/trim/skirt.ts,
// trimSettings.skirt.tall): behind a word that is off. With the word off the cloth is today's to the byte. With it
// on the cloth is the same mesh, spoke for spoke and triangle for triangle, under the same cone and flat under the
// same gifts, and its folds stand about twice as high from the trunk to the foot of the part that stands up.
import { afterEach, describe, expect, it } from 'vitest';
import { clothAt, coneAt, rimAt, skirtRule, skirtShape } from '../src/world/trim/skirt';
import { baseEdge, baseProfile, packGifts } from '../src/world/trim/standin';
import { foldsTall, foldsTallFromAddress, setFoldsTall, trimSettings } from '../src/world/trim/trimSettings';

const S = trimSettings.skirt;
const tree = { lowest: 0.32 };
const profile = baseProfile('Linen Skirt', tree);
const gifts = packGifts(tree, baseEdge(profile), 8, 20261210);
const TAU = 2 * Math.PI;

function sum(a: ArrayLike<number>): number {
  let h = 2166136261;
  const bytes = new Uint8Array((a as Float32Array).buffer, (a as Float32Array).byteOffset, (a as Float32Array).byteLength);
  for (let i = 0; i < bytes.length; i += 1) h = Math.imul(h ^ bytes[i]!, 16777619) >>> 0;
  return h;
}

/** The sums of the cloth laid under the eight gifts at one shape: its places, its normals, its cloth numbers, its triangles. */
function sums(level: 0 | 1 | 2): number[] {
  const s = skirtShape(skirtRule(profile, gifts), level);
  return [sum(s.positions), sum(s.normals), sum(s.cloth), sum(s.index)];
}

/** How far the cloth's height runs round one ring, highest less lowest, with no gift on it. */
function spread(r: number): number {
  const rule = skirtRule(profile);
  let most = -Infinity;
  let least = Infinity;
  for (let j = 0; j < 720; j += 1) {
    const h = clothAt(rule, r, (j / 720) * TAU);
    most = Math.max(most, h);
    least = Math.min(least, h);
  }
  return most - least;
}

// Today's cloth under the eight gifts, at its three shapes. Kept on Dec 16 from the cloth of the join for the
// fifty-second cut (c5d1a335), whose skirt.ts gave the same four arrays to the byte, with no gift and with eight.
const TODAY = [
  [1719724285, 963047988, 217931595, 3554903266],
  [1660626325, 845536948, 3048433950, 3403373556],
  [4000837127, 3961539364, 3023918911, 809479154],
];

afterEach(() => setFoldsTall(null));

describe('the word of the taller folds', () => {
  it('is off where no hand and no page says it, and folds=tall alone says it', () => {
    expect(foldsTall()).toBe(false);
    expect(foldsTallFromAddress('?folds=tall')).toBe(true);
    expect(foldsTallFromAddress('?level=high&folds=tall')).toBe(true);
    for (const search of ['', '?folds', '?folds=1', '?folds=Tall', '?fold=tall', '?cloth=whole']) expect(foldsTallFromAddress(search), search).toBe(false);
    setFoldsTall(true);
    expect(foldsTall()).toBe(true);
    setFoldsTall(false);
    expect(foldsTall()).toBe(false);
  });

  it('off, leaves today\'s cloth to the byte at each of its three shapes', () => {
    expect([sums(0), sums(1), sums(2)]).toEqual(TODAY);
    setFoldsTall(false);
    expect([sums(0), sums(1), sums(2)]).toEqual(TODAY);
  });
});

describe('the cloth with its taller folds', () => {
  it('is the same mesh: as many places, the same spokes and rings, and no triangle more', () => {
    for (const level of [0, 1, 2] as const) {
      const today = skirtShape(skirtRule(profile, gifts), level);
      setFoldsTall(true);
      const tall = skirtShape(skirtRule(profile, gifts), level);
      setFoldsTall(null);
      const { rings, spokes } = S.shapes[level];
      expect(tall.triangles).toBe(rings * spokes * 2 + spokes * 4);
      expect(tall.triangles).toBe(today.triangles);
      expect(tall.positions.length).toBe(today.positions.length);
      // The triangles are today's own, corner for corner: only where the corners stand has changed.
      expect(sum(tall.index)).toBe(TODAY[level]![3]);
      expect(sum(tall.positions)).not.toBe(TODAY[level]![0]);
    }
    expect(S.shapes[0].spokes).toBe(288);
  });

  it('is the same cloth twice, to the byte', () => {
    setFoldsTall(true);
    for (const level of [0, 1, 2] as const) expect(sums(level)).toEqual(sums(level));
  });

  it('stands under the cone of the profile as today\'s does, with gifts on it and with none', () => {
    setFoldsTall(true);
    const lap = S.seam.lift;
    for (const rule of [skirtRule(profile), skirtRule(profile, gifts)]) {
      let worstIn = -Infinity;
      let worstOut = -Infinity;
      let lowest = Infinity;
      for (let j = 0; j < 720; j += 1) {
        const angle = (j / 720) * TAU;
        const rim = rimAt(rule, angle);
        for (let i = 0; i <= 400; i += 1) {
          const r = S.hole + ((rim - S.hole) * i) / 400;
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
    }
  });

  it('lies flat under every gift that packGifts stands on it', () => {
    setFoldsTall(true);
    const rule = skirtRule(profile, gifts);
    for (const g of gifts) {
      const c = Math.cos(g.turn);
      const s = Math.sin(g.turn);
      for (const [a, d] of [[0, 0], [0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]] as const) {
        const x = g.x + a * g.width * c + d * g.depth * s;
        const z = g.z - a * g.width * s + d * g.depth * c;
        const r = Math.hypot(x, z);
        if (r > rimAt(rule, Math.atan2(x, z))) continue;
        expect(clothAt(rule, r, Math.atan2(x, z))).toBeCloseTo(S.thick, 9);
      }
    }
  });

  it('folds taller from the trunk to the foot of the part that stands up, and lies as it lay past the cone\'s foot', () => {
    // Highest less lowest round a ring, MEASURED on Dec 16 (metres): today 0.021, 0.028, 0.030, 0.030, 0.034 at
    // 0.10, 0.15, 0.20, 0.25 and 0.30 from the trunk; with the taller folds 0.031, 0.051, 0.059, 0.059, 0.056.
    const rings = [0.1, 0.15, 0.2, 0.25, 0.3];
    const today = rings.map(spread);
    const flat = [0.6, 0.7].map(spread);
    setFoldsTall(true);
    const tall = rings.map(spread);
    const flatTall = [0.6, 0.7].map(spread);
    for (let i = 0; i < rings.length; i += 1) expect(tall[i]! / today[i]!, `at ${rings[i]} m`).toBeGreaterThan(1.4);
    // They rise to the trunk: a tenth of a metre from it the cloth already runs over 0.03 m up and down.
    expect(tall[0]!).toBeGreaterThan(0.03);
    expect(Math.max(...tall)).toBeGreaterThan(0.055);
    // Past the cone's foot the cloth lies as it lay, within three millimetres.
    for (let i = 0; i < flat.length; i += 1) expect(Math.abs(flatTall[i]! - flat[i]!)).toBeLessThan(0.003);
  });

  it('keeps every normal of its upper face whole and looking up', () => {
    setFoldsTall(true);
    const rule = skirtRule(profile, gifts);
    for (const level of [0, 1, 2] as const) {
      const { rings, spokes } = S.shapes[level];
      const shape = skirtShape(rule, level);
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
