// The one render path (kit/05-ARCHITECTURE.md). Every mode draws through here; modes differ only in
// who asks for a frame and how many samples it averages.
//
// One frame = N samples. Each sample moves the world to its own moment inside the open shutter, shifts the
// picture by a fraction of a pixel, and looks through its own point on the lens. Samples are averaged in
// linear light in a half-float buffer. The glow, tone curve, grade and grain run once, after the average.
import * as THREE from 'three';
import { lookOn, lookSettings, type HaloNumbers } from './lookSettings';
import { noiseSeedGlsl } from './noiseSeeds';
import { lensSample, pixelJitter, shutterSample } from './sampler';
import { sampleShare } from './samplePattern';
import { KEEN_GLSL, SMOOTH_DASH_GLSL, SMOOTH_ONE_DOT_GLSL, SMOOTH_ONE_GLSL, canvasRatio, dotHoldOf, keenRuleAt, otherFinishText, restDashed, restSmoothed } from './smoothOne';
import { viewOffset, type LensShift } from './shift';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = ['renderer', 'post'] as const;

/** Look settings (quality side). Phase 3 tunes these against the approved pictures and locks them. */
export interface Look {
  /** Exposure in stops, applied before the tone curve. */
  exposure: number;
  /** Share of the picture replaced by its own soft glow, 0 to 1. */
  glow: number;
  /** Extra glow added on top for the brightest things (bulbs, fire), 0 and up. */
  glowAdd: number;
  /** Contrast around mid grey, 1 is neutral. */
  contrast: number;
  /** Colour saturation, 1 is neutral. */
  saturation: number;
  /** Warm (above 0) or cool (below 0) balance. */
  warmth: number;
  /** Darkening toward the corners, 0 is none. */
  vignette: number;
  /** Film grain strength, 0 is none. */
  grain: number;
}

export const defaultLook: Look = {
  exposure: 0,
  glow: 0.06,
  glowAdd: 0.35,
  contrast: 1.06,
  saturation: 1.04,
  warmth: 0.04,
  vignette: 0.22,
  grain: 0.012,
};

/** What the renderer needs from a scene. */
export interface FrameSource {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** Put the whole world, camera included, at this time in seconds. Must be a pure function of time. */
  setTime(seconds: number): void;
  /**
   * Through the samples of one frame whose shutter is open, the one time the strand's own motions (twinkle, chase,
   * fade) stand at: the frame's middle; null lets them follow `setTime` again. The lead's decision (845) of Dec 16,
   * point 4: a strand that moved within the shutter had its far light made again sample after sample, and a bulb's
   * level moves by a hair in one shutter. The camera's move, the lens and all else follow every sample as before.
   * The live page draws with the shutter shut and is not told. A scene that leaves it out moves all with the time.
   */
  holdLights?(seconds: number | null): void;
  /**
   * Lens opening radius in metres (0 is a pinhole), the distance in sharp focus in metres, and, where the scene moves
   * the lens's picture in the frame, the shift (src/core/shift.ts). Left out, the picture is not moved.
   */
  lens(): { aperture: number; focus: number; shift?: LensShift };
  /**
   * A scene may ask for a straight finish: no glow, no added glow, no halo, no vignette and no grain. The exposure,
   * the warmth, the tone curve, the grade and the dither stay. Left out, the finish is the look's own.
   */
  straight?: boolean;
}

export interface FrameRequest {
  /** Time at which the shutter opens, in seconds. */
  time: number;
  /** How long the shutter stays open, in seconds. 0 for a still. */
  shutter: number;
  /** Samples to average. */
  samples: number;
  /** Seeds the grain, so a frame has the same grain whenever it is drawn. */
  frameIndex: number;
}

export interface FrameStats {
  width: number;
  height: number;
  samples: number;
  /** Draw calls of the first sample: its scene pass and the frame's one shadow pass. What a live frame costs. */
  drawCalls: number;
  /** Triangles drawn by the first sample, after culling: its scene pass and the shadow pass. */
  trianglesDrawn: number;
}

const FULLSCREEN_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const COPY_FRAG = /* glsl */ `
uniform sampler2D tMap;
varying vec2 vUv;
void main() { gl_FragColor = texture2D(tMap, vUv); }`;

// First step of the glow: 13 taps, with each group of four weighted down by its own brightness so one
// very bright pixel (a bulb seen at one sample) cannot flicker the whole glow.
const GLOW_DOWN_FRAG = /* glsl */ `
uniform sampler2D tMap;
uniform vec2 uTexel;
uniform float uFirst;
uniform vec2 uBright; // the halo's first step: what a place must be brighter than, and the most it may give; off at 0
varying vec2 vUv;
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
// For the halo only the truly bright feeds the glow: what a place has over the mark, and no more than the cap.
vec3 tap(vec2 by) {
  vec3 c = texture2D(tMap, vUv + uTexel * by).rgb;
  if (uBright.y > 0.0) {
    float l = luma(c);
    float over = max(l - uBright.x, 0.0);
    c *= uBright.y * over / ((uBright.y + over) * max(l, 1e-5));
  }
  return c;
}
vec3 group(vec3 a, vec3 b, vec3 c, vec3 d) {
  if (uFirst < 0.5 || uBright.y > 0.0) return (a + b + c + d) * 0.25;
  float wa = 1.0 / (1.0 + luma(a));
  float wb = 1.0 / (1.0 + luma(b));
  float wc = 1.0 / (1.0 + luma(c));
  float wd = 1.0 / (1.0 + luma(d));
  return (a * wa + b * wb + c * wc + d * wd) / (wa + wb + wc + wd);
}
void main() {
  vec3 a = tap(vec2(-2.0,  2.0));
  vec3 b = tap(vec2( 0.0,  2.0));
  vec3 c = tap(vec2( 2.0,  2.0));
  vec3 d = tap(vec2(-2.0,  0.0));
  vec3 e = tap(vec2( 0.0,  0.0));
  vec3 f = tap(vec2( 2.0,  0.0));
  vec3 g = tap(vec2(-2.0, -2.0));
  vec3 h = tap(vec2( 0.0, -2.0));
  vec3 i = tap(vec2( 2.0, -2.0));
  vec3 j = tap(vec2(-1.0,  1.0));
  vec3 k = tap(vec2( 1.0,  1.0));
  vec3 l = tap(vec2(-1.0, -1.0));
  vec3 m = tap(vec2( 1.0, -1.0));
  vec3 col = group(j, k, l, m) * 0.5
    + group(a, b, d, e) * 0.125 + group(b, c, e, f) * 0.125
    + group(d, e, g, h) * 0.125 + group(e, f, h, i) * 0.125;
  gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
}`;

// The halo's steps down with the bulbs' mark (lookSettings.haloKept): the same 13 taps, plainly averaged as the
// halo's are, and in alpha the bulbs' share of the light. The picture's own alpha marks a bulb by what stands under
// 1 (uMark.x, the first step); from there on alpha is the bulbs' light itself. At the halo's first level (uBright)
// a place gives what it has over the mark, as without the word, and of that the other things' share is what they
// would give without the bulb: needles beside a bulb are not lifted into the halo by it.
const GLOW_DOWN_MARK_FRAG = /* glsl */ `
uniform sampler2D tMap;
uniform vec2 uTexel;
uniform vec2 uBright;
uniform vec2 uMark; // over 0.5 where the map is the picture itself; and how steeply its alpha under 1 counts as a bulb
varying vec2 vUv;
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float given(float l) {
  float over = max(l - uBright.x, 0.0);
  return uBright.y * over / (uBright.y + over);
}
vec4 tap(vec2 by) {
  vec4 c = texture2D(tMap, vUv + uTexel * by);
  float l = luma(c.rgb);
  float bulbs = uMark.x > 0.5 ? l * clamp((1.0 - c.a) * uMark.y, 0.0, 1.0) : min(c.a, l);
  if (uBright.y > 0.0) {
    float whole = given(l);
    c.rgb *= whole / max(l, 1e-5);
    bulbs = whole - min(whole, given(l - bulbs));
  }
  return vec4(c.rgb, bulbs);
}
void main() {
  vec4 col = (tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0)) + tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0)) + tap(vec2(0.0, 0.0))) * 0.125
    + (tap(vec2(0.0, 2.0)) + tap(vec2(-2.0, 0.0)) + tap(vec2(2.0, 0.0)) + tap(vec2(0.0, -2.0))) * 0.0625
    + (tap(vec2(-2.0, 2.0)) + tap(vec2(2.0, 2.0)) + tap(vec2(-2.0, -2.0)) + tap(vec2(2.0, -2.0))) * 0.03125;
  gl_FragColor = max(col, vec4(0.0));
}`;

// Going back up: a 3 by 3 tent of the smaller level, added to the level beside it.
const GLOW_UP_FRAG = /* glsl */ `
uniform sampler2D tMap;
uniform sampler2D tAdd;
uniform vec2 uTexel;
uniform float uSpread;
uniform vec4 uHalo; // the halo: the gain and the most of the level beside, then of the smaller level; off below 0
varying vec2 vUv;
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
// A level's share of the halo: its light times its gain, and never more than its most.
vec3 held(vec3 c, vec2 rule) {
  c *= rule.x;
  return rule.y > 0.0 ? c * (rule.y / (rule.y + luma(c))) : c;
}
void main() {
  vec2 t = uTexel;
  vec3 s = texture2D(tMap, vUv + t * vec2(-1.0,  1.0)).rgb
    + texture2D(tMap, vUv + t * vec2( 0.0,  1.0)).rgb * 2.0
    + texture2D(tMap, vUv + t * vec2( 1.0,  1.0)).rgb
    + texture2D(tMap, vUv + t * vec2(-1.0,  0.0)).rgb * 2.0
    + texture2D(tMap, vUv).rgb * 4.0
    + texture2D(tMap, vUv + t * vec2( 1.0,  0.0)).rgb * 2.0
    + texture2D(tMap, vUv + t * vec2(-1.0, -1.0)).rgb
    + texture2D(tMap, vUv + t * vec2( 0.0, -1.0)).rgb * 2.0
    + texture2D(tMap, vUv + t * vec2( 1.0, -1.0)).rgb;
  vec3 add = texture2D(tAdd, vUv).rgb;
  if (uHalo.x >= 0.0) {
    gl_FragColor = vec4(held(add, uHalo.xy) + held(s / 16.0, uHalo.zw), 1.0);
    return;
  }
  gl_FragColor = vec4(mix(add, s / 16.0, uSpread), 1.0);
}`;

// Going back up with the bulbs' mark: a level's light is split by its alpha (the bulbs' light in it); the bulbs'
// share is held by the rule of the word `spark` (uHalo), all else by the halo's own (uKept).
const GLOW_UP_MARK_FRAG = /* glsl */ `
uniform sampler2D tMap;
uniform sampler2D tAdd;
uniform vec2 uTexel;
uniform vec4 uHalo; // the bulbs': the gain and the most of the level beside, then of the smaller level
uniform vec4 uKept; // every other bright thing's, the same four
varying vec2 vUv;
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 held(vec3 c, vec2 rule) {
  c *= rule.x;
  return rule.y > 0.0 ? c * (rule.y / (rule.y + luma(c))) : c;
}
vec3 split(vec4 c, vec2 bulbs, vec2 others) {
  float share = clamp(c.a / max(luma(c.rgb), 1e-6), 0.0, 1.0);
  return held(c.rgb * share, bulbs) + held(c.rgb * (1.0 - share), others);
}
void main() {
  vec2 t = uTexel;
  vec4 s = texture2D(tMap, vUv + t * vec2(-1.0,  1.0))
    + texture2D(tMap, vUv + t * vec2( 0.0,  1.0)) * 2.0
    + texture2D(tMap, vUv + t * vec2( 1.0,  1.0))
    + texture2D(tMap, vUv + t * vec2(-1.0,  0.0)) * 2.0
    + texture2D(tMap, vUv) * 4.0
    + texture2D(tMap, vUv + t * vec2( 1.0,  0.0)) * 2.0
    + texture2D(tMap, vUv + t * vec2(-1.0, -1.0))
    + texture2D(tMap, vUv + t * vec2( 0.0, -1.0)) * 2.0
    + texture2D(tMap, vUv + t * vec2( 1.0, -1.0));
  gl_FragColor = vec4(split(texture2D(tAdd, vUv), uHalo.xy, uKept.xy) + split(s / 16.0, uHalo.zw, uKept.zw), 1.0);
}`;

// The finish: glow, exposure, balance, tone curve, grade, vignette, grain, display encoding, dither.
const FINISH_FRAG = /* glsl */ `
uniform sampler2D tScene;
uniform sampler2D tGlow;
uniform vec2 uSize;
uniform float uExposure;
uniform float uGlow;
uniform float uGlowAdd;
uniform float uHalo; // above 0 the glow is the halo of the bright things alone, and is added as it stands
uniform float uContrast;
uniform float uSaturation;
uniform float uWarmth;
uniform float uVignette;
uniform float uGrain;
uniform float uFrame;
uniform int uView;
uniform float uSmooth; // 1 for a frame of one sample: its edges are smoothed here, as the picture is read (row 90, way A)
uniform vec3 uSmoothRule;
uniform vec3 uKeen; // the look word keen: its strength (above 0 the scene's light is sharpened before the halo is added), its bright mark, and how dense the canvas is (0 at one pixel to a CSS pixel, 1 at two)
varying vec2 vUv;

float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
${SMOOTH_ONE_GLSL}
${KEEN_GLSL}

// Whole-number hash, the same on every graphics card.
uint pcg(uint v) {
  uint s = v * 747796405u + 2891336453u;
  uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (w >> 22u) ^ w;
}
float rnd(uvec2 p, uint k) {
  return float(pcg(p.x + pcg(p.y + pcg(k)))) / 4294967296.0;
}

// A filmic curve: a gentle toe, a long shoulder. Values are scene-linear in, display-linear out.
vec3 curve(vec3 x) {
  const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}
vec3 toneMap(vec3 col) {
  // Part of the curve is applied to brightness alone, so strong colours keep their hue as they get bright.
  vec3 perChannel = curve(col);
  float l = luma(col);
  vec3 byLuma = col * (curve(vec3(l)).r / max(l, 1e-5));
  byLuma = mix(byLuma, vec3(curve(vec3(l)).r), smoothstep(0.8, 6.0, l));
  return mix(perChannel, clamp(byLuma, 0.0, 1.0), 0.35);
}
vec3 toDisplay(vec3 c) {
  vec3 lo = c * 12.92;
  vec3 hi = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
  return mix(lo, hi, step(vec3(0.0031308), c));
}

void main() {
  vec3 scene = texture2D(tScene, vUv).rgb;
  vec3 glow = texture2D(tGlow, vUv).rgb;
  if (uView == 1) { gl_FragColor = vec4(toDisplay(clamp(scene, 0.0, 1.0)), 1.0); return; }
  if (uView == 2) { gl_FragColor = vec4(toDisplay(curve(glow)), 1.0); return; }
  vec3 read = scene;
  if (uSmooth > 0.5) scene = smoothOne(scene);
  // The look word keen: a pixel the smoothing has changed is left to the smoothing.
  if (uKeen.x > 0.0 && (scene == read || keenAll(uKeen))) scene = keen(scene, uKeen);

  vec3 col = mix(scene, glow, uGlow) + glow * uGlowAdd * smoothstep(0.6, 4.0, luma(glow));
  // The halo: no share of the picture is given up for a veil, and what is added falls to nothing off a point.
  if (uHalo > 0.0) col = scene + glow;
  col *= exp2(uExposure);
  col *= vec3(1.0 + uWarmth, 1.0, 1.0 - uWarmth);

  vec2 q = vUv - 0.5;
  q.x *= uSize.x / uSize.y;
  float fall = 1.0 - uVignette * smoothstep(0.25, 1.05, length(q));
  col *= fall;

  col = toneMap(col);

  float l = luma(col);
  col = mix(vec3(l), col, uSaturation);
  col = pow(max(col, vec3(0.0)), vec3(uContrast)) * pow(0.18, 1.0 - uContrast);
  col = clamp(col, 0.0, 1.0);

  col = toDisplay(col);

  uvec2 p = uvec2(gl_FragCoord.xy);
  uint f = uint(uFrame);
  // A frame's grain and dither draw from four fields of noise that are its own (src/core/noiseSeeds.ts).
  float g = rnd(p, ${noiseSeedGlsl(1)}) + rnd(p, ${noiseSeedGlsl(2)}) - 1.0;
  float mid = 1.0 - abs(2.0 * luma(col) - 1.0);
  col += g * uGrain * (0.35 + 0.65 * mid);
  float dth = rnd(p, ${noiseSeedGlsl(3)}) + rnd(p, ${noiseSeedGlsl(4)}) - 1.0;
  col += dth / 255.0;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

const GLOW_LEVELS = 6;

// The look word `dot` (row 139): the finish with the smoothing's hold in it. A text of its own, so that the finish
// without the word is the same to the letter; drawn only for a frame of one sample with the word on.
const FINISH_DOT_FRAG = FINISH_FRAG.replace(SMOOTH_ONE_GLSL, SMOOTH_ONE_DOT_GLSL);
// The finish with the trial word `restdash` (lookSettings.ts): the dash rule in the place of the move's smoothing.
const FINISH_DASH_FRAG = FINISH_FRAG.replace(SMOOTH_ONE_GLSL, SMOOTH_DASH_GLSL);

/**
 * How many of the glow's levels a halo takes, of `levels`: up to the last whose gain is over 0 in any of the rules
 * given, and one at least. A level of gain 0 gives no light, and with none in use below it nothing is handed up
 * through it, so it is not drawn: the picture is the same to the last bit (tests/core-renderer-mark.test.ts).
 */
export function haloLevelsUsed(levels: number, ...rules: readonly { readonly gain: readonly number[] }[]): number {
  let used = 1;
  for (const rule of rules) for (let i = used; i < levels; i++) if ((rule.gain[i] ?? 0) > 0) used = i + 1;
  return used;
}

export class Renderer {
  readonly gl: THREE.WebGLRenderer;
  look: Look = { ...defaultLook };
  /** 0 the finished picture, 1 the scene before post, 2 the glow alone. */
  view = 0;

  private width = 0;
  private height = 0;
  private sceneRT: THREE.WebGLRenderTarget | null = null;
  private sceneMsaa = -1;
  /**
   * The buffer a frame's samples are summed in. The first frame of more than one sample makes it, not before: a
   * frame of one sample has nothing to sum, and the glow and the finish read the scene's own picture. A change of
   * the picture's size lets it go, and only the next frame of more than one sample makes it again; it is not made
   * and dropped as the picture moves and rests (decision (147), point 3 (a)).
   */
  private accumRT: THREE.WebGLRenderTarget | null = null;
  private down: THREE.WebGLRenderTarget[] = [];
  private up: THREE.WebGLRenderTarget[] = [];
  /** For the halo: the picture halved until it is near the halo's rows, and then at those rows. */
  private haloSteps: THREE.WebGLRenderTarget[] = [];

  private readonly quadScene = new THREE.Scene();
  private readonly quadCam = new THREE.Camera();
  private readonly quad: THREE.Mesh;
  private readonly accumMat: THREE.ShaderMaterial;
  private readonly copyMat: THREE.ShaderMaterial;
  private readonly downMat: THREE.ShaderMaterial;
  private readonly upMat: THREE.ShaderMaterial;
  private readonly downMarkMat: THREE.ShaderMaterial;
  private readonly upMarkMat: THREE.ShaderMaterial;
  private readonly finishMat: THREE.ShaderMaterial;
  private readonly finishDotMat: THREE.ShaderMaterial;
  private readonly finishDashMat: THREE.ShaderMaterial;
  /** Whether the finish's other text has been compiled (the look word `dot`; otherFinishText). */
  private finishBoth = false;

  private readonly cam = new THREE.PerspectiveCamera();
  private readonly pos = new THREE.Vector3();
  private readonly quat = new THREE.Quaternion();
  private readonly scl = new THREE.Vector3();
  private readonly right = new THREE.Vector3();
  private readonly upv = new THREE.Vector3();

  /** The graphics layer's own name for itself. */
  readonly graphics: string;
  /** True when frames are drawn by the processor, with no graphics card. */
  readonly software: boolean;
  /**
   * Smooth a one-sample frame with 4x multisampling: a buffer of four samples and its depth beside the scene's own.
   * False at every level, on a card as in software (row 90): a one-sample frame is smoothed in the finish pass
   * instead (src/core/smoothOne.ts, lookSettings.smooth), with no buffer of its own. More samples smooth themselves.
   */
  smoothOne: boolean;

  constructor(canvas: HTMLCanvasElement, opts: { keepBuffer: boolean }) {
    this.gl = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: opts.keepBuffer,
    });
    const gl = this.gl;
    const ctx = gl.getContext();
    const dbg = ctx.getExtension('WEBGL_debug_renderer_info');
    this.graphics = dbg ? String(ctx.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : 'unknown';
    this.software = /swiftshader|llvmpipe|softpipe|software/i.test(this.graphics);
    // Row 90: no four-sample buffer at any level. At 2400 by 1350 it and its depth held 148 MB of a frame's memory.
    this.smoothOne = false;
    gl.setPixelRatio(1);
    gl.toneMapping = THREE.NoToneMapping;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFShadowMap;
    gl.shadowMap.autoUpdate = false;
    gl.info.autoReset = false;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    const pass = (frag: string, uniforms: Record<string, THREE.IUniform>) =>
      new THREE.ShaderMaterial({ vertexShader: FULLSCREEN_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });

    this.copyMat = pass(COPY_FRAG, { tMap: { value: null } });
    this.accumMat = pass(COPY_FRAG, { tMap: { value: null } });
    this.accumMat.blending = THREE.CustomBlending;
    this.accumMat.blendEquation = THREE.AddEquation;
    this.accumMat.blendSrc = THREE.ConstantAlphaFactor;
    this.accumMat.blendDst = THREE.OneMinusConstantAlphaFactor;
    this.accumMat.blendSrcAlpha = THREE.ConstantAlphaFactor;
    this.accumMat.blendDstAlpha = THREE.OneMinusConstantAlphaFactor;
    this.downMat = pass(GLOW_DOWN_FRAG, { tMap: { value: null }, uTexel: { value: new THREE.Vector2() }, uFirst: { value: 0 }, uBright: { value: new THREE.Vector2() } });
    this.upMat = pass(GLOW_UP_FRAG, { tMap: { value: null }, tAdd: { value: null }, uTexel: { value: new THREE.Vector2() }, uSpread: { value: 0.6 }, uHalo: { value: new THREE.Vector4(-1, 0, 0, 0) } });
    // The halo's steps with the bulbs' mark (the word `spark`): drawn only with the word, made here and compiled at their first use.
    this.downMarkMat = pass(GLOW_DOWN_MARK_FRAG, { tMap: { value: null }, uTexel: { value: new THREE.Vector2() }, uBright: { value: new THREE.Vector2() }, uMark: { value: new THREE.Vector2() } });
    this.upMarkMat = pass(GLOW_UP_MARK_FRAG, { tMap: { value: null }, tAdd: { value: null }, uTexel: { value: new THREE.Vector2() }, uHalo: { value: new THREE.Vector4() }, uKept: { value: new THREE.Vector4() } });
    this.finishMat = pass(FINISH_FRAG, {
      tScene: { value: null }, tGlow: { value: null }, uSize: { value: new THREE.Vector2(1, 1) },
      uExposure: { value: 0 }, uGlow: { value: 0 }, uGlowAdd: { value: 0 }, uHalo: { value: 0 }, uContrast: { value: 1 },
      uSaturation: { value: 1 }, uWarmth: { value: 0 }, uVignette: { value: 0 }, uGrain: { value: 0 },
      uFrame: { value: 0 }, uView: { value: 0 }, uSmooth: { value: 0 }, uSmoothRule: { value: new THREE.Vector3() }, uKeen: { value: new THREE.Vector3(0, 1, 0) },
    });
    // The finish with the look word `dot`: the same uniforms, each the very one of the finish, and the hold. Compiled with the word on only.
    this.finishDotMat = pass(FINISH_DOT_FRAG, { ...this.finishMat.uniforms, uSmoothHold: { value: new THREE.Vector3(1, 1, 1) } });
    // The finish with the trial word `restdash`: the same uniforms, each the very one of the finish, and the dash rule. Compiled with the word on only, at the first resting frame that takes it.
    this.finishDashMat = pass(FINISH_DASH_FRAG, { ...this.finishMat.uniforms, uDashRule: { value: new THREE.Vector4(1, 0, 4, 0) }, uDashGreen: { value: 1 } });

    this.quad = new THREE.Mesh(geo, this.copyMat);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
  }

  get size(): { width: number; height: number } {
    return { width: this.width, height: this.height };
  }

  /** Whether the buffer a frame's samples are summed in is held: false until a frame of more than one sample is drawn at this size. */
  get holdsSummed(): boolean {
    return this.accumRT !== null;
  }

  /** A picture with no depth of its own, for the passes over the whole picture. */
  private plain(w: number, h: number): THREE.WebGLRenderTarget {
    return new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false,
    });
  }

  /** Sets the picture size in real pixels. */
  setSize(width: number, height: number): void {
    if (width === this.width && height === this.height) return;
    this.width = width;
    this.height = height;
    this.gl.setSize(width, height, false);
    this.sceneRT?.dispose();
    this.sceneRT = null;
    this.sceneMsaa = -1;
    // The buffer the samples are summed in is let go here and not made: the next frame of more than one sample makes it.
    this.accumRT?.dispose();
    this.accumRT = null;
    for (const t of [...this.down, ...this.up, ...this.haloSteps]) t.dispose();
    const make = (w: number, h: number) => this.plain(w, h);
    this.down = [];
    this.up = [];
    this.haloSteps = [];
    let w = width;
    let h = height;
    if (lookSettings.lights.real) {
      // The halo is found at its own rows, whatever the picture's size: a large picture is halved until one last
      // step of less than three times brings it there, and the glow's levels start from twice those rows.
      const rows = lookSettings.halo.rows;
      while (h > rows * 2.83) {
        w = Math.max(2, Math.round(w / 2));
        h = Math.max(2, Math.round(h / 2));
        this.haloSteps.push(make(w, h));
      }
      const columns = Math.max(2, Math.round((rows * width) / height));
      this.haloSteps.push(make(columns, rows));
      w = columns * 2;
      h = rows * 2;
    }
    for (let i = 0; i < GLOW_LEVELS; i++) {
      w = Math.max(2, Math.round(w / 2));
      h = Math.max(2, Math.round(h / 2));
      this.down.push(make(w, h));
      this.up.push(make(w, h));
    }
  }

  private sceneTarget(msaa: number): THREE.WebGLRenderTarget {
    if (this.sceneRT && this.sceneMsaa === msaa) return this.sceneRT;
    this.sceneRT?.dispose();
    this.sceneRT = new THREE.WebGLRenderTarget(this.width, this.height, {
      type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: true, samples: msaa,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false,
    });
    this.sceneMsaa = msaa;
    return this.sceneRT;
  }

  private blit(mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null): void {
    this.quad.material = mat;
    this.gl.setRenderTarget(target);
    this.gl.render(this.quadScene, this.quadCam);
  }

  /**
   * The halo with the bulbs' mark (the word `spark`; lookSettings.haloKept): the same steps as the halo's own, down
   * and back up, with the picture's alpha read as the mark and the light split by it. Gives the level the finish reads.
   */
  private markedGlow(picture: THREE.WebGLRenderTarget, halo: HaloNumbers, kept: HaloNumbers): THREE.WebGLRenderTarget {
    const d = this.downMarkMat.uniforms;
    const texel = d.uTexel!.value as THREE.Vector2;
    let from = picture;
    // Only the levels in use are drawn (haloLevelsUsed): the bulbs' and every other bright thing's together.
    const used = haloLevelsUsed(GLOW_LEVELS, halo, kept);
    const whole = used === GLOW_LEVELS;
    const steps = [...this.haloSteps, ...this.down.slice(0, used)];
    for (let i = 0; i < steps.length; i++) {
      const to = steps[i]!;
      // The last step to the halo's rows and the halo's first level stand as on a picture of twice their rows.
      const wide = i === this.haloSteps.length - 1 || i === this.haloSteps.length;
      d.tMap!.value = from.texture;
      if (wide) texel.set(0.5 / to.width, 0.5 / to.height);
      else texel.set(1 / from.width, 1 / from.height);
      (d.uBright!.value as THREE.Vector2).set(halo.from, i === this.haloSteps.length ? halo.cap : 0);
      (d.uMark!.value as THREE.Vector2).set(i === 0 ? 1 : 0, lookSettings.lights.sparkTrial.mark);
      this.blit(this.downMarkMat, to);
      from = to;
    }
    const u = this.upMarkMat.uniforms;
    // With every level in use the smallest comes in beside the one above it. With fewer, the last level in use is
    // ruled alone: what would be handed up to it is nothing, so it is read times 0.
    const top = whole ? GLOW_LEVELS - 2 : used - 1;
    for (let i = top; i >= 0; i--) {
      const to = this.up[i]!;
      u.tMap!.value = from.texture;
      u.tAdd!.value = this.down[i]!.texture;
      (u.uTexel!.value as THREE.Vector2).set(1 / from.width, 1 / from.height);
      // The smallest level comes in by its own rules once; after that what is handed up is already ruled.
      const below = (r: HaloNumbers): readonly [number, number] => (i !== top ? [1, 0] : whole ? [r.gain[i + 1]!, r.most[i + 1]!] : [0, 0]);
      (u.uHalo!.value as THREE.Vector4).set(halo.gain[i]!, halo.most[i]!, ...below(halo));
      (u.uKept!.value as THREE.Vector4).set(kept.gain[i]!, kept.most[i]!, ...below(kept));
      this.blit(this.upMarkMat, to);
      from = to;
    }
    return from;
  }

  /** Draws one frame to the canvas. */
  render(src: FrameSource, req: FrameRequest): FrameStats {
    const gl = this.gl;
    const { width, height } = this;
    const n = Math.max(1, Math.floor(req.samples));
    // The trial word restsmooth (lookSettings.ts): whether this frame is a kept one, read here, before the first
    // sample: the fir takes the scene's mark off as it is drawn.
    const keptFrame = src.scene.userData.frameKept === true;
    // A single sample has nothing to average over: the finish pass smooths it (below). smoothOne is false (row 90).
    const sceneRT = this.sceneTarget(n === 1 && this.smoothOne ? 4 : 0);
    // More than one sample is summed in a buffer of its own, made by the first such frame at this size. One sample
    // has nothing to sum: the glow and the finish read the scene's own picture, and no buffer is made for it.
    const summed = n > 1 ? (this.accumRT ??= this.plain(width, height)) : null;
    const picture = summed ?? sceneRT;
    const stats: FrameStats = { width, height, samples: n, drawCalls: 0, trianglesDrawn: 0 };
    const cam = this.cam;

    const held = req.shutter > 0 && n > 1;
    if (held) src.holdLights?.(req.time + req.shutter / 2);
    for (let i = 0; i < n; i++) {
      sampleShare.value = i / n;
      src.setTime(req.time + req.shutter * shutterSample(i, n));
      const sc = src.camera;
      sc.updateMatrixWorld(true);
      sc.matrixWorld.decompose(this.pos, this.quat, this.scl);
      cam.fov = sc.fov;
      cam.near = sc.near;
      cam.far = sc.far;
      cam.aspect = width / height;
      cam.zoom = sc.zoom;

      const { aperture, focus, shift } = src.lens();
      // This sample's window in the lens's picture: moved by part of a pixel, and by the lens shift when the scene asks for one.
      const [ox, oy] = viewOffset(width, height, pixelJitter(i, n), shift);
      cam.setViewOffset(width, height, ox, oy, width, height);

      const [lx, ly] = lensSample(i, n);
      const dx = lx * aperture;
      const dy = ly * aperture;
      if (dx !== 0 || dy !== 0) {
        // Move the eye across the lens and shear the view so the plane in focus stays where it was.
        this.right.set(1, 0, 0).applyQuaternion(this.quat);
        this.upv.set(0, 1, 0).applyQuaternion(this.quat);
        this.pos.addScaledVector(this.right, dx).addScaledVector(this.upv, dy);
        const e = cam.projectionMatrix.elements;
        e[8] = (e[8] as number) - (dx * (e[0] as number)) / focus;
        e[9] = (e[9] as number) - (dy * (e[5] as number)) / focus;
        cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      }
      cam.position.copy(this.pos);
      cam.quaternion.copy(this.quat);
      cam.updateMatrixWorld(true);

      // Shadows are drawn once per frame, at the first sample.
      gl.shadowMap.needsUpdate = i === 0;
      gl.info.reset();
      gl.setRenderTarget(sceneRT);
      gl.autoClear = true;
      // The mark of the frame's own draw of the scene, on this camera and no other: a part that makes a second draw
      // of its own (a floor that mirrors) makes it only for a camera that carries the mark.
      cam.userData.frameOwn = true;
      gl.render(src.scene, cam);
      if (i === 0) {
        // The first sample carries the shadow pass too, so this is what one live frame costs.
        stats.drawCalls = gl.info.render.calls;
        stats.trianglesDrawn = gl.info.render.triangles;
      }

      if (summed) {
        gl.autoClear = false;
        this.accumMat.uniforms.tMap!.value = sceneRT.texture;
        this.accumMat.blendAlpha = 1 / (i + 1);
        this.blit(this.accumMat, summed);
      }
    }
    if (held) src.holdLights?.(null);

    // The glow: down six halvings, then back up. With the real strand on it is the halo of the bright things alone
    // (lookSettings.halo): the first halving keeps only what is truly bright, and each level on the way back up
    // adds its own share and no more. Of the halo's levels only those in use are drawn (haloLevelsUsed).
    const halo = lookSettings.lights.real ? lookSettings.halo : null;
    // With the word `spark` the halo is split by the bulbs' mark: the bulbs' share by `halo`, all else by `kept`.
    const kept = halo ? lookSettings.haloKept : null;
    gl.autoClear = false;
    let from: THREE.WebGLRenderTarget = picture;
    if (halo && kept) from = this.markedGlow(picture, halo, kept);
    else if (halo) {
      // The picture at the halo's rows: plain averages, a halving at a time and then the last step, whose taps
      // stand as far apart as they would on a picture of twice those rows.
      for (let i = 0; i < this.haloSteps.length; i++) {
        const to = this.haloSteps[i]!;
        const last = i === this.haloSteps.length - 1;
        this.downMat.uniforms.tMap!.value = from.texture;
        (this.downMat.uniforms.uTexel!.value as THREE.Vector2).set(last ? 0.5 / to.width : 1 / from.width, last ? 0.5 / to.height : 1 / from.height);
        this.downMat.uniforms.uFirst!.value = 0;
        (this.downMat.uniforms.uBright!.value as THREE.Vector2).set(0, 0);
        this.blit(this.downMat, to);
        from = to;
      }
    }
    // The halo draws only the levels it uses (haloLevelsUsed); the glow without the real strand draws all six.
    const used = halo ? haloLevelsUsed(GLOW_LEVELS, halo) : GLOW_LEVELS;
    const whole = used === GLOW_LEVELS;
    for (let i = 0; i < used && !kept; i++) {
      const to = this.down[i]!;
      this.downMat.uniforms.tMap!.value = from.texture;
      // The halo's first level has the rows of the picture it reads: its taps stand as on a picture twice as large.
      if (halo && i === 0) (this.downMat.uniforms.uTexel!.value as THREE.Vector2).set(0.5 / to.width, 0.5 / to.height);
      else (this.downMat.uniforms.uTexel!.value as THREE.Vector2).set(1 / from.width, 1 / from.height);
      this.downMat.uniforms.uFirst!.value = i === 0 ? 1 : 0;
      (this.downMat.uniforms.uBright!.value as THREE.Vector2).set(halo ? halo.from : 0, halo && i === 0 ? halo.cap : 0);
      this.blit(this.downMat, to);
      from = to;
    }
    let small: THREE.WebGLRenderTarget = kept ? from : this.down[used - 1]!;
    for (let i = whole ? GLOW_LEVELS - 2 : used - 1; i >= 0 && !kept; i--) {
      const to = this.up[i]!;
      this.upMat.uniforms.tMap!.value = small.texture;
      this.upMat.uniforms.tAdd!.value = this.down[i]!.texture;
      (this.upMat.uniforms.uTexel!.value as THREE.Vector2).set(1 / small.width, 1 / small.height);
      const rule = this.upMat.uniforms.uHalo!.value as THREE.Vector4;
      if (!halo) rule.set(-1, 0, 0, 0);
      // The smallest level comes in by its own rule once; after that what is handed up is already ruled.
      // With fewer levels in use the last of them is ruled alone: nothing is handed up to it, so it is read times 0.
      else if (!whole && i === used - 1) rule.set(halo.gain[i]!, halo.most[i]!, 0, 0);
      else if (i === GLOW_LEVELS - 2) rule.set(halo.gain[i]!, halo.most[i]!, halo.gain[i + 1]!, halo.most[i + 1]!);
      else rule.set(halo.gain[i]!, halo.most[i]!, 1, 0);
      this.blit(this.upMat, to);
      small = to;
    }

    const u = this.finishMat.uniforms;
    const look = this.look;
    u.tScene!.value = picture.texture;
    u.tGlow!.value = small.texture;
    (u.uSize!.value as THREE.Vector2).set(width, height);
    u.uExposure!.value = look.exposure;
    // A scene that asks for a straight finish gets the scene's own light through the curve and the grade alone.
    const straight = src.straight === true;
    u.uGlow!.value = straight ? 0 : look.glow;
    u.uGlowAdd!.value = straight ? 0 : look.glowAdd;
    u.uHalo!.value = halo && !straight ? 1 : 0;
    u.uContrast!.value = look.contrast;
    u.uSaturation!.value = look.saturation;
    u.uWarmth!.value = look.warmth;
    u.uVignette!.value = straight ? 0 : look.vignette;
    u.uGrain!.value = straight ? 0 : look.grain;
    u.uFrame!.value = req.frameIndex;
    u.uView!.value = this.view;
    // Row 90, way A: a frame of one sample is smoothed here, in the pass that reads the picture for the grade.
    const smooth = lookSettings.smooth;
    u.uSmooth!.value = n === 1 && smooth.one ? 1 : 0;
    // The trial word restsmooth: a live frame at rest of a few samples, under High, is smoothed here as well.
    if (smooth.one && restSmoothed(n, keptFrame, smooth)) u.uSmooth!.value = 1;
    (u.uSmoothRule!.value as THREE.Vector3).set(smooth.from, smooth.share, smooth.span);
    // The look word keen: the scene's light sharpened before the halo is added; a straight finish has none.
    // Its rule follows the canvas's real pixels to a CSS pixel (decisions (294), (299)), read from the canvas itself
    // here at the draw; where it tells no CSS width the ratio is 1.
    const keen = keenRuleAt(lookSettings.keen, canvasRatio(this.gl.domElement, this.width));
    (u.uKeen!.value as THREE.Vector3).set(lookOn('keen') && !straight ? keen.strength : 0, keen.white, keen.hold);
    // The look word dot: a one-sample frame's smoothing holds what it adds to a pixel (row 139).
    const dot = u.uSmooth!.value === 1 && lookOn('dot');
    if (dot) (this.finishDotMat.uniforms.uSmoothHold!.value as THREE.Vector3).fromArray(dotHoldOf(smooth.dot));
    // The trial word restdash: a live frame at rest of a few samples, under High, has its level dashes smoothed and
    // no other dot touched. Not with restsmooth, not on a kept frame, not on a frame of one sample.
    const dash = smooth.one && restDashed(n, keptFrame, smooth);
    if (dash) {
      u.uSmooth!.value = 1;
      (this.finishDashMat.uniforms.uDashRule!.value as THREE.Vector4).set(smooth.dash.from, smooth.dash.weight, smooth.dash.run, smooth.dash.bright);
      this.finishDashMat.uniforms.uDashGreen!.value = smooth.dash.green;
    }
    if (dash) this.blit(this.finishDashMat, null);
    else this.blit(dot ? this.finishDotMat : this.finishMat, null);
    // With the word on, the text this frame did not draw is compiled once, at the first frame, behind the preloader.
    const other = this.finishBoth ? null : otherFinishText(lookOn('dot'), dot);
    if (other) {
      this.quad.material = other === 'dot' ? this.finishDotMat : this.finishMat;
      this.gl.compile(this.quadScene, this.quadCam);
      this.finishBoth = true;
    }
    return stats;
  }

  /** Waits for the graphics card to finish, so a timing covers the real work. */
  finish(): void {
    const ctx = this.gl.getContext();
    const px = new Uint8Array(4);
    ctx.readPixels(0, 0, 1, 1, ctx.RGBA, ctx.UNSIGNED_BYTE, px);
  }
}
