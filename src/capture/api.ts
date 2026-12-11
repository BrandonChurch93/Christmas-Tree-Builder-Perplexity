// The frame interface: one object on window, __CTB (kit/05-ARCHITECTURE.md, The frame interface).
// Every helper command and the final render drive the app through it, in capture mode.
import * as THREE from 'three';
import type { Config, FormatName, TierName } from '../core/config';
import type { FrameStats, Renderer } from '../core/renderer';
import type { TestScene } from '../scenes/testScene';
import { TEST_SCENE_STANDINS } from '../scenes/testScene';

export interface StillSpec {
  /** Samples come from this tier unless `samples` is given. Default: final. */
  tier?: TierName;
  samples?: number;
  /** Scene time in seconds. Default 0. */
  time?: number;
  /** Seeds the grain. Default 0. */
  frameIndex?: number;
  /** A fixed camera. Omitted: the scene's own camera at that time. */
  camera?: { position: [number, number, number]; target: [number, number, number]; fov?: number; aperture?: number; focus?: number };
}

export interface DrawResult extends FrameStats {
  /** Time the draw took here, in milliseconds. A measurement only; it never reaches a pixel. */
  ms: number;
  /** A hash of the drawn pixels, for repeatability checks. */
  hash: string;
}

export interface CtbApi {
  ready: Promise<void>;
  info(): Record<string, unknown>;
  setFormat(format: FormatName | { width: number; height: number }): { width: number; height: number };
  setDiagnostic(view: 'final' | 'scene' | 'glow'): void;
  setDesign(design: unknown): void;
  setView(view: unknown): void;
  still(spec?: StillSpec): Promise<DrawResult>;
  frame(index: number, tier?: TierName): Promise<DrawResult>;
  film(): Record<string, unknown>;
  filmState(frame: number): Record<string, unknown>;
  /** The canvas as a PNG data address. */
  png(): string;
}

declare global {
  interface Window {
    __CTB: CtbApi;
  }
}

export interface ApiParts {
  config: Config;
  canvas: HTMLCanvasElement;
  renderer: Renderer;
  scene: TestScene;
  mode: string;
  level: string;
}

function pixelHash(gl: THREE.WebGLRenderer): string {
  const ctx = gl.getContext();
  const w = ctx.drawingBufferWidth;
  const h = ctx.drawingBufferHeight;
  const px = new Uint8Array(w * h * 4);
  gl.setRenderTarget(null);
  ctx.readPixels(0, 0, w, h, ctx.RGBA, ctx.UNSIGNED_BYTE, px);
  let a = 0x811c9dc5;
  let b = 0x01234567;
  for (let i = 0; i < px.length; i++) {
    a = Math.imul(a ^ px[i]!, 0x01000193);
    b = (Math.imul(b, 31) + px[i]! + (i & 0xff)) | 0;
  }
  return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
}

export function installApi(parts: ApiParts): CtbApi {
  const { config, canvas, renderer, scene, mode, level } = parts;
  const film = config.film;
  let formatName: string = 'preview';
  let design: unknown = null;
  let view: unknown = null;

  const draw = (time: number, shutter: number, samples: number, frameIndex: number): DrawResult => {
    const t0 = performance.now();
    const stats = renderer.render(scene, { time, shutter, samples, frameIndex });
    renderer.finish();
    const ms = performance.now() - t0;
    return { ...stats, ms, hash: pixelHash(renderer.gl) };
  };

  const api: CtbApi = {
    ready: Promise.resolve(),
    info() {
      const ctx = renderer.gl.getContext() as WebGL2RenderingContext;
      const dbg = ctx.getExtension('WEBGL_debug_renderer_info');
      return {
        name: config.name,
        mode,
        level,
        format: formatName,
        size: renderer.size,
        fps: film.fps,
        frames: film.frames,
        tiers: config.tiers,
        seed: config.seed,
        three: THREE.REVISION,
        graphics: dbg ? ctx.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown',
        maxTextureSize: ctx.getParameter(ctx.MAX_TEXTURE_SIZE),
        max3dTextureSize: ctx.getParameter(ctx.MAX_3D_TEXTURE_SIZE),
        maxSamples: ctx.getParameter(ctx.MAX_SAMPLES),
        halfFloatTargets: !!ctx.getExtension('EXT_color_buffer_half_float') || !!ctx.getExtension('EXT_color_buffer_float'),
        floatTargets: !!ctx.getExtension('EXT_color_buffer_float'),
        standins: TEST_SCENE_STANDINS,
        counts: scene.counts,
        look: renderer.look,
        design,
        view,
      };
    },
    setFormat(format) {
      const size = typeof format === 'string' ? config.formats[format] : format;
      if (!size) throw new Error(`unknown format: ${String(format)}`);
      formatName = typeof format === 'string' ? format : `${size.width}x${size.height}`;
      renderer.setSize(size.width, size.height);
      canvas.style.width = `${size.width}px`;
      canvas.style.height = `${size.height}px`;
      return { width: size.width, height: size.height };
    },
    setDiagnostic(v) {
      renderer.view = v === 'scene' ? 1 : v === 'glow' ? 2 : 0;
    },
    setDesign(d) {
      design = d; // The design to scene builder arrives with the blockout (Phase 2).
    },
    setView(v) {
      view = v;
    },
    async still(spec = {}) {
      const samples = spec.samples ?? config.tiers[spec.tier ?? 'final'].samples;
      const c = spec.camera;
      scene.fixedCamera = c ? { position: c.position, target: c.target, fov: c.fov ?? 32, aperture: c.aperture ?? 0, focus: c.focus } : null;
      const out = draw(spec.time ?? 0, 0, samples, spec.frameIndex ?? 0);
      scene.fixedCamera = null;
      return out;
    },
    async frame(index, tier = 'preview') {
      if (!Number.isInteger(index) || index < 0 || index >= film.frames) throw new Error(`frame ${index} is outside 0 to ${film.frames - 1}`);
      scene.fixedCamera = null;
      const shutter = film.shutterDegrees / 360 / film.fps;
      return draw(index / film.fps, shutter, config.tiers[tier].samples, index);
    },
    film() {
      return {
        fps: film.fps,
        frames: film.frames,
        seconds: film.seconds,
        shots: [{ code: 'TEST', name: 'Test move (stand-in)', startFrame: 0, endFrame: film.frames }],
        keyFrames: film.landmarks,
      };
    },
    filmState(frame) {
      scene.fixedCamera = null;
      scene.setTime(frame / film.fps);
      const cam = scene.camera;
      return {
        frame,
        time: frame / film.fps,
        shot: 'TEST',
        camera: { position: cam.position.toArray(), quaternion: cam.quaternion.toArray(), fov: cam.fov, lens: scene.lens() },
        cues: [],
        interface: null,
      };
    },
    png() {
      return canvas.toDataURL('image/png');
    },
  };
  window.__CTB = api;
  return api;
}
