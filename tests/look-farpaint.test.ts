// The far shoot's paint (the look word `farpaint`: decision (849), point 10). A trial that is OFF and outside the
// word all: a far shoot of the fir's crown is painted toward the near blade's mean colour by a share. Paint and
// not shape: no triangle, no uniform more. NOT DRAWN when this was written: the share is a first number.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildFirShoots, buildFraserTwigs, farPaintDefines, nearBladeMean } from '../src/world/tree/fraser';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';

const F = lookSettings.fraser;
const P = F.farPaint;

const off = (): void => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_TRIALS, ...LOOK_KEPT] as const) setLook(word, false);
};

afterEach(off);

interface Drawn { defines: Record<string, unknown>; fragment: string; vertex: string; triangles: number; names: string[] }

/** What the fir is drawn with: a renderer that draws nothing writes down each material the fir asks for. */
const drawn = (of?: ReturnType<typeof buildFraserTwigs>): Drawn[] => {
  setLook('fraser', true);
  const built = of ?? buildFraserTwigs(growTree('fraser', 6, config.seed), F.modelSeed);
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
  }));
};

describe('the far shoot\'s paint stands behind the trial word farpaint', () => {
  it('is a trial that is off by itself and outside the word all, which keeps its fifty-three; a page asks for it by name', () => {
    expect(LOOK_TRIALS).toContain('farpaint');
    expect(LOOK_KEPT).not.toContain('farpaint');
    expect(LOOK_WITH_ALL).not.toContain('farpaint');
    // The pin was 38; restneedle, roundblade and bladegreen are the thirty-ninth to the forty-first (decisions (909), point 4 and (910), point 2).
    // The pin was 41; toplay is the forty-second (decision (931), point 1).
    // The pin was 42; glowlast is the forty-third (decision (940), point 3).
    // The pin was 43; paleline is the forty-fourth (decision (946), point 3).
    // The pin was 51; limbbark is the fifty-second (decision (1047), point 5).
    expect(LOOK_WITH_ALL).toHaveLength(65);
    expect(lookOn('farpaint')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('farpaint')).toBe(false);
    off();
    lookFromAddress('?look=all,farpaint');
    expect(lookOn('farpaint')).toBe(true);
    expect(lookOn('nearfill')).toBe(true);
  });

  it('holds its numbers: the near blade\'s mean, which is not chosen but follows the blade\'s groove and edge, and a share', () => {
    const B = F.nearBlade;
    // The groove is whole to half its width and gone at its width; the edge begins at its own place and is whole at 1.
    expect(nearBladeMean()).toBeCloseTo(1 - B.groove[0] * 0.75 * B.groove[1] - (B.edge[0] * (1 - B.edge[1])) / 2, 12);
    expect(B.groove[1]).toBeLessThan(B.edge[1]);
    expect(nearBladeMean()).toBeCloseTo(0.874, 6);
    expect(P.blade).toBe(Number(nearBladeMean().toFixed(3)));
    expect(P.share).toBe(0.5);
    expect(P.share).toBeGreaterThan(0);
    expect(P.share).toBeLessThanOrEqual(1);
  });

  it('checks the mean by a sum over the half width, as the drawing paints it', () => {
    const B = F.nearBlade;
    const smooth = (a: number, b: number, x: number): number => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    let sum = 0;
    const n = 20000;
    for (let i = 0; i < n; i += 1) {
      const across = (i + 0.5) / n;
      sum += (1 - B.groove[0] * (1 - smooth(0.5 * B.groove[1], B.groove[1], across))) * (1 - B.edge[0] * smooth(B.edge[1], 1, across));
    }
    expect(sum / n).toBeCloseTo(nearBladeMean(), 6);
  });

  it('tells the drawing its numbers by name, each to three places', () => {
    expect(farPaintDefines()).toEqual({ FAR_PAINT: '', FP_BLADE: '0.874', FP_SHARE: '0.500' });
  });

  it('with the word every material of the fir takes its marks and nothing else differs: no uniform, no triangle, no line of the drawing', () => {
    lookFromAddress('?look=all');
    const before = drawn();
    off();
    lookFromAddress('?look=all,farpaint');
    const after = drawn();
    expect(after.length).toBe(before.length);
    expect(after.length).toBeGreaterThan(0);
    const marks = farPaintDefines();
    for (const [i, m] of after.entries()) {
      expect(m.fragment).toBe(before[i]!.fragment);
      expect(m.vertex).toBe(before[i]!.vertex);
      expect(m.triangles).toBe(before[i]!.triangles);
      expect(m.names).toEqual(before[i]!.names);
      const rest = { ...m.defines };
      for (const [name, value] of Object.entries(marks)) {
        expect(rest[name]).toBe(value);
        delete rest[name];
      }
      expect(rest).toEqual(before[i]!.defines);
      for (const name of Object.keys(marks)) expect(before[i]!.defines[name]).toBeUndefined();
    }
  });

  it('paints far shoots alone, toward the upper face\'s green times the blade\'s mean, before the picture\'s tone', () => {
    lookFromAddress('?look=all,farpaint');
    for (const m of drawn()) {
      expect(m.vertex).not.toContain('FAR_PAINT');
      expect(m.fragment.split('#ifdef FAR_PAINT').length - 1).toBe(1);
      const block = /#ifdef FAR_PAINT\n([\s\S]*?)#endif\n/.exec(m.fragment)![1]!;
      const code = block.split('\n').map((l) => l.trim()).filter((l) => l !== '' && !l.startsWith('//'));
      // The pin's old and new. Old, one line, which drew the paint between the two sides only, and a far shoot is
      // not lit by that paint: 'if (card) albedo = mix(albedo, top * float(FP_BLADE), float(FP_SHARE));'. Drawn, it
      // moved the crown's mean by under one step. New: the two paints a far shoot is lit by are drawn too.
      expect(code).toEqual([
        'if (card) {',
        'vec3 fpBlade = top * float(FP_BLADE);',
        'albedo = mix(albedo, fpBlade, float(FP_SHARE));',
        'albedoUpper = mix(albedoUpper, fpBlade, float(FP_SHARE));',
        'albedoLower = mix(albedoLower, fpBlade, float(FP_SHARE));',
        '}',
      ]);
      // It stands right after the paints of the two sides are set, and the picture's tone is laid on after it.
      const at = m.fragment.indexOf('#ifdef FAR_PAINT');
      const lines = m.fragment.slice(0, at).split('\n').map((l) => l.trim()).filter((l) => l !== '' && !l.startsWith('//'));
      expect(lines[lines.length - 1]).toBe('upperShare = isTop;');
      expect(m.fragment.indexOf('albedo = mix(albedo * cardTone, uCardStem, cardLine * uCard.w);')).toBeGreaterThan(at);
      // Outside the mark no line names its numbers.
      const plain = m.fragment.replace(/#ifdef FAR_PAINT\n[\s\S]*?#endif\n/, '');
      expect(/\bFP_[A-Z_]+\b/.test(plain)).toBe(false);
    }
  });

  it("is the fir's alone: a room's greens take no mark of it, near or far", () => {
    const list = new Float32Array(40 * TWIG_FLOATS);
    for (let i = 0; i < 40; i += 1) list.set([-0.3 + i * 0.012, 1.5, 0, i % 2 === 0 ? 0.6 : -0.6, -0.2, 0.77, 0.09 + (i % 9) * 0.01], i * TWIG_FLOATS);
    const marks = Object.keys(farPaintDefines());
    lookFromAddress('?look=all,farpaint');
    for (const far of [false, true]) {
      const built = buildFirShoots(list)!;
      built.setAllFar(far);
      const greens = drawn(built);
      expect(greens.length).toBeGreaterThan(0);
      for (const m of greens) for (const name of marks) expect(m.defines[name]).toBeUndefined();
    }
    for (const m of drawn()) for (const name of marks) expect(m.defines[name]).toBeDefined();
  });
});
