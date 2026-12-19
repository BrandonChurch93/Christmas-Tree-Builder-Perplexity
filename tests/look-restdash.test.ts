// The smoothing of a level dash alone at a lower level's rest (decision (1666); lookSettings.ts, the trial word
// restdash; src/core/smoothOne.ts, restDashed, SMOOTH_DASH_GLSL and its twin smoothDashAt; src/core/renderer.ts, the
// finish pass). The wider word restsmooth takes the rest's dashes down and its sharpness with them. This word
// touches only a dot of a level dash: a run of dots that stand off from the dot over and the dot under, one row
// high or two. Held here: the word off and outside all; without it every frame is as today, switch and text; with
// it High takes nothing, a kept frame takes nothing, a frame of one sample and a rest of more than 4 take nothing;
// and by the twin, what a dash is, where a dot of it goes, and that every other dot is its own to the last bit.
//
// The renderer is the real one; the graphics layer under it is a stand-in that draws nothing and writes down the
// finish pass's own numbers (as tests/look-restsmooth.test.ts does).
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookOn, lookSettings, setLook, setLookDetail, setSmooth } from '../src/core/lookSettings';
import { Renderer, type FrameSource } from '../src/core/renderer';
import { SMOOTH_DASH_GLSL, SMOOTH_ONE_GLSL, restDashed, smoothDashAt } from '../src/core/smoothOne';

interface Finish {
  smooth: number;
  code: string;
  dash: [number, number, number, number] | null;
  green: number | null;
}
const finishes: Finish[] = [];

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
    compile() {}
    setRenderTarget(target: THREE.WebGLRenderTarget | null) {
      this.into = target;
    }
    render(scene: THREE.Scene) {
      if (scene.userData.world === true) {
        // As the fir does when it is drawn: the scene's mark of a kept frame is taken off at the first sample.
        scene.userData.frameKept = false;
        return;
      }
      if (this.into !== null) return;
      const material = (scene.children[0] as THREE.Mesh).material as THREE.ShaderMaterial;
      const rule = material.uniforms.uDashRule?.value as THREE.Vector4 | undefined;
      finishes.push({ smooth: material.uniforms.uSmooth!.value as number, code: material.fragmentShader, dash: rule ? [rule.x, rule.y, rule.z, rule.w] : null, green: (material.uniforms.uDashGreen?.value as number | undefined) ?? null });
    }
  }
  return { ...three, WebGLRenderer: StandInGraphics };
});

const LOW = 0.173;
const MEDIUM = 0.46;
const HIGH = 1;
const COUNTS = [1, 2, 3, 4, 5, 8, 16] as const;

/** One frame through the real renderer: the finish pass's smoothing switch and its text. */
function frame(samples: number, kept: boolean): Finish {
  const scene = new THREE.Scene();
  scene.userData.world = true;
  if (kept) scene.userData.frameKept = true;
  const src: FrameSource = { scene, camera: new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 50), setTime: () => undefined, lens: () => ({ aperture: 0, focus: 3 }) };
  const renderer = new Renderer({} as HTMLCanvasElement, { keepBuffer: false });
  renderer.setSize(640, 360);
  finishes.length = 0;
  renderer.render(src, { time: 0, shutter: 0, samples, frameIndex: 0 });
  expect(finishes).toHaveLength(1);
  return finishes[0]!;
}

/** The smoothing switch of a live frame and of a kept one at each count of samples. */
const table = (): { live: number[]; kept: number[] } => ({ live: COUNTS.map((n) => frame(n, false).smooth), kept: COUNTS.map((n) => frame(n, true).smooth) });
/** As it is today: a frame of one sample is smoothed, every other is not, kept or live. */
const TODAY = COUNTS.map((n) => (n === 1 ? 1 : 0));

afterEach(() => {
  for (const word of LOOK_TRIALS) if (!LOOK_KEPT.includes(word)) setLook(word, false);
  setLook('fraser', false);
  setLookDetail(1);
  setSmooth(true);
});


type Rgb = [number, number, number];
const RULE = { from: 0.045, weight: 0.75, run: 3, bright: 0.65, green: 1.3 };
/** A fir green of the light `l` (its luma, as the rule weighs it): green over red, and over blue by more than the mark. */
function fir(l: number): Rgb {
  const k = l / (0.2126 * 0.6 + 0.7152 + 0.0722 * 0.3);
  return [0.6 * k, k, 0.3 * k];
}
const lumaOf = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
/** A picture of one fir green of the light `l`, `rows` high and `cols` wide; out of it the nearest dot is read, as the card reads an edge. */
function picture(cols: number, rows: number, l: number): { at: Rgb[][]; read: (x: number, y: number) => Rgb } {
  const at: Rgb[][] = Array.from({ length: rows }, () => Array.from({ length: cols }, (): Rgb => fir(l)));
  return { at, read: (x, y) => at[Math.min(rows - 1, Math.max(0, y))]![Math.min(cols - 1, Math.max(0, x))]! };
}
/** The dots of a picture that the rule changes, as 'x,y'. */
function changed(p: { at: Rgb[][]; read: (x: number, y: number) => Rgb }, rule = RULE): string[] {
  const out: string[] = [];
  p.at.forEach((row, y) => row.forEach((dot, x) => { if (smoothDashAt(p.read, x, y, rule) !== dot) out.push(`${x},${y}`); }));
  return out;
}

describe('the smoothing of a level dash alone stands behind the word restdash (decision (1666))', () => {
  it('is a trial word, off, not kept and not under all', () => {
    expect(LOOK_TRIALS).toContain('restdash');
    expect(LOOK_KEPT).not.toContain('restdash');
    expect(LOOK_WITH_ALL).not.toContain('restdash');
    expect(lookOn('restdash')).toBe(false);
    expect(lookAsked(['all'])).not.toContain('restdash');
    expect(lookAsked(['all', 'restdash'])).toContain('restdash');
  });

  it('by its rule: only with the word under High, only a live frame, only 2 to restMost samples, and not beside restsmooth', () => {
    const on = { dashOn: true, restOn: false, restMost: 4 };
    for (const n of COUNTS) {
      expect(restDashed(n, false, { ...on, dashOn: false })).toBe(false);
      expect(restDashed(n, true, on)).toBe(false);
      expect(restDashed(n, false, { ...on, restOn: true })).toBe(false);
      expect(restDashed(n, false, on)).toBe(n >= 2 && n <= 4);
    }
  });

  it('is on only with the word and under High\'s ask', () => {
    for (const detail of [LOW, MEDIUM, HIGH]) {
      setLookDetail(detail);
      expect(lookSettings.smooth.dashOn).toBe(false);
    }
    setLook('restdash', true);
    setLookDetail(LOW);
    expect(lookSettings.smooth.dashOn).toBe(true);
    setLookDetail(MEDIUM);
    expect(lookSettings.smooth.dashOn).toBe(true);
    setLookDetail(HIGH);
    expect(lookSettings.smooth.dashOn).toBe(false);
  });

  it('without the word draws every frame as today at every level, switch and text, and no text names the dash rule', () => {
    for (const all of [false, true]) {
      if (all) for (const word of LOOK_WITH_ALL) setLook(word, true);
      for (const detail of [LOW, MEDIUM, HIGH]) {
        setLookDetail(detail);
        expect(table()).toEqual({ live: TODAY, kept: TODAY });
        for (const n of COUNTS) for (const kept of [false, true]) {
          const f = frame(n, kept);
          expect(f.dash).toBeNull();
          expect(f.code).not.toContain('uDashRule');
        }
      }
    }
  });

  it('with the word gives a live frame at rest of 2, 3 and 4 samples at Low and Medium the dash text and its numbers, and no other frame', () => {
    for (const detail of [LOW, MEDIUM]) {
      setLookDetail(detail);
      setLook('restdash', false);
      const today = COUNTS.map((n) => frame(n, false).code);
      setLook('restdash', true);
      COUNTS.forEach((n, k) => {
        const f = frame(n, false);
        if (n >= 2 && n <= 4) {
          expect(f.smooth).toBe(1);
          expect(f.dash).toEqual([lookSettings.smooth.dash.from, lookSettings.smooth.dash.weight, lookSettings.smooth.dash.run, lookSettings.smooth.dash.bright]);
          expect(f.green).toBe(lookSettings.smooth.dash.green);
          expect(f.code).toBe(today[k]!.replace(SMOOTH_ONE_GLSL, SMOOTH_DASH_GLSL));
          expect(f.code).not.toBe(today[k]);
        } else {
          expect(f.smooth).toBe(n === 1 ? 1 : 0);
          expect(f.dash).toBeNull();
          expect(f.code).toBe(today[k]);
        }
      });
    }
  });

  it('with the word leaves every kept frame as today, at every level and every count of samples', () => {
    for (const detail of [LOW, MEDIUM, HIGH]) {
      setLookDetail(detail);
      setLook('restdash', false);
      const today = COUNTS.map((n) => frame(n, true));
      setLook('restdash', true);
      expect(COUNTS.map((n) => frame(n, true))).toEqual(today);
      expect(table().kept).toEqual(TODAY);
    }
  });

  it('with the word leaves High as today, live and kept', () => {
    setLookDetail(HIGH);
    const today = COUNTS.map((n) => [frame(n, false), frame(n, true)]);
    setLook('restdash', true);
    expect(COUNTS.map((n) => [frame(n, false), frame(n, true)])).toEqual(today);
    expect(table()).toEqual({ live: TODAY, kept: TODAY });
  });

  it('with the word smooths nothing where the smoothing is switched off', () => {
    setLook('restdash', true);
    setLookDetail(MEDIUM);
    setSmooth(false);
    expect(table()).toEqual({ live: COUNTS.map(() => 0), kept: COUNTS.map(() => 0) });
    for (const n of COUNTS) expect(frame(n, false).dash).toBeNull();
  });

  it('beside the wider word restsmooth that one stands: the rest takes the move\'s text', () => {
    setLookDetail(MEDIUM);
    const move = frame(1, false);
    setLook('restsmooth', true);
    setLook('restdash', true);
    const rest = frame(4, false);
    expect(rest.smooth).toBe(1);
    expect(rest.dash).toBeNull();
    expect(rest.code).toBe(move.code);
  });

  it('holds its numbers: a step of 0.045 as the eye has it, three quarters of the way, three dots side by side, the bright mark 0.65, green over blue by 1.3', () => {
    expect(lookSettings.smooth.dash).toEqual(RULE);
    expect(SMOOTH_DASH_GLSL).toContain('uniform vec4 uDashRule;');
    expect(SMOOTH_DASH_GLSL).toContain('uniform float uDashGreen;');
    expect(SMOOTH_DASH_GLSL).toContain('vec3 smoothOne(vec3 m) {');
    expect(SMOOTH_DASH_GLSL).toContain('return mix(m, to, uDashRule.y);');
  });
});

describe('the dash rule in plain numbers (smoothDashAt, the twin of SMOOTH_DASH_GLSL)', () => {
  it('leaves a flat picture, an upright edge, a level edge and a slanting line wholly alone: each dot the very one read', () => {
    const flat = picture(12, 9, 0.2);
    expect(changed(flat)).toEqual([]);
    const upright = picture(12, 9, 0.05);
    for (const row of upright.at) for (let x = 6; x < 12; x += 1) row[x] = fir(0.6);
    expect(changed(upright)).toEqual([]);
    const level = picture(12, 9, 0.05);
    for (let y = 4; y < 9; y += 1) for (let x = 0; x < 12; x += 1) level.at[y]![x] = fir(0.6);
    expect(changed(level)).toEqual([]);
    const slant = picture(12, 9, 0.05);
    for (let k = 0; k < 8; k += 1) slant.at[k]![k + 2] = fir(0.6);
    expect(changed(slant)).toEqual([]);
  });

  it('leaves a lone dot and a pair of dots alone, and takes a dash of three: a light one and a dark one', () => {
    for (const [ground, dash] of [[0.05, 0.6], [0.6, 0.05]] as const) {
      for (const n of [1, 2, 3, 5]) {
        const p = picture(12, 9, ground);
        for (let x = 3; x < 3 + n; x += 1) p.at[4]![x] = fir(dash);
        const want = n >= 3 ? Array.from({ length: n }, (_, k) => `${3 + k},4`) : [];
        expect(changed(p).sort()).toEqual(want.sort());
        if (n >= 3) {
          const got = smoothDashAt(p.read, 4, 4, RULE);
          expect(lumaOf(got)).toBeCloseTo(dash + (ground - dash) * 0.75, 12);
        }
      }
    }
  });

  it('takes a dash two rows high: each row goes to the dot that bounds it on its own side', () => {
    const p = picture(12, 9, 0.05);
    for (let x = 3; x < 8; x += 1) {
      p.at[3]![x] = fir(0.6);
      p.at[4]![x] = fir(0.62);
    }
    p.at[2]![5] = fir(0.1);
    p.at[5]![5] = fir(0.02);
    expect(changed(p)).toHaveLength(10);
    const low = smoothDashAt(p.read, 5, 3, RULE);
    const high = smoothDashAt(p.read, 5, 4, RULE);
    expect(lumaOf(low)).toBeCloseTo(0.6 + (0.1 - 0.6) * 0.75, 12);
    expect(lumaOf(high)).toBeCloseTo(0.62 + (0.02 - 0.62) * 0.75, 12);
  });

  it('leaves a band three rows high alone: it is a thing, not a dash', () => {
    const p = picture(12, 9, 0.05);
    for (let y = 3; y < 6; y += 1) for (let x = 3; x < 9; x += 1) p.at[y]![x] = fir(0.6);
    expect(changed(p)).toEqual([]);
  });

  it('leaves a step under its least alone and takes one at it; a weight of 0 changes no light', () => {
    const seen = (l: number): number => Math.sqrt(l / (1 + l));
    const faint = picture(12, 9, 0.2);
    const plain = picture(12, 9, 0.2);
    for (let x = 3; x < 8; x += 1) {
      faint.at[4]![x] = fir(0.23);
      plain.at[4]![x] = fir(0.3);
    }
    expect(seen(0.23) - seen(0.2)).toBeLessThan(RULE.from);
    expect(seen(0.3) - seen(0.2)).toBeGreaterThan(RULE.from);
    expect(changed(faint)).toEqual([]);
    expect(changed(plain)).toHaveLength(5);
    expect(smoothDashAt(plain.read, 5, 4, { ...RULE, weight: 0 })).toEqual(fir(0.3));
    expect(smoothDashAt(plain.read, 5, 4, { ...RULE, weight: 0 })).not.toBe(plain.at[4]![5]);
  });

  it('leaves a bright thing alone: a level thread at the bright mark or over it, and a dark line in a bright ground', () => {
    const seen = (l: number): number => Math.sqrt(l / (1 + l));
    expect(seen(0.6)).toBeLessThan(RULE.bright);
    expect(seen(1.5)).toBeGreaterThan(RULE.bright);
    for (const [ground, line, n] of [[0.05, 0.6, 6], [0.05, 1.5, 0], [1.5, 0.05, 0], [0.6, 0.05, 6]] as const) {
      const p = picture(12, 9, ground);
      for (let x = 3; x < 9; x += 1) p.at[4]![x] = fir(line);
      expect(changed(p)).toHaveLength(n);
    }
    // And the same dim dash is taken again where the mark is set over every light.
    const thread = picture(12, 9, 0.05);
    for (let x = 3; x < 9; x += 1) thread.at[4]![x] = fir(1.5);
    expect(changed(thread, { ...RULE, bright: 2 })).toHaveLength(6);
  });

  it('leaves what is not of the fir alone: a light dash that is not green, and a dark one with no green over or under it', () => {
    const grey = (l: number): Rgb => [l, l, l];
    const cream = (l: number): Rgb => { const k = l / (0.2126 + 0.7152 * 0.95 + 0.0722 * 0.85); return [k, 0.95 * k, 0.85 * k]; };
    const lay = (ground: Rgb, line: Rgb): string[] => {
      const p = picture(12, 9, 0.05);
      for (const row of p.at) row.fill(ground);
      for (let x = 3; x < 9; x += 1) p.at[4]![x] = line;
      return changed(p);
    };
    // A thread and a bead's rim over the fir: light, not green.
    expect(lay(fir(0.05), cream(0.5))).toEqual([]);
    expect(lay(fir(0.05), grey(0.5))).toEqual([]);
    // A needle over a grey ball: light and green.
    expect(lay(grey(0.05), fir(0.5))).toHaveLength(6);
    // A dark gap between needles is taken; a dark line across a grey ball is not, whatever its own colour.
    expect(lay(fir(0.5), grey(0.05))).toHaveLength(6);
    expect(lay(grey(0.5), grey(0.05))).toEqual([]);
    expect(lay(grey(0.5), fir(0.05))).toEqual([]);
    expect(lay(cream(0.5), grey(0.05))).toEqual([]);
  });

  it('asks the run it is told: four side by side where the rule says four', () => {
    const p = picture(12, 9, 0.05);
    for (let x = 3; x < 6; x += 1) p.at[4]![x] = fir(0.6);
    expect(changed(p, { ...RULE, run: 4 })).toEqual([]);
    p.at[4]![6] = fir(0.6);
    expect(changed(p, { ...RULE, run: 4 })).toHaveLength(4);
  });
});
