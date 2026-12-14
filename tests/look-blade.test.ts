// The look word `blade` (decision (186), point 3, the blade's first drawing): the needle's end drawn to a point
// with no pale fleck on it, and the needles' lean brought to T1c's. A trial, off; it works only with the word
// `needle`. Read before it on T1c's close branch tip beside our spray: T1c's needle narrows to 0.84 of its middle
// breadth near its end and leans 45 to 56 degrees off its shoot; ours stood at 0.90 with a square end, a white
// fleck on it, and leaned 62 (56 to 69).
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildFraserTwigs } from '../src/world/tree/fraser';
import { growTree } from '../src/world/tree/grow';
import { KIND_NEEDLE, makeTwig, shootLean, shootPicture, shootSideFacings, type TwigModel } from '../src/world/tree/twig';

const F = lookSettings.fraser;
const N = F.needleMake;
const B = F.bladeMake;
const SEED = F.modelSeed;
/** The twig of one shoot alone: it lies along y from the model's foot. */
const PLAIN = F.variants;
const LEVELS = [0, 1, 2, 3] as const;

afterEach(() => {
  for (const word of ['fraser', 'needle', 'blade'] as const) setLook(word, false);
});

type V3 = [number, number, number];
const at = (a: Float32Array, i: number): V3 => [a[i * 3]!, a[i * 3 + 1]!, a[i * 3 + 2]!];
const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const far = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const middle = (list: number[]): number => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]!;

interface Needle {
  /** The middle of each ring, from the foot to the last. */
  line: V3[];
  /** How wide the needle is at each ring, in metres. */
  wide: number[];
  /** The corners of its end past the last ring: one as it stands, two with the word. */
  ends: { at: V3; normal: V3; side: number }[];
  /** How far it leans off its shoot, in degrees: the way it leaves its foot (its first ring to its second) against the shoot's own way. Read so, the word needle's make gives the 62 (56 to 69) that was read in the picture. */
  lean: number;
  /** Where its foot stands on the shoot, 0 to 1. */
  foot: number;
}

/** The needles of a full twig, in the order they were made: five rings of six corners and the corners of the end. */
const fullNeedles = (t: TwigModel, each: number): Needle[] => {
  const out: Needle[] = [];
  const first = t.kind.indexOf(KIND_NEEDLE);
  const last = t.kind.lastIndexOf(KIND_NEEDLE);
  expect((last + 1 - first) % each).toBe(0);
  for (let i = first; i <= last; i += each) {
    const line: V3[] = [];
    const wide: number[] = [];
    for (let r = 0; r < 5; r += 1) {
      // The first and the fourth corner of a ring are its two edges.
      const a = at(t.position, i + r * 6);
      const b = at(t.position, i + r * 6 + 3);
      line.push(mid(a, b));
      wide.push(far(a, b));
    }
    const ends = [];
    for (let k = i + 30; k < i + each; k += 1) ends.push({ at: at(t.position, k), normal: at(t.normal, k), side: t.needle[k * 4 + 2]! });
    const foot = line[0]!;
    const lean = (Math.acos((line[1]![1] - foot[1]) / far(line[1]!, foot)) * 180) / Math.PI;
    out.push({ line, wide, ends, lean, foot: foot[1] / F.shootLength });
  }
  return out;
};

const digest = (values: ArrayLike<number>): number => {
  let h = 2166136261;
  const bytes = new Uint8Array(new Float32Array(values).buffer);
  for (let i = 0; i < bytes.length; i += 1) h = Math.imul(h ^ bytes[i]!, 16777619) >>> 0;
  return h;
};
const whole = (t: TwigModel): number[] => [digest(t.position), digest(t.normal), digest(t.axis), digest(t.needle), digest(t.kind), digest(t.foot), digest(t.index)];
const twigs = (): number[][][] => LEVELS.map((level) => [PLAIN, 0, 1].map((variant) => whole(makeTwig(level, variant, SEED))));

/** What a fir is drawn with: a renderer that draws nothing writes down the materials the fir asks it to draw with. */
const drawn = (): { defines: Record<string, unknown>; fragment: string; vertex: string; triangles: number }[] => {
  setLook('fraser', true);
  const built = buildFraserTwigs(growTree('fraser', 6, config.seed), SEED);
  built.mesh.updateMatrixWorld(true);
  const found = new Map<THREE.ShaderMaterial, THREE.BufferGeometry>();
  const renderer = {
    info: { autoReset: true },
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(1920, 1080),
    getContextAttributes: () => ({ antialias: false }),
    render: () => undefined,
    renderBufferDirect: (_c: unknown, _s: unknown, geometry: THREE.BufferGeometry, material: THREE.ShaderMaterial) => {
      found.set(material, geometry);
    },
  } as unknown as THREE.WebGLRenderer;
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 60);
  camera.position.set(0.4, 1.6, 1.1);
  camera.lookAt(0, 1.5, 0);
  camera.updateMatrixWorld(true);
  built.mesh.onBeforeRender(renderer, new THREE.Scene(), camera, built.mesh.geometry, built.mesh.material as THREE.Material, null as never);
  const list = [...found.entries()].map(([m, g]) => ({ defines: { ...m.defines }, fragment: m.fragmentShader, vertex: m.vertexShader, triangles: ((g.index?.count ?? 0) / 3) * ((g as THREE.InstancedBufferGeometry).instanceCount ?? 1) }));
  built.dispose();
  return list;
};
const bladeNames = (defines: Record<string, unknown>): string[] => Object.keys(defines).filter((k) => k.startsWith('BLADE_'));

describe("the needle's pointed end and its lean stand behind the word blade", () => {
  it('is a trial word that is off, on by its own name alone', () => {
    expect(LOOK_TRIALS).toContain('blade');
    expect(LOOK_KEPT).not.toContain('blade');
    expect(LOOK_WITH_ALL).not.toContain('blade');
    expect(lookOn('blade')).toBe(false);
  });

  it('without the word needle it makes nothing: every twig as it stood, and no material told of it', () => {
    const before = twigs();
    setLook('blade', true);
    expect(twigs()).toEqual(before);
    for (const m of drawn()) expect(bladeNames(m.defines)).toEqual([]);
    setLook('blade', false);
    setLook('needle', true);
    const needle = twigs();
    for (const m of drawn()) expect(bladeNames(m.defines)).toEqual([]);
    // The word on and off again leaves no trace on the word needle's twigs.
    setLook('blade', true);
    const both = twigs();
    setLook('blade', false);
    expect(twigs()).toEqual(needle);
    // And with both words the near levels are made otherwise; the far shoot's card is not.
    for (const level of [0, 1, 3]) expect(both[level]).not.toEqual(needle[level]);
    expect(both[2]).toEqual(needle[2]);
  });

  it('costs no needle and no triangle on any level: one corner more a full needle, and the far shoot\'s pictures traced from the blade in the sizes they had', () => {
    setLook('needle', true);
    const off = LEVELS.map((level) => [PLAIN, 0, 1, 2].map((variant) => makeTwig(level, variant, SEED)));
    const pictures = [shootPicture(SEED), shootLean(SEED)].map((levels) => levels.map((l) => digest(l.data)));
    const sides = JSON.stringify(shootSideFacings(SEED));
    const sizes = [shootPicture(SEED), shootLean(SEED)].map((levels) => levels.map((l) => [l.width, l.height]));
    setLook('blade', true);
    for (const level of LEVELS) {
      [PLAIN, 0, 1, 2].forEach((variant, k) => {
        const on = makeTwig(level, variant, SEED);
        const was = off[level]![k]!;
        expect(on.triangles).toBe(was.triangles);
        expect(on.needles).toBe(was.needles);
        expect(on.index.length).toBe(was.index.length);
        // A full needle's end is two corners in one place where it was one.
        expect(on.kind.length - was.kind.length).toBe(level === 0 ? on.needles : 0);
      });
    }
    // Step B (decision (236), point 6): the far shoot's pictures are traced from the make the near levels draw,
    // so they move with the word, in the same sizes.
    const traced = [shootPicture(SEED), shootLean(SEED)];
    expect(traced.map((levels) => levels.map((l) => digest(l.data)))).not.toEqual(pictures);
    expect(traced.map((levels) => levels.map((l) => [l.width, l.height]))).toEqual(sizes);
    expect(JSON.stringify(shootSideFacings(SEED))).not.toBe(sides);
  });

  it('draws a full needle to a point: full width to near nine tenths, three quarters at the last ring, and the end in one place facing as each side does', () => {
    setLook('needle', true);
    const off = fullNeedles(makeTwig(0, PLAIN, SEED), 31);
    setLook('blade', true);
    const on = fullNeedles(makeTwig(0, PLAIN, SEED), 32);
    expect(on.length).toBe(off.length);
    expect(B.rings.length).toBe(N.rings.length);
    for (const n of on) {
      const full = n.wide[2]!;
      expect(n.wide[1]! / full).toBeCloseTo(1, 3);
      expect(n.wide[3]! / full).toBeCloseTo(1, 3);
      // The foot as the word needle makes it.
      expect(n.wide[0]! / full).toBeCloseTo(N.rings[0]![1], 3);
      // The last ring: T1c's needle keeps 0.72 to 0.86 of its breadth near the end.
      expect(n.wide[4]! / full).toBeCloseTo(B.rings[4]![1], 3);
      expect(B.rings[4]![1]).toBeGreaterThan(0.7);
      expect(B.rings[4]![1]).toBeLessThan(0.86);
      // The end: two corners in one place, past the last ring, one facing as the upper side and one as the under.
      expect(n.ends.length).toBe(2);
      const [above, below] = n.ends as [Needle['ends'][0], Needle['ends'][0]];
      expect(far(above.at, below.at)).toBe(0);
      expect(dot(above.normal, below.normal)).toBeCloseTo(-1, 5);
      expect(above.side).toBe(1);
      expect(below.side).toBe(-1);
      // The point stands past the last ring by what is left of the needle's length: it closes over a short way.
      const past = far(above.at, n.line[4]!);
      const long = far(n.line[0]!, above.at);
      expect(past / long).toBeGreaterThan(0.02);
      expect(past / long).toBeLessThan(0.06);
    }
    // As the word needle makes it the end is blunt: full width at nineteen twentieths and one corner for the end.
    for (const n of off) {
      expect(n.ends.length).toBe(1);
      expect(n.ends[0]!.side).toBe(0);
      expect(n.wide[4]! / n.wide[2]!).toBeLessThan(0.7);
    }
    expect(N.rings[3]![0]).toBeGreaterThan(B.rings[3]![0]);
  });

  it("brings the needles' lean off their shoot to T1c's: the middle inside 45 to 56 degrees, where the word needle stands at 62", () => {
    setLook('needle', true);
    const off = fullNeedles(makeTwig(0, PLAIN, SEED), 31);
    setLook('blade', true);
    const on = fullNeedles(makeTwig(0, PLAIN, SEED), 32);
    // Below the last needles, which stand up about the bud and keep their own lean.
    const below = (list: Needle[]): number[] => list.filter((n) => n.foot < N.cup.from - 0.02).map((n) => n.lean);
    const was = middle(below(off));
    const now = middle(below(on));
    expect(was).toBeGreaterThan(60);
    expect(was).toBeLessThan(64);
    expect(now).toBeGreaterThan(45);
    expect(now).toBeLessThan(56);
    expect(was - now).toBeGreaterThan(8);
    expect(B.sweep[0]).toBeLessThan(N.sweep[0]);
    expect(B.sweep[1]).toBeLessThan(N.sweep[1]);
    // Every needle keeps its foot: only its way off the shoot is another.
    on.forEach((n, i) => expect(far(n.line[0]!, off[i]!.line[0]!)).toBeLessThan(n.wide[2]!));
  });

  it("lets the under side's silver bands die away before the end on real needles, tells a far shoot the share left, and only with both words", () => {
    setLook('needle', true);
    const off = drawn();
    setLook('blade', true);
    const on = drawn();
    expect(on.length).toBe(off.length);
    let real = 0;
    let cards = 0;
    for (const [i, m] of on.entries()) {
      // One program text; the word is in the defines alone.
      expect(m.fragment).toBe(off[i]!.fragment);
      expect(m.vertex).toBe(off[i]!.vertex);
      expect(m.triangles).toBe(off[i]!.triangles);
      const rest = Object.fromEntries(Object.entries(m.defines).filter(([k]) => !k.startsWith('BLADE_') && !k.startsWith('FAR_BAND_')));
      expect(rest).toEqual(off[i]!.defines);
      if (m.defines.CARD !== undefined) {
        cards += 1;
        expect(bladeNames(m.defines)).toEqual([]);
        // Step B: a far shoot is told the share of its bands left, the mean over the needle's length, and no other paint.
        expect(m.defines.FAR_BAND_KEPT).toBe(((B.bandEnd[0] + B.bandEnd[1]) / 2).toFixed(4));
        expect(m.defines.FAR_BAND_BETWEEN).toBe('1.000');
        continue;
      }
      expect(m.defines.FAR_BAND_KEPT).toBeUndefined();
      real += 1;
      expect(bladeNames(m.defines).sort()).toEqual(['BLADE_BAND_FROM', 'BLADE_BAND_TO', 'BLADE_END']);
      expect(m.defines.BLADE_BAND_FROM).toBe(B.bandEnd[0].toFixed(3));
      expect(m.defines.BLADE_BAND_TO).toBe(B.bandEnd[1].toFixed(3));
    }
    expect(real).toBeGreaterThan(0);
    expect(cards).toBeGreaterThan(0);
    // The program reads the word in one place, on the bands; they die away over the narrowing end and are gone before the point.
    const one = on[0]!;
    expect(one.vertex).not.toContain('BLADE_');
    expect(one.fragment.match(/#ifdef BLADE_END/g)!.length).toBe(1);
    expect(one.fragment).toContain('bands *= 1.0 - smoothstep(float(BLADE_BAND_FROM), float(BLADE_BAND_TO), along);');
    expect(B.bandEnd[0]).toBeLessThan(B.bandEnd[1]);
    expect(B.bandEnd[0]).toBeGreaterThan(B.rings[3]![0]);
    expect(B.bandEnd[1]).toBeLessThan(1);
  });
});
