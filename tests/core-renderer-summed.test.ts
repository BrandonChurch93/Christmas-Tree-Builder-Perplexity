// The buffer a frame's samples are summed in (decision (147), point 3 (a)): the first frame of more than one sample
// makes it, not before. A frame of one sample is read by the glow and the finish from the scene's own picture. A
// change of the picture's size lets the buffer go, and only the next frame of more than one sample makes it again.
// It is not made and dropped as the picture moves and rests.
//
// The renderer is the real one (src/core/renderer.ts); the graphics layer under it is a stand-in that draws nothing
// and writes down which picture each pass is drawn into and which it reads.
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Renderer, type FrameSource } from '../src/core/renderer';

interface Pass {
  /** The picture drawn into: null is the canvas. */
  into: THREE.WebGLRenderTarget | null;
  /** True for the scene's own draw, false for a pass over the whole picture. */
  scene: boolean;
  /** What a pass over the whole picture reads: the picture it copies or halves, and the scene the finish reads. */
  map: THREE.Texture | null;
  finish: THREE.Texture | null;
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
      const quad = scene.children[0] as THREE.Mesh | undefined;
      const uniforms = (quad?.material as THREE.ShaderMaterial | undefined)?.uniforms;
      const whole = uniforms !== undefined && scene.userData.world !== true;
      passes.push({
        into: this.into,
        scene: !whole,
        map: whole ? ((uniforms.tMap?.value as THREE.Texture | undefined) ?? null) : null,
        finish: whole ? ((uniforms.tScene?.value as THREE.Texture | undefined) ?? null) : null,
      });
    }
  }
  return { ...three, WebGLRenderer: StandInGraphics };
});

const WIDE = 64;
const HIGH = 36;

function world(): FrameSource {
  const scene = new THREE.Scene();
  scene.userData.world = true;
  return { scene, camera: new THREE.PerspectiveCamera(40, WIDE / HIGH, 0.1, 50), setTime: () => undefined, lens: () => ({ aperture: 0, focus: 3 }) };
}

/** One frame: the passes it made, the picture the scene was drawn into, and what the glow first read and the finish read. */
function frame(renderer: Renderer, src: FrameSource, samples: number) {
  passes.length = 0;
  renderer.render(src, { time: 0, shutter: 0, samples, frameIndex: 0 });
  const made = [...passes];
  const own = made.find((p) => p.scene)!.into!;
  const whole = made.filter((p) => !p.scene);
  // The passes that sum: drawn into a picture of the frame's own size that is not the scene's own.
  const sums = whole.filter((p) => p.into !== null && p.into !== own && p.into.width === own.width && p.into.height === own.height);
  const afterSums = whole.filter((p) => !sums.includes(p));
  return { own, sums, glowReads: afterSums[0]!.map, finishReads: made[made.length - 1]!.finish, last: made[made.length - 1]! };
}

function gone(target: THREE.WebGLRenderTarget): () => boolean {
  let disposed = false;
  target.addEventListener('dispose', () => {
    disposed = true;
  });
  return () => disposed;
}

function fresh(): Renderer {
  const renderer = new Renderer({} as HTMLCanvasElement, { keepBuffer: false });
  renderer.setSize(WIDE, HIGH);
  return renderer;
}

describe("the buffer a frame's samples are summed in", () => {
  it('is not held by a renderer that has drawn only frames of one sample: the glow and the finish read the scene\'s own picture', () => {
    const renderer = fresh();
    const src = world();
    expect(renderer.holdsSummed).toBe(false);
    for (let i = 0; i < 3; i += 1) {
      const f = frame(renderer, src, 1);
      expect(f.sums).toEqual([]);
      expect(f.own.depthBuffer).toBe(true);
      expect(f.glowReads).toBe(f.own.texture);
      expect(f.finishReads).toBe(f.own.texture);
      expect(f.last.into).toBeNull();
      expect(renderer.holdsSummed).toBe(false);
    }
  });

  it('is made by the first frame of more than one sample, which the glow and the finish then read', () => {
    const renderer = fresh();
    const src = world();
    frame(renderer, src, 1);
    const f = frame(renderer, src, 4);
    expect(renderer.holdsSummed).toBe(true);
    // One pass a sample, all into the one buffer, of the frame's size and with no depth of its own.
    expect(f.sums.length).toBe(4);
    const buffer = f.sums[0]!.into!;
    expect(f.sums.every((p) => p.into === buffer && p.map === f.own.texture)).toBe(true);
    expect([buffer.width, buffer.height, buffer.depthBuffer]).toEqual([WIDE, HIGH, false]);
    expect(f.glowReads).toBe(buffer.texture);
    expect(f.finishReads).toBe(buffer.texture);
  });

  it('is not made and dropped as the picture moves and rests: it stays through frames of one sample and is used again', () => {
    const renderer = fresh();
    const src = world();
    const buffer = frame(renderer, src, 4).sums[0]!.into!;
    const isGone = gone(buffer);
    for (let i = 0; i < 3; i += 1) {
      const moving = frame(renderer, src, 1);
      expect(moving.sums).toEqual([]);
      expect(moving.finishReads).toBe(moving.own.texture);
      expect(renderer.holdsSummed).toBe(true);
      expect(isGone()).toBe(false);
      const resting = frame(renderer, src, 2);
      expect(resting.sums.length).toBe(2);
      expect(resting.sums[0]!.into).toBe(buffer);
    }
    // The same size asked again changes nothing.
    renderer.setSize(WIDE, HIGH);
    expect(renderer.holdsSummed).toBe(true);
    expect(isGone()).toBe(false);
  });

  it('is let go by a change of the picture\'s size, and only the next frame of more than one sample makes it again', () => {
    const renderer = fresh();
    const src = world();
    const first = frame(renderer, src, 4).sums[0]!.into!;
    const isGone = gone(first);
    renderer.setSize(WIDE + 16, HIGH + 9);
    expect(isGone()).toBe(true);
    expect(renderer.holdsSummed).toBe(false);
    const one = frame(renderer, src, 1);
    expect(one.sums).toEqual([]);
    expect([one.own.width, one.own.height]).toEqual([WIDE + 16, HIGH + 9]);
    expect(renderer.holdsSummed).toBe(false);
    const more = frame(renderer, src, 2);
    expect(renderer.holdsSummed).toBe(true);
    const second = more.sums[0]!.into!;
    expect(second).not.toBe(first);
    expect([second.width, second.height]).toEqual([WIDE + 16, HIGH + 9]);
  });
});
