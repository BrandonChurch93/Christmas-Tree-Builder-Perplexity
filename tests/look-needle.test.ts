import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import config from '../config/showcase.json';
import { LOOK_WITH_ALL, LOOK_TRIALS, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildFraserTwigs } from '../src/world/tree/fraser';
import { growTree } from '../src/world/tree/grow';
import { KIND_BUD, KIND_FLAT_NEEDLE, KIND_NEEDLE, KIND_STEM, makeTwig, shootLean, shootPicture, shootSideFacings, type TwigModel } from '../src/world/tree/twig';

const F = lookSettings.fraser;
const N = F.needleMake;
const SEED = F.modelSeed;
/** The twig of one shoot alone: it lies along y from the model's foot, its side is x and its up is z. */
const PLAIN = F.variants;
const LEVELS = [0, 1, 2, 3] as const;
/** How many triangles more the three rounder buds of a shoot of the full level are. */
const BUD_MORE = 2 * (N.bud.sides[0] * N.bud.sides[1] - 7 * 5) + 4 * (N.bud.sides[2] * N.bud.sides[3] - 5 * 3);

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', 'whorl', 'needle', 'shoot'] as const) setLook(word, false);
});

type V3 = [number, number, number];
const at = (t: TwigModel, i: number): V3 => [t.position[i * 3]!, t.position[i * 3 + 1]!, t.position[i * 3 + 2]!];
const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const far = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

interface Needle {
  /** The middle of each ring, from the foot to the last. */
  line: V3[];
  /** How wide the needle is at each ring, in metres. */
  wide: number[];
  /** The middle of its end. */
  tip: V3;
  /** How far past its last ring the middle of the end stands along the needle; under 0 it sits back. */
  tipOut: number;
  long: number;
}

/** The needles of a full twig, in the order they were made: five rings of six corners and the middle of the end. */
const fullNeedles = (t: TwigModel): Needle[] => {
  const out: Needle[] = [];
  const first = t.kind.indexOf(KIND_NEEDLE);
  const last = t.kind.lastIndexOf(KIND_NEEDLE);
  expect((last + 1 - first) % 31).toBe(0);
  for (let i = first; i <= last; i += 31) {
    const line: V3[] = [];
    const wide: number[] = [];
    for (let r = 0; r < 5; r += 1) {
      // The first and the fourth corner of a ring are its two edges.
      const a = at(t, i + r * 6);
      const b = at(t, i + r * 6 + 3);
      line.push(mid(a, b));
      wide.push(far(a, b));
    }
    const tip = at(t, i + 30);
    const axis: V3 = [t.axis[(i + 30) * 3]!, t.axis[(i + 30) * 3 + 1]!, t.axis[(i + 30) * 3 + 2]!];
    const end = line[4]!;
    const tipOut = (tip[0] - end[0]) * axis[0] + (tip[1] - end[1]) * axis[1] + (tip[2] - end[2]) * axis[2];
    out.push({ line, wide, tip, tipOut, long: far(line[0]!, end) });
  }
  return out;
};

/** The widest a kind of corner stands off the shoot's own line at the model's foot. */
const stemRadius = (t: TwigModel): number => {
  let most = 0;
  for (let i = 0; i < t.kind.length; i += 1) if (t.kind[i] === KIND_STEM && Math.abs(t.position[i * 3 + 1]!) < 1e-6) most = Math.max(most, Math.hypot(t.position[i * 3]!, t.position[i * 3 + 2]!));
  return most;
};

const digest = (values: ArrayLike<number>): number => {
  let h = 2166136261;
  const bytes = new Uint8Array(new Float32Array(values).buffer);
  for (let i = 0; i < bytes.length; i += 1) h = Math.imul(h ^ bytes[i]!, 16777619) >>> 0;
  return h;
};
const whole = (t: TwigModel): number[] => [digest(t.position), digest(t.normal), digest(t.axis), digest(t.needle), digest(t.kind), digest(t.foot), digest(t.index)];

/** What a fir is drawn with: a renderer that draws nothing writes down the materials the fir asks it to draw with. */
const materials = (): THREE.ShaderMaterial[] => {
  const built = buildFraserTwigs(growTree('fraser', 6, config.seed), SEED);
  built.mesh.updateMatrixWorld(true);
  const found = new Set<THREE.ShaderMaterial>();
  const renderer = {
    info: { autoReset: true },
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(1920, 1080),
    getContextAttributes: () => ({ antialias: false }),
    render: () => undefined,
    renderBufferDirect: (_c: unknown, _s: unknown, _g: unknown, material: THREE.ShaderMaterial) => {
      found.add(material);
    },
  } as unknown as THREE.WebGLRenderer;
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 60);
  camera.position.set(0.4, 1.6, 1.1);
  camera.lookAt(0, 1.5, 0);
  camera.updateMatrixWorld(true);
  built.mesh.onBeforeRender(renderer, new THREE.Scene(), camera, built.mesh.geometry, built.mesh.material as THREE.Material, null as never);
  built.dispose();
  return [...found];
};

describe("the needle's own make on the near levels: a trial behind the word needle", () => {
  it('is a trial word that is off, and no word of all turns it on', () => {
    expect(LOOK_TRIALS).toContain('needle');
    lookFromAddress('?look=all');
    expect(lookOn('needle')).toBe(false);
    for (const word of LOOK_WITH_ALL) setLook(word, false);
  });

  it('with the word off makes every twig as it stood: the word on and off again leaves no trace', () => {
    const before = LEVELS.map((level) => [PLAIN, 0, 1].map((variant) => whole(makeTwig(level, variant, SEED))));
    setLook('needle', true);
    const on = LEVELS.map((level) => [PLAIN, 0, 1].map((variant) => whole(makeTwig(level, variant, SEED))));
    setLook('needle', false);
    expect(LEVELS.map((level) => [PLAIN, 0, 1].map((variant) => whole(makeTwig(level, variant, SEED))))).toEqual(before);
    // And the word does make another twig on each near level.
    for (const level of [0, 1, 3]) expect(on[level]).not.toEqual(before[level]);
  });

  it('costs no needle on any level and no triangle but the rounder buds of the full level, and leaves the far shoot\'s card as it stands; its three pictures are traced from the make', () => {
    const off = LEVELS.map((level) => [PLAIN, 0, 1, 2].map((variant) => makeTwig(level, variant, SEED)));
    const pictures = [shootPicture(SEED), shootLean(SEED)].map((levels) => levels.map((l) => digest(l.data)));
    const sides = JSON.stringify(shootSideFacings(SEED));
    const sizes = [shootPicture(SEED), shootLean(SEED)].map((levels) => levels.map((l) => [l.width, l.height]));
    setLook('needle', true);
    for (const level of LEVELS) {
      [PLAIN, 0, 1, 2].forEach((variant, k) => {
        const on = makeTwig(level, variant, SEED);
        // A shoot of the full level has three buds: the middle one goes from 7 sides and 5 rings to 10 and 6, the
        // two beside it from 5 and 3 to 8 and 4. That is 118 triangles a shoot, and the twig of one shoot has one.
        const more = on.triangles - off[level]![k]!.triangles;
        if (level === 0) {
          expect(more).toBeGreaterThan(0);
          expect(more % BUD_MORE).toBe(0);
          if (variant === PLAIN) expect(more).toBe(BUD_MORE);
        } else expect(more).toBe(0);
        expect(on.needles).toBe(off[level]![k]!.needles);
        if (level === 2) expect(whole(on)).toEqual(whole(off[level]![k]!));
      });
    }
    // Step B (decision (236), point 6): the far shoot's pictures are traced from the make the near levels draw,
    // so they move with the word, in the same sizes.
    const traced = [shootPicture(SEED), shootLean(SEED)];
    expect(traced.map((levels) => levels.map((l) => digest(l.data)))).not.toEqual(pictures);
    expect(traced.map((levels) => levels.map((l) => [l.width, l.height]))).toEqual(sizes);
    expect(JSON.stringify(shootSideFacings(SEED))).not.toBe(sides);
  });

  it('keeps a full needle its width from a short foot to near its end, and ends it round and forward, not notched', () => {
    const off = fullNeedles(makeTwig(0, PLAIN, SEED));
    setLook('needle', true);
    const on = fullNeedles(makeTwig(0, PLAIN, SEED));
    expect(on.length).toBe(off.length);
    for (const n of on) {
      const full = n.wide[2]!;
      // Full width from a tenth of the way to nineteen twentieths: the rings between are as wide as each other.
      expect(n.wide[1]! / full).toBeCloseTo(1, 3);
      expect(n.wide[3]! / full).toBeCloseTo(1, 3);
      // T1c's needle does not narrow to a stalk: its foot keeps more than seven tenths of the width.
      expect(n.wide[0]! / full).toBeGreaterThan(0.7);
      expect(n.wide[0]! / full).toBeLessThan(0.9);
      // The end is blunt: the last ring is over half the width, and the middle of the end stands past it.
      expect(n.wide[4]! / full).toBeGreaterThan(0.55);
      expect(n.tipOut).toBeGreaterThan(0);
    }
    // As it stands a needle narrows from three tenths of its length on, its end is narrower and its middle sits back.
    for (const n of off) {
      expect(n.wide[3]! / n.wide[2]!).toBeLessThan(0.97);
      expect(n.tipOut).toBeLessThan(0);
    }
  });

  it('makes a needle 145 to 170 as long and narrower, the stem a tenth wider, and stands no needle over the stem', () => {
    const offTwig = makeTwig(0, PLAIN, SEED);
    const off = fullNeedles(offTwig);
    setLook('needle', true);
    const onTwig = makeTwig(0, PLAIN, SEED);
    const on = fullNeedles(onTwig);
    expect(N.long).toBeCloseTo(145 / 170, 3);
    expect(stemRadius(onTwig) / stemRadius(offTwig)).toBeCloseTo(N.stem, 4);
    expect(N.stem).toBeGreaterThan(1);
    expect(N.stem).toBeLessThan(1.3);
    let least = Infinity;
    let leastOff = Infinity;
    on.forEach((n, i) => {
      // Below the last needles, which stand up about the bud.
      if (n.line[0]![1] / F.shootLength > N.cup.from - 0.02) return;
      const was = off[i]!;
      // The length is measured foot to end; a needle that leans otherwise bends a little otherwise.
      expect(n.long / was.long).toBeGreaterThan(N.long * 0.94);
      expect(n.long / was.long).toBeLessThan(N.long * 1.02);
      expect(n.wide[2]! / was.wide[2]!).toBeCloseTo(N.wide / 1, 2);
      least = Math.min(least, Math.abs(n.tip[0]));
      leastOff = Math.min(leastOff, Math.abs(was.tip[0]));
    });
    // Seen from over the shoot every needle ends well to its own side of the stem: the stem shows down the parting.
    expect(least).toBeGreaterThan(3 * stemRadius(onTwig));
    expect(least).toBeGreaterThan(leastOff * 1.5);
  });

  it('brings the last needles up about the bud: more of them in the last fifth, shorter, and none added', () => {
    const off = fullNeedles(makeTwig(0, PLAIN, SEED));
    setLook('needle', true);
    const on = fullNeedles(makeTwig(0, PLAIN, SEED));
    const share = (n: Needle): number => n.line[0]![1] / F.shootLength;
    const last = (list: Needle[]): Needle[] => list.filter((n) => share(n) > 0.9);
    expect(on.length).toBe(off.length);
    expect(last(on).length).toBeGreaterThan(last(off).length);
    const mean = (list: Needle[]): number => list.reduce((sum, n) => sum + n.long, 0) / list.length;
    expect(mean(last(on))).toBeLessThan(mean(on.filter((n) => share(n) < N.cup.from)) * 0.8);
    // The last of them begin at the shoot's very end; as it stands the last begins short of it.
    expect(Math.max(...on.map(share))).toBeGreaterThan(Math.max(...off.map(share)));
    expect(Math.max(...on.map(share))).toBeLessThanOrEqual(1.001);
  });

  it('closes each ring of a bud and of a stem on a corner of its own, so the way round runs from 0 to 1, at the same triangles', () => {
    for (const level of [0, 1] as const) {
      const off = makeTwig(level, PLAIN, SEED);
      setLook('needle', true);
      const on = makeTwig(level, PLAIN, SEED);
      setLook('needle', false);
      for (const kind of [KIND_BUD, KIND_STEM]) {
        const round = (t: TwigModel): number[] => Array.from(t.kind).flatMap((k, i) => (k === kind ? [t.needle[i * 4]!] : []));
        expect(Math.max(...round(off))).toBeLessThan(1);
        expect(Math.max(...round(on))).toBe(1);
        expect(round(on).length).toBeGreaterThan(round(off).length);
      }
      expect(on.triangles).toBe(off.triangles + (level === 0 ? BUD_MORE : 0));
      // The lighter needle keeps its three rows and is as wide at its end as at its foot.
      if (level === 1) {
        const i = on.kind.indexOf(KIND_FLAT_NEEDLE);
        expect(on.needle[(i + 4) * 4 + 2]! / on.needle[i * 4 + 2]!).toBeCloseTo(1, 3);
        expect(on.needle[(i + 2) * 4 + 2]! / on.needle[i * 4 + 2]!).toBeCloseTo(1.25, 2);
      }
    }
  });

  it("tells the drawing of the bud's scales and the stem's skin only with the word on, and gives the bud T1c's colour", () => {
    setLook('fraser', true);
    setLook('whorl', true);
    const off = materials();
    expect(off.length).toBeGreaterThan(0);
    for (const m of off) {
      expect(m.defines).not.toHaveProperty('NEEDLE_MAKE');
      expect((m.uniforms.uBud!.value as THREE.Vector3).toArray()).toEqual(new THREE.Vector3(...F.colour.bud).toArray());
    }
    setLook('needle', true);
    const on = materials();
    expect(on.length).toBe(off.length);
    for (const m of on) {
      expect(m.defines).toHaveProperty('NEEDLE_MAKE');
      expect(m.defines!.BUD_SHINE).toBe(F.shootMake.budShine.toFixed(3));
      expect((m.uniforms.uBud!.value as THREE.Vector3).toArray()).toEqual(new THREE.Vector3(...N.bud.colour).toArray());
    }
    // The bud's colour under the word is redder than the shoot word's and as light: the hue is moved, not the light.
    const hue = (c: readonly number[]): number => (60 * (Math.sqrt(c[1]!) - Math.sqrt(c[2]!))) / (Math.sqrt(c[0]!) - Math.sqrt(c[2]!));
    const light = (c: readonly number[]): number => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    expect(hue(N.bud.colour)).toBeLessThan(hue(F.shootMake.budColour) - 5);
    expect(light(N.bud.colour) / light(F.shootMake.budColour)).toBeGreaterThan(0.85);
    expect(light(N.bud.colour) / light(F.shootMake.budColour)).toBeLessThan(1.05);
    expect(F.shootMake.budColour).toEqual([0.16, 0.115, 0.07]);
    expect(F.shootMake.budKnot).toBe(1);
  });

  it('gives a full needle a blade for a section: flat over most of its width above and below, at the same six corners and the same thickness', () => {
    const off = makeTwig(0, PLAIN, SEED);
    setLook('needle', true);
    const on = makeTwig(0, PLAIN, SEED);
    // The six corners of a needle's first ring: how far across each stands (a share of the half width) and on which side.
    const ring = (t: TwigModel): [number, number][] => {
      const first = t.kind.indexOf(KIND_NEEDLE);
      return [0, 1, 2, 3, 4, 5].map((q) => [t.needle[(first + q) * 4]!, t.needle[(first + q) * 4 + 2]!]);
    };
    const flat = (t: TwigModel, side: number): number => Math.max(...ring(t).filter((c) => c[1] === side).map((c) => Math.abs(c[0])));
    expect(flat(off, 1)).toBeCloseTo(0.5, 5);
    expect(flat(on, 1)).toBeCloseTo(N.section.top, 5);
    expect(flat(on, -1)).toBeCloseTo(N.section.under, 5);
    expect(N.section.top).toBeGreaterThanOrEqual(0.8);
    expect(N.section.lean).toBeLessThan(0.22);
    // The edges stand where they stood, and the needle is as thick: the upper side over the under side.
    expect(flat(on, 0)).toBe(1);
    const thick = (t: TwigModel): number => {
      const first = t.kind.indexOf(KIND_NEEDLE);
      return far(at(t, first + 1), at(t, first + 5));
    };
    expect(thick(on)).toBeGreaterThan(F.needleThick * 0.99);
    expect(thick(on)).toBeLessThan(F.needleThick * 1.05);
  });

  it("draws the upper side's shine as a fine line and a lighter edge only with the word on", () => {
    setLook('fraser', true);
    setLook('whorl', true);
    for (const m of materials()) for (const name of ['LINE_FROM', 'LINE_TO', 'LINE_SHARE', 'LINE_GLOSS', 'EDGE_FROM', 'EDGE_LIGHT', 'BUD_EDGE']) expect(m.defines).not.toHaveProperty(name);
    setLook('needle', true);
    for (const m of materials()) {
      expect(m.defines!.LINE_FROM).toBe(N.shine.line[0].toFixed(3));
      expect(m.defines!.LINE_TO).toBe(N.shine.line[1].toFixed(3));
      expect(m.defines!.LINE_SHARE).toBe(N.shine.lineShare.toFixed(3));
      expect(m.defines!.LINE_GLOSS).toBe(N.shine.lineGloss.toFixed(3));
      expect(m.defines!.EDGE_LIGHT).toBe(N.shine.edge[1].toFixed(3));
      expect(m.defines!.BUD_EDGE).toBe(N.bud.edge.toFixed(3));
      expect(m.fragmentShader).toContain('smoothstep(float(LINE_FROM), float(LINE_TO), across)');
    }
    // The line is half as wide as the make's stripe or less (the make's dies away between 0.1 and 0.38), and the bud has no dark crack.
    expect((N.shine.line[0] + N.shine.line[1]) / 2).toBeLessThanOrEqual(0.24 / 2 + 0.005);
    expect(N.shine.lineShare).toBeLessThan(1);
    expect(N.bud.line).toBe(0);
  });
});
