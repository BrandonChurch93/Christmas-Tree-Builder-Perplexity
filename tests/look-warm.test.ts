// The look word `warm` (decision (361), point 3, the third thing): a lamp's own light on the needles beside it
// strong, short and warm, with the wide light of all the lamps together lowered. Read before it at the first
// view, beads off, at pixel ratio 2 beside the approved picture at its own pixels: the fir was lit evenly and
// plainly (light and dark in the shoot 0.281 at 600 bulbs and 0.283 at 800 against the approved's 0.383; the
// plain green share 57 and 60 in 100 against 32; the brightest needles 122 and 115 against 143). With the word
// and the lamp: 0.361 and 0.361; 45 and 49; 138 and 133; the fir between the lamps 62 and 61 (the bar 60 to 63).
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, amountOn, lightByAmount, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildBulbs } from '../src/world/lights/build';
import { poolOf, tintShare, warmByAmount } from '../src/world/lights/pool';
import { setColours } from '../src/world/lights/standin';
import { windStrand } from '../src/world/lights/strand';
import { buildFraserTwigs } from '../src/world/tree/fraser';
import { growTree } from '../src/world/tree/grow';

const SEED = config.seed;
const F = lookSettings.fraser;
const W = lookSettings.lights.warmTrial;
const P = lookSettings.lights.pool;
const A = lookSettings.lights.amount;

const off = (): void => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const) setLook(word, false);
};

afterEach(off);

/** What a fir is drawn with: a renderer that draws nothing writes down the materials the fir asks it to draw with. */
const drawn = (): { defines: Record<string, unknown>; fragment: string; vertex: string; triangles: number }[] => {
  setLook('fraser', true);
  const built = buildFraserTwigs(growTree('fraser', 6, SEED), F.modelSeed);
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

/** The pool of a fir with so many bulbs, told once at the given level of detail. */
const pooled = (heightFt: number, count: number, detail = 1) => {
  setLook('fraser', true);
  setLook('lights', true);
  const tree = growTree('fraser', heightFt, SEED);
  const pool = poolOf(tree);
  const bulbs = buildBulbs(tree, windStrand(tree, count, SEED), 'micro', setColours('warm', ''));
  pool.setDetail(detail);
  pool.sync();
  const told = pool.uniforms.uBulbWarm.value.toArray() as [number, number];
  const rest = [pool.uniforms.uBulbPool.value.toArray(), pool.uniforms.uBulbFar.value.toArray(), pool.uniforms.uFarShape.value.toArray(), pool.uniforms.uBulbThin.value];
  bulbs.dispose();
  return { told, rest };
};

/** The share of the tint each lit lamp of a set takes, as the pool holds its light, at a motion and a time. */
const shares = (set: string, custom = '', motion = 'steady', time = 0): number[] => {
  setLook('fraser', true);
  setLook('lights', true);
  const tree = growTree('fraser', 6, SEED);
  const pool = poolOf(tree);
  const bulbs = buildBulbs(tree, windStrand(tree, 200, SEED), 'micro', setColours(set, custom));
  bulbs.setTime(time, motion);
  pool.sync();
  const data = pool.uniforms.tBulbs.value.image.data as Float32Array;
  const out: number[] = [];
  for (let i = 0; i < pool.bulbs; i += 1) {
    const [r, g, b] = [data[i * 8 + 4]!, data[i * 8 + 5]!, data[i * 8 + 6]!];
    if (r + g + b > 1e-6) out.push(tintShare(r, b));
  }
  bulbs.dispose();
  return out;
};

describe('the tint goes by the lamp\'s own warmth (decision (388), point 3)', () => {
  it('is whole for every Warm White lamp, steady and at each motion: its pool is not moved', () => {
    for (const [motion, time] of [['steady', 0], ['twinkle', 0.37], ['twinkle', 3.1], ['fade', 0.9], ['fade', 2.2], ['chase', 0.4], ['chase', 1.7]] as const) {
      const got = shares('warm', '', motion, time);
      expect(got.length).toBeGreaterThan(0);
      for (const s of got) expect(s).toBe(1);
    }
    // With room to spare: Warm White's red over blue is 0.38 of their sum, the bar is `full`.
    expect(lookSettings.lights.warmTrial.full).toBe(0.3);
  });

  it('is none for Cool White and for both of Frost\'s lamps, whole for a red or a yellow, and between for a pink', () => {
    for (const s of shares('cool')) expect(s).toBe(0);
    for (const s of shares('frost')) expect(s).toBe(0);
    // Candy Cane: the red whole, the warm white a little.
    const candy = shares('candy');
    expect(candy[0]).toBe(1);
    expect(candy[1]).toBeGreaterThan(0);
    expect(candy[1]).toBeLessThan(0.2);
    // Multicolor: red, green, blue, yellow, orange.
    const multi = shares('multi').slice(0, 5);
    expect([multi[0], multi[2], multi[3], multi[4]]).toEqual([1, 0, 1, 1]);
    expect(multi[1]).toBe(0);
    const pink = shares('custom', '#ff5fa2')[0]!;
    expect(pink).toBeGreaterThan(0);
    expect(pink).toBeLessThanOrEqual(1);
    console.log(`tint shares: candy white ${candy[1]!.toFixed(3)}, multi ${multi.map((v) => v.toFixed(3)).join(' ')}, pink #ff5fa2 ${pink.toFixed(3)}`);
  });

  it('tells a dark lamp nothing and never more than the whole', () => {
    expect(tintShare(0, 0)).toBe(0);
    expect(tintShare(1, 0)).toBe(1);
    expect(tintShare(0.5, 0.5)).toBe(0);
    expect(tintShare(0.2, 0.9)).toBe(0);
    expect(tintShare(0.65, 0.5)).toBeCloseTo((0.15 / 1.15) / 0.3, 9);
  });
});

describe('the warm pool of a lamp on the needles beside it stands behind the word warm', () => {
  it('is a trial that the word all switches on, off as the page opens', () => {
    expect(LOOK_TRIALS).toContain('warm');
    expect(LOOK_KEPT).not.toContain('warm');
    expect(LOOK_WITH_ALL).toContain('warm');
    expect(lookOn('warm')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('warm')).toBe(true);
    off();
    lookFromAddress('?look=all,-warm');
    expect(lookOn('warm')).toBe(false);
    expect(lookOn('lamp')).toBe(true);
  });

  it('holds the numbers of its second drawing', () => {
    expect(W.near).toBe(4);
    expect(W.ease).toBe(0.25);
    expect(W.past).toBe(0.85);
    expect(W.tint).toEqual([1.25, 1, 0.75]);
    expect(W.far).toEqual([1, 0.8]);
    // Stronger than the pool's own near light, warmer than the lamp's colour, and the wide light never raised.
    expect(W.near).toBeGreaterThan(P.strength);
    expect(W.tint[0]).toBeGreaterThan(W.tint[1]);
    expect(W.tint[1]).toBeGreaterThan(W.tint[2]);
    expect(Math.max(...W.far)).toBeLessThanOrEqual(1);
    expect(W.ease).toBeGreaterThan(0);
    expect(W.ease).toBeLessThan(1);
    expect(W.past).toBeGreaterThan(W.ease);
    expect(W.past).toBeLessThanOrEqual(1);
  });

  it('by the amount: the near light at its level up to 600 bulbs and eased past them, the far light\'s share by a straight line', () => {
    expect(warmByAmount(lightByAmount(600), false)).toEqual([1, 1]);
    expect(warmByAmount(lightByAmount(800), false)).toEqual([1, 1]);
    for (const count of [50, 200, 400, 600]) {
      const [near, far] = warmByAmount(lightByAmount(count), true);
      expect(near * P.strength).toBeCloseTo(W.near, 12);
      expect(far).toBe(W.far[0]);
    }
    // At 800 the rule's level is 0.65 against the pool's 1.4; the near light keeps the fourth root of that share.
    const [near, far] = warmByAmount(lightByAmount(800), true);
    expect(near * A.strength).toBeCloseTo(W.near * (A.strength / P.strength) ** W.ease, 12);
    expect(near * A.strength / W.near).toBeCloseTo(0.8255, 4);
    expect(far).toBeCloseTo(W.far[1], 12);
    // Past the rule's end (the 6 ft fir's strands count for more than 800) the near light falls faster: by the
    // power `past` of the further lowering, from where it stood at the end.
    const atEnd = near * A.strength;
    let before = atEnd;
    for (const count of [400, 600, 800]) {
      const amount = lightByAmount(amountOn(6, count));
      expect(amount.strength).toBeLessThan(A.strength);
      const [n, f] = warmByAmount(amount, true);
      expect(n * amount.strength).toBeCloseTo(atEnd * (amount.strength / A.strength) ** W.past, 12);
      expect(n * amount.strength).toBeLessThan(before);
      expect(f).toBeCloseTo(W.far[1], 12);
      before = n * amount.strength;
    }
    // Between the ends the near light's level falls and the far share falls, step by step of the slider.
    let last = [W.near, W.far[0]] as [number, number];
    for (const count of [650, 700, 750, 800]) {
      const amount = lightByAmount(count);
      const [n, f] = warmByAmount(amount, true);
      expect(n * amount.strength).toBeLessThan(last[0]);
      expect(f).toBeLessThan(last[1]);
      expect(f).toBeCloseTo(W.far[0] + (W.far[1] - W.far[0]) * amount.share, 12);
      last = [n * amount.strength, f];
    }
  });

  it('with the word off the pool tells 1 and 1, and the fir\'s materials are told nothing of it', () => {
    expect(pooled(7.5, 600).told).toEqual([1, 1]);
    expect(pooled(7.5, 800).told).toEqual([1, 1]);
    const firs = drawn();
    expect(firs.length).toBeGreaterThan(1);
    for (const m of firs) expect(m.defines.WARM_TINT).toBeUndefined();
  });

  it('with the word the pool tells the needles the near level and the far share, and nothing else of the pool moves', () => {
    const before600 = pooled(7.5, 600);
    const before800 = pooled(7.5, 800);
    const before6 = pooled(6, 600);
    setLook('warm', true);
    const at600 = pooled(7.5, 600);
    expect(at600.told[0]).toBeCloseTo(W.near / P.strength, 12);
    expect(at600.told[1]).toBe(W.far[0]);
    expect(at600.rest).toEqual(before600.rest);
    const at800 = pooled(7.5, 800);
    expect(at800.told).toEqual(warmByAmount(lightByAmount(800), true));
    expect(at800.told[1]).toBeCloseTo(W.far[1], 12);
    expect(at800.rest).toEqual(before800.rest);
    // The 6 ft fir counts its strand by its lamps for each metre, here as in the rule of the amount.
    const at6 = pooled(6, 600);
    expect(at6.told).toEqual(warmByAmount(lightByAmount(amountOn(6, 600)), true));
    expect(at6.told[1]).toBeCloseTo(W.far[1], 12);
    expect(at6.rest).toEqual(before6.rest);
    // The middle level reads two lamps of its own and takes the word; the level that reads none is left as it is.
    expect(pooled(7.5, 600, (P.two + P.four) / 2).told).toEqual(at600.told);
    expect(pooled(7.5, 600, P.two / 2).told).toEqual([1, 1]);
    expect(pooled(7.5, 800, P.two / 2).told).toEqual([1, 1]);
  });

  it('with the word every material of the fir is told the tint, real needles and far cards alike, and nothing else differs', () => {
    const before = drawn();
    setLook('warm', true);
    const after = drawn();
    expect(after.length).toBe(before.length);
    let cards = 0;
    for (const [i, m] of after.entries()) {
      expect(m.fragment).toBe(before[i]!.fragment);
      expect(m.vertex).toBe(before[i]!.vertex);
      expect(m.triangles).toBe(before[i]!.triangles);
      const { WARM_TINT: mark, WARM_FULL: full, ...rest } = m.defines;
      expect(mark).toBe('1.250, 1.000, 0.750');
      expect(full).toBe('0.300');
      expect(rest).toEqual(before[i]!.defines);
      if (m.defines.CARD !== undefined) cards += 1;
    }
    expect(cards).toBeGreaterThan(0);
    expect(cards).toBeLessThan(after.length);
  });

  it('the program reads the word in three places: the pool\'s two numbers, the near light of each lamp, the far light', () => {
    const one = drawn()[0]!;
    expect(one.vertex).not.toContain('WARM_TINT');
    expect(one.fragment.match(/#ifdef WARM_TINT/g)!.length).toBe(3);
    expect(one.fragment).toContain('#ifdef WARM_TINT\nuniform vec2 uBulbWarm;');
    expect(one.fragment).toContain('float warmth = (bulbLight[i].r - bulbLight[i].b) / max(float(WARM_FULL) * (bulbLight[i].r + bulbLight[i].b), 1e-9);');
    // A lamp as warm as Warm White takes the tint itself and no sum that could round: its pool is as it was to the byte.
    expect(one.fragment).toContain('bulbLight[i] *= (warmth >= 1.0 ? vec3(WARM_TINT) : mix(vec3(1.0), vec3(WARM_TINT), max(warmth, 0.0))) * uBulbWarm.x;');
    const far = 'pool += bulbFarAt(inTree) * ((green.x < 0.0 ? albedo : green) * uPoolNeedle.z + uThrough * (through * uPoolNeedle.w))';
    expect(one.fragment.split(far).length).toBe(3);
    expect(one.fragment).toContain(`${far} * uBulbWarm.y;\n#else\n`);
    // Without the word the far light's line is the one that stood.
    expect(one.fragment).toMatch(new RegExp(`#else\\n\\s*${far.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')};\\n#endif`));
  });
});
