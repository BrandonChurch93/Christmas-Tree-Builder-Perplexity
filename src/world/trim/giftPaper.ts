// The paper of a gift (B1, S1e): one colour of the pair the visitor chose, made by rule on each side's own sheet
// (./giftBox.ts): the fibres of the paper, the folds on the box's two ends as a hand wraps them (four creases in
// from the corners to a middle line, one flap lying over the other), and the darker foot of a side close over the
// cloth. No picture file is read. Each gift has a tone of its own, from the gifts' seed and the gift's number, so
// no two are alike and adding a gift never changes the ones already there.
// The seam of the paper lies under the box, where nothing sees it, so none is drawn.
import * as THREE from 'three';
import * as exact from '../../core/exact';
import { hash01 } from '../../core/random';
import type { BoxShape } from './giftBox';
import { keeper, type Lent } from './kept';
import { BETWEEN_GLSL, CONTACT_GLSL, HASH_GLSL, TRIM_LIGHT_GLSL, contactUniforms, type TrimLight } from './light';
import type { Gift } from './standin';
import { edgesCrisp, trimSettings, wrapLit } from './trimSettings';

/** What kind of side a corner of a box lies on. */
export const PAPER_KINDS = ['top', 'side', 'end'] as const;

/** What the rule gives one gift's paper. */
export interface PaperOf {
  /** How bright this gift's paper is beside the pair's colour: 1 the colour itself. */
  tone: number;
  /** True when the folded ends are the box's right and left sides, false when its front and back. */
  endsAcross: boolean;
  /** Which flap of an end lies over the other: 0 the lower, 1 the upper. */
  over: 0 | 1;
}

/** The paper of the gift with this number (0 the first packed). */
export function paperOf(gift: Gift, index: number): PaperOf {
  const G = trimSettings.gifts;
  return {
    tone: 1 + G.tone * (2 * hash01(G.seed, index, 1) - 1),
    // The ends are the box's smaller upright sides: the paper is rolled round the long way.
    endsAcross: gift.width >= gift.depth,
    over: hash01(G.seed, index, 2) < 0.5 ? 0 : 1,
  };
}

/**
 * Four numbers a corner of a box, in the order its shape writes its corners: half the width and half the height of
 * the side's sheet, the kind of side (its place in PAPER_KINDS, and 3 more where the upper flap lies over), and
 * the gift's tone.
 */
export function paperSheet(gift: Gift, index: number, shape: BoxShape): Float32Array {
  const P = paperOf(gift, index);
  const corners = shape.sheet.length / 3;
  const half: [number, number][] = [];
  for (let c = 0; c < corners; c += 1) {
    const side = shape.sheet[c * 3 + 2]!;
    const h = (half[side] ??= [0, 0]);
    h[0] = Math.max(h[0], Math.abs(shape.sheet[c * 3]!));
    h[1] = Math.max(h[1], Math.abs(shape.sheet[c * 3 + 1]!));
  }
  const out = new Float32Array(corners * 4);
  for (let c = 0; c < corners; c += 1) {
    const side = shape.sheet[c * 3 + 2]!;
    // Sides 1 and 2 are the front and the back, 3 and 4 the right and the left (BOX_SIDES).
    const end = side >= 3 ? P.endsAcross : side >= 1 ? !P.endsAcross : false;
    const kind = side === 0 ? 0 : end ? 2 : 1;
    out[c * 4] = half[side]![0];
    out[c * 4 + 1] = half[side]![1];
    out[c * 4 + 2] = kind + 3 * P.over;
    out[c * 4 + 3] = P.tone;
  }
  return out;
}

// The gifts' cure (decision (725), point 3; on at every level by decision (733), point 2): the cockle of a handled
// sheet, set into the paper's text with the cure. Without it (a hand's setWrapLit(false)) the text is as it was, to
// the letter.
const COCKLE_UNIFORM = /* glsl */ `
uniform vec2 uPaperCockle; // how far a handled sheet's brightness parts from its own from patch to patch, and a patch's size`;
const COCKLE_GLSL = /* glsl */ `
  tone *= 1.0 + uPaperCockle.x * smoothstep(1.0, 2.5, uPaperCockle.y / px) * (noise2(at / uPaperCockle.y + wrap.w * 131.0) + 0.5 * noise2(at * 2.3 / uPaperCockle.y + wrap.w * 57.0) - 0.75);`;

// The trial of decision (773), point 3 (b): one gift's paper warmer, set into the paper's text only while its word
// is on. Without it the text is as it was, to the letter.
const WARM_UNIFORM = /* glsl */ `
uniform vec4 uPaperWarm; // the tone of the one gift whose paper is warmer, and what its red, green and blue are multiplied by
uniform float uPaperWarmTold; // how near a gift's tone must stand to that tone to be that gift`;
const WARM_GLSL = /* glsl */ `
  tone3 = mix(vec3(1.0), uPaperWarm.yzw, 1.0 - step(uPaperWarmTold, abs(wrap.w - uPaperWarm.x)));`;

/**
 * The shader piece: `paperAt` is the paper's own colour at a place of a side's sheet. As it stands (false), or with
 * the cockle of its cure (true); `warm` adds the one warmer gift of the trial to the cure's text.
 */
export const paperText = (lit: boolean, warm: boolean = false): string => /* glsl */ `
uniform vec3 uPaper;
uniform vec4 uPaperGrain; // how uneven the fibres, a fibre's length and width, the size of a patch
uniform vec4 uPaperFold; // how dark a crease and how wide, how much darker the foot and how far up
uniform vec4 uPaperSoft; // how much paler over an edge and how far from it, how strong a soft crease and how wide
uniform vec3 uPaperSoftOn; // the share of the soft creases a top, a side and an end carry${lit ? COCKLE_UNIFORM : ''}${warm ? WARM_UNIFORM : ''}
${HASH_GLSL}
vec3 paperAt(vec3 sheet, vec4 wrap) {
  vec2 at = sheet.xy;
  // The kind of side and which flap lies over, told apart without a division, which a machine may round either way.
  float flap = step(2.5, wrap.z);
  float kind = wrap.z - 3.0 * flap;
  float px = max(max(fwidth(at.x), fwidth(at.y)), 1e-6);
  // The fibres lie along the sheet; they fade to their mean before they are too small to be told apart.
  float told = smoothstep(1.0, 2.5, uPaperGrain.z / px);
  float fibre = noise2(at / uPaperGrain.yz + wrap.w * 977.0) - 0.5;
  float patch_ = noise2(at / uPaperGrain.w + wrap.w * 311.0) - 0.5;
  float tone = wrap.w * (1.0 + uPaperGrain.x * (fibre * told + 0.5 * patch_));${lit ? COCKLE_GLSL : ''}
  if (kind > 1.5) {
    // An end: the creases run in from the four corners at half a right angle and meet a middle line.
    vec2 inside = wrap.xy - abs(at);
    float least = min(wrap.x, wrap.y);
    bool wide = wrap.x >= wrap.y;
    float along = wide ? inside.x : inside.y;
    float off = wide ? at.y : at.x;
    float away = min(abs(inside.x - inside.y) * 0.70710678, length(vec2(max(least - along, 0.0), off)));
    float wideAs = max(uPaperFold.y, px);
    tone *= 1.0 - uPaperFold.x * (uPaperFold.y / wideAs) * (1.0 - smoothstep(0.0, wideAs, away));
    // The flap that lies over the other stands a sheet's thickness nearer the light.
    float upper = wide ? step(inside.y, inside.x) * sign(at.y) : step(inside.x, inside.y) * sign(at.x);
    tone *= 1.0 + 0.12 * uPaperFold.x * upper * (flap * 2.0 - 1.0);
  }
  if (kind > 0.5) tone *= 1.0 - uPaperFold.z * exp(-(at.y + wrap.y) / uPaperFold.w);
  // A few soft creases of a handled sheet: each a line across the side, lighter on one flank and darker on the other.
  // S1e's and B1's sides lie smooth and an end shows its folds alone, so each kind of side carries its own share.
  float softHere = uPaperSoft.z * (kind > 1.5 ? uPaperSoftOn.z : kind > 0.5 ? uPaperSoftOn.y : uPaperSoftOn.x);
  for (int i = 0; i < 3; i += 1) {
    float seed = wrap.w * 53.0 + kind * 7.0 + float(i) * 3.1 + wrap.x * 91.0;
    float turn = 6.2831853 * hash1(vec2(seed, 0.5));
    vec2 across = vec2(cos(turn), sin(turn));
    float d = dot(at - (vec2(hash1(vec2(seed, 1.7)), hash1(vec2(seed, 4.3))) - 0.5) * wrap.xy, across) / max(uPaperSoft.w, px);
    tone *= 1.0 + softHere * (uPaperSoft.w / max(uPaperSoft.w, px)) * 2.3 * d * exp(-d * d);
  }
  // Drawn over an edge of the box the paper is paler, so the edge catches the light.
  // A side's foot stands on the cloth and is no such edge.
  vec2 fromEdge = wrap.xy - abs(at);
  float fromTop = kind > 0.5 ? wrap.y - at.y : fromEdge.y;
  tone *= 1.0 + uPaperSoft.x * (1.0 - smoothstep(0.0, max(uPaperSoft.y, 1.5 * px), min(fromEdge.x, fromTop)));${warm ? '\n  vec3 tone3 = vec3(1.0);' + WARM_GLSL : ''}
  return uPaper * tone${warm ? ' * tone3' : ''};
}`;
export const PAPER_GLSL = paperText(false);

const VERTEX = /* glsl */ `
in vec3 sheet;
in vec4 paper;
out vec3 vWorld;
out vec3 vNormal;
out vec3 vSheet;
out vec4 vWrap;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormal = mat3(modelMatrix) * normal;
  vSheet = sheet;
  vWrap = paper;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const fragment = (lit: boolean, warm: boolean = false): string => /* glsl */ `
precision highp float;
${TRIM_LIGHT_GLSL}
${CONTACT_GLSL}
${BETWEEN_GLSL}
in vec3 vWorld;
in vec3 vNormal;
in vec3 vSheet;
in vec4 vWrap;
uniform float uPaperSheen;
uniform vec2 uPaperAnswer; // how far the paper answers to the light's brightness alone, and the share of the light it gives back
out vec4 colour;
${paperText(lit, warm)}
void main() {
  vec3 n = normalize(vNormal);
  vec3 view = normalize(cameraPosition - vWorld);
  float along = 1.0 - max(dot(n, view), 0.0);
  vec3 light = (trimRoom(vWorld, n) + trimBulbs(vWorld, n)) * giftShadeOn(vWorld, n);
  // A matte sheet under a warm light stays duller and greyer than the light's own colour would paint it.
  light = mix(light, vec3(dot(light, vec3(0.2126, 0.7152, 0.0722))), uPaperAnswer.x);
  vec3 back = paperAt(vSheet, vWrap) * light * uPaperAnswer.y;
  colour = vec4(back * (1.0 + uPaperSheen * along * along * along), 1.0);
}`;
const FRAGMENT = fragment(false);
const FRAGMENT_LIT = fragment(true);
const FRAGMENT_WARM = fragment(true, true);

/** The paper's numbers: its own, or with the cure those of the cure in their place. */
type Paper = { readonly [K in keyof typeof trimSettings.gifts.paper]: (typeof trimSettings.gifts.paper)[K] extends number ? number : (typeof trimSettings.gifts.paper)[K] };
const paperNow = (lit: boolean): Paper => (lit ? { ...trimSettings.gifts.paper, ...trimSettings.gifts.paperLit } : trimSettings.gifts.paper);

/** The uniforms of PAPER_GLSL for a paper of this colour; with the cure (`lit`), those of paperText(true). */
export function paperUniforms(colour: THREE.ColorRepresentation, lit: boolean = wrapLit()): Record<string, THREE.IUniform> {
  const P = paperNow(lit);
  const c = new THREE.Color(colour);
  // One answer for every paper of the catalogue: the picture's finish deepens a dark tone more than a middle one,
  // so each part of the paper's colour is taken at one power (trimSettings.gifts.paper.deep) that makes up for it.
  // A deep red then stands to its catalogue colour as kraft stands to its own.
  const deep = (v: number): number => exact.pow(Math.max(v, 1e-6), P.deep);
  return {
    uPaper: { value: new THREE.Vector3(deep(c.r), deep(c.g), deep(c.b)) },
    uPaperGrain: { value: new THREE.Vector4(P.grain, P.fibre[0], P.fibre[1], P.patch) },
    uPaperFold: { value: new THREE.Vector4(P.crease, P.creaseWide, P.low, P.lowReach) },
    uPaperSoft: { value: lit && edgesCrisp() ? new THREE.Vector4(trimSettings.gifts.paperCrisp.edgeLight, trimSettings.gifts.paperCrisp.edgeWide, P.soft, P.softWide) : new THREE.Vector4(P.edgeLight, P.edgeWide, P.soft, P.softWide) },
    uPaperSoftOn: { value: new THREE.Vector3(P.softOn[0], P.softOn[1], P.softOn[2]) },
    ...(lit ? { uPaperCockle: { value: new THREE.Vector2(trimSettings.gifts.paperLit.cockle, trimSettings.gifts.paperLit.cockleSize) } } : {}),
  };
}

/**
 * The material of the gifts' paper under a tree's light. A box drawn with it carries `sheet` and `paper`. `shade`
 * is the gifts as told to contactUniforms (./light.ts), whose shade falls on the paper; none when left out.
 */
export function paperMaterial(light: TrimLight, colour: THREE.ColorRepresentation, shade: Record<string, THREE.IUniform> = contactUniforms().uniforms, warmTone?: number): THREE.ShaderMaterial {
  const lit = wrapLit();
  return (lit && warmTone !== undefined ? makeWarm : lit ? makeLit : make)(numbers(light, colour, shade, lit, warmTone));
}

/**
 * The same material, kept from one set of gifts to the next (./kept.ts): its program is the same for every paper,
 * the numbers are this paper's. The gifts let it go by `free`.
 */
export function paperLent(light: TrimLight, colour: THREE.ColorRepresentation, shade: Record<string, THREE.IUniform> = contactUniforms().uniforms, warmTone?: number): Lent {
  const lit = wrapLit();
  return (lit && warmTone !== undefined ? lendWarm : lit ? lendLit : lend)(numbers(light, colour, shade, lit, warmTone));
}

const numbers = (light: TrimLight, colour: THREE.ColorRepresentation, shade: Record<string, THREE.IUniform>, lit: boolean, warmTone?: number): Record<string, THREE.IUniform> => ({
  ...light.uniforms,
  ...shade,
  ...paperUniforms(colour, lit),
  uPaperSheen: { value: paperNow(lit).sheen },
  uPaperAnswer: { value: new THREE.Vector2(paperNow(lit).grey, paperNow(lit).take) },
  // The one warmer gift of the trial (decision (773), point 3 (b)): its tone as its corners carry it, and its colour.
  ...(lit && warmTone !== undefined
    ? { uPaperWarm: { value: new THREE.Vector4(Math.fround(warmTone), ...trimSettings.gifts.paperWarm.colour) }, uPaperWarmTold: { value: trimSettings.gifts.paperWarm.told } }
    : {}),
});
const make = (uniforms: Record<string, THREE.IUniform>): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({ name: 'gift paper', glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms });
// The paper with its cure has a text of its own, so a material of its own is kept for it.
const makeLit = (uniforms: Record<string, THREE.IUniform>): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({ name: 'gift paper', glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT_LIT, uniforms });
const lend = keeper(make);
const lendLit = keeper(makeLit);
// The trial's one warmer gift has a text of its own too, made only while its word is on.
const makeWarm = (uniforms: Record<string, THREE.IUniform>): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({ name: 'gift paper', glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT_WARM, uniforms });
const lendWarm = keeper(makeWarm);
