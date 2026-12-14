// The halo with the bulbs' mark (decision (186), point 1, way A; (191), by (ii)). With the look word `spark` the
// strand's glass marks its place in the picture's alpha (tests/look-spark.test.ts), and the renderer splits the
// bright light by that mark: the bulbs' share takes the word's numbers, all else the halo's own. Without the word
// the halo is drawn the renderer's own way, by the same passes as before.
//
// The renderer is the real one (src/core/renderer.ts); the graphics layer under it is a stand-in that draws nothing
// and writes down, for each pass over the whole picture, the picture drawn into and the pass's own numbers.
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Renderer, type FrameSource } from '../src/core/renderer';
import { lookSettings, setLook, setSparkDrawing } from '../src/core/lookSettings';

interface Pass {
  into: THREE.WebGLRenderTarget | null;
  code: string;
  map: THREE.Texture | null;
  add: THREE.Texture | null;
  glow: THREE.Texture | null;
  texel: number[] | null;
  bright: number[] | null;
  mark: number[] | null;
  halo: number[] | null;
  kept: number[] | null;
}
const passes: Pass[] = [];

vi.mock('three', async (actual) => {
  const three = await actual<typeof import('three')>();
  class StandInGraphics {
    autoClear = true;
    toneMapping = 0;
    shadowMap = { enabled: false, type: 0, autoUpdate: true, needsUpdate: false };
    info = { autoReset: true, reset: () => undefined, render: { calls: 0, triangles: 0 } };
    private into: THREE.WebGLRenderTarget | null = null;
    getContext() {
      return { getExtension: () => null, getParameter: () => '', readPixels: () => undefined, RGBA: 0, UNSIGNED_BYTE: 0 };
    }
    setPixelRatio() {}
    setSize() {}
    setRenderTarget(target: THREE.WebGLRenderTarget | null) {
      this.into = target;
    }
    render(scene: THREE.Scene) {
      if (scene.userData.world === true) return;
      const material = (scene.children[0] as THREE.Mesh).material as THREE.ShaderMaterial;
      const u = material.uniforms;
      // A pass's list of numbers by its name; the finish has single numbers under some of the same names.
      const list = (name: string): number[] | null => {
        const value = u[name]?.value as { toArray?: () => number[] } | number | undefined;
        return typeof value === 'object' && value.toArray ? value.toArray() : null;
      };
      const picture = (name: string): THREE.Texture | null => (u[name]?.value as THREE.Texture | undefined) ?? null;
      passes.push({ into: this.into, code: material.fragmentShader, map: picture('tMap'), add: picture('tAdd'), glow: picture('tGlow'), texel: list('uTexel'), bright: list('uBright'), mark: list('uMark'), halo: list('uHalo'), kept: list('uKept') });
    }
  }
  return { ...three, WebGLRenderer: StandInGraphics };
});

const WIDE = 1920;
const HIGH = 1080;

function drawn(): Pass[] {
  const scene = new THREE.Scene();
  scene.userData.world = true;
  const src: FrameSource = { scene, camera: new THREE.PerspectiveCamera(40, WIDE / HIGH, 0.1, 50), setTime: () => undefined, lens: () => ({ aperture: 0, focus: 3 }) };
  const renderer = new Renderer({} as HTMLCanvasElement, { keepBuffer: false });
  renderer.setSize(WIDE, HIGH);
  passes.length = 0;
  renderer.render(src, { time: 0, shutter: 0, samples: 1, frameIndex: 0 });
  return [...passes];
}

const MARKED = 'uniform vec2 uMark;';
const SPLIT = 'uniform vec4 uKept;';
const sizes = (list: Pass[]): (number[] | null)[] => list.map((p) => (p.into ? [p.into.width, p.into.height] : null));

afterEach(() => {
  for (const word of ['lights', 'spark'] as const) setLook(word, false);
  setSparkDrawing(1);
});

describe("the halo's passes with the bulbs' mark", () => {
  it('are not drawn without the word spark: the halo goes the renderer\'s own way', () => {
    setLook('lights', true);
    const off = drawn();
    expect(lookSettings.haloKept).toBeNull();
    expect(off.some((p) => p.code.includes(MARKED) || p.code.includes(SPLIT))).toBe(false);
    // One step to the halo's rows, six levels down, five back up, the finish.
    expect(off.length).toBe(1 + 6 + 5 + 1);
  });

  it('are as many as without the word, into the same pictures in the same order, by the same steps', () => {
    setLook('lights', true);
    const off = drawn();
    setLook('spark', true);
    for (const drawing of [1, 2, 3] as const) {
      setSparkDrawing(drawing);
      const on = drawn();
      expect(sizes(on)).toEqual(sizes(off));
      expect(on.map((p) => p.texel)).toEqual(off.map((p) => p.texel));
      const down = on.slice(0, 7);
      const up = on.slice(7, 12);
      expect(down.every((p) => p.code.includes(MARKED))).toBe(true);
      expect(up.every((p) => p.code.includes(SPLIT))).toBe(true);
      expect(on[12]!.into).toBeNull();
      // Each step reads the one before it; the finish reads the last level back up.
      for (let i = 1; i < 7; i += 1) expect(down[i]!.map).toBe(down[i - 1]!.into!.texture);
      expect(up[0]!.map).toBe(down[6]!.into!.texture);
      for (let i = 1; i < 5; i += 1) expect(up[i]!.map).toBe(up[i - 1]!.into!.texture);
      expect(on[12]!.glow).toBe(up[4]!.into!.texture);
      // Going up, level i adds the level beside it: the down passes' own pictures, from the fifth to the first.
      expect(up.map((p) => p.add)).toEqual([5, 4, 3, 2, 1].map((i) => down[i]!.into!.texture));
    }
  });

  it('read the mark from the picture itself once, and find what is bright at the halo\'s first level alone', () => {
    setLook('lights', true);
    setLook('spark', true);
    setSparkDrawing(3);
    const on = drawn();
    const H = lookSettings.halo;
    const steep = lookSettings.lights.sparkTrial.mark;
    expect(on.slice(0, 7).map((p) => p.mark)).toEqual([[1, steep], [0, steep], [0, steep], [0, steep], [0, steep], [0, steep], [0, steep]]);
    expect(on.slice(0, 7).map((p) => p.bright)).toEqual([[H.from, 0], [H.from, H.cap], [H.from, 0], [H.from, 0], [H.from, 0], [H.from, 0], [H.from, 0]]);
  });

  it("hold the bulbs' share by the word's numbers and all else by the halo's own, level by level", () => {
    setLook('lights', true);
    setLook('spark', true);
    for (const drawing of [1, 2, 3] as const) {
      setSparkDrawing(drawing);
      const up = drawn().slice(7, 12);
      const H = lookSettings.halo;
      const K = lookSettings.haloOwn;
      // The smallest level comes in by its own rule once (the first pass up); after that what is handed up is ruled.
      const rules = (N: typeof H): number[][] => [4, 3, 2, 1, 0].map((i) => [N.gain[i]!, N.most[i]!, i === 4 ? N.gain[5]! : 1, i === 4 ? N.most[5]! : 0]);
      expect(up.map((p) => p.halo)).toEqual(rules(H));
      expect(up.map((p) => p.kept)).toEqual(rules(K));
    }
    // The third's wide light is the bulbs' alone: its second and third levels give more than the halo's own.
    setSparkDrawing(3);
    expect(lookSettings.halo.gain[2]!).toBeGreaterThan(lookSettings.haloOwn.gain[2]! * 10);
  });

  it('split the light as written: a place with no bulb gives all of it to the halo\'s own rule, and needles beside a bulb are not lifted in by it', () => {
    setLook('lights', true);
    setLook('spark', true);
    const on = drawn();
    const down = on[0]!.code;
    const up = on[7]!.code;
    // The picture's alpha under 1 is a bulb's share of the place, counted whole from one in `mark` on.
    expect(down).toContain('float bulbs = uMark.x > 0.5 ? l * clamp((1.0 - c.a) * uMark.y, 0.0, 1.0) : min(c.a, l);');
    // What a place gives is what it gave without the word; of it the others' share is what they would give alone.
    expect(down).toContain('c.rgb *= whole / max(l, 1e-5);');
    expect(down).toContain('bulbs = whole - min(whole, given(l - bulbs));');
    expect(up).toContain('float share = clamp(c.a / max(luma(c.rgb), 1e-6), 0.0, 1.0);');
    expect(up).toContain('return held(c.rgb * share, bulbs) + held(c.rgb * (1.0 - share), others);');
    // The same sums by hand, with the halo's mark of brightness and cap.
    const { from, cap } = lookSettings.haloOwn;
    const given = (l: number): number => (cap * Math.max(l - from, 0)) / (cap + Math.max(l - from, 0));
    const bulbsOf = (l: number, bulbs: number): number => given(l) - Math.min(given(l), given(l - bulbs));
    expect(bulbsOf(6, 0)).toBe(0); // the fire: no bulb, all to the halo's own rule
    expect(bulbsOf(5.3, 5)).toBeCloseTo(given(5.3), 12); // a bulb of 5 over needles of 0.3: all the bulb's
    expect(bulbsOf(10, 5)).toBeCloseTo(given(10) - given(5), 12); // a bulb before a ball's bright place of 5: the ball keeps what it gave alone
    expect(bulbsOf(0.8, 0.5)).toBe(0); // under the mark of brightness nothing is given
  });
});
