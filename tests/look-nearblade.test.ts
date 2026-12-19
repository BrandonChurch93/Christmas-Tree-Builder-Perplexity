// The near blade (the look word `nearblade`: decision (835), points 3 to 5). Kept under the word all by decision (849), point 3.
// With it a real needle near the lens shows the eye its upper face's paint, deep green with one fine groove, and
// keeps its bands, fine and low, only where the lens is under it and looks up. Paint and not shape.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { bladeBodyDefines, bladeGreenDefines, bladeTipDefines, buildFraserTwigs, nearBladeDefines, paleLineDefines, roundBladeDefines, stippleDefines } from '../src/world/tree/fraser';
import { growTree } from '../src/world/tree/grow';

const F = lookSettings.fraser;
const B = F.nearBlade;

const off = (): void => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_TRIALS, ...LOOK_KEPT] as const) setLook(word, false);
};

afterEach(off);

interface Drawn { defines: Record<string, unknown>; fragment: string; vertex: string; triangles: number; names: string[]; stem: number[]; stemDark: number[] }

/** What the fir is drawn with: a renderer that draws nothing writes down each material the fir asks for. */
const drawn = (): Drawn[] => {
  setLook('fraser', true);
  const built = buildFraserTwigs(growTree('fraser', 6, config.seed), F.modelSeed);
  built.mesh.updateMatrixWorld(true);
  const found = new Map<THREE.ShaderMaterial, THREE.BufferGeometry>();
  const renderer = {
    info: { autoReset: true },
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(1920, 1080),
    getContextAttributes: () => ({ antialias: false }),
    render: () => undefined,
    renderBufferDirect: (_c: unknown, _s: unknown, geometry: THREE.BufferGeometry, material: THREE.ShaderMaterial) => {
      found.set(material, geometry);
    },
  } as unknown as THREE.WebGLRenderer;
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 60);
  camera.position.set(0.4, 1.6, 1.1);
  camera.lookAt(0, 1.5, 0);
  camera.updateMatrixWorld(true);
  built.mesh.onBeforeRender(renderer, new THREE.Scene(), camera, built.mesh.geometry, built.mesh.material as THREE.Material, null as never);
  return [...found.entries()].map(([m, g]) => ({
    defines: { ...m.defines },
    fragment: m.fragmentShader,
    vertex: m.vertexShader,
    triangles: ((g.index?.count ?? 0) / 3) * ((g as THREE.InstancedBufferGeometry).instanceCount ?? 1),
    names: Object.keys(m.uniforms).sort(),
    stem: (m.uniforms.uStem!.value as THREE.Vector3).toArray(),
    stemDark: (m.uniforms.uStemDark!.value as THREE.Vector3).toArray(),
  }));
};

describe('the near blade stands behind the word nearblade', () => {
  it('is a trial that the word all switches on (decision (849), point 3); a page is asked without it by -nearblade', () => {
    // The old pin: off and outside the word all (decision (835), point 3). The new one: the thirty-seventh under all.
    expect(LOOK_TRIALS).toContain('nearblade');
    expect(LOOK_KEPT).not.toContain('nearblade');
    expect(LOOK_WITH_ALL).toContain('nearblade');
    // The pin was 37; the word nearfill is the thirty-eighth (decision (861), point 7).
    // The pin was 38; restneedle, roundblade and bladegreen are the thirty-ninth to the forty-first (decisions (909), point 4 and (910), point 2).
    // The pin was 41; toplay is the forty-second (decision (931), point 1).
    // The pin was 42; glowlast is the forty-third (decision (940), point 3).
    // The pin was 43; paleline is the forty-fourth (decision (946), point 3).
    // The pin was 51; limbbark is the fifty-second (decision (1047), point 5).
    expect(LOOK_WITH_ALL).toHaveLength(63);
    expect(lookOn('nearblade')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('nearblade')).toBe(true);
    off();
    lookFromAddress('?look=all,-nearblade');
    expect(lookOn('nearblade')).toBe(false);
    off();
    lookFromAddress('?look=all,nearblade');
    expect(lookOn('nearblade')).toBe(true);
  });

  it('holds its numbers: whole to 1.2 m from the lens and none from 2 m, a kept band at a third of the white it had', () => {
    expect(B.near).toEqual([1.2, 2.0]);
    expect(B.under).toEqual([0.15, 0.45]);
    expect(B.band).toBe(0.3);
    // Without the word a band is 0.9 of the band's colour: the fault named in decision (835), point 4.
    expect(B.band).toBeLessThan(0.9 / 2);
    expect(B.line).toEqual([0.5, 0.14]);
    expect(B.deep).toBe(0.5);
    expect(B.groove).toEqual([0.45, 0.14]);
    expect(B.edge).toEqual([0.35, 0.55]);
    expect(B.round).toBe(0.6);
    // The paint ends before it begins nowhere: whole nearer than none, and the bands show whole steeper than they begin.
    expect(B.near[0]).toBeLessThan(B.near[1]);
    expect(B.under[0]).toBeLessThan(B.under[1]);
  });

  it('tells the drawing its numbers by name, each to three places', () => {
    expect(nearBladeDefines()).toEqual({
      NEAR_BLADE: '',
      NB_FROM: '1.200',
      NB_TO: '2.000',
      NB_UNDER_FROM: '0.150',
      NB_UNDER_TO: '0.450',
      NB_BAND: '0.300',
      NB_LINE_AT: '0.500',
      NB_LINE_WIDE: '0.140',
      NB_DEEP: '0.500',
      NB_GROOVE: '0.450',
      NB_GROOVE_WIDE: '0.140',
      NB_EDGE: '0.350',
      NB_EDGE_FROM: '0.550',
      NB_ROUND: '0.600',
    });
  });

  it('with the word every material of the fir takes its marks and nothing else differs: no uniform, no triangle, no line of the drawing', () => {
    lookFromAddress('?look=all,-nearblade');
    const before = drawn();
    off();
    lookFromAddress('?look=all,nearblade');
    const after = drawn();
    expect(after.length).toBe(before.length);
    expect(after.length).toBeGreaterThan(0);
    // The pin was the near blade's marks alone. The words roundblade and bladegreen stand on this word and are under
    // the word all (decision (910), point 2): with the near blade they bring their own marks, without it none.
    // The pin was those two words' marks more, 3 and 6. The word paleline stands on this word too and is under the
    // word all (decision (946), point 3): with the near blade it brings its own 9 marks, without it none.
    // The pin was those three words' marks more, 3, 6 and 9. The word stipple stands on the pale line and is under
    // the word all (decision (961), point 3): with the near blade it brings its own 15 marks, without it none.
    // The pin was those four words' marks more, 3, 6, 9 and 15. The word bladetip stands on this word too and is
    // under the word all (decision (974), point 4): with the near blade it brings its own 5 marks, without it none.
    // The pin was those five words' marks more, 3, 6, 9, 15 and 5. The word bladebody stands on this word too and is
    // under the word all (decision (1017), point 2): with the near blade it brings its own 14 marks, without it none.
    expect([lookOn('roundblade'), lookOn('bladegreen'), lookOn('paleline'), lookOn('stipple'), lookOn('bladetip'), lookOn('bladebody')]).toEqual([true, true, true, true, true, true]);
    const marks = { ...nearBladeDefines(), ...roundBladeDefines(), ...bladeGreenDefines(), ...paleLineDefines(), ...stippleDefines(), ...bladeTipDefines(), ...bladeBodyDefines() };
    expect(Object.keys(marks).length).toBe(Object.keys(nearBladeDefines()).length + 3 + 6 + 9 + 15 + 5 + 14);
    for (const [i, m] of after.entries()) {
      expect(m.fragment).toBe(before[i]!.fragment);
      expect(m.vertex).toBe(before[i]!.vertex);
      expect(m.triangles).toBe(before[i]!.triangles);
      expect(m.names).toEqual(before[i]!.names);
      // The stem keeps the tint of the word twigbrown: the blade touches no colour of the wood.
      expect(m.stem).toEqual(before[i]!.stem);
      expect(m.stemDark).toEqual(before[i]!.stemDark);
      const rest = { ...m.defines };
      for (const [name, value] of Object.entries(marks)) {
        expect(rest[name]).toBe(value);
        delete rest[name];
      }
      expect(rest).toEqual(before[i]!.defines);
      for (const name of Object.keys(marks)) expect(before[i]!.defines[name]).toBeUndefined();
    }
  });

  it('paints real needles alone, by their distance from the lens: a far card has no share of it but its upper face, by a number that is 0 at High', () => {
    lookFromAddress('?look=all,nearblade');
    for (const m of drawn()) {
      // A card's share is 0, and each line of the paint is under the mark and asks that the place is no card.
      expect(m.fragment).toContain('float nbNear = card ? 0.0 : 1.0 - smoothstep(float(NB_FROM), float(NB_TO), distance(cameraPosition, vWorld));');
      expect(m.fragment).toContain('isTop = mix(isTop, 1.0, nbNear * (1.0 - smoothstep(float(NB_UNDER_FROM), float(NB_UNDER_TO), -V.y)));');
      // THE NEAR CARD'S UPPER FACE (decision (1394)): one line more, for a card alone, by a number of its own that
      // every frame gives and that is 0 at High (tests/look-nearcard.test.ts); the number is told under a fourth
      // mark of the word and stands in that one line alone.
      const cardTop = 'if (card) isTop = mix(isTop, 1.0, uCardTop * (1.0 - smoothstep(float(NB_FROM), float(NB_TO), distance(cameraPosition, vWorld))) * (1.0 - smoothstep(float(NB_UNDER_FROM), float(NB_UNDER_TO), -V.y)));';
      expect(m.fragment.split(cardTop).length - 1).toBe(1);
      expect(m.fragment).toContain('#ifdef NEAR_BLADE\nuniform float uCardTop;');
      expect(m.fragment.split('\n').filter((line) => !line.trim().startsWith('//') && /\buCardTop\b/.test(line)).length).toBe(2);
      const marked = m.fragment.split('#ifdef NEAR_BLADE').length - 1;
      expect(marked).toBe(4);
      for (const line of m.fragment.split('\n')) {
        if (!line.trim().startsWith('//') && line.trim() !== cardTop && /\bNB_[A-Z_]+\b/.test(line) && !/nbNear/.test(line)) throw new Error(`a line of the near blade without its share: ${line}`);
      }
    }
  });
});
