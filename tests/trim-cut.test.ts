// The beads' cut glass (decision (664), point 5): a trial behind the address word ?beads=cut, which is off.
// (a) The word: off unless the address says beads=cut, and nothing else says it.
// (b) Off, the glass is the kept one: its program holds no line of the cut glass and its numbers are the kept ones.
// (c) On, the same mesh, the same corners and one draw: no triangle more. Only the fragment program and its numbers differ.
// (d) A garland of the one kind never draws by the other's program, in whatever order they are built and let go.
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { growTree } from '../src/world/tree/grow';
import { buildGarland } from '../src/world/trim/build';
import type { RealBeads } from '../src/world/trim/realBeads';
import { beadsCutFromAddress, beadsCutOn, setBeadsCut, setTrimLook, trimSettings } from '../src/world/trim/trimSettings';

afterEach(() => {
  setBeadsCut(null);
  setTrimLook(null);
});

const tree = growTree('fraser', 7.5, 20261210);

function built(cut: boolean | null): { real: RealBeads; mesh: THREE.InstancedMesh; material: THREE.ShaderMaterial } {
  setTrimLook(true);
  setBeadsCut(cut);
  const real = buildGarland(tree, 'Crystal Beads', 'Swag', 5) as RealBeads;
  const meshes: THREE.InstancedMesh[] = [];
  real.group.traverse((o) => {
    if ((o as THREE.InstancedMesh).isInstancedMesh) meshes.push(o as THREE.InstancedMesh);
  });
  expect(meshes.length).toBe(1);
  return { real, mesh: meshes[0]!, material: meshes[0]!.material as THREE.ShaderMaterial };
}

const cutNames = (m: THREE.ShaderMaterial): string[] => Object.keys(m.uniforms).filter((k) => k.startsWith('uCut')).sort();

describe('(a) the word', () => {
  it('is beads=cut and nothing else', () => {
    expect(beadsCutFromAddress('?beads=cut')).toBe(true);
    expect(beadsCutFromAddress('?mode=capture&look=all&beads=cut')).toBe(true);
    for (const search of ['', '?beads', '?beads=', '?beads=on', '?beads=1', '?beads=Cut', '?look=all', '?cut', '?garland=beads'])
      expect([search, beadsCutFromAddress(search)]).toEqual([search, false]);
  });

  it('is off where nothing asks, and a tool sets it by hand', () => {
    expect(beadsCutOn()).toBe(false);
    setBeadsCut(true);
    expect(beadsCutOn()).toBe(true);
    setBeadsCut(false);
    expect(beadsCutOn()).toBe(false);
    setBeadsCut(null);
    expect(beadsCutOn()).toBe(false);
  });
});

describe('(b) off: the kept glass', () => {
  it('draws by a program that holds no line of the cut glass, with the kept numbers and none of the cut\'s', () => {
    const { real, material } = built(null);
    const G = trimSettings.beads.glass;
    expect(material.fragmentShader.includes('uCut')).toBe(false);
    expect(material.fragmentShader.includes('uFarBlot')).toBe(true);
    expect(cutNames(material)).toEqual([]);
    expect((material.uniforms.uFarAt!.value as THREE.Vector3).toArray()).toEqual([G.string.from[0], G.string.from[1], G.string.broad]);
    expect(material.uniforms.uWindowWhite!.value).toBe(G.window.white);
    real.dispose();
  });
});

describe('(c) on: the cut glass costs no triangle and no draw more', () => {
  it('is the same mesh, the same links and corners, the same vertex program; only the fragment program and its numbers differ', () => {
    const off = built(false);
    const told = { links: off.real.links, shapes: [...off.real.shapes], meshes: off.real.meshes, corners: off.mesh.geometry.getAttribute('position').count, index: off.mesh.geometry.getIndex()!.count, vertex: off.material.vertexShader };
    off.real.dispose();
    const on = built(true);
    expect(on.real.links).toBe(told.links);
    expect([...on.real.shapes]).toEqual(told.shapes);
    expect(on.real.meshes).toBe(told.meshes);
    expect(on.mesh.geometry.getAttribute('position').count).toBe(told.corners);
    expect(on.mesh.geometry.getIndex()!.count).toBe(told.index);
    expect(on.material.vertexShader).toBe(told.vertex);
    expect(on.material.fragmentShader.includes('uCutGlint')).toBe(true);
    expect(on.material.fragmentShader.includes('uFarBlot')).toBe(false);
    on.real.dispose();
  });

  it('holds the cut\'s numbers as trimSettings has them, and draws the far bead broader by the cut\'s own number', () => {
    const { real, material } = built(true);
    const G = trimSettings.beads.glass;
    const C = G.cut;
    expect(cutNames(material)).toEqual(['uCutBody', 'uCutCore', 'uCutGlint', 'uCutRim', 'uCutSeam', 'uCutSee', 'uCutTurn']);
    expect((material.uniforms.uCutBody!.value as THREE.Vector3).toArray()).toEqual([...C.body]);
    expect((material.uniforms.uCutCore!.value as THREE.Vector3).toArray()).toEqual([...C.core]);
    expect((material.uniforms.uCutSee!.value as THREE.Vector3).toArray()).toEqual([...C.see]);
    expect((material.uniforms.uCutRim!.value as THREE.Vector3).toArray()).toEqual([C.rim[0], C.rim[1], C.sky]);
    expect((material.uniforms.uCutGlint!.value as THREE.Vector4).toArray()).toEqual([...C.lamp, ...C.bulb]);
    expect(material.uniforms.uCutTurn!.value).toBe(C.turn);
    expect(material.uniforms.uCutSeam!.value).toBe(C.seam);
    // The window is the cut's own for the shape drawn, not the kept glass's.
    const window = material.uniforms.uWindow!.value as THREE.Vector4;
    expect([window.x, window.y]).toEqual([...C.window[0]!]);
    expect(C.window.length).toBe(G.window.from.length);
    // Decision (674), point 2: the far bead 1.25 times as broad, from the kept glass's distances; the kept glass's
    // own number is not the cut's.
    expect(C.broad).toBe(0.25);
    expect((material.uniforms.uFarAt!.value as THREE.Vector3).toArray()).toEqual([G.string.from[0], G.string.from[1], C.broad]);
    expect(C.broad).not.toBe(G.string.broad);
    // A glint never comes to more than its most, which stands under the light that burns to white (3 before the curve).
    expect(C.lamp[1]).toBeLessThan(3);
    expect(C.bulb[1]).toBeLessThan(3);
    real.dispose();
  });

  it('takes no number from a clock: a still eye sees a still bead', () => {
    const { real, material } = built(true);
    expect(/uTime|uClock|uNow/.test(material.fragmentShader)).toBe(false);
    real.dispose();
  });
});

describe('(d) the two kinds never share a program', () => {
  it('a cut garland built after a kept one, and a kept one after a cut one, each draws by its own', () => {
    const a = built(false);
    expect(a.material.fragmentShader.includes('uCut')).toBe(false);
    a.real.dispose();
    const b = built(true);
    expect(b.material.fragmentShader.includes('uCutGlint')).toBe(true);
    expect(b.material).not.toBe(a.material);
    b.real.dispose();
    const c = built(false);
    expect(c.material.fragmentShader.includes('uCut')).toBe(false);
    expect(cutNames(c.material)).toEqual([]);
    c.real.dispose();
  });

  it('two garlands standing at once, one of each kind, each draws by its own', () => {
    const a = built(false);
    const b = built(true);
    expect(a.material).not.toBe(b.material);
    expect(a.material.fragmentShader.includes('uCut')).toBe(false);
    expect(b.material.fragmentShader.includes('uCutGlint')).toBe(true);
    a.real.dispose();
    b.real.dispose();
  });
});
