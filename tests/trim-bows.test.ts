// The broad bow of the gifts (decisions (733), point 4 (a), and (751), point 3; src/world/trim/giftBow.ts): the bow
// of every page, turned by no address. A hand alone shows the bow as it was, and that bow is the old one to the
// byte; the broad bow is two broad cupped loops, two tails and a knot inside the same measures.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BOW_RISE, bowShape } from '../src/world/trim/giftBow';
import { BOW_MARK, ribbonMaterial, ribbonShape, ribbonWidth } from '../src/world/trim/giftRibbon';
import { trimLight } from '../src/world/trim/light';
import { baseEdge, baseProfile, packGifts } from '../src/world/trim/standin';
import { bowsBroad, setBowsBroad, trimSettings } from '../src/world/trim/trimSettings';

const G = trimSettings.gifts;
const B = G.bow;
const tree = { lowest: 0.32 };
const gifts = packGifts(tree, baseEdge(baseProfile('Linen Skirt', tree)), 8, 20261210);
const foot = trimSettings.skirt.thick;

function sum(a: Float32Array | Uint32Array, h = 2166136261): number {
  const bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  for (let i = 0; i < bytes.length; i += 1) h = Math.imul(h ^ bytes[i]!, 16777619) >>> 0;
  return h;
}

/** One sum over every gift's bow at one shape. */
function sumOfAll(level: 0 | 1 | 2): number {
  let h = 2166136261;
  gifts.forEach((g, i) => {
    const s = bowShape(g, i, level, foot);
    for (const a of [s.positions, s.normals, s.threads, s.band, s.index]) h = sum(a, h);
  });
  return h;
}

afterEach(() => setBowsBroad(null));

describe("the broad bow's word", () => {
  it('is on where nothing says otherwise, is turned by no address, and by a hand alone', () => {
    expect(bowsBroad()).toBe(true);
    try {
      for (const search of ['', '?mode=capture&look=all', '?bows=', '?bows=broad', '?bows=flat', '?level=low&bows=0']) {
        vi.stubGlobal('location', { search });
        expect([search, bowsBroad()]).toEqual([search, true]);
      }
      setBowsBroad(false);
      expect(bowsBroad()).toBe(false);
      setBowsBroad(null);
      expect(bowsBroad()).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('leaves the bow as it was, to the byte, where a hand turns the broad bow off, and is not that bow otherwise', () => {
    // The sums of the eight gifts' bows at each shape with the broad bow off. Read at 81140c7c before the broad bow
    // was written they were 2556770624, 1440388387, 3411260181; the bow stands on the box's edge, so they were read
    // anew when the edges were made rounder (decision (812), point 5 (a): 0.0035 m became 0.008 m).
    const was = [3747711158, 3337101354, 176625171];
    setBowsBroad(false);
    expect([sumOfAll(0), sumOfAll(1), sumOfAll(2)]).toEqual(was);
    setBowsBroad(null);
    const now = [sumOfAll(0), sumOfAll(1), sumOfAll(2)];
    for (const level of [0, 1, 2] as const) expect(now[level]).not.toBe(was[level]);
    // With no hand it is the broad bow, the same as a hand's.
    setBowsBroad(true);
    expect([sumOfAll(0), sumOfAll(1), sumOfAll(2)]).toEqual(now);
  });
});

describe('the broad bow', () => {
  it('is the same bow twice, to the byte, and not the bow of today', () => {
    setBowsBroad(true);
    for (const level of [0, 1, 2] as const) {
      expect(sumOfAll(level)).toBe(sumOfAll(level));
    }
    expect(sumOfAll(0)).not.toBe(2556770624);
  });

  it('has 784 triangles at the first shape, and at the second and third as many as the bow of today', () => {
    setBowsBroad(true);
    const broad = [0, 1, 2].map((level) => bowShape(gifts[0]!, 0, level as 0 | 1 | 2, foot).triangles);
    setBowsBroad(false);
    const today = [0, 1, 2].map((level) => bowShape(gifts[0]!, 0, level as 0 | 1 | 2, foot).triangles);
    expect(today).toEqual([280, 144, 80]);
    expect(broad).toEqual([784, 144, 80]);
    for (const level of [0, 1, 2] as const) {
      const S = G.shapes[level];
      const [loop, tail, knot] = B.broad.across[level]!;
      expect(broad[level]).toBe(2 * (2 * S.loop * (loop - 1) + 2 * S.tail * (tail - 1) + S.knot * (knot - 1)));
    }
    // Low draws no shape nearer than the second: a bow costs it what it costs today.
    expect(trimSettings.nearest.low).toBe(1);
  });

  it("stands over the flat of its own box's top, on the ribbon, and no higher than BOW_RISE over the gift", () => {
    setBowsBroad(true);
    for (const level of [0, 1, 2] as const) {
      gifts.forEach((g, i) => {
        const s = bowShape(g, i, level, foot);
        const cos = Math.cos(g.turn);
        const sin = Math.sin(g.turn);
        let highest = 0;
        for (let c = 0; c < s.positions.length / 3; c += 1) {
          const dx = s.positions[c * 3]! - g.x;
          const dz = s.positions[c * 3 + 2]! - g.z;
          expect(Math.abs(dx * cos - dz * sin)).toBeLessThanOrEqual(g.width / 2 + 1e-6);
          expect(Math.abs(dx * sin + dz * cos)).toBeLessThanOrEqual(g.depth / 2 + 1e-6);
          const y = s.positions[c * 3 + 1]!;
          expect(y).toBeGreaterThanOrEqual(g.height + 2 * G.ribbon.proud - 1e-6);
          expect(y).toBeLessThanOrEqual(g.height + BOW_RISE + 1e-6);
          highest = Math.max(highest, y - g.height);
        }
        expect(highest).toBeGreaterThan(0.012);
      });
    }
  });

  it('stands up from its knot: longer, taller loops whose far ends rise (decision (838), point 4)', () => {
    expect([B.broad.long, B.broad.tall, B.broad.rise]).toEqual([2.4, 1.3, 0.16]);
    setBowsBroad(true);
    // How high each gift's bow stands over its box, in widths of its own ribbon, at the nearest shape.
    const stands = gifts.map((g, i) => {
      const s = bowShape(g, i, 0, foot);
      let highest = 0;
      for (let c = 0; c < s.positions.length / 3; c += 1) highest = Math.max(highest, s.positions[c * 3 + 1]! - g.height);
      return Math.round((100 * highest) / ribbonWidth(g, i)) / 100;
    });
    // Read once: 1.82, 1.35, 1.84, 1.57, 1.85 and three more. The tallest stands over 1.8 widths of its ribbon
    // and none lies lower than 1.1.
    expect(stands.length).toBe(8);
    expect(Math.max(...stands)).toBeGreaterThan(1.8);
    expect(Math.min(...stands)).toBeGreaterThan(1.1);
  });

  it('is broader than the bow of today, and as broad as its rule says on a box with the room', () => {
    const widest = (level: 0 | 1 | 2, g: (typeof gifts)[number], i: number): number => {
      const s = bowShape(g, i, level, foot);
      let most = 0;
      for (let c = 0; c < s.band.length / 4; c += 1) most = Math.max(most, s.band[c * 4 + 2]!);
      return most;
    };
    gifts.forEach((g, i) => {
      setBowsBroad(false);
      const today = widest(0, g, i);
      setBowsBroad(true);
      const broad = widest(0, g, i);
      expect(broad).toBeGreaterThanOrEqual(today - 1e-7);
      expect(broad).toBeLessThanOrEqual((B.broad.full * ribbonWidth(g, i)) / 2 + 1e-7);
    });
    setBowsBroad(true);
    // The first gift is the widest box: its loops lie open by the whole of the rule.
    expect(widest(0, gifts[0]!, 0)).toBeCloseTo((B.broad.full * ribbonWidth(gifts[0]!, 0)) / 2, 6);
  });

  it('is cupped: on a loop\'s upper run the middle of the band stands over both its edges', () => {
    setBowsBroad(true);
    const across = B.broad.across[0]![0];
    const steps = G.shapes[0].loop;
    gifts.forEach((g, i) => {
      const s = bowShape(g, i, 0, foot);
      // The two loops come first, row by row; a row has `across` corners. A row a third of the way out and up.
      for (const loop of [0, 1]) {
        const row = loop * (steps + 1) + Math.round(steps * 0.3);
        const y = (j: number): number => s.positions[(row * across + j) * 3 + 1]!;
        const middle = y((across - 1) / 2);
        expect(middle).toBeGreaterThan(y(0));
        expect(middle).toBeGreaterThan(y(across - 1));
      }
    });
  });

  it('faces the way its corners turn, with unit faces and threads at a right angle to them', () => {
    setBowsBroad(true);
    for (const level of [0, 1, 2] as const) {
      gifts.forEach((g, i) => {
        const s = bowShape(g, i, level, foot);
        for (let c = 0; c < s.normals.length / 3; c += 1) {
          const n = [s.normals[c * 3]!, s.normals[c * 3 + 1]!, s.normals[c * 3 + 2]!];
          const t = [s.threads[c * 3]!, s.threads[c * 3 + 1]!, s.threads[c * 3 + 2]!];
          expect(Math.hypot(...n)).toBeCloseTo(1, 5);
          expect(Math.hypot(...t)).toBeCloseTo(1, 5);
          expect(n[0]! * t[0]! + n[1]! * t[1]! + n[2]! * t[2]!).toBeCloseTo(0, 5);
          expect(s.band[c * 4 + 2]!).toBeGreaterThan(0);
          expect(Math.abs(s.band[c * 4]!)).toBeLessThanOrEqual(s.band[c * 4 + 2]! + 1e-7);
        }
        let turned = 0;
        let faces = 0;
        const p = (q: number): number[] => [s.positions[q * 3]!, s.positions[q * 3 + 1]!, s.positions[q * 3 + 2]!];
        for (let k = 0; k < s.index.length; k += 3) {
          const [a, b, c] = [s.index[k]!, s.index[k + 1]!, s.index[k + 2]!];
          const [pa, pb, pc] = [p(a), p(b), p(c)];
          const e1 = [pb[0]! - pa[0]!, pb[1]! - pa[1]!, pb[2]! - pa[2]!];
          const e2 = [pc[0]! - pa[0]!, pc[1]! - pa[1]!, pc[2]! - pa[2]!];
          const face = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!];
          if (Math.hypot(...face) < 1e-12) continue;
          const n = [0, 1, 2].map((d) => s.normals[a * 3 + d]! + s.normals[b * 3 + d]! + s.normals[c * 3 + d]!);
          faces += 1;
          if (face[0]! * n[0]! + face[1]! * n[1]! + face[2]! * n[2]! > 0) turned += 1;
        }
        expect(turned).toBe(faces);
      });
    }
  });
});

describe("the bow's own satin (decision (886), points 2 and 3)", () => {
  it('a broad bow is known by its mark, a band and the bow as it was carry none', () => {
    for (const level of [0, 1, 2] as const) {
      gifts.forEach((g, i) => {
        setBowsBroad(true);
        const bow = bowShape(g, i, level, foot);
        for (let c = 0; c < bow.band.length / 4; c += 1) expect(bow.band[c * 4 + 3]!).toBeGreaterThan(BOW_MARK - 0.01);
        setBowsBroad(false);
        const was = bowShape(g, i, level, foot);
        for (let c = 0; c < was.band.length / 4; c += 1) expect(was.band[c * 4 + 3]!).toBeLessThan(0.5 * BOW_MARK);
        const band = ribbonShape(g, i, level, foot);
        for (let c = 0; c < band.band.length / 4; c += 1) expect(band.band[c * 4 + 3]!).toBeLessThan(0.5 * BOW_MARK);
      });
    }
  });
  it('gives back less of a plain light and lets less through than a band, and keeps a share of the wide sheen', () => {
    const S = B.satin;
    expect([S.body, S.through, S.wide, S.glint]).toEqual([0.09, 0.15, 0.25, 0.8]);
    expect(S.glint).toBeGreaterThan(0);
    expect(S.glint).toBeLessThanOrEqual(1);
    expect(S.body).toBeLessThan(G.ribbon.body);
    expect(S.through).toBeLessThan(G.ribbon.through);
    expect(S.wide).toBeGreaterThan(0);
    expect(S.wide).toBeLessThan(1);
  });
  it('is read by the ribbon\'s one material: one program, the bow told by the mark in the fourth number of band', () => {
    const material = ribbonMaterial(trimLight(tree), '#B3121E');
    expect((material.uniforms.uBow!.value as { toArray(): number[] }).toArray()).toEqual([B.satin.body, B.satin.through, B.satin.wide, BOW_MARK]);
    const text = material.fragmentShader;
    expect(text).toContain('float bow = step(0.5 * uBow.w, vBand.w);');
    expect(text).toContain('float body = mix(uRibbonLow.z, uBow.x, bow);');
    expect(text).toContain('mix(uRibbonLow.w, uBow.y, bow) * (trimRoom(vWorld, -n) + trimBulbs(vWorld, -n))');
    expect(text).toContain('(uSatinWide * mix(1.0, uBow.z, bow) * shade)');
    expect(text).toContain('(uSatin.y * mix(1.0, uBowGlint, bow) * shade)');
    expect(material.uniforms.uBowGlint!.value).toBe(B.satin.glint);
    expect(text).toContain('colour = vec4(satin * (light * body + wide) + mix(satin, vec3(1.0), uSatin.z) * sheen, 1.0);');
  });
});

