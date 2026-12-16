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
      // The glass's light is the same line for line; only the alpha it writes is the bulbs' mark, 0 (below).
      expect(on.fragment.replaceAll(', 0.0);', ', 1.0);')).toBe(off.fragment);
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
    // (To the near glass is added the unlit glass's own colour, by how far the bulb is down: nothing at a bulb that burns.)
    expect(on.fragment).toContain('gl_FragColor = vec4((mix(lit, pale * wall + vColour * core, vNear) + uDown * ((1.0 - vLit) * vNear * (0.35 + 0.65 * facing))) * share, share);');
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
    // Its colour is added whole to what is there (the mark's test below holds the alpha's own factors).
    expect([material.blending, material.blendEquation, material.blendSrc, material.blendDst]).toEqual([THREE.CustomBlending, THREE.AddEquation, THREE.OneFactor, THREE.OneFactor]);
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

describe('the third drawing of spark stands behind the word spark:3 (decision (157), point 3)', () => {
  const S2 = lookSettings.lights.sparkTrial.second;
  const S3 = lookSettings.lights.sparkTrial.third;

  it('is asked by an address, and is not the drawing that stands', () => {
    expect(lookSettings.lights.sparkTrial.variant).toBe(1);
    expect(lookAsked(['lights', 'spark:3'])).toEqual(['lights', 'spark']);
    lookFromAddress('?look=lights,spark:3');
    expect(lookOn('spark')).toBe(true);
    expect(lookSettings.lights.sparkTrial.variant).toBe(3);
    lookFromAddress('?look=lights,spark:2');
    expect(lookSettings.lights.sparkTrial.variant).toBe(2);
    lookFromAddress('?look=lights,spark:1');
    expect(lookSettings.lights.sparkTrial.variant).toBe(1);
    expect(LOOK_TRIALS).toContain('spark');
    expect(LOOK_KEPT).not.toContain('spark');
  });

  it('stands on the second\'s base and leaves the second as it was', () => {
    setLook('spark', true);
    setSparkDrawing(2);
    const second = drawn();
    setSparkDrawing(3);
    const on = drawn();
    const material = on.mesh.material as THREE.ShaderMaterial;
    // The glass after the solid things with a soft edge, the sizes by what the strand gives, the light round it.
    expect(material.transparent).toBe(true);
    expect(material.premultipliedAlpha).toBe(true);
    expect(material.depthWrite).toBe(true);
    expect(on.code).toContain('float form = mix(uTurn.x, uTurn.y, side) * mix(uDeep.x, 1.0, smoothstep(uDeep.y, uDeep.z, aOut));');
    expect((on.mesh.geometry.getAttribute('aOut') as THREE.InstancedBufferAttribute).count).toBe(on.mesh.count);
    expect((on.uniforms.uSwell!.value as THREE.Vector3).x).toBe(S3.swell);
    expect((on.uniforms.uTurn!.value as THREE.Vector2).toArray()).toEqual([...S3.turn]);
    expect((on.uniforms.uDeep!.value as THREE.Vector3).toArray()).toEqual([...S3.deep]);
    expect(on.mesh.children.find((c) => c.name === 'bulb skirts')).toBeDefined();
    // No triangle and no draw more than the second.
    expect(on.draws).toBe(second.draws);
    expect(on.triangles).toBe(second.triangles);
    // The second reads none of the third's numbers and draws by its own cards.
    expect(second.uniforms.uForm).toBeUndefined();
    expect(second.uniforms.uPeak).toBeUndefined();
    expect(second.fragment).toContain('lit = mix(lit, vec3(most), uPale) * min(1.0, uTop.x / max(most, 1e-5));');
    expect(second.uniforms.uPale!.value).toBe(S2.pale);
    expect((second.uniforms.uSkirt!.value as THREE.Vector3).toArray()).toEqual([...S2.skirt]);
    expect((second.mesh.material as THREE.ShaderMaterial).defines?.HULL).toBeUndefined();
    second.dispose();
    on.dispose();
  });

  it('makes a far glass a short capsule along the bulb, round at every size, with no triangle more', () => {
    setLook('spark', true);
    setSparkDrawing(3);
    const on = drawn();
    const material = on.mesh.material as THREE.ShaderMaterial;
    const M = lookSettings.lights.micro;
    // The shape made for the whole tree only bounds the round: its points stand clear of it whichever way it is turned.
    expect(material.defines!.HULL).toBe(1);
    expect(on.mesh.geometry.index!.count / 3).toBe(M.glass.sides * 3);
    const form = (on.uniforms.uForm!.value as THREE.Vector3).toArray();
    expect(form[0]).toBe(S3.rim[0]);
    expect(form[1]).toBe(S3.stretch);
    expect(form[2]).toBeCloseTo(S3.clear / Math.cos(Math.PI / M.glass.sides), 12);
    expect(S3.clear).toBeGreaterThanOrEqual(1);
    expect(form[2]! * Math.cos(Math.PI / M.glass.sides)).toBeGreaterThanOrEqual(1);
    // The round is found by the lens's own line to the capsule's middle line, and what is outside it is not drawn.
    expect(on.fragment).toContain('float rho = length(w + s * d - t * vAxis) / max(vCap.z, 1e-9);');
    expect(on.fragment).toContain('if (share <= 0.0) discard;');
    // Seen from its foot's side the shape is turned end for end, so its closed end is toward the lens.
    expect(on.code).toContain('float turned = along < 0.0 ? -1.0 : 1.0;');
    // End on a disc, from its side longer than wide: what the strand gives shows in the bright shape itself.
    expect(S3.stretch).toBeGreaterThan(0.2);
    expect(S3.stretch).toBeLessThan(1);
    expect(on.code).toContain('float from = mix(-uForm.y * r, -half_, back);');
    // A small one's middle is whole: its edge falls over no more than a share of its round.
    expect((on.uniforms.uTop!.value as THREE.Vector3).toArray()).toEqual([S3.top, S3.rim[0], S3.rim[1]]);
    expect(on.uniforms.uEdge!.value).toBe(S3.rim[2]);
    expect(S3.rim[2]).toBeLessThan(1);
    on.dispose();
  });

  it('pales the fall from cream at the middle to gold at the edge and beyond, and peaks where a tip turns to the lens', () => {
    setLook('spark', true);
    setSparkDrawing(3);
    const on = drawn();
    expect((on.uniforms.uPale!.value as THREE.Vector3).toArray()).toEqual([...S3.pale]);
    expect(S3.pale[0]).toBeGreaterThan(S3.pale[1]);
    expect(on.fragment).toContain('mix(uPale.x, uPale.y, smoothstep(uPale.z, 1.0, rho))');
    const skirt = (on.mesh.children.find((c) => c.name === 'bulb skirts') as THREE.InstancedMesh).material as THREE.ShaderMaterial;
    expect(skirt.uniforms).toBe(on.uniforms);
    expect((on.uniforms.uSkirt!.value as THREE.Vector3).toArray()).toEqual([...S3.skirt]);
    expect((on.uniforms.uSkirtPale!.value as THREE.Vector2).toArray()).toEqual([...S3.skirtPale]);
    expect(S3.skirtPale[0]).toBeGreaterThan(S3.skirtPale[1]);
    expect(skirt.fragmentShader).toContain('mix(uSkirtPale.x, uSkirtPale.y, out_)');
    // The light round it is laid round the capsule, and reaches no further than the second's.
    expect(skirt.fragmentShader).toContain('float r = length(vAt - vAxis2 * on);');
    expect(S3.skirt[0]).toBeLessThanOrEqual(S2.skirt[0]);
    // The peak: only where the tip turns to the lens, off the middle, in the bulb's own colour.
    expect((on.uniforms.uPeak!.value as THREE.Vector3).toArray()).toEqual([...S3.peak]);
    expect((on.uniforms.uPeakTurn!.value as THREE.Vector2).toArray()).toEqual([...S3.peakTurn]);
    expect(on.fragment).toContain('float peak = 1.0 + uPeak.x * smoothstep(uPeakTurn.x, uPeakTurn.y, -b) * exp(-(off * off) / (uPeak.y * uPeak.y));');
    expect(on.fragment).toContain('+ lit * (hold * (peak - 1.0));');
    expect(S3.peak[0]).toBeGreaterThan(0);
    expect(S3.peak[2]).toBeGreaterThan(0);
    expect(S3.peakTurn[0]).toBeGreaterThan(0);
    expect(S3.peakTurn[0]).toBeLessThan(S3.peakTurn[1]);
    expect(S3.peakTurn[1]).toBeLessThanOrEqual(1);
    // Under the peak the glass is held as the second's is: under the curve's clip.
    const curve = (x: number): number => Math.min(1, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14));
    const shown = (x: number): number => 255 * (1.055 * curve(x) ** (1 / 2.4) - 0.055);
    expect(shown(S3.top)).toBeLessThan(250);
    expect(shown(S3.top * (1 + S3.peak[0]))).toBeGreaterThan(250);
    on.dispose();
  });

  it('has the halo\'s numbers of its own, and leaves the first\'s and the second\'s halo as they were', () => {
    setLook('lights', true);
    expect(lookSettings.halo).toBe(lookSettings.haloOwn);
    setLook('spark', true);
    expect(lookSettings.halo.gain).toEqual(lookSettings.haloSpark.gain);
    setSparkDrawing(2);
    expect(lookSettings.halo.gain).toEqual(lookSettings.haloSpark.gain);
    expect(lookSettings.halo.most).toEqual(lookSettings.haloSpark.most);
    setSparkDrawing(3);
    expect(lookSettings.halo.gain).toEqual(S3.halo.gain);
    expect(lookSettings.halo.most).toEqual(S3.halo.most);
    // What feeds it and at what size is the halo's own: only its gains and mosts are this drawing's.
    expect(lookSettings.halo.rows).toBe(lookSettings.haloOwn.rows);
    expect(lookSettings.halo.from).toBe(lookSettings.haloOwn.from);
    expect(lookSettings.halo.cap).toBe(lookSettings.haloOwn.cap);
    expect(S3.halo.gain.length).toBe(lookSettings.haloOwn.gain.length);
    // The three coarsest levels, which would lay a veil over the whole tree, still give nothing.
    expect(S3.halo.gain.slice(3)).toEqual([0, 0, 0]);
    setSparkDrawing(1);
    expect(lookSettings.halo.gain).toEqual(lookSettings.haloSpark.gain);
  });

  it('draws the glass as from near by L1: a dim foot, a small filament bright from every side, a white top', () => {
    setLook('spark', true);
    setLook('finebulb', true);
    setSparkDrawing(3);
    const on = drawn();
    const M = lookSettings.lights.micro;
    expect((on.uniforms.uNear!.value as THREE.Vector3).toArray()).toEqual([S3.near.wall, S3.near.middle, S3.near.rim]);
    expect((on.uniforms.uFilament!.value as THREE.Vector3).toArray()).toEqual([...S3.near.filament]);
    expect((on.uniforms.uFoot!.value as THREE.Vector2).toArray()).toEqual([...S3.near.foot]);
    expect((on.uniforms.uTip!.value as THREE.Vector3).toArray()).toEqual([...S3.near.tip]);
    expect((on.uniforms.uNearCore!.value as THREE.Vector2).y).toBe(S3.near.pale);
    // The filament is found by the lens's line to its place: it does not go by which way the wall faces.
    expect(on.fragment).toContain('float by = length(cross(wire - p, d)) / max(vSize.y, 1e-9);');
    expect(on.fragment).toContain('float core = uFilament.z * exp(-(by * by) / (uFilament.y * uFilament.y));');
    // Its place on L1 is between 0.27 and 0.40 of the glass's length from the socket's rim, and it is smaller than the glass's round.
    const place = (S3.near.filament[0] + 1) / 2;
    expect(place).toBeGreaterThan(0.27);
    expect(place).toBeLessThan(0.4);
    expect(S3.near.filament[1]).toBeLessThan(0.5);
    // The wall's middle stands under the curve's flat top, darker at the foot; the top is white.
    expect(M.brightness * (S3.near.wall + S3.near.middle)).toBeLessThanOrEqual(1);
    expect(S3.near.foot[0]).toBeGreaterThan(0);
    expect(S3.near.foot[0]).toBeLessThan(1);
    expect(S3.near.tip[1]).toBeLessThan(S3.near.tip[2]);
    expect(S3.near.tip[1]).toBeGreaterThan(S3.near.filament[0]);
    expect(on.fragment).toContain('vec3(dot(vColour, vec3(0.2126, 0.7152, 0.0722))) * tip');
    // The pick's fine glass draws by the same card and numbers, as its own shape (it bounds nothing).
    const near = (on.mesh.children.find((c) => c.name === 'bulbs near') as THREE.InstancedMesh).material as THREE.ShaderMaterial;
    expect(near.fragmentShader).toBe(on.fragment);
    expect(near.uniforms).toBe(on.uniforms);
    expect(near.defines?.HULL).toBeUndefined();
    expect(near.transparent).toBe(true);
    const ring = (((on.mesh.children.find((c) => c.name === 'bulb sockets') as THREE.InstancedMesh).material as THREE.ShaderMaterial).uniforms.uRim!.value as THREE.Vector3).x;
    expect(ring).toBe(S3.ringTop);
    on.dispose();
  });
});

// Decision (186), point 1, way A; (191), by (ii): with the word the strand's glass marks its place in the picture's
// alpha, what stands under 1 there is a bulb, and the halo splits the bright light by it: the bulbs' share by the
// word's numbers, all else by the halo's own. The renderer's side is held in tests/core-renderer-mark.test.ts.
describe("the bulbs' mark in the picture's alpha stands behind the word spark", () => {
  const blend = (m: THREE.Material): number[] => [m.blending, m.blendEquation, m.blendSrc, m.blendDst, m.blendSrcAlpha ?? -1, m.blendDstAlpha ?? -1];
  const writes = (fragment: string): string[] => [...fragment.matchAll(/gl_FragColor = vec4\((.*), ([^,]+)\);/g)].map((m) => m[2]!);

  it('is not there with the word off: one halo for all, the glass solid with an alpha of 1', () => {
    expect(lookSettings.haloKept).toBeNull();
    const off = drawn();
    const material = off.mesh.material as THREE.ShaderMaterial;
    expect(material.transparent).toBe(false);
    expect(material.blending).toBe(THREE.NormalBlending);
    expect(writes(off.fragment)).toEqual(['1.0', '1.0']);
    off.dispose();
  });

  it("keeps the halo's own numbers for all that is no bulb, with each drawing of the word", () => {
    setLook('spark', true);
    for (const drawing of [1, 2, 3] as const) {
      setSparkDrawing(drawing);
      expect(lookSettings.haloKept).toBe(lookSettings.haloOwn);
      expect(lookSettings.halo).not.toBe(lookSettings.haloOwn);
      // The two rules are found on the same picture: the same rows, the same mark of brightness and the same cap.
      expect([lookSettings.halo.rows, lookSettings.halo.from, lookSettings.halo.cap]).toEqual([lookSettings.haloOwn.rows, lookSettings.haloOwn.from, lookSettings.haloOwn.cap]);
    }
    expect(lookSettings.lights.sparkTrial.mark).toBeGreaterThan(1);
  });

  it("the first drawing's solid glass writes 0 where it stands", () => {
    setLook('spark', true);
    const on = drawn();
    const material = on.mesh.material as THREE.ShaderMaterial;
    expect(material.transparent).toBe(false);
    expect(writes(on.fragment)).toEqual(['0.0', '0.0']);
    on.dispose();
  });

  it("the soft glass of the second and the third takes its share off the alpha, and the light round a bulb leaves it", () => {
    setLook('spark', true);
    for (const drawing of [2, 3] as const) {
      setSparkDrawing(drawing);
      const on = drawn();
      const glass = on.mesh.material as THREE.ShaderMaterial;
      // The colour as before: the glass's own times its share, over what stands behind times the rest.
      expect(glass.transparent).toBe(true);
      expect(glass.premultipliedAlpha).toBe(true);
      expect(blend(glass)).toEqual([THREE.CustomBlending, THREE.AddEquation, THREE.OneFactor, THREE.OneMinusSrcAlphaFactor, THREE.ZeroFactor, THREE.OneMinusSrcAlphaFactor]);
      expect(writes(on.fragment).every((alpha) => alpha === 'share')).toBe(true);
      expect(writes(on.fragment).length).toBe(2);
      const skirt = on.mesh.children.find((c) => c.name === 'bulb skirts') as THREE.InstancedMesh;
      expect(blend(skirt.material as THREE.ShaderMaterial)).toEqual([THREE.CustomBlending, THREE.AddEquation, THREE.OneFactor, THREE.OneFactor, THREE.ZeroFactor, THREE.OneFactor]);
      on.dispose();
    }
  });

  it("the pick's fine glass marks as the plain one does", () => {
    setLook('spark', true);
    setLook('finebulb', true);
    setSparkDrawing(3);
    const on = drawn();
    const near = on.mesh.children.map((c) => (c as THREE.Mesh).material as THREE.ShaderMaterial).filter((m) => m.fragmentShader === on.fragment);
    expect(near.length).toBe(1);
    expect(blend(near[0]!)).toEqual(blend(on.mesh.material as THREE.ShaderMaterial));
    on.dispose();
  });
});
