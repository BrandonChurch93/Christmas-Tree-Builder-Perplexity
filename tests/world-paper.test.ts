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
    const key = (u.uLightColour!.value as THREE.Vector3[])[0]!;
    expect(key.x).toBeCloseTo(44 * gain, 6);
    expect(key.y).toBeCloseTo(42 * gain, 6);
    expect(key.z).toBeCloseTo(38 * gain, 6);
    expect((u.uSkyUp!.value as THREE.Vector3).x).toBeCloseTo(0.15 * gain, 6);
    study.dispose();
  });
});
