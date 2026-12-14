import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildBulbs } from '../src/world/lights/build';
import { windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

const SEED = config.seed;

// The three kept words (decision (95)) are on from the start: each test here begins with them off, so that what it
// says of the spot off and of the spot on is read from the glass's own numbers.
beforeEach(() => {
  for (const word of LOOK_KEPT) setLook(word, false);
});

afterEach(() => {
  for (const word of ['fraser', 'lights', 'glow', 'spark', 'finebulb'] as const) setLook(word, false);
});

/** The strand of 100 on the 6 ft fir as it is drawn: the glass's card and what the whole strand costs. */
const drawn = (): { code: string; fragment: string; uniforms: Record<string, THREE.IUniform>; draws: number; triangles: number; colours: number; mesh: THREE.InstancedMesh; dispose: () => void } => {
  setLook('fraser', true);
  setLook('lights', true);
  const tree = growTree('fraser', 6, SEED);
  const bulbs = buildBulbs(tree, windStrand(tree, 100, SEED), 'micro', []);
  const mesh = bulbs.mesh as THREE.InstancedMesh;
  const material = mesh.material as THREE.ShaderMaterial;
  let colours = 0;
  for (const v of mesh.instanceColor!.array) colours += v;
  return { code: material.vertexShader, fragment: material.fragmentShader, uniforms: material.uniforms, draws: bulbs.draws, triangles: bulbs.triangles, colours, mesh, dispose: () => bulbs.dispose() };
};

describe("the bulb's form stands behind the word spark", () => {
  it('is a trial word that is off, and with it off the glass and the halo are what they were', () => {
    expect(LOOK_TRIALS).toContain('spark');
    expect(lookOn('spark')).toBe(false);
    expect(lookSettings.halo).toBe(lookSettings.haloOwn);
    const off = drawn();
    expect(off.code).not.toContain('uBall');
    expect(off.code).not.toContain('uSwell');
    expect(off.uniforms.uBall).toBeUndefined();
    off.dispose();
    // With the spot alone the spot's own shader and swell stand.
    setLook('glow', true);
    const spot = drawn();
    expect(spot.code).not.toContain('uBall');
    expect((spot.uniforms.uSwell!.value as THREE.Vector3).x).toBe(lookSettings.lights.glowTrial.swell);
    expect(lookSettings.halo).toBe(lookSettings.haloOwn);
    spot.dispose();
  });

  it('with the word on a far glass is a round point, larger than the spot, and a near glass is as it is; no draw and no triangle more', () => {
    const off = drawn();
    const S = lookSettings.lights.sparkTrial;
    const G = lookSettings.lights.glowTrial;
    for (const withSpot of [false, true]) {
      setLook('glow', withSpot);
      setLook('spark', true);
      const on = drawn();
      // Far (under `from` pixels) the whole swell and the glass `round` times its length; at `whole` pixels and over
      // the swell is 1 and the length its own.
      expect(on.code).toContain('float back = smoothstep(uSwell.y, uSwell.z, across * grow);');
      expect(on.code).toContain('float swell = 1.0 + (uSwell.x - 1.0) * (1.0 - back);');
      expect(on.code).toContain('position * vec3(1.0, mix(uBall, 1.0, back), 1.0) * (grow * swell)');
      expect((on.uniforms.uSwell!.value as THREE.Vector3).toArray()).toEqual([S.swell, G.from, G.whole]);
      expect(on.uniforms.uBall!.value).toBe(S.round);
      // The glass is no brighter a pixel, and what the strand hands the pools and the gold ball is what it was.
      expect(on.code).toContain('vColour = instanceColor / (grow * grow);');
      expect(on.fragment).toBe(off.fragment);
      expect(on.colours).toBe(off.colours);
      expect(on.draws).toBe(off.draws);
      expect(on.triangles).toBe(off.triangles);
      on.dispose();
      setLook('spark', false);
    }
    expect(S.swell).toBeGreaterThan(G.swell);
    // A far glass is about as long as it is wide: its length times `round` is near its width.
    const glass = lookSettings.lights.micro.glass;
    expect(glass.length * S.round).toBeGreaterThan(glass.radius * 2 * 0.9);
    expect(glass.length * S.round).toBeLessThan(glass.radius * 2 * 1.1);
    off.dispose();
  });

  it("gives the halo's finest level less with the word on and leaves its rows, its mark, its cap and its other levels", () => {
    setLook('spark', true);
    const halo = lookSettings.halo;
    const H = lookSettings.haloOwn;
    expect(halo).not.toBe(H);
    expect(lookSettings.halo).toBe(halo);
    expect(halo.rows).toBe(H.rows);
    expect(halo.from).toBe(H.from);
    expect(halo.cap).toBe(H.cap);
    expect(halo.gain[0]!).toBeLessThan(H.gain[0]);
    expect(halo.gain.slice(1)).toEqual(H.gain.slice(1));
    expect(halo.most).toEqual(H.most);
    expect(halo.gain.length).toBe(H.gain.length);
  });

  it("draws the pick's fine glass by the same rule, so a bulb picked does not jump", () => {
    setLook('spark', true);
    setLook('finebulb', true);
    const on = drawn();
    const near = (on.mesh.children.find((c) => c.name === 'bulbs near') as THREE.InstancedMesh).material as THREE.ShaderMaterial;
    expect(near.vertexShader).toContain('uBall');
    expect(near.vertexShader).toContain('tPick');
    expect(near.uniforms).toBe(on.uniforms);
    on.dispose();
  });
});
