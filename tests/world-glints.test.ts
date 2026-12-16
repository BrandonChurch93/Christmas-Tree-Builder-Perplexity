// The film's glints on the real balls (src/world/ornaments/glints.ts; the look's `fx.glints`): the law of the
// flash in plain numbers, and that with the setting off, as it ships, the ornaments are built as before it.
// No picture is drawn here.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import config from '../config/showcase.json';
import { setLook } from '../src/core/lookSettings';
import { designFromTheme, familyOf, themeOrnamentCount } from '../src/app/design';
import { fillTree } from '../src/scenes/placing';
import { themeKinds } from '../src/scenes/themes';
import { aroundFor } from '../src/scenes/trees';
import { buildOrnaments, isReal, type OrnamentAsk } from '../src/world/ornaments/build';
import { buildGlints, glintOwn, glintStrength } from '../src/world/ornaments/glints';
import { ornamentSettings, setOrnamentLook } from '../src/world/ornaments/ornamentSettings';
import { boxSpace } from '../src/world/ornaments/roomSpace';
import { growTree } from '../src/world/tree/grow';

const G = ornamentSettings.glints as { on: boolean };

describe('the law of a glint', () => {
  const own = { phase: 0, rnd: 0 };

  it('is the draft\'s: a sine of the turn and the seconds to the sixteenth power, none under the floor', () => {
    expect(glintStrength(own, 0, 0)).toBe(0);
    expect(glintStrength(own, 0, Math.PI / 2 / 1.1)).toBeCloseTo(1, 9);
    expect(glintStrength(own, 0, Math.asin(0.9) / 1.1)).toBeCloseTo(0.185302, 5);
    expect(glintStrength(own, 0, (3 * Math.PI) / 2 / 1.1)).toBe(0);
    // 0.8 to the sixteenth is 0.028, under the floor of 0.04.
    expect(glintStrength(own, 0, Math.asin(0.8) / 1.1)).toBe(0);
    // A turn of the lens round the tree counts eleven times: a flash comes and goes within a third of a radian.
    expect(glintStrength(own, Math.PI / 2 / 11, 0)).toBeCloseTo(1, 9);
    // The ball's own numbers move its place in the wave.
    expect(glintStrength({ phase: Math.PI / 6, rnd: 0 }, 0, 0)).toBeCloseTo(1, 9);
    expect(glintStrength({ phase: 0, rnd: Math.PI / 40 }, 0, 0)).toBeCloseTo(1, 9);
  });

  it('gives each ball its own two numbers, the same at every asking', () => {
    for (const seed of [1, 2, 7, 203, 0.5]) {
      const o = glintOwn(seed);
      expect(glintOwn(seed)).toEqual(o);
      expect(o.phase).toBeGreaterThanOrEqual(0);
      expect(o.phase).toBeLessThan(2 * Math.PI);
      expect(o.rnd).toBeGreaterThanOrEqual(0);
      expect(o.rnd).toBeLessThan(1);
    }
    expect(glintOwn(1)).not.toEqual(glintOwn(2));
  });
});

describe('the flashes of a group of balls', () => {
  const ball = (x: number, seed: number) => ({ centre: [x, 1, 0] as [number, number, number], radius: 0.03, capRadius: 0.011, plainCap: false, colour: [0.6, 0.4, 0.1] as [number, number, number], stem: null, seed });

  it('are one mesh of light added to the picture, one flash a ball, hidden until a strength is set', () => {
    const glints = buildGlints([ball(-0.2, 1), ball(0.2, 2)]);
    const mesh = glints.group.children[0] as THREE.Mesh;
    const material = mesh.material as THREE.ShaderMaterial;
    expect(glints.group.children.length).toBe(1);
    expect(mesh.name).toBe('ball glints');
    expect((mesh.geometry as THREE.InstancedBufferGeometry).instanceCount).toBe(2);
    expect(material.blending).toBe(THREE.AdditiveBlending);
    expect(material.depthWrite).toBe(false);
    expect(mesh.visible).toBe(false);
    glints.set(0.7, 2, 1);
    expect(mesh.visible).toBe(true);
    expect((material.uniforms.uGlints!.value as THREE.Vector4).toArray()).toEqual([0.7, 2, 1, 0]);
    glints.set(0, 3, 1);
    expect(mesh.visible).toBe(false);
    glints.dispose();
  });
});

describe('the ornaments of the fir with the glints\' setting', () => {
  const cat = config.catalogue as never;
  let all: OrnamentAsk[] = [];
  let tree: ReturnType<typeof growTree>;
  const space = boxSpace('test', [-3, 0, -3], [3, 3, 3]);
  /** Every object under a part, by name, in the order of the scene. */
  const names = (root: THREE.Object3D): string[] => {
    const list: string[] = [];
    root.traverse((o) => { list.push(`${o.type}:${o.name}`); });
    return list;
  };

  beforeAll(() => {
    setLook('fraser', true);
    setOrnamentLook(true);
    tree = growTree('fraser', 7.5, config.seed);
    const theme = config.defaults.theme;
    const base = { ...designFromTheme(theme, cat, config.defaults as never), species: 'fraser', heightFt: 7.5 };
    const around = aroundFor(base as never, config.seed);
    const filled = fillTree(tree, around, cat, [], themeKinds(theme, config.defaults as never), themeOrnamentCount(theme, cat), config.seed);
    all = filled.map((o) => ({ ...o, family: familyOf(o.design, cat), colour: '#b08d3c' })) as never;
  });
  afterAll(() => {
    G.on = false;
    setOrnamentLook(null);
    setLook('fraser', false);
  });

  it('ships off, and off the ornaments hold nothing of the glints, whatever the film says', () => {
    expect(ornamentSettings.glints.on).toBe(false);
    const part = buildOrnaments(tree, all, space);
    const before = names(part.group);
    expect(before.some((n) => n.includes('glint'))).toBe(false);
    part.setGlints(1, 2, 1);
    part.setTime(2);
    expect(names(part.group)).toEqual(before);
    part.dispose();
  });

  it('on, adds one mesh and nothing else: a flash for each real ball, hidden until the film gives a strength', () => {
    const off = buildOrnaments(tree, all, space);
    const before = names(off.group);
    off.dispose();
    G.on = true;
    const part = buildOrnaments(tree, all, space);
    G.on = false;
    const after = names(part.group);
    expect(after.filter((n) => !before.includes(n))).toEqual(['Group:ball glints', 'Mesh:ball glints']);
    expect(after.filter((n) => !n.includes('ball glints'))).toEqual(before);
    const mesh = part.group.getObjectByName('ball glints')!.children[0] as THREE.Mesh;
    expect((mesh.geometry as THREE.InstancedBufferGeometry).instanceCount).toBe(all.filter(isReal).length);
    expect(mesh.visible).toBe(false);
    part.setGlints(0.7, 2, 1);
    expect(mesh.visible).toBe(true);
    part.setGlints(0, 2, 1);
    expect(mesh.visible).toBe(false);
    part.dispose();
  });
});
