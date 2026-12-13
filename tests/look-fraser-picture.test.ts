import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { buildFraserTwigs, drawnTwigs, fraserPicture, takeWithFarFir } from '../src/world/tree/fraser';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';

const F = lookSettings.fraser;

interface Draw { card: boolean; n: number; list: unknown; version: number; cut: number; first: number[] }

/** A renderer that draws nothing and writes down what the fir asks it to draw. */
function recorder(height: number) {
  const draws: Draw[] = [];
  const renderer = {
    info: { autoReset: true },
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(Math.round((height * 16) / 9), height),
    getContextAttributes: () => ({ antialias: false }),
    render: () => undefined,
    renderBufferDirect: (_c: unknown, _s: unknown, geometry: THREE.InstancedBufferGeometry, material: THREE.ShaderMaterial) => {
      const tex = material.uniforms.tList!.value as THREE.DataTexture;
      draws.push({
        card: material.defines?.CARD !== undefined,
        n: geometry.instanceCount,
        list: tex,
        version: tex.version,
        cut: material.uniforms.uCut!.value as number,
        first: Array.from((tex.image.data as Float32Array).subarray(0, 24)),
      });
    },
  };
  return { renderer: renderer as unknown as THREE.WebGLRenderer, draws };
}

function lens(feet: number): THREE.PerspectiveCamera {
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 60);
  camera.position.set(0.4, 0.55 * feet * 0.3048, 1.1);
  camera.lookAt(0, 0.5 * feet * 0.3048, 0);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();
  return camera;
}

describe('the word a taker of a picture gives the Fraser fir', () => {
  beforeAll(() => setLook('fraser', true));
  afterAll(() => setLook('fraser', false));

  it('is not given until a picture is taken, and is taken back when the taking ends or fails', () => {
    expect(fraserPicture.far).toBe(false);
    expect(takeWithFarFir(() => fraserPicture.far)).toBe(true);
    expect(fraserPicture.far).toBe(false);
    expect(() => takeWithFarFir(() => { throw new Error('the picture failed'); })).toThrow('the picture failed');
    expect(fraserPicture.far).toBe(false);
    // A picture taken inside a picture leaves the word given until the outer one ends.
    expect(takeWithFarFir(() => (takeWithFarFir(() => 0), fraserPicture.far))).toBe(true);
    expect(fraserPicture.far).toBe(false);
  });

  for (const feet of [6, 7.5]) {
    it(`draws every twig of the ${feet} ft fir as a far shoot for the picture and leaves the frame's own sort standing`, () => {
      const tree = growTree('fraser', feet, config.seed);
      const twigs = drawnTwigs(tree);
      let withLength = 0;
      for (let i = 0; i < twigs.length / TWIG_FLOATS; i += 1) if (twigs[i * TWIG_FLOATS + 6] !== 0) withLength += 1;
      const built = buildFraserTwigs(tree, F.modelSeed);
      built.mesh.updateMatrixWorld(true);
      const scene = new THREE.Scene();
      const camera = lens(feet);
      const { renderer, draws } = recorder(1080);
      const draw = (): Draw[] => {
        draws.length = 0;
        built.mesh.onBeforeRender(renderer, scene, camera, built.mesh.geometry, built.mesh.material as THREE.Material, null as never);
        return draws.map((d) => ({ ...d }));
      };

      // The frame as it is with no picture taken: needles close, far shoots beyond, and not every twig in view.
      const frame = draw();
      const frameTwigs = frame.reduce((sum, d) => sum + d.n, 0);
      expect(frame.some((d) => !d.card)).toBe(true);
      expect(frameTwigs).toBeGreaterThan(0);
      expect(frameTwigs).toBeLessThan(withLength);

      // The picture, from another place: only far shoots, every twig that has a length, each twig once.
      const other = lens(feet);
      other.position.set(-1.6, 0.3, -0.9);
      other.lookAt(0, 0.4 * feet * 0.3048, 0);
      other.updateMatrixWorld(true);
      const picture = takeWithFarFir(() => {
        draws.length = 0;
        built.mesh.onBeforeRender(renderer, scene, other, built.mesh.geometry, built.mesh.material as THREE.Material, null as never);
        return draws.map((d) => ({ ...d }));
      });
      expect(picture.every((d) => d.card)).toBe(true);
      // One draw for each twig model that any twig wears (a forked fir wears the plain shoots alone).
      expect(picture.length).toBeGreaterThan(0);
      expect(picture.length).toBeLessThanOrEqual(F.variants + F.plainVariants);
      expect(new Set(picture.map((d) => d.list)).size).toBe(picture.length);
      expect(picture.reduce((sum, d) => sum + d.n, 0)).toBe(withLength);
      const seen = new Set<number>();
      for (const d of picture) {
        const data = (d.list as THREE.DataTexture).image.data as Float32Array;
        for (let k = 0; k < d.n; k += 1) seen.add(data[k]!);
        // The picture's lists are its own, not the frame's.
        expect(frame.some((f) => f.list === d.list)).toBe(false);
      }
      expect(seen.size).toBe(withLength);
      // The count the builder tells is the count the picture draws: far shoots of two triangles and more a twig.
      expect(built.trianglesPicture).toBeGreaterThanOrEqual(2 * withLength);
      expect(built.trianglesPicture).toBeLessThan(built.trianglesFar * 1.5);
      console.info(`${feet} ft: a picture with the word draws ${withLength} twigs in ${picture.length} draws, ${built.trianglesPicture} triangles; the frame beside it drew ${frameTwigs} twigs in ${frame.length} draws`);

      // The frame after the picture: the same lists, the same counts, the same cut, and no new sort (no list was
      // sent to the graphics card again).
      const after = draw();
      expect(after).toEqual(frame);
      for (let k = 0; k < frame.length; k += 1) expect(after[k]!.list).toBe(frame[k]!.list);
      built.dispose();
    });
  }
});
