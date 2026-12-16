// The cloth and the amount of bulbs (kit/REQUESTS.md row 155, decision (464)): past 600 bulbs the linen cloth takes
// less of the bulbs' light, so that it reads at 800 as it does at 600. Up to 600 nothing moves: the share is 1 to
// the bit. The word cloth=whole in the address turns it off for a compare.
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { farRule, lookSettings } from '../src/core/lookSettings';
import { poolOf } from '../src/world/lights/pool';
import { growTree } from '../src/world/tree/grow';
import { buildBase } from '../src/world/trim/build';
import { clothBulbs } from '../src/world/trim/realSkirt';
import { clothWhole, clothWholeFromAddress, setClothWhole, setLinenDeep, setTrimLook, trimSettings } from '../src/world/trim/trimSettings';

afterEach(() => {
  setTrimLook(null);
  setClothWhole(null);
  setLinenDeep(null);
});

const past = trimSettings.cloth.bulbsPast;
const from = farRule().fade;
const to = lookSettings.lights.amount.fade;

describe('what the cloth takes of the bulbs\' light', () => {
  it('is less than the whole past 600 bulbs, and more than nothing', () => {
    expect(past).toBeGreaterThan(0);
    expect(past).toBeLessThan(1);
    expect(to).toBeGreaterThan(from);
  });

  it('is 1 to the bit at the far rule\'s own fade and under: at 600 bulbs and under nothing moves', () => {
    expect(clothBulbs(from)).toBe(1);
    expect(clothBulbs(from / 2)).toBe(1);
    expect(clothBulbs(0)).toBe(1);
    expect(clothBulbs(NaN)).toBe(1);
  });

  it('is the cloth\'s number at the amount\'s fade and over, and a straight line between', () => {
    expect(clothBulbs(to)).toBeCloseTo(past, 12);
    expect(clothBulbs(to * 3)).toBeCloseTo(past, 12);
    expect(clothBulbs((from + to) / 2)).toBeCloseTo((1 + past) / 2, 12);
    let last = 1;
    for (let i = 1; i <= 20; i += 1) {
      const now = clothBulbs(from + ((to - from) * i) / 20);
      expect(now).toBeLessThan(last);
      last = now;
    }
  });

  it('is 1 at every amount with the word cloth=whole', () => {
    for (const fade of [0, from, (from + to) / 2, to, to * 3]) expect(clothBulbs(fade, true)).toBe(1);
    setClothWhole(true);
    expect(clothWhole()).toBe(true);
    expect(clothBulbs(to)).toBe(1);
    setClothWhole(false);
    expect(clothBulbs(to)).toBeCloseTo(past, 12);
    setClothWhole(null);
    // Node has no address: the cure is on.
    expect(clothWhole()).toBe(false);
  });

  it('reads its word from the address: cloth=whole and nothing else', () => {
    expect(clothWholeFromAddress('?cloth=whole')).toBe(true);
    expect(clothWholeFromAddress('?look=all&cloth=whole&level=high')).toBe(true);
    expect(clothWholeFromAddress('')).toBe(false);
    expect(clothWholeFromAddress('?look=all')).toBe(false);
    expect(clothWholeFromAddress('?cloth=off')).toBe(false);
    expect(clothWholeFromAddress('?cloth=')).toBe(false);
  });

  it('follows the page\'s own address where no hand has set it', () => {
    try {
      vi.stubGlobal('location', { search: '?mode=capture&look=all&cloth=whole' });
      expect(clothWhole()).toBe(true);
      expect(clothBulbs(to)).toBe(1);
      setClothWhole(false);
      expect(clothWhole()).toBe(false);
      setClothWhole(null);
      vi.stubGlobal('location', { search: '?mode=capture&look=all' });
      expect(clothWhole()).toBe(false);
      expect(clothBulbs(to)).toBeCloseTo(past, 12);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('the cloth as it is built', () => {
  const tree = growTree('fraser', 7.5, 20261210);
  const renderer = { getRenderTarget: () => null, getDrawingBufferSize: (v: THREE.Vector2) => v.set(1440, 900) } as unknown as THREE.WebGLRenderer;
  const camera = new THREE.PerspectiveCamera(35, 1.6, 0.1, 50);
  camera.position.set(0, 1.2, 5);
  camera.updateMatrixWorld();

  // The rule's own numbers are told on the cloth as it was, by a hand's word: the cloth's cure (decision (737),
  // point 3) multiplies what the cloth takes by its own part, and tests/trim-linen-deep.test.ts holds the rule with it.
  function cloth(): { mesh: THREE.Mesh; material: THREE.ShaderMaterial; free(): void } {
    setTrimLook(true);
    setLinenDeep(false);
    const part = buildBase(tree, 'Linen Skirt');
    let mesh: THREE.Mesh | null = null;
    part.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (m && m.name === 'linen cloth') mesh = o as THREE.Mesh;
    });
    expect(mesh).not.toBeNull();
    return { mesh: mesh!, material: mesh!.material as THREE.ShaderMaterial, free: () => part.dispose() };
  }
  const draw = (mesh: THREE.Mesh): void => {
    const scene = new THREE.Scene();
    (mesh.onBeforeRender as unknown as (r: THREE.WebGLRenderer, s: THREE.Scene, c: THREE.Camera) => void)(renderer, scene, camera);
  };

  it('multiplies the bulbs\' light on the cloth by its share, and nothing else', () => {
    const c = cloth();
    expect(c.material.fragmentShader).toContain('uniform float uClothBulbs;');
    expect(c.material.fragmentShader).toContain('vec3 bulbs = trimBulbs(vWorld, n) * (shaded * uClothBulbs);');
    expect(c.material.fragmentShader.split('uClothBulbs').length - 1).toBe(2);
    expect(c.material.vertexShader).not.toContain('uClothBulbs');
    c.free();
  });

  it('takes the light whole while the far light fades by the far rule: 1 to the bit', () => {
    const c = cloth();
    const far = c.material.uniforms.uFarShape!.value as THREE.Vector4;
    expect(1 / far.y).toBeCloseTo(from, 12);
    draw(c.mesh);
    expect(c.material.uniforms.uClothBulbs!.value).toBe(1);
    c.free();
  });

  it('follows the far light that is drawn: whole at 600 bulbs and under, the cloth\'s number at 800 and over', () => {
    const c = cloth();
    const pool = poolOf(tree);
    const strand = (count: number): { remove(): void } => {
      const bulbs = new Float32Array(count * 4);
      for (let i = 0; i < count; i += 1) bulbs.set([0.3 * Math.cos(i), 0.4 + (1.5 * i) / count, 0.3 * Math.sin(i), i / count], i * 4);
      return pool.add({ strand: { bulbs, count }, floats: 4, colours: () => null, range: () => [0, 1] });
    };
    const takes = (): number => {
      draw(c.mesh);
      return c.material.uniforms.uClothBulbs!.value as number;
    };
    for (const count of [100, 400, 600]) {
      const laid = strand(count);
      expect(takes(), `${count} bulbs`).toBe(1);
      laid.remove();
    }
    const between = strand(700);
    const half = takes();
    expect(half).toBeLessThan(1);
    expect(half).toBeGreaterThan(past);
    between.remove();
    for (const count of [800, 1000]) {
      const laid = strand(count);
      expect(takes(), `${count} bulbs`).toBeCloseTo(past, 12);
      setClothWhole(true);
      expect(takes(), `${count} bulbs, the word`).toBe(1);
      setClothWhole(null);
      laid.remove();
    }
    expect(takes()).toBe(1);
    c.free();
  });
});
