import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { buildBulbs, measuredLines } from '../src/world/lights/build';
import { poolOf } from '../src/world/lights/pool';
import { windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

// Decision (1075): the strand's measures in pixels are counted by a picture of at most 1080 lines, so a far lamp
// keeps its swell and its glow at 3840 by 2160 where it has them at 1920 by 1080. No look word: it is always on.
const M = lookSettings.lights.micro.measure;
/** The same settings, to be changed by a test and set back after it. */
const W = M as { lines: number; app: boolean };
const kept = { ...M };

afterEach(() => {
  setLook('fraser', false);
  setLook('lights', false);
  W.lines = kept.lines;
  W.app = kept.app;
});

/** A lens two metres before the fir's middle, with a picture `high` lines high. */
function lens(high: number): THREE.PerspectiveCamera {
  const l = new THREE.PerspectiveCamera(40, 16 / 9, 0.01, 50);
  l.position.set(0, 1.1, 2);
  l.lookAt(0, 1.1, 0);
  l.updateMatrixWorld(true);
  l.updateProjectionMatrix();
  l.userData.high = high;
  return l;
}

/** The pixels a metre takes one metre from the lens, as a strand's own shaders are told it before a picture `high` lines high. */
function told(mesh: THREE.Object3D, high: number): number {
  const l = lens(high);
  const renderer = { getRenderTarget: () => null, getDrawingBufferSize: (v: THREE.Vector2) => v.set((high * 16) / 9, high) };
  let found: number | null = null;
  mesh.updateMatrixWorld(true);
  mesh.traverse((o) => {
    const m = o as THREE.Mesh;
    const u = (m.material as THREE.ShaderMaterial | undefined)?.uniforms?.uPx;
    if (!u || found !== null) return;
    m.onBeforeRender(renderer as unknown as THREE.WebGLRenderer, new THREE.Scene(), l, m.geometry, m.material as THREE.Material, null as unknown as THREE.Group);
    found = u.value as number;
  });
  if (found === null) throw new Error('no part of the strand is told its pixels');
  return found;
}

function strandOf() {
  setLook('fraser', true);
  setLook('lights', true);
  const tree = growTree('fraser', 7.5, config.seed);
  const strand = windStrand(tree, 600, config.seed);
  return { tree, bulbs: buildBulbs(tree, strand, 'micro', []) };
}

describe('the lines a strand is measured by (decision (1075))', () => {
  it('stands at 1080 lines, and the live page takes it too', () => {
    expect(M.lines).toBe(1080);
    expect(M.app).toBe(true);
  });

  it('leaves a picture of 1080 lines and under as it was, kept or live', () => {
    for (const high of [1, 390, 540, 900, 1079, 1080]) {
      expect(measuredLines(high, true)).toBe(high);
      expect(measuredLines(high, false)).toBe(high);
    }
  });

  it('measures a taller picture as one of 1080 lines', () => {
    for (const high of [1081, 1440, 1800, 2160, 4320]) {
      expect(measuredLines(high, true)).toBe(1080);
      expect(measuredLines(high, false)).toBe(1080);
    }
  });

  it('with the setting app off leaves a frame of the live page by its own lines, and a kept frame at 1080', () => {
    W.app = false;
    expect(measuredLines(2160, false)).toBe(2160);
    expect(measuredLines(1800, false)).toBe(1800);
    expect(measuredLines(2160, true)).toBe(1080);
    expect(measuredLines(1080, false)).toBe(1080);
  });

  it('tells a strand the same pixels a metre at 2160 lines as at 1080, and half of them at 540', () => {
    const { bulbs } = strandOf();
    const at1080 = told(bulbs.mesh, 1080);
    expect(at1080).toBeGreaterThan(0);
    expect(told(bulbs.mesh, 2160)).toBe(at1080);
    expect(told(bulbs.mesh, 1800)).toBe(at1080);
    expect(told(bulbs.mesh, 540)).toBeCloseTo(at1080 / 2, 9);
  });

  it('on the live page with the setting app off tells a strand its own lines, and on a kept frame 1080 still', () => {
    const { tree, bulbs } = strandOf();
    const at1080 = told(bulbs.mesh, 1080);
    W.app = false;
    const pool = poolOf(tree);
    expect(pool.whole).toBe(true);
    expect(told(bulbs.mesh, 2160)).toBe(at1080);
    pool.setWhole(false);
    expect(pool.whole).toBe(false);
    expect(told(bulbs.mesh, 2160)).toBeCloseTo(at1080 * 2, 9);
    expect(told(bulbs.mesh, 1080)).toBe(at1080);
    pool.setWhole(true);
    expect(told(bulbs.mesh, 2160)).toBe(at1080);
  });
});
