// The cloth in taller folds that rise to the trunk (decisions (733), point 4 (b), and (765), point 2;
// src/world/trim/skirt.ts, trimSettings.skirt.tall): the cloth of every page, turned by no address. With no word
// given it is to the byte the cloth that sat at 6c09829b behind the word folds=tall. A hand alone shows the cloth
// as it was, and that cloth is the old one to the byte. The taller cloth is the same mesh, spoke for spoke and
// triangle for triangle, under the same cone and flat under the same gifts, and its folds stand about twice as
// high from the trunk to the foot of the part that stands up.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { clothAt, coneAt, rimAt, skirtRule, skirtShape } from '../src/world/trim/skirt';
import { baseEdge, baseProfile, packGifts } from '../src/world/trim/standin';
import { foldsTall, setFoldsTall, setSeatCloth, trimSettings } from '../src/world/trim/trimSettings';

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

// The cloth as it was under the eight gifts, at its three shapes. Kept on Dec 16 from the cloth of the join for the
// fifty-second cut (c5d1a335), whose skirt.ts gave the same four arrays to the byte, with no gift and with eight.
const WAS = [
  [1719724285, 963047988, 217931595, 3554903266],
  [1660626325, 845536948, 3048433950, 3403373556],
  [4000837127, 3961539364, 3023918911, 809479154],
];

// The cloth that sat (decision (765), point 2): the same sums read at 6c09829b with the word folds=tall given, on
// Dec 16, before the word was taken away. The last of each four, the triangles' own, is the old cloth's.
const SAT = [
  [3772604003, 3736458035, 3306916438, 3554903266],
  [1432337261, 437763751, 2441660735, 3403373556],
  [1462207271, 2236001070, 3137072990, 809479154],
];

afterEach(() => {
  setFoldsTall(null);
  setSeatCloth(null);
});

describe('the taller folds', () => {
  it('are on where no hand says otherwise, and no address turns them', () => {
    expect(foldsTall()).toBe(true);
    try {
      for (const search of ['', '?mode=capture&look=all', '?folds=', '?folds=tall', '?folds=low', '?level=low&folds=0', '?cloth=whole']) {
        vi.stubGlobal('location', { search });
        expect([search, foldsTall()]).toEqual([search, true]);
      }
      setFoldsTall(false);
      expect(foldsTall()).toBe(false);
      setFoldsTall(null);
      expect(foldsTall()).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('with no word given are to the byte the cloth that sat at 6c09829b with the word, at each of its three shapes', () => {
    // These sums are of the cloth that lies at the reach (the word seat=boards): the cloth drawn out before the
    // gifts, on with no word since Dec 17, has its own pins in tests/trim-seat.test.ts.
    setSeatCloth(false);
    expect([sums(0), sums(1), sums(2)]).toEqual(SAT);
    setFoldsTall(true);
    expect([sums(0), sums(1), sums(2)]).toEqual(SAT);
  });

  it('leave the cloth as it was, to the byte, where a hand turns them off', () => {
    setFoldsTall(false);
    setSeatCloth(false);
    expect([sums(0), sums(1), sums(2)]).toEqual(WAS);
  });
});

describe('the cloth with its taller folds', () => {
  it('is the same mesh: as many places, the same spokes and rings, and no triangle more', () => {
    for (const level of [0, 1, 2] as const) {
      setFoldsTall(false);
      const today = skirtShape(skirtRule(profile, gifts), level);
      setFoldsTall(null);
      const tall = skirtShape(skirtRule(profile, gifts), level);
      const { rings, spokes } = S.shapes[level];
      expect(tall.triangles).toBe(rings * spokes * 2 + spokes * 4);
      expect(tall.triangles).toBe(today.triangles);
      expect(tall.positions.length).toBe(today.positions.length);
      // The triangles are the old cloth's own, corner for corner: only where the corners stand has changed.
      expect(sum(tall.index)).toBe(WAS[level]![3]);
      expect(sum(tall.positions)).not.toBe(WAS[level]![0]);
    }
    expect(S.shapes[0].spokes).toBe(288);
  });

  it('is the same cloth twice, to the byte', () => {
    setFoldsTall(true);
    for (const level of [0, 1, 2] as const) expect(sums(level)).toEqual(sums(level));
  });

  it('stands under the cone of the profile as the old cloth did, with gifts on it and with none', () => {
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
    // Highest less lowest round a ring, MEASURED on Dec 16 (metres): the cloth as it was 0.021, 0.028, 0.030, 0.030, 0.034 at
    // 0.10, 0.15, 0.20, 0.25 and 0.30 from the trunk; with the taller folds 0.031, 0.051, 0.059, 0.059, 0.056.
    const rings = [0.1, 0.15, 0.2, 0.25, 0.3];
    setFoldsTall(false);
    const today = rings.map(spread);
    const flat = [0.6, 0.7].map(spread);
    setFoldsTall(null);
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
