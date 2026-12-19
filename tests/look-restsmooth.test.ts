// The smoothing at a lower level's rest (decision (1650), point 4; lookSettings.ts, the trial word restsmooth;
// src/core/smoothOne.ts, restSmoothed; src/core/renderer.ts, the finish pass). The far cards' edges stand as short
// dashes at rest on a tablet at Medium, because the finish smooths a frame of one sample alone. With the word a
// live frame at rest of 2 to 4 samples takes the move's finish smoothing as well. Held here: the word off and
// outside all; without it every frame is as today; with it High takes nothing, a kept frame takes nothing at any
// count of samples, and a rest of more than 4 samples takes nothing; and the finish's text is the move's own.
//
// The renderer is the real one; the graphics layer under it is a stand-in that draws nothing and writes down the
// finish pass's own numbers (as tests/core-renderer-mark.test.ts does for the halo).
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookOn, lookSettings, setLook, setLookDetail, setSmooth } from '../src/core/lookSettings';
import { Renderer, type FrameSource } from '../src/core/renderer';
import { restSmoothed } from '../src/core/smoothOne';

interface Finish {
  smooth: number;
  code: string;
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
      finishes.push({ smooth: material.uniforms.uSmooth!.value as number, code: material.fragmentShader });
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

describe('the smoothing at a lower level\'s rest stands behind the word restsmooth (decision (1650), point 4)', () => {
  it('is a trial word, off, not kept and not under all', () => {
    expect(LOOK_TRIALS).toContain('restsmooth');
    expect(LOOK_KEPT).not.toContain('restsmooth');
    expect(LOOK_WITH_ALL).not.toContain('restsmooth');
    expect(lookOn('restsmooth')).toBe(false);
    expect(lookAsked(['all'])).not.toContain('restsmooth');
    expect(lookAsked(['all', 'restsmooth'])).toContain('restsmooth');
  });

  it('by its rule: only with the word under High, only a live frame, only 2 to restMost samples', () => {
    expect(lookSettings.smooth.restMost).toBe(4);
    const on = { restOn: true, restMost: 4 };
    const off = { restOn: false, restMost: 4 };
    for (const n of COUNTS) {
      expect(restSmoothed(n, false, off)).toBe(false);
      expect(restSmoothed(n, true, off)).toBe(false);
      expect(restSmoothed(n, true, on)).toBe(false);
      expect(restSmoothed(n, false, on)).toBe(n >= 2 && n <= 4);
    }
  });

  it('is on only with the word and under High\'s ask', () => {
    for (const detail of [LOW, MEDIUM, HIGH]) {
      setLookDetail(detail);
      expect(lookSettings.smooth.restOn).toBe(false);
    }
    setLook('restsmooth', true);
    setLookDetail(LOW);
    expect(lookSettings.smooth.restOn).toBe(true);
    setLookDetail(MEDIUM);
    expect(lookSettings.smooth.restOn).toBe(true);
    setLookDetail(HIGH);
    expect(lookSettings.smooth.restOn).toBe(false);
  });

  it('without the word draws every frame as today at every level: one sample smoothed, more not, live or kept', () => {
    for (const all of [false, true]) {
      if (all) for (const word of LOOK_WITH_ALL) setLook(word, true);
      for (const detail of [LOW, MEDIUM, HIGH]) {
        setLookDetail(detail);
        expect(table()).toEqual({ live: TODAY, kept: TODAY });
      }
    }
  });

  it('with the word smooths a live frame at rest of 2, 3 and 4 samples at Low and Medium, and no frame of more', () => {
    setLook('restsmooth', true);
    for (const detail of [LOW, MEDIUM]) {
      setLookDetail(detail);
      expect(table().live).toEqual([1, 1, 1, 1, 0, 0, 0]);
    }
  });

  it('with the word leaves every kept frame as today, at every level and every count of samples', () => {
    setLook('restsmooth', true);
    for (const detail of [LOW, MEDIUM, HIGH]) {
      setLookDetail(detail);
      expect(table().kept).toEqual(TODAY);
    }
  });

  it('with the word leaves High as today, live and kept', () => {
    setLook('restsmooth', true);
    setLookDetail(HIGH);
    expect(table()).toEqual({ live: TODAY, kept: TODAY });
  });

  it('with the word smooths nothing where the smoothing is switched off', () => {
    setLook('restsmooth', true);
    setLookDetail(MEDIUM);
    setSmooth(false);
    expect(table()).toEqual({ live: COUNTS.map(() => 0), kept: COUNTS.map(() => 0) });
  });

  it('adds no text: a rest it smooths is finished by the text of the move, with the word dot and without', () => {
    setLookDetail(MEDIUM);
    for (const dot of [false, true]) {
      setLook('dot', dot);
      setLook('restsmooth', false);
      const move = frame(1, false);
      const restToday = frame(4, false);
      setLook('restsmooth', true);
      const rest = frame(4, false);
      expect(rest.smooth).toBe(1);
      expect(rest.code).toBe(move.code);
      expect(frame(1, false).code).toBe(move.code);
      expect(frame(8, false).code).toBe(restToday.code);
      expect(frame(4, true).code).toBe(restToday.code);
    }
  });

  it('reads the kept mark before the first sample, and the capture sets it before every film frame and still', () => {
    const renderer = readFileSync(new URL('../src/core/renderer.ts', import.meta.url), 'utf8');
    const render = renderer.slice(renderer.indexOf('  render(src: FrameSource, req: FrameRequest): FrameStats {'));
    const read = render.indexOf('const keptFrame = src.scene.userData.frameKept === true;');
    const first = render.indexOf('gl.render(src.scene, cam);');
    expect(read).toBeGreaterThan(0);
    expect(first).toBeGreaterThan(read);
    expect(renderer.match(/restSmoothed\(/g)).toHaveLength(1);
    expect(render).toContain('if (smooth.one && restSmoothed(n, keptFrame, smooth)) u.uSmooth!.value = 1;');
    const capture = readFileSync(new URL('../src/capture/api.ts', import.meta.url), 'utf8');
    const draw = capture.slice(capture.indexOf('const draw = (time: number, shutter: number, samples: number, frameIndex: number): DrawResult => {'));
    const told = draw.indexOf('scene.scene.userData.frameKept = true;');
    const rendered = draw.indexOf('renderer.render(scene, { time, shutter, samples, frameIndex })');
    expect(told).toBeGreaterThan(0);
    expect(rendered).toBeGreaterThan(told);
    expect(capture.match(/renderer\.render\(scene, \{ time, shutter, samples, frameIndex \}\)/g)).toHaveLength(1);
  });
});
