// The halo with the bulbs' mark (decision (186), point 1, way A; (191), by (ii)). With the look word `spark` the
// strand's glass marks its place in the picture's alpha (tests/look-spark.test.ts), and the renderer splits the
// bright light by that mark: the bulbs' share takes the word's numbers, all else the halo's own. Without the word
// the halo is drawn the renderer's own way, by the same passes as before.
//
// The renderer is the real one (src/core/renderer.ts); the graphics layer under it is a stand-in that draws nothing
// and writes down, for each pass over the whole picture, the picture drawn into and the pass's own numbers.
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Renderer, haloLevelsUsed, type FrameSource } from '../src/core/renderer';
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
// The halo's levels in use (haloLevelsUsed): three of the six, under the halo's own numbers and under the word's.
const USED = 3;
// The passes down: one step to the halo's rows, then the levels in use. The passes up: one for each level in use.
const DOWN = 1 + USED;
const UP = USED;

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
    expect(haloLevelsUsed(6, lookSettings.halo)).toBe(USED);
    // One step to the halo's rows, the three levels in use down, the three back up, the finish.
    expect(off.length).toBe(1 + 3 + 3 + 1);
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
      expect(haloLevelsUsed(6, lookSettings.halo, lookSettings.haloKept!)).toBe(USED);
      const down = on.slice(0, DOWN);
      const up = on.slice(DOWN, DOWN + UP);
      expect(down.every((p) => p.code.includes(MARKED))).toBe(true);
      expect(up.every((p) => p.code.includes(SPLIT))).toBe(true);
      expect(on.length).toBe(DOWN + UP + 1);
      expect(on[DOWN + UP]!.into).toBeNull();
      // Each step reads the one before it; the finish reads the last level back up.
      for (let i = 1; i < DOWN; i += 1) expect(down[i]!.map).toBe(down[i - 1]!.into!.texture);
      expect(up[0]!.map).toBe(down[DOWN - 1]!.into!.texture);
      for (let i = 1; i < UP; i += 1) expect(up[i]!.map).toBe(up[i - 1]!.into!.texture);
      expect(on[DOWN + UP]!.glow).toBe(up[UP - 1]!.into!.texture);
      // Going up, level i adds the level beside it: the down passes' own pictures, from the third to the first.
      expect(up.map((p) => p.add)).toEqual([3, 2, 1].map((i) => down[i]!.into!.texture));
    }
  });

  it('read the mark from the picture itself once, and find what is bright at the halo\'s first level alone', () => {
    setLook('lights', true);
    setLook('spark', true);
    setSparkDrawing(3);
    const on = drawn();
    const H = lookSettings.halo;
    const steep = lookSettings.lights.sparkTrial.mark;
    expect(on.slice(0, DOWN).map((p) => p.mark)).toEqual([[1, steep], [0, steep], [0, steep], [0, steep]]);
    expect(on.slice(0, DOWN).map((p) => p.bright)).toEqual([[H.from, 0], [H.from, H.cap], [H.from, 0], [H.from, 0]]);
  });

  it("hold the bulbs' share by the word's numbers and all else by the halo's own, level by level", () => {
    setLook('lights', true);
    setLook('spark', true);
    for (const drawing of [1, 2, 3] as const) {
      setSparkDrawing(drawing);
      const up = drawn().slice(DOWN, DOWN + UP);
      const H = lookSettings.halo;
      const K = lookSettings.haloOwn;
      // The last level in use is ruled alone (the first pass up: what is read beside it counts times 0); after that
      // what is handed up is ruled already.
      const rules = (N: typeof H): number[][] => [2, 1, 0].map((i) => [N.gain[i]!, N.most[i]!, i === 2 ? 0 : 1, 0]);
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
    const up = on[DOWN]!.code;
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

describe("the halo's levels of gain 0", () => {
  const SIX = 6;
  // A level's share as the pass up writes it (GLOW_UP_FRAG, held): its light times its gain, never more than its most.
  const held = (c: number, gain: number, most: number): number => (most > 0 ? (c * gain * most) / (most + c * gain) : c * gain);
  // The way back up as it was, every level drawn: `down` is one place's light at each level (a flat picture, so a
  // level read from the smaller one is that level's own number).
  const allSix = (down: readonly number[], N: { gain: readonly number[]; most: readonly number[] }): number => {
    let small = held(down[4]!, N.gain[4]!, N.most[4]!) + held(down[5]!, N.gain[5]!, N.most[5]!);
    for (let i = 3; i >= 0; i -= 1) small = held(down[i]!, N.gain[i]!, N.most[i]!) + held(small, 1, 0);
    return small;
  };
  // And with only the levels in use: the last of them ruled alone, what is read beside it times 0.
  const inUse = (down: readonly number[], N: { gain: readonly number[]; most: readonly number[] }, used: number): number => {
    let small = held(down[used - 1]!, N.gain[used - 1]!, N.most[used - 1]!) + held(down[used - 1]!, 0, 0);
    for (let i = used - 2; i >= 0; i -= 1) small = held(down[i]!, N.gain[i]!, N.most[i]!) + held(small, 1, 0);
    return small;
  };

  it('are counted off the end: a level is in use up to the last whose gain is over 0, in any rule given', () => {
    expect(haloLevelsUsed(SIX, { gain: [1.2, 0.12, 0.012, 0, 0, 0] })).toBe(3);
    expect(haloLevelsUsed(SIX, { gain: [1, 0, 0, 0, 0, 0] })).toBe(1);
    expect(haloLevelsUsed(SIX, { gain: [0, 0, 0, 0, 0, 0] })).toBe(1);
    expect(haloLevelsUsed(SIX, { gain: [1, 0, 0, 0, 0.5, 0] })).toBe(5);
    expect(haloLevelsUsed(SIX, { gain: [1, 1, 1, 1, 1, 1] })).toBe(6);
    expect(haloLevelsUsed(SIX, { gain: [1, 0, 0, 0, 0, 0] }, { gain: [1, 1, 0, 1, 0, 0] })).toBe(4);
    // The page's own: the halo's numbers, the word spark's, and its third drawing's.
    expect(haloLevelsUsed(SIX, lookSettings.haloOwn)).toBe(3);
    expect(haloLevelsUsed(SIX, lookSettings.haloSpark)).toBe(3);
    expect(haloLevelsUsed(SIX, lookSettings.lights.sparkTrial.third.halo)).toBe(3);
  });

  it('give the same light, to the last bit, drawn or not', () => {
    let seed = 20261214;
    const next = (): number => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (const N of [lookSettings.haloOwn, lookSettings.haloSpark, { ...lookSettings.haloOwn, ...lookSettings.lights.sparkTrial.third.halo }]) {
      const used = haloLevelsUsed(SIX, N);
      expect(used).toBeLessThan(SIX);
      for (let k = 0; k < 400; k += 1) {
        const down = Array.from({ length: SIX }, () => next() * 40);
        expect(inUse(down, N, used)).toBe(allSix(down, N));
      }
    }
  });

  it('leave the way of six levels as it was when the smallest is in use', () => {
    setLook('lights', true);
    const gain = lookSettings.haloOwn.gain as unknown as number[];
    const was = gain[5]!;
    gain[5] = 0.001;
    try {
      expect(haloLevelsUsed(SIX, lookSettings.halo)).toBe(SIX);
      const all = drawn();
      // One step to the halo's rows, six levels down, five back up, the finish.
      expect(all.length).toBe(1 + 6 + 5 + 1);
      const H = lookSettings.halo;
      // The smallest level comes in by its own rule once (the first pass up); after that what is handed up is ruled.
      expect(all.slice(7, 12).map((p) => p.halo)).toEqual([4, 3, 2, 1, 0].map((i) => [H.gain[i]!, H.most[i]!, i === 4 ? H.gain[5]! : 1, i === 4 ? H.most[5]! : 0]));
      expect(all.slice(7, 12).map((p) => p.add)).toEqual([5, 4, 3, 2, 1].map((i) => all[i]!.into!.texture));
      expect(all[7]!.map).toBe(all[6]!.into!.texture);
    } finally {
      gain[5] = was;
    }
  });
});
