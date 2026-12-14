import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, lookSettings, setLook } from '../src/core/lookSettings';
import { buildBulbs } from '../src/world/lights/build';
import { windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

const SEED = config.seed;

// The three kept words (decision (95)) are on from the start: each test here begins with them off, so that what it
// says of a word off and of a word on is read from the lay's own numbers.
beforeEach(() => {
  for (const word of LOOK_KEPT) setLook(word, false);
});

afterEach(() => {
  for (const word of ['fraser', 'lights', 'glow'] as const) setLook(word, false);
});

/** The strand of 100 on the 6 ft fir as it is drawn: the glass's card and what the whole strand costs. */
const drawn = (): { code: string; fragment: string; uniforms: Record<string, THREE.IUniform>; draws: number; triangles: number; colours: number; dispose: () => void } => {
  setLook('fraser', true);
  setLook('lights', true);
  const tree = growTree('fraser', 6, SEED);
  const bulbs = buildBulbs(tree, windStrand(tree, 100, SEED), 'micro', []);
  const mesh = bulbs.mesh as THREE.InstancedMesh;
  const material = mesh.material as THREE.ShaderMaterial;
  let colours = 0;
  for (const v of mesh.instanceColor!.array) colours += v;
  return { code: material.vertexShader, fragment: material.fragmentShader, uniforms: material.uniforms, draws: bulbs.draws, triangles: bulbs.triangles, colours, dispose: () => bulbs.dispose() };
};

describe("H8's third variant, the spot, stands behind the word glow", () => {
  it('with the word off the glass is drawn by the shader it always had, with nothing of the trial in it', () => {
    const off = drawn();
    expect(off.code).not.toContain('uSwell');
    expect(off.code).toContain('vec4 mv = modelViewMatrix * instanceMatrix * vec4(position * grow, 1.0);');
    expect(off.uniforms.uSwell).toBeUndefined();
    off.dispose();
  });

  it('with the word on a far glass is drawn larger and as bright, a near one as it is, at no draw and no triangle more', () => {
    const off = drawn();
    setLook('glow', true);
    const on = drawn();
    const G = lookSettings.lights.glowTrial;
    expect(on.code).toContain('position * (grow * swell)');
    // Under `from` pixels the whole swell; at `whole` pixels and over, 1.0 + (swell - 1.0) * 0.0: the glass's own size.
    expect(on.code).toContain('float swell = 1.0 + (uSwell.x - 1.0) * (1.0 - smoothstep(uSwell.y, uSwell.z, across * grow));');
    expect((on.uniforms.uSwell!.value as THREE.Vector3).toArray()).toEqual([G.swell, G.from, G.whole]);
    expect(G.swell).toBeGreaterThan(1);
    expect(G.whole).toBeLessThanOrEqual(lookSettings.lights.micro.near.whole);
    // The glass is no brighter: its colour is dimmed by the least width's rule alone, as before, and what the
    // strand hands the pools and the gold ball's glass (its instance colours) is what it was.
    expect(on.code).toContain('vColour = instanceColor / (grow * grow);');
    expect(on.fragment).toBe(off.fragment);
    expect(on.colours).toBe(off.colours);
    expect(on.draws).toBe(off.draws);
    expect(on.triangles).toBe(off.triangles);
    off.dispose();
    on.dispose();
  });
});
