// No needle of the fir stands inside or through a topper's body (decision (859)). MEASURED before the cure: small
// side shoots of the leader, about 19 mm long, begin on the leader's skin 1 to 2 mm off the trunk's line. The
// drawing cut at the topper's foot only a twig that begins ON that line, so over the foot the leader was cut away
// and these were left: one at 7.5 ft and four at 9 ft, in the star. The cure: a shoot that begins within
// lookSettings.fraser.tuft.skin of the trunk's line ends at the topper's foot as the leader does.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, lookFromAddress, lookSettings, setLook } from '../src/core/lookSettings';
import { topperSeat } from '../src/world/tree/build';
import { addedShoots, buildFraserTwigs, drawnTwigs, tuftTwigs } from '../src/world/tree/fraser';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';
import { starOf } from '../src/world/trim/starShape';

const F = lookSettings.fraser;
const T = F.tuft;
const HEIGHTS = [6, 7.5, 9] as const;
const SIZES = ['Small', 'Medium', 'Large'] as const;
/** The longest needle of the fir: no needle reaches farther from its twig's line. */
const REACH = Math.max(...F.needleLength);
/** The rule before the cure: a twig within a thousandth of a metre of the trunk's line, as the drawing still names its leader. */
const OLD = 1e-3;

const off = (): void => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_TRIALS, ...LOOK_KEPT] as const) setLook(word, false);
};

afterEach(off);

/** The star's body as it stands on a tree whose topper's seat is `seat`: ten corners in the plane across, and its half depth. */
const bodyOf = (size: string, seat: number): { corners: [number, number][]; halfDeep: number; lowest: number } => {
  const m = starOf(size);
  const lift = seat - m.sleeveFoot;
  const corners: [number, number][] = [];
  for (let k = 0; k < 10; k += 1) {
    const a = Math.PI / 2 + (k * Math.PI) / 5;
    const r = k % 2 === 0 ? m.radius : m.inner;
    corners.push([r * Math.cos(a), lift + m.centre + r * Math.sin(a)]);
  }
  return { corners, halfDeep: m.halfDeep, lowest: Math.min(...corners.map((c) => c[1])) };
};

/** How far a place is from the star's body, in metres: nought inside it. */
const farFrom = (body: ReturnType<typeof bodyOf>, x: number, y: number, z: number): number => {
  const c = body.corners;
  let inside = false;
  let near = Infinity;
  for (let i = 0, j = c.length - 1; i < c.length; j = i, i += 1) {
    const [xi, yi] = c[i]!;
    const [xj, yj] = c[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    const ex = xj - xi;
    const ey = yj - yi;
    const t = Math.min(1, Math.max(0, ((x - xi) * ex + (y - yi) * ey) / (ex * ex + ey * ey)));
    near = Math.min(near, Math.sqrt((x - xi - t * ex) ** 2 + (y - yi - t * ey) ** 2));
  }
  const across = inside ? 0 : near;
  const deep = Math.max(0, Math.abs(z) - body.halfDeep);
  return Math.sqrt(across * across + deep * deep);
};

interface Count { reach: number; inside: number; over: number }

/**
 * Of a tree's grown twigs and added shoots, those the drawing leaves standing over the topper's foot (their foot
 * `skin` metres or more off the trunk's line): how many have a needle that can reach the star's body, how many
 * have their own line inside it, and how many reach over the seat at all. A twig the drawing cuts is drawn to the
 * foot and no higher, and the body begins over the foot, so no needle of it is counted.
 */
const standing = (ft: number, size: string, skin: number): Count => {
  const tree = growTree('fraser', ft, config.seed);
  const seat = topperSeat(tree)!;
  const body = bodyOf(size, seat);
  const count: Count = { reach: 0, inside: 0, over: 0 };
  for (const twigs of [drawnTwigs(tree), addedShoots(tree)]) {
    for (let o = 0; o < twigs.length; o += TWIG_FLOATS) {
      const long = twigs[o + 6]!;
      if (long === 0) continue;
      if (twigs[o]! * twigs[o]! + twigs[o + 2]! * twigs[o + 2]! < skin * skin) continue;
      let least = Infinity;
      let top = -Infinity;
      for (let s = 0; s <= 20; s += 1) {
        const t = (s / 20) * long;
        const y = twigs[o + 1]! + twigs[o + 4]! * t;
        least = Math.min(least, farFrom(body, twigs[o]! + twigs[o + 3]! * t, y, twigs[o + 2]! + twigs[o + 5]! * t));
        top = Math.max(top, y);
      }
      if (least <= REACH) count.reach += 1;
      if (least === 0) count.inside += 1;
      if (top > seat) count.over += 1;
    }
  }
  return count;
};

describe('no needle of the fir stands in a topper', () => {
  it('holds its number: a shoot that begins within 3 mm of the trunk\'s line begins on the leader\'s skin', () => {
    expect(T.skin).toBe(0.003);
    // Under the tuft's own nearest twigs, which keep their own rule, and under the room a sleeve needs.
    expect(T.skin).toBeLessThan(T.clear);
  });

  it('the drawing cuts such a shoot at the topper\'s foot as it cuts the leader, by that number: 2 mm is cut, 4 mm is left', () => {
    lookFromAddress('?look=all');
    setLook('fraser', true);
    const built = buildFraserTwigs(growTree('fraser', 6, config.seed), F.modelSeed);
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
    expect(found.size).toBeGreaterThan(0);
    for (const m of found) {
      // The pin was: vOverFoot = leader > 0.5 ? local.y - uTopperFoot : -1.0;
      expect(m.vertexShader).toContain('vOverFoot = leader > 0.5 || dot(a.xz, a.xz) < 9.000e-6 ? local.y - uTopperFoot : -1.0;');
      expect(m.vertexShader).not.toContain('vOverFoot = leader > 0.5 ? local.y - uTopperFoot : -1.0;');
      expect(m.fragmentShader).toContain('if (vOverFoot > 0.0) discard;');
    }
    built.dispose();
    expect((T.skin * T.skin).toExponential(3)).toBe('9.000e-6');
    // Decision (869), point 4: by the drawing's own number, read from its text, a twig that begins 2 mm off the
    // trunk's line is cut and one at 4 mm, where the tuft's nearest twigs begin, is left untouched. The drawing
    // reckons in single floats.
    for (const m of found) {
      const told = /dot\(a\.xz, a\.xz\) < ([0-9.e-]+) \? local\.y - uTopperFoot/.exec(m.vertexShader);
      expect(told).not.toBeNull();
      const bound = Math.fround(Number(told![1]));
      const cut = (x: number, z: number): boolean => Math.fround(Math.fround(x) * Math.fround(x) + Math.fround(z) * Math.fround(z)) < bound;
      expect(cut(0.002, 0)).toBe(true);
      expect(cut(0, -0.002)).toBe(true);
      expect(cut(0.0014, 0.0014)).toBe(true);
      expect(cut(0.004, 0)).toBe(false);
      expect(cut(0, 0.004)).toBe(false);
      expect(cut(0.0029, 0)).toBe(true);
      expect(cut(0.0031, 0)).toBe(false);
    }
  });

  it('the star\'s body begins over the sleeve\'s foot at every size, and over where the tuft may stand beside the sleeve', () => {
    for (const size of SIZES) {
      const body = bodyOf(size, 2);
      expect(body.lowest - 2).toBeGreaterThan(T.over);
    }
  });

  it('at 6, 7.5 and 9 ft and the star\'s three sizes: no twig left standing has a needle that can reach the star\'s body', () => {
    lookFromAddress('?look=all');
    setLook('fraser', true);
    for (const ft of HEIGHTS) {
      for (const size of SIZES) {
        const now = standing(ft, size, T.skin);
        expect([ft, size, now.reach, now.inside, now.over]).toEqual([ft, size, 0, 0, 0]);
      }
    }
  });

  it('by the rule before the cure the same count finds the shoots that stood in the star: none at 6 ft, one at 7.5 ft, four at 9 ft over the seat', () => {
    lookFromAddress('?look=all');
    setLook('fraser', true);
    const over = HEIGHTS.map((ft) => standing(ft, 'Medium', OLD).over);
    expect(over).toEqual([0, 1, 4]);
    const table = HEIGHTS.map((ft) => SIZES.map((size) => standing(ft, size, OLD).reach));
    // Whose needles could reach the star's body, by height (rows) and the star's size (Small, Medium, Large).
    expect(table).toEqual([[0, 0, 0], [1, 1, 1], [3, 4, 3]]);
    // And whose own line lay inside it.
    expect(HEIGHTS.map((ft) => SIZES.map((size) => standing(ft, size, OLD).inside))).toEqual([[0, 0, 0], [0, 1, 1], [3, 3, 3]]);
  });

  it('the tuft keeps its own rule and its own twigs begin outside the skin', () => {
    lookFromAddress('?look=all');
    setLook('fraser', true);
    for (const ft of HEIGHTS) {
      const twigs = tuftTwigs(growTree('fraser', ft, config.seed)).twigs;
      let least = Infinity;
      for (let o = 0; o < twigs.length; o += TWIG_FLOATS) {
        if (twigs[o + 6]! === 0) continue;
        least = Math.min(least, Math.sqrt(twigs[o]! * twigs[o]! + twigs[o + 2]! * twigs[o + 2]!));
      }
      expect(least).toBeGreaterThanOrEqual(T.skin);
    }
  });
});
