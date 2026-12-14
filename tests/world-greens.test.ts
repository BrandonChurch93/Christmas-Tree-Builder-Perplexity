import { createHash } from 'node:crypto';
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { buildFirShoots, type FraserTwigs } from '../src/world/tree/fraser';
import { TWIG_FLOATS } from '../src/world/tree/grow';

// The door that hands a room greens of the fir's own shoot (buildFirShoots in src/world/tree/fraser.ts).

const SHOOTS = 150;
/** The most triangles one shoot was told to cost at each make: full needles, lighter needles, thin needles, the far card. */
const TOLD = { full: 10476, lighter: 664, thin: 122, far: 12 };

/** A bough along a beam: shoots a little apart, leaning out and down by turns. */
function bough(): Float32Array {
  const list = new Float32Array(SHOOTS * TWIG_FLOATS);
  for (let i = 0; i < SHOOTS; i += 1) {
    const way = new THREE.Vector3(i % 2 === 0 ? 0.6 : -0.6, -0.3 + 0.1 * (i % 5), 0.74).normalize();
    list.set([-2.1 + i * 0.012, 1.32, -0.42, way.x, way.y, way.z, lookSettings.fraser.shootLength * (0.7 + 0.06 * (i % 6))], i * TWIG_FLOATS);
  }
  return list;
}

interface Draw { n: number; triangles: number; bytes: string }

/** A renderer that draws nothing and writes down what the greens ask it to draw, with the bytes they hand it. */
function recorder() {
  const draws: Draw[] = [];
  const renderer = {
    info: { autoReset: true },
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(1600, 893),
    getContextAttributes: () => ({ antialias: false }),
    render: () => undefined,
    renderBufferDirect: (_c: unknown, _s: unknown, geometry: THREE.InstancedBufferGeometry, material: THREE.ShaderMaterial) => {
      const hash = createHash('sha256');
      for (const name of Object.keys(geometry.attributes).sort()) hash.update(new Uint8Array((geometry.attributes[name]!.array as Float32Array).buffer));
      hash.update(new Uint8Array((geometry.index!.array as Uint16Array | Uint32Array).buffer));
      for (const name of ['tList', 'tTwigs', 'tShoot', 'tLean']) {
        const data = (material.uniforms[name]!.value as THREE.DataTexture).image.data as Float32Array | Uint8Array;
        hash.update(new Uint8Array(data.buffer, data.byteOffset, data.byteLength));
      }
      draws.push({ n: geometry.instanceCount, triangles: geometry.index!.count / 3, bytes: hash.digest('hex') });
    },
  };
  return { renderer: renderer as unknown as THREE.WebGLRenderer, draws };
}

function lens(): THREE.PerspectiveCamera {
  const camera = new THREE.PerspectiveCamera(30, 1600 / 893, 0.05, 60);
  camera.position.set(0, 1.3, 5);
  camera.lookAt(-1.2, 1.3, -0.4);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();
  return camera;
}

function drawn(greens: FraserTwigs): Draw[] {
  const { renderer, draws } = recorder();
  greens.mesh.updateMatrixWorld(true);
  greens.mesh.onBeforeRender(renderer, new THREE.Scene(), lens(), greens.mesh.geometry, greens.mesh.material as THREE.Material, null as never);
  return draws;
}

describe('greens of a room from the fir\'s own shoot', () => {
  it('hands nothing while the Fraser fir is switched off', () => {
    expect(lookSettings.fraser.real).toBe(false);
    expect(buildFirShoots(bough())).toBeNull();
  });

  describe('with the Fraser fir switched on', () => {
    beforeAll(() => setLook('fraser', true));
    afterAll(() => setLook('fraser', false));

    it('hands the same bytes twice', () => {
      const a = buildFirShoots(bough())!;
      const b = buildFirShoots(bough())!;
      for (const make of ['rule', 'full', 'far'] as const) {
        for (const g of [a, b]) {
          g.setAllNear(make === 'full');
          g.setAllFar(make === 'far');
        }
        const first = drawn(a);
        const second = drawn(b);
        expect(first.length).toBeGreaterThan(0);
        expect(second).toEqual(first);
      }
      expect([b.trianglesFar, b.trianglesPicture, b.perTwig, b.perTwigThin]).toEqual([a.trianglesFar, a.trianglesPicture, a.perTwig, a.perTwigThin]);
      a.dispose();
      b.dispose();
    });

    it('draws 150 shoots at each make inside the triangles told for them, each shoot once, in two draws', () => {
      const greens = buildFirShoots(bough())!;
      const at = (set: () => void, most: number): void => {
        greens.setAllNear(false);
        greens.setAllFar(false);
        greens.setAllMake(null);
        set();
        const draws = drawn(greens);
        expect(draws.reduce((sum, d) => sum + d.n, 0)).toBe(SHOOTS);
        expect(draws.length).toBeLessThanOrEqual(lookSettings.fraser.plainVariants);
        const triangles = draws.reduce((sum, d) => sum + d.n * d.triangles, 0);
        expect(triangles).toBeGreaterThan(0);
        expect(triangles).toBeLessThanOrEqual(SHOOTS * most);
      };
      at(() => greens.setAllNear(true), TOLD.full);
      at(() => greens.setAllMake(1), TOLD.lighter);
      at(() => greens.setAllMake(3), TOLD.thin);
      at(() => greens.setAllFar(true), TOLD.far);
      // From the room's own distance every shoot is a far card.
      at(() => undefined, TOLD.far);
      greens.dispose();
    });

    // Row 122: the door takes, by shoot, one number from 0 to 1 that scales the light that shoot is drawn in.
    describe('a number a shoot for its light (row 122)', () => {
      /** The card the greens draw with: the one a draw is handed. */
      const cardOf = (greens: FraserTwigs): THREE.ShaderMaterial => {
        const { renderer } = recorder();
        let card: THREE.ShaderMaterial | null = null;
        const direct = (renderer as unknown as { renderBufferDirect: (...a: unknown[]) => void }).renderBufferDirect;
        (renderer as unknown as { renderBufferDirect: (...a: unknown[]) => void }).renderBufferDirect = (...a: unknown[]) => {
          card ??= a[3] as THREE.ShaderMaterial;
          direct(...a);
        };
        greens.setAllFar(true);
        greens.mesh.updateMatrixWorld(true);
        greens.mesh.onBeforeRender(renderer, new THREE.Scene(), lens(), greens.mesh.geometry, greens.mesh.material as THREE.Material, null as never);
        greens.setAllFar(false);
        return card!;
      };
      /** The shoots' own record as the greens hand it to the card: 16 numbers a shoot, the last the share of light taken. */
      const record = (greens: FraserTwigs): Float32Array => (cardOf(greens).uniforms.tTwigs!.value as THREE.DataTexture).image.data as unknown as Float32Array;
      const makes = (greens: FraserTwigs): Draw[][] => (['rule', 'full', 'far'] as const).map((make) => {
        greens.setAllNear(make === 'full');
        greens.setAllFar(make === 'far');
        return drawn(greens);
      });

      it('left out, or 1 for every shoot, the greens hand the same bytes as before at every make', () => {
        const plain = buildFirShoots(bough())!;
        const ones = buildFirShoots(bough(), undefined, undefined, new Float32Array(SHOOTS).fill(1))!;
        const a = makes(plain);
        const b = makes(ones);
        expect(a.every((draws) => draws.length > 0)).toBe(true);
        expect(b).toEqual(a);
        // The share taken is 0 for every shoot, as it is for every twig of the tree: the card multiplies by 1.
        for (let i = 0; i < SHOOTS; i += 1) expect(record(plain)[i * 16 + 15]).toBe(0);
        plain.dispose();
        ones.dispose();
      });

      it('a number under 1 rides in the shoot\'s own record and adds no draw and no triangle at any make', () => {
        const plain = buildFirShoots(bough())!;
        const light = new Float32Array(SHOOTS).fill(1);
        for (let i = 0; i < SHOOTS; i += 3) light[i] = 0.5;
        light[1] = -2;
        light[2] = 7;
        const dimmed = buildFirShoots(bough(), undefined, undefined, light)!;
        const a = makes(plain);
        const b = makes(dimmed);
        b.forEach((draws, m) => {
          expect(draws.length).toBe(a[m]!.length);
          expect(draws.map((d) => [d.n, d.triangles])).toEqual(a[m]!.map((d) => [d.n, d.triangles]));
        });
        const was = record(plain);
        const now = record(dimmed);
        expect(now.length).toBe(was.length);
        for (let i = 0; i < SHOOTS; i += 1) {
          // Nothing else of a shoot's record moves; a number outside 0 to 1 is held to them.
          for (let k = 0; k < 15; k += 1) expect(now[i * 16 + k]).toBe(was[i * 16 + k]);
          expect(now[i * 16 + 15]).toBe(i === 1 ? 1 : i === 2 ? 0 : i % 3 === 0 ? 0.5 : 0);
        }
        plain.dispose();
        dimmed.dispose();
      });

      it('one card draws needles and far card and takes the share off all of a shoot\'s light in one place', () => {
        const greens = buildFirShoots(bough())!;
        const material = cardOf(greens);
        // The record's last number comes to the card as the fourth of vOpen, and the card's one colour is scaled by it.
        expect(material.vertexShader).toContain('sky.z, sky.w);');
        const writes = material.fragmentShader.split('\n').filter((l) => /^\s*gl_FragColor = /.test(l));
        expect(writes[0]).toContain('(light * shade * uLevel + pool) * (1.0 - vOpen.w)');
        greens.dispose();
      });
    });
  });
});
