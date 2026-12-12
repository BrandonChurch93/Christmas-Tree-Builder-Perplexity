// The grey paper of the tree study: one stated reflectance for the ground and the backdrop, under the study's lamps
// as they were measured off the approved picture of the tree (references/approved/T1.jpg), exposed by the study's gain.
import * as THREE from 'three';
import { afterAll, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { createStudy } from '../src/world/study/scene';

describe('the paper of the tree study', () => {
  afterAll(() => setLook('fraser', false));

  it('keeps the one reflectance, the lamps and the gain that were measured', () => {
    expect(lookSettings.studyPaper).toEqual({ reflect: [0.027, 0.032, 0.038], wallAt: -2.4, crownCover: 7 });
    expect(lookSettings.studyTreeGain).toBe(1.35);
    const room = lookSettings.roomLight.study;
    expect(room.skyUp).toEqual([0.15, 0.15, 0.15]);
    expect(room.skyDown).toEqual([0.03, 0.03, 0.032]);
    expect(room.lights.map((l) => [l.name, l.at, l.colour])).toEqual([
      ['key', [-2.6, 3.6, 3.4], [44, 42, 38]],
      ['fill', [3.2, 1.6, 3.0], [2.7, 2.76, 2.88]],
      ['behind', [0.6, 3.2, -3.2], [3.6, 3.6, 3.6]],
      ['none', [0, 9, 0], [0, 0, 0]],
    ]);
  });

  it('lays the ground and stands the backdrop in that one paper, lit by those lamps at that gain', () => {
    setLook('fraser', true);
    const study = createStudy(config.seed, 'tree');
    const sheets: THREE.Mesh[] = [];
    study.scene.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (m && m.uniforms && m.uniforms.uReflect) sheets.push(o as THREE.Mesh);
    });
    expect(sheets.length).toBe(2);
    expect(sheets[0]!.material).toBe(sheets[1]!.material);
    const wall = sheets.find((s) => s.position.z !== 0)!;
    expect(wall.position.z).toBe(lookSettings.studyPaper.wallAt);
    const u = (sheets[0]!.material as THREE.ShaderMaterial).uniforms;
    expect((u.uReflect!.value as THREE.Vector3).toArray()).toEqual([...lookSettings.studyPaper.reflect]);
    expect(u.uCover!.value).toBe(lookSettings.studyPaper.crownCover);
    const gain = lookSettings.studyTreeGain;
    // The tree study's key is broad: two halves of the study's key, which together are the key, where the settings stand them.
    const colours = u.uLightColour!.value as THREE.Vector3[];
    const places = u.uLightAt!.value as THREE.Vector3[];
    expect(lookSettings.studyTreeKey.at).toEqual([[-3.03, 3.6, 3.03], [-4.13, 3.6, 1.11]]);
    expect(places[0]!.toArray()).toEqual([...lookSettings.studyTreeKey.at[0]!]);
    expect(places[3]!.toArray()).toEqual([...lookSettings.studyTreeKey.at[1]!]);
    expect(colours[0]!.toArray()).toEqual(colours[3]!.toArray());
    // The key is 1.68 times the study's own: the bare paper sets it (the lit floor in front of the stand reads T1's).
    expect(lookSettings.studyTreeKey.times).toBe(1.68);
    expect(colours[0]!.x + colours[3]!.x).toBeCloseTo(44 * 1.68 * gain, 6);
    expect(colours[0]!.y + colours[3]!.y).toBeCloseTo(42 * 1.68 * gain, 6);
    expect(colours[0]!.z + colours[3]!.z).toBeCloseTo(38 * 1.68 * gain, 6);
    // Each half is aimed at the crown and falls off toward its edge: full within 14 degrees of its aim, none past 40.
    expect(lookSettings.studyTreeKey.aim).toBe(0.47);
    expect(lookSettings.studyTreeKey.spread).toEqual([14, 40]);
    expect(u.uAim!.value).toBe(0.47);
    expect((u.uSpread!.value as THREE.Vector2).toArray()).toEqual([14, 40]);
    // The fill and the light behind stand as they were measured.
    expect(colours[1]!.x).toBeCloseTo(2.7 * gain, 6);
    expect(colours[2]!.x).toBeCloseTo(3.6 * gain, 6);
    expect((u.uSkyUp!.value as THREE.Vector3).x).toBeCloseTo(0.15 * gain, 6);
    study.dispose();
  });
});
