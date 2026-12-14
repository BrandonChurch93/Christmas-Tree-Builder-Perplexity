import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, lookAsked, lookFromAddress, lookOn, lookSettings, setLook, setSparkDrawing } from '../src/core/lookSettings';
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
  setSparkDrawing(1);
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

describe('the second drawing of spark stands behind the word spark:2 (decision (131), a, b and c)', () => {
  const S2 = lookSettings.lights.sparkTrial.second;

  it('is not the drawing that stands: the word alone draws the first, and an address asks the second', () => {
    expect(lookSettings.lights.sparkTrial.variant).toBe(1);
    expect(lookAsked(['lights', 'spark:2'])).toEqual(['lights', 'spark']);
    lookFromAddress('?look=lights,spark:2');
    expect(lookOn('spark')).toBe(true);
    expect(lookSettings.lights.sparkTrial.variant).toBe(2);
    lookFromAddress('?look=lights,spark:1');
    expect(lookSettings.lights.sparkTrial.variant).toBe(1);
    // The word alone leaves the drawing as it stands.
    setSparkDrawing(2);
    lookFromAddress('?look=lights,spark');
    expect(lookSettings.lights.sparkTrial.variant).toBe(2);
  });

  it('holds a far glass under the clip, pales it, and makes it a round with a soft edge laid over what is behind', () => {
    setLook('spark', true);
    const first = drawn();
    setSparkDrawing(2);
    const on = drawn();
    const material = on.mesh.material as THREE.ShaderMaterial;
    // The light: held under `top` and paled, wherever the glass is not seen as from near.
    expect(on.fragment).toContain('lit = mix(lit, vec3(most), uPale) * min(1.0, uTop.x / max(most, 1e-5));');
    expect(on.fragment).toContain('gl_FragColor = vec4(mix(lit, pale * wall + vColour * core, vNear) * share, share);');
    expect((on.uniforms.uTop!.value as THREE.Vector3).toArray()).toEqual([S2.top, S2.rim[0], S2.rim[1]]);
    expect(on.uniforms.uPale!.value).toBe(S2.pale);
    // Under the curve's clip: a grey of `top` reads under 250 of 255, where the first drawing's glass (its
    // brightness times body and core) is far over it.
    const curve = (x: number): number => Math.min(1, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14));
    const shown = (x: number): number => 255 * (1.055 * curve(x) ** (1 / 2.4) - 0.055);
    expect(shown(S2.top)).toBeLessThan(250);
    expect(shown(S2.top)).toBeGreaterThan(235);
    const M = lookSettings.lights.micro;
    expect(shown(M.brightness * (M.body + M.core))).toBeGreaterThan(254.5);
    // The edge: gone at `rim[0]` of the glass's round, which lies inside the five sided shape whichever way it is
    // turned (the shape's least reach is its radius times cos 36 degrees), falling over `rim[1]` pixels.
    expect(on.fragment).toContain('float share = mix(1.0, 1.0 - smoothstep(max(0.0, uTop.y - uTop.z * vOff.z), uTop.y, length(vOff.xy)), vFar);');
    expect(on.fragment).toContain('if (share <= 0.0) discard;');
    expect(M.glass.sides).toBe(5);
    expect(S2.rim[0]).toBeLessThanOrEqual(Math.cos(Math.PI / 5));
    expect(S2.rim[1]).toBeGreaterThanOrEqual(1);
    expect(S2.rim[1]).toBeLessThanOrEqual(2);
    expect(on.code).toContain('vOff = vec3((mv.xy - centre.xy) / (0.5 * uWidth * grow * swell), 2.0 / max(across * grow * swell, 1e-4));');
    expect(material.transparent).toBe(true);
    expect(material.premultipliedAlpha).toBe(true);
    expect(material.depthWrite).toBe(true);
    expect((first.mesh.material as THREE.ShaderMaterial).transparent).toBe(false);
    // What the strand hands the pools and the gold ball is what it was.
    expect(on.colours).toBe(first.colours);
    first.dispose();
    on.dispose();
  });

  it('spreads the sizes by what a strand gives: end on or from the side, and how deep in the needles', () => {
    setLook('spark', true);
    setSparkDrawing(2);
    const on = drawn();
    expect(on.code).toContain('float form = mix(uTurn.x, uTurn.y, side) * mix(uDeep.x, 1.0, smoothstep(uDeep.y, uDeep.z, aOut));');
    expect(on.code).toContain('float swell = 1.0 + (uSwell.x * form - 1.0) * (1.0 - back);');
    expect((on.uniforms.uSwell!.value as THREE.Vector3).x).toBe(S2.swell);
    expect((on.uniforms.uTurn!.value as THREE.Vector2).toArray()).toEqual([...S2.turn]);
    expect((on.uniforms.uDeep!.value as THREE.Vector3).toArray()).toEqual([...S2.deep]);
    // End on a bulb is the smaller, a deep one smaller than a whole one, and the least round of light over half the glass's own width.
    expect(S2.turn[0]).toBeLessThan(S2.turn[1]);
    expect(S2.deep[0]).toBeLessThan(1);
    expect(S2.deep[1]).toBeLessThan(S2.deep[2]);
    expect(S2.swell * S2.turn[0] * S2.deep[0] * S2.rim[0]).toBeGreaterThan(0.5);
    // Each bulb's own place in the crown: its distance from the stem over the crown's reach at its height.
    const out = on.mesh.geometry.getAttribute('aOut') as THREE.InstancedBufferAttribute;
    expect(out.count).toBe(on.mesh.count);
    const outs = Array.from(out.array as Float32Array);
    expect(Math.min(...outs)).toBeGreaterThan(0);
    expect(Math.max(...outs)).toBeLessThanOrEqual(2);
    // Not one number for all: some stand deep and some at the tips.
    expect(outs.filter((v) => v < S2.deep[2]).length).toBeGreaterThan(on.mesh.count / 5);
    expect(outs.filter((v) => v >= S2.deep[2]).length).toBeGreaterThan(on.mesh.count / 20);
    on.dispose();
  });

  it('draws the light round a far bulb with it: one draw and two triangles a bulb more, adding light and hiding nothing', () => {
    setLook('spark', true);
    const first = drawn();
    setSparkDrawing(2);
    const on = drawn();
    expect(first.mesh.children.find((c) => c.name === 'bulb skirts')).toBeUndefined();
    const skirt = on.mesh.children.find((c) => c.name === 'bulb skirts') as THREE.InstancedMesh;
    const material = skirt.material as THREE.ShaderMaterial;
    expect(on.draws).toBe(first.draws + 1);
    expect(on.triangles).toBe(first.triangles + 2 * on.mesh.count);
    expect(skirt.count).toBe(on.mesh.count);
    expect(skirt.geometry.index!.count).toBe(6);
    expect(material.blending).toBe(THREE.AdditiveBlending);
    expect(material.depthWrite).toBe(false);
    expect(material.depthTest).toBe(true);
    expect(skirt.renderOrder).toBeLessThan(on.mesh.renderOrder);
    // One list of places, of colours and of numbers with the glass: a bulb not shown has no skirt, and a bulb that
    // blinks takes its skirt with it.
    expect(skirt.instanceMatrix).toBe(on.mesh.instanceMatrix);
    expect(skirt.instanceColor).toBe(on.mesh.instanceColor);
    expect(material.uniforms).toBe(on.uniforms);
    expect(skirt.geometry.getAttribute('aOut')).toBe(on.mesh.geometry.getAttribute('aOut'));
    expect(material.vertexShader).toContain('float shown = step(1e-6, length(axis));');
    expect(material.vertexShader).toContain('vColour = lit * uSkirt.y * (1.0 - back);');
    expect((on.uniforms.uSkirt!.value as THREE.Vector3).toArray()).toEqual([...S2.skirt]);
    // Its light is whole at the core's edge and gone at its own, with no step there.
    const light = (r: number): number => (1 - Math.min(1, Math.max(0, (r - 1) / (S2.skirt[0] - 1)))) ** S2.skirt[2];
    expect(light(0.5)).toBe(1);
    expect(light(1)).toBe(1);
    expect(light(S2.skirt[0])).toBe(0);
    expect(light(S2.skirt[0] - 0.05)).toBeLessThan(0.001);
    expect(light(2)).toBeGreaterThan(0.08);
    expect(light(2)).toBeLessThan(0.3);
    // The halo is the first drawing's: no large bright thing gets more of it.
    expect(lookSettings.halo.gain).toEqual(lookSettings.haloSpark.gain);
    expect(lookSettings.halo.most).toEqual(lookSettings.haloSpark.most);
    first.dispose();
    on.dispose();
  });

  it('gives the glass as from near a dimmer wall, and with finebulb a fainter ring at its foot', () => {
    setLook('spark', true);
    setLook('finebulb', true);
    const M = lookSettings.lights.micro;
    const ringOf = (d: ReturnType<typeof drawn>): number => (((d.mesh.children.find((c) => c.name === 'bulb sockets') as THREE.InstancedMesh).material as THREE.ShaderMaterial).uniforms.uRim!.value as THREE.Vector3).x;
    const first = drawn();
    expect((first.uniforms.uNear!.value as THREE.Vector3).toArray()).toEqual([M.near.wall, M.near.middle, M.near.rim]);
    expect(ringOf(first)).toBe(M.pick.ringTop);
    setSparkDrawing(2);
    const on = drawn();
    expect((on.uniforms.uNear!.value as THREE.Vector3).toArray()).toEqual([S2.near.wall, S2.near.middle, S2.near.rim]);
    // The wall's middle stands under the curve's flat top (under 1 in linear light), so its round shows.
    expect(M.brightness * (S2.near.wall + S2.near.middle)).toBeLessThanOrEqual(1);
    expect(M.brightness * (M.near.wall + M.near.middle)).toBeGreaterThan(2);
    expect(ringOf(on)).toBe(S2.ringTop);
    expect(S2.ringTop).toBeLessThan(M.pick.ringTop);
    // The pick's fine glass draws by the same rule and numbers, laid over what is behind as the plain one is.
    const near = (on.mesh.children.find((c) => c.name === 'bulbs near') as THREE.InstancedMesh).material as THREE.ShaderMaterial;
    expect(near.vertexShader).toContain('aOut');
    expect(near.fragmentShader).toBe(on.fragment);
    expect(near.uniforms).toBe(on.uniforms);
    expect(near.transparent).toBe(true);
    first.dispose();
    on.dispose();
  });
});
