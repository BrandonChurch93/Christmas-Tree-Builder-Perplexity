// The near Micro as a glass lamp (the look word `microglass`: decisions (799), point 5, and (811), by approved L1).
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildBulbs } from '../src/world/lights/build';
import { MICRO_GLASS_FRAGMENT, MICRO_GLASS_VERTEX, microGlassGeometry, microGlassUniforms, setTexture } from '../src/world/lights/microglass';
import { setColours } from '../src/world/lights/standin';
import { windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

const SEED = config.seed;
const N = lookSettings.lights.microGlassTrial;
const G = lookSettings.lights.micro.glass;

afterEach(() => {
  setLook('fraser', false);
  setLook('lights', false);
  setLook('microglass', false);
});

function strung(amount: number) {
  setLook('fraser', true);
  setLook('lights', true);
  const tree = growTree('fraser', 7.5, SEED);
  return { tree, strand: windStrand(tree, amount, SEED) };
}

/** The names of the shapes a strand draws, the strand's own first. */
const parts = (mesh: THREE.Object3D): string[] => [mesh.name, ...mesh.children.map((c) => c.name)];

describe('the near Micro as a glass lamp', () => {
  it('is a trial that the word all switches on (decision (811), point 6), off as the page opens; with it off the strand is the strand it was', () => {
    expect(LOOK_TRIALS).toContain('microglass');
    expect(LOOK_KEPT).not.toContain('microglass');
    expect(LOOK_WITH_ALL).toContain('microglass');
    expect(lookOn('microglass')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('microglass')).toBe(true);
    for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
    lookFromAddress('?look=all,-microglass');
    expect(lookOn('microglass')).toBe(false);
    expect(lookOn('showmotion')).toBe(true);
    for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
    const { tree, strand } = strung(120);
    const off = buildBulbs(tree, strand, 'micro', setColours('multi', '#ffffff'));
    expect(parts(off.mesh).some((n) => n.includes('near'))).toBe(false);
    expect((off.mesh.material as THREE.ShaderMaterial).vertexShader).not.toContain('tPick');
    const draws = off.draws;
    const triangles = off.triangles;
    off.dispose();
    setLook('microglass', true);
    const on = buildBulbs(tree, strand, 'micro', setColours('multi', '#ffffff'));
    // The shapes for the whole tree are the same shapes: the lamps are three draws more (the glass, the socket,
    // the glow about a burning glass), and only where a bulb is picked.
    expect(on.triangles).toBe(triangles);
    expect(on.draws).toBe(draws + 3);
    expect(parts(on.mesh)).toContain('bulbs near (glow)');
    expect(parts(on.mesh)).toContain('bulbs near (glass lamps)');
    expect(parts(on.mesh)).toContain('bulb sockets near');
    on.dispose();
  });

  it('draws no lamp until the pick finds a bulb near the lens: far off the two shapes hold no bulb', () => {
    const { tree, strand } = strung(120);
    setLook('microglass', true);
    for (const fine of [false, true]) {
      const bulbs = buildBulbs(tree, strand, 'micro', setColours('warm', ''), fine ? { fine: true } : {});
      const near = bulbs.mesh.children.filter((c) => c.name.includes('near')) as THREE.InstancedMesh[];
      expect(near).toHaveLength(3);
      for (const part of near) expect(part.count).toBe(0);
      // The glow about a burning lamp: light laid over what stands about it, writing no depth; by the bulb's own
      // colour as it burns, so a bulb that is down (its colour nought) has none.
      const glow = near.find((c) => c.name === 'bulbs near (glow)')!;
      const glowing = glow.material as THREE.ShaderMaterial;
      expect(glowing.blending).toBe(THREE.AdditiveBlending);
      expect(glowing.depthWrite).toBe(false);
      expect(glowing.transparent).toBe(true);
      expect(glowing.vertexShader).toContain('pickPlace');
      expect(glowing.fragmentShader).toContain('gl_FragColor = vec4(vLit / uBright * uHalo.x * fall, 1.0);');
      expect(glowing.uniforms.uWide!.value).toBeCloseTo(N.halo[1] * G.radius, 12);
      // It stands behind the core by more than the socket's half width, so the lamp's own shapes cover it.
      expect(glowing.uniforms.uBack!.value).toBeCloseTo(N.halo[3] * G.radius, 12);
      expect(N.halo[3] * G.radius).toBeGreaterThan(lookSettings.lights.micro.socket.radius);
      expect(glowing.vertexShader).toContain('core.z -= uBack * scale;');
      expect((glowing.uniforms.uHalo!.value as THREE.Vector2).toArray()).toEqual([N.halo[0], N.halo[2]]);
      expect((glow.geometry.index?.count ?? 0) / 3).toBe(2);
      // The lamp reads a picked bulb's place, colour and number from the pick's picture; the others are hidden where it stands.
      expect((near[0]!.material as THREE.ShaderMaterial).vertexShader).toContain('pickPlace');
      expect((bulbs.mesh.material as THREE.ShaderMaterial).vertexShader).toContain('tPick');
      bulbs.dispose();
    }
  });

  it('the glass is round and slim under a round dome with no point, as approved L1: many sides, no place wider than the glass, closed on its own line', () => {
    const geometry = microGlassGeometry();
    const at = geometry.getAttribute('position');
    expect(N.sides).toBeGreaterThanOrEqual(32);
    let widest = 0;
    let top = -Infinity;
    let topWide = 0;
    for (let i = 0; i < at.count; i += 1) {
      const wide = Math.hypot(at.getX(i), at.getZ(i));
      widest = Math.max(widest, wide);
      if (at.getY(i) > top + 1e-9) {
        top = at.getY(i);
        topWide = wide;
      }
    }
    expect(widest).toBeCloseTo(G.radius, 6);
    expect(top).toBeCloseTo(G.length / 2, 6);
    expect(topWide).toBeLessThan(1e-7);
    expect(N.point[1]).toBe(0);
    // The dome is a half round: as high as the glass is wide at its shoulder, within a tenth.
    expect((G.length * (1 - N.shoulder)) / G.radius).toBeGreaterThan(0.9);
    expect((G.length * (1 - N.shoulder)) / G.radius).toBeLessThan(1.1);
    // A lamp is light to draw: under 1,500 triangles with its socket's 680.
    expect(geometry.index!.count / 3).toBeLessThanOrEqual(800);
    // Round to the eye a fifth of 1,080 rows high: the outline's sides stand less than a fifth of a pixel off a true round.
    const pixels = (0.2 * 1080 * G.radius) / (G.length + lookSettings.lights.micro.socket.length);
    expect(pixels * (1 - Math.cos(Math.PI / N.sides))).toBeLessThan(0.2);
    // Under the dome the glass narrows all the way up: no shoulder stands out.
    const ring = N.sides + 1;
    const rows = at.count / ring;
    let before = Infinity;
    for (let r = 2; r < rows; r += 1) {
      const wide = Math.hypot(at.getX(r), at.getZ(r));
      expect(wide).toBeLessThanOrEqual(before + 1e-9);
      before = wide;
    }
    geometry.dispose();
  });

  it('holds the colour in the glass and the white in one core found by the lens\'s own line; a dark glass keeps a tint and a glint', () => {
    // The core is measured from the line of sight to the core's own line inside the glass, not from the skin's facing.
    expect(MICRO_GLASS_FRAGMENT).toContain('length(cross(vCore + vAxis * along - at, ray))');
    expect(MICRO_GLASS_VERTEX).toContain('texelFetch(tSet, ivec2(gl_InstanceID, 0), 0)');
    // The glass is clear: a small hot core, not a bar from foot to tip; its rim is brighter, not darker; the glow pales toward the core.
    expect(N.core[1]).toBeLessThanOrEqual(0.1);
    expect(N.rim).toBeLessThan(0);
    expect(N.clear).toBeGreaterThan(0);
    expect(N.clear).toBeLessThanOrEqual(1);
    expect(MICRO_GLASS_FRAGMENT).toContain('uClear * glow');
    // The white is tighter than the glow and both stand inside the glass.
    expect(N.white[1]).toBeLessThan(N.glow[1]);
    expect(N.glow[1]).toBeLessThan(1);
    expect(Math.abs(N.core[0]) + N.core[1]).toBeLessThan(1);
    // A burning glass keeps little of the glint: no bright blob on its skin.
    expect(N.glint[1]).toBeLessThanOrEqual(0.25);
    expect(N.unlit[0]).toBeGreaterThan(0);
    const set = setTexture(setColours('candy', ''), 5);
    const data = set.image.data as Float32Array;
    const candy = setColours('candy', '');
    expect([data[0], data[1], data[2]]).toEqual([candy[0]!.r, candy[0]!.g, candy[0]!.b].map(Math.fround));
    expect([data[4], data[5], data[6]]).toEqual([candy[1]!.r, candy[1]!.g, candy[1]!.b].map(Math.fround));
    expect([data[8], data[9], data[10]]).toEqual([data[0], data[1], data[2]]);
    const u = microGlassUniforms(set);
    expect(u.uBright!.value).toBe(lookSettings.lights.micro.brightness);
    expect((u.uForm!.value as THREE.Vector4).x).toBe(G.radius);
    set.dispose();
  });
});
