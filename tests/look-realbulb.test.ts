// The real bulb of the larger kinds (the look word `realbulb`, a trial that is off: decision (785), point 4).
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildBulbs } from '../src/world/lights/build';
import { REAL_BULB_FRAGMENT, realBulbGeometry } from '../src/world/lights/realbulb';
import { STANDIN_BULB_WIDTH, setColours } from '../src/world/lights/standin';
import { windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

const SEED = config.seed;
const R = lookSettings.lights.realBulbTrial;
const KINDS = ['c9', 'globe', 'bubble', 'icicle', 'candle'] as const;

afterEach(() => {
  setLook('fraser', false);
  setLook('lights', false);
  setLook('realbulb', false);
});

function real(amount: number) {
  setLook('fraser', true);
  setLook('lights', true);
  const tree = growTree('fraser', 7.5, SEED);
  return { tree, strand: windStrand(tree, amount, SEED) };
}

describe('the real bulb of the larger kinds', () => {
  it('is a trial word that is off, outside the word all, and with it off a C9 is the ball it was', () => {
    expect(LOOK_TRIALS).toContain('realbulb');
    expect(LOOK_KEPT).not.toContain('realbulb');
    expect(LOOK_WITH_ALL).not.toContain('realbulb');
    expect(lookOn('realbulb')).toBe(false);
    const { tree, strand } = real(200);
    const bulbs = buildBulbs(tree, strand, 'c9', setColours('multi', '#ffffff'));
    expect(bulbs.mesh.geometry.type).toBe('SphereGeometry');
    expect((bulbs.mesh.material as THREE.Material).type).toBe('MeshBasicMaterial');
    expect(bulbs.mesh.geometry.getAttribute('aPart')).toBeUndefined();
    expect(bulbs.mesh.name).toBe('bulbs (stand-in)');
    bulbs.dispose();
  });

  it('with the word a larger bulb is a round glass on a socket, drawn by its own light, and the micro bulb is not touched', () => {
    const { tree, strand } = real(200);
    const off = buildBulbs(tree, strand, 'globe', setColours('multi', '#ffffff'));
    const offTriangles = off.triangles;
    const microOff = buildBulbs(tree, strand, 'micro', setColours('multi', '#ffffff'));
    const microText = (microOff.mesh.material as THREE.ShaderMaterial).fragmentShader;
    const microTriangles = microOff.triangles;
    off.dispose();
    microOff.dispose();
    setLook('realbulb', true);
    const on = buildBulbs(tree, strand, 'globe', setColours('multi', '#ffffff'));
    const material = on.mesh.material as THREE.ShaderMaterial;
    expect(material.type).toBe('ShaderMaterial');
    expect(material.fragmentShader).toBe(REAL_BULB_FRAGMENT);
    expect(on.mesh.geometry.getAttribute('aPart')).toBeDefined();
    expect(on.mesh.geometry.getAttribute('aGlass').count).toBe(strand.count);
    expect(on.mesh.geometry.getAttribute('aDir').count).toBe(strand.count);
    expect(on.draws).toBe(2);
    expect(on.triangles).toBeGreaterThan(offTriangles);
    // Each bulb keeps the colour of its place in the set: red, green, blue, yellow, orange, and round again.
    const set = setColours('multi', '#ffffff');
    const glass = on.mesh.geometry.getAttribute('aGlass');
    for (let i = 0; i < 12; i += 1) expect(glass.getX(i)).toBeCloseTo(set[i % set.length]!.r, 6);
    // The way each glass points is one long.
    const dir = on.mesh.geometry.getAttribute('aDir');
    for (let i = 0; i < strand.count; i += 1) expect(Math.hypot(dir.getX(i), dir.getY(i), dir.getZ(i))).toBeCloseTo(1, 5);
    on.dispose();
    const micro = buildBulbs(tree, strand, 'micro', setColours('multi', '#ffffff'));
    expect((micro.mesh.material as THREE.ShaderMaterial).fragmentShader).toBe(microText);
    expect(micro.triangles).toBe(microTriangles);
    micro.dispose();
  });

  it('every kind is round: as many sides as the settings say, no wider than the bulb, the socket behind the glass', () => {
    for (const kind of KINDS) {
      const g = realBulbGeometry(kind);
      const p = g.getAttribute('position');
      const part = g.getAttribute('aPart');
      const half = STANDIN_BULB_WIDTH[kind]! / 2;
      const long = STANDIN_BULB_WIDTH[kind]! * R.length[kind]!;
      let widest = 0;
      let top = -Infinity;
      let socketTop = -Infinity;
      let glassFoot = Infinity;
      for (let i = 0; i < p.count; i += 1) {
        const wide = Math.hypot(p.getX(i), p.getZ(i));
        if (part.getX(i) < 0.5) {
          widest = Math.max(widest, wide);
          top = Math.max(top, p.getY(i));
          glassFoot = Math.min(glassFoot, p.getY(i));
        } else socketTop = Math.max(socketTop, p.getY(i));
      }
      expect(widest).toBeCloseTo(half, 6);
      expect(top).toBeCloseTo(long / 2, 4);
      expect(socketTop).toBeLessThanOrEqual(glassFoot);
      expect(p.count % (R.sides + 1)).toBe(0);
      expect(R.sides).toBeGreaterThanOrEqual(24);
      g.dispose();
    }
  });
});
