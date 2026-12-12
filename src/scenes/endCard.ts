// The end card (cut/SHOTS.md, S21), as the approved Film Draft 02 has it: a dark card that fills the frame, a small
// spaced line in gold, the title thin in the product's display face, a short gold rule, and one line under it. Behind
// the words soft lights drift up, twinkle and a few flare; one glint runs through the title, left to right; the rule
// draws itself out from its middle with a spark at each end.
// Every measure, colour and time below is the draft's own, read off its source (references/drafts/film-draft-02/src/
// ui.js, drawCard, and fx.js), in the draft's units: a frame 960 wide and 540 tall, and seconds since the card began.
// The words are handed in (src/film/cut.ts, endCardWords); none is written here. The card stands square before the
// lens in the plane of focus. Nothing here keeps time: the picture is worked out from the seconds it is handed, so
// the same frame asked twice, or after any other frame, is the same picture.
// STAND-IN for what the look still owes the card: the lights are the draft's flat discs, not the tree's own bulbs
// thrown out of focus.
import * as exact from '../core/exact';
import * as THREE from 'three';
import type { CardWords } from '../film/cut';
import { DISPLAY_FALLBACK, DISPLAY_FAMILY, UI_FAMILY, fontOf } from '../ui/fonts';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = ['film-end-card'] as const;

/** The card is this wide as a share of the frame's width, and as tall as the frame: it fills it. */
export const CARD_WIDTH = 1;

/** The draft's card, in the draft's units. `y` is the line the letters stand on, from the top of the frame. */
export const CARD = {
  frame: { width: 960, height: 540 },
  ground: '#0B0907',
  ink: '#F4ECDD',
  gold: '#D9AE6A',
  /**
   * The warm glow behind the words: round, from `from` to `to` out from `at`, in the gold, at a strength that swells
   * between 0.70 and 1.00 of `strength` (CARD_TIMES.swell).
   */
  glow: { at: { x: 480, y: 280 }, from: 10, to: 440, strength: 0.2 },
  kicker: { y: 214, size: 9.5, spacing: 4.5, weight: 500 },
  title: { y: 290, size: 66, weight: 400 },
  rule: { y: 316, width: 60, thick: 1.5 },
  subLine: { y: 348, size: 13, weight: 400, ink: 0.82 },
} as const;

/** The longer side of the card's picture in points: as fine as the title was drawn before (1536 points over 0.6 of the frame). */
export const CARD_POINTS = 2560;

/** When things happen on the card, in seconds since it began to land, and how fast. */
export const CARD_TIMES = {
  /** The glow swells and sinks about `mid` by `span`, at `rate` radians a second. */
  swell: { mid: 0.85, span: 0.15, rate: 1.6 },
  /** The rule draws itself out from its middle, eased, from `from` over `over` seconds. */
  rule: { from: 0.35, over: 0.8 },
  /** The glint crosses the title once, at an even pace, from `from` over `over` seconds. */
  glint: { from: 0.55, over: 1.25 },
} as const;

/** The glint through the title: a leaning band of warm light, seen only where the letters are, and a glow that goes with it. */
export const CARD_GLINT = {
  from: 150,
  to: 810,
  y: 270,
  lean: 0.35,
  halfWidth: 70,
  edge: [255, 214, 150],
  core: [255, 236, 200],
  coreStrength: 0.95,
  glow: { y: 268, reach: 70, colour: [1, 0.84, 0.56], strength: 0.2 },
} as const;

/** The spark at each end of the rule while it draws itself. */
export const CARD_RULE_SPARK = { y: 316.7, reach: 13, colour: [1, 0.86, 0.6], strength: 0.9, turn: 0.2, from: 0.02, to: 0.999 } as const;

/**
 * The soft lights behind the words: the draft's 44 discs, placed by the draft's own generator and seed so each stands
 * where the draft has it. A light is `quiet.share` as strong where it would lie behind the words.
 */
export const CARD_LIGHTS = {
  count: 44,
  seed: 77,
  colours: [[1, 0.78, 0.47], [1, 0.47, 0.35], [0.78, 0.86, 1], [1, 0.86, 0.6]],
  size: { least: 9, span: 38 },
  phaseSpan: 6.28,
  speed: { least: 0.7, span: 1.6 },
  strength: { least: 0.05, span: 0.1 },
  twinkle: { floor: 0.45, span: 0.55 },
  quiet: { at: { x: 480, y: 280 }, halfWidth: 330, halfHeight: 105, share: 0.35 },
  sway: { reach: 7, rate: 0.4 },
  rise: { least: 1.5, span: 3 },
  /** The ring round each disc is this share of the disc's strength, one draft unit thick. */
  ring: 0.7,
  /** One light in `every` flares: a four-point sparkle whose reach swings about `reach` by `swing`. */
  flare: { every: 9, at: 4, reach: 12, swing: 10, gain: 3.2, turn: 0.3 },
} as const;

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const smooth = (x: number): number => { const k = clamp01(x); return k * k * (3 - 2 * k); };

/** A light of the card as it was placed: where, how big, how it twinkles and how fast it rises. */
export interface CardLight {
  x: number;
  y: number;
  size: number;
  phase: number;
  speed: number;
  colour: readonly [number, number, number];
  /** Its strength at the top of its twinkle, the quiet behind the words taken in. */
  strength: number;
  /** Draft units a second, upward. */
  rise: number;
  flares: boolean;
}

/** The draft's generator (mulberry32): whole number sums only, so the same numbers on every machine. */
function draftRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let lights: CardLight[] | null = null;

/** The card's lights as placed, in the draft's order: seven numbers of the generator a light, as the draft takes them. */
export function cardLights(): readonly CardLight[] {
  if (lights) return lights;
  const L = CARD_LIGHTS;
  const next = draftRandom(L.seed);
  const out: CardLight[] = [];
  for (let i = 0; i < L.count; i += 1) {
    const x = next() * CARD.frame.width;
    const y = next() * CARD.frame.height;
    const size = L.size.least + next() * L.size.span;
    const phase = next() * L.phaseSpan;
    const speed = L.speed.least + next() * L.speed.span;
    const quiet = Math.abs(y - L.quiet.at.y) < L.quiet.halfHeight && Math.abs(x - L.quiet.at.x) < L.quiet.halfWidth ? L.quiet.share : 1;
    const strength = (L.strength.least + next() * L.strength.span) * quiet;
    const rise = L.rise.least + next() * L.rise.span;
    out.push({ x, y, size, phase, speed, colour: L.colours[i % L.colours.length]!, strength, rise, flares: i % L.flare.every === L.flare.at });
  }
  lights = out;
  return out;
}

/** A light at a time: where it is, how strong, and how far its flare reaches (0 for a light that does not flare). */
export function cardLightAt(light: CardLight, index: number, seconds: number): { x: number; y: number; strength: number; flare: number } {
  const L = CARD_LIGHTS;
  const wave = exact.sin(seconds * light.speed + light.phase);
  const lit = 0.5 + 0.5 * wave;
  return {
    x: light.x + L.sway.reach * exact.sin(seconds * L.sway.rate + index),
    y: light.y - seconds * light.rise,
    strength: light.strength * (L.twinkle.floor + L.twinkle.span * lit * lit),
    flare: light.flares ? L.flare.reach + L.flare.swing * wave : 0,
  };
}

/** How strong the glow behind the words is at a time, as a share of its full strength: 0.70 to 1.00. */
export function cardSwell(seconds: number): number {
  const w = CARD_TIMES.swell;
  return w.mid + w.span * exact.sin(seconds * w.rate);
}

/** How much of the rule is drawn at a time, 0 to 1. */
export function cardRule(seconds: number): number {
  return smooth((seconds - CARD_TIMES.rule.from) / CARD_TIMES.rule.over);
}

/** How far the glint has crossed the title at a time, between 0 and 1; null before it starts and once it has left. */
export function cardGlint(seconds: number): number | null {
  const u = clamp01((seconds - CARD_TIMES.glint.from) / CARD_TIMES.glint.over);
  return u > 0 && u < 1 ? u : null;
}

const UI_FALLBACK = 'system-ui, sans-serif';

export interface EndCard {
  mesh: THREE.Mesh;
  /**
   * Stands the card before a camera, `ahead` metres from the lens, as landed as `shown` says (0 to 1), drawn as it
   * is `seconds` after it began to land. `shift` is the shift of the lens's picture in the frame (src/core/shift.ts),
   * none when left out: the card stands on the middle of the frame, not of the lens, so it covers the frame whole
   * under a shifted lens too (the print's, while the card lands over it).
   */
  place(camera: THREE.PerspectiveCamera, ahead: number, shown: number, seconds: number, shift?: readonly [number, number]): void;
  dispose(): void;
}

/** The size of the card in metres, `ahead` metres before a lens of a field of view and a frame shape: the whole frame. */
export function cardSize(fovDeg: number, aspect: number, ahead: number): { width: number; height: number } {
  const width = 2 * ahead * exact.tan((fovDeg * Math.PI) / 360) * aspect * CARD_WIDTH;
  return { width, height: width / aspect };
}

/**
 * Where the draft's card lies on a picture of another size: its measures grow by one number, the lesser of the two
 * the frame allows, and its middle stays the picture's middle. On a frame of the draft's own shape it fills it; on any
 * other the ground and the glow go on to the edges and the words keep their shape.
 */
export function cardLayout(width: number, height: number): { scale: number; x(draftX: number): number; y(draftY: number): number } {
  const scale = Math.min(width / CARD.frame.width, height / CARD.frame.height);
  return {
    scale,
    x: (draftX) => width / 2 + (draftX - CARD.frame.width / 2) * scale,
    y: (draftY) => height / 2 + (draftY - CARD.frame.height / 2) * scale,
  };
}

type Ctx = CanvasRenderingContext2D;
type Rgb = readonly [number, number, number];
const c255 = (v: number): number => Math.round(255 * clamp01(v));
const rgba = (c: Rgb, a: number): string => `rgba(${c255(c[0])},${c255(c[1])},${c255(c[2])},${clamp01(a).toFixed(4)})`;

/** A soft round glow (the draft's fx.js, glow). Measures in the canvas's own points. */
function glow(ctx: Ctx, x: number, y: number, r: number, colour: Rgb, a: number): void {
  if (a <= 0.003 || r <= 0.3) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(colour, a));
  g.addColorStop(0.3, rgba(colour, a * 0.42));
  g.addColorStop(0.65, rgba(colour, a * 0.1));
  g.addColorStop(1, rgba(colour, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}

/** A four-point sparkle (the draft's fx.js, glint): a glow and four thin rays. `unit` is one draft unit in points. */
function sparkle(ctx: Ctx, x: number, y: number, r: number, colour: Rgb, a: number, turn: number, unit: number): void {
  if (a <= 0.003 || r <= 0.5 * unit) return;
  glow(ctx, x, y, r * 0.5, colour, a);
  const w = Math.max(0.7 * unit, r * 0.075);
  for (let i = 0; i < 4; i += 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn + (i / 4) * Math.PI * 2);
    const g = ctx.createLinearGradient(0, 0, r, 0);
    g.addColorStop(0, rgba(colour, a));
    g.addColorStop(0.35, rgba(colour, a * 0.4));
    g.addColorStop(1, rgba(colour, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -w);
    ctx.lineTo(r, 0);
    ctx.lineTo(0, w);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Draws the card on a canvas of a frame's shape as it is `seconds` after it began to land. `mask` is a second canvas
 * of the same size, used for the glint. The letters are in the faces the page has loaded (src/ui/fonts.ts).
 */
function drawCard(canvas: HTMLCanvasElement, mask: HTMLCanvasElement, words: CardWords, seconds: number): void {
  // Drawn in the page's own memory, not on the graphics card: letters drawn there came out a shade apart at four
  // points of the title between two fresh loads of the same frame, and a film frame is the same picture on every run.
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  const { width, height } = canvas;
  const at = cardLayout(width, height);
  const s = at.scale;
  const middle = at.x(CARD.frame.width / 2);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.fillStyle = CARD.ground;
  ctx.fillRect(0, 0, width, height);
  const g = CARD.glow;
  // The gold as the three numbers its name spells, so the glow can be drawn at a strength.
  const hex = Number.parseInt(CARD.gold.slice(1), 16);
  const rgb = `${(hex >> 16) & 255},${(hex >> 8) & 255},${hex & 255}`;
  const warm = ctx.createRadialGradient(at.x(g.at.x), at.y(g.at.y), g.from * s, at.x(g.at.x), at.y(g.at.y), g.to * s);
  warm.addColorStop(0, `rgba(${rgb},${(g.strength * cardSwell(seconds)).toFixed(3)})`);
  warm.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, width, height);

  // The soft lights behind the words: they only add light.
  ctx.globalCompositeOperation = 'lighter';
  cardLights().forEach((light, i) => {
    const now = cardLightAt(light, i, seconds);
    const [x, y] = [at.x(now.x), at.y(now.y)];
    const c = `${c255(light.colour[0])},${c255(light.colour[1])},${c255(light.colour[2])}`;
    ctx.fillStyle = `rgba(${c},${now.strength.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, light.size * s, 0, 2 * Math.PI);
    ctx.fill();
    ctx.strokeStyle = `rgba(${c},${(now.strength * CARD_LIGHTS.ring).toFixed(3)})`;
    ctx.lineWidth = s;
    ctx.stroke();
    if (light.flares) sparkle(ctx, x, y, now.flare * s, light.colour, now.strength * CARD_LIGHTS.flare.gain, CARD_LIGHTS.flare.turn, s);
  });
  ctx.globalCompositeOperation = 'source-over';

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const spaced = ctx as Ctx & { letterSpacing?: string };
  // The small line over the title: the project's name in capitals, spaced wide, in gold.
  ctx.font = `${fontOf({ family: UI_FAMILY, weight: CARD.kicker.weight }, CARD.kicker.size * s)}, ${UI_FALLBACK}`;
  spaced.letterSpacing = `${CARD.kicker.spacing * s}px`;
  ctx.fillStyle = CARD.gold;
  ctx.fillText(words.kicker.toUpperCase(), middle, at.y(CARD.kicker.y));
  spaced.letterSpacing = '0px';
  // The title, thin, in the display face.
  const titleFont = `${fontOf({ family: DISPLAY_FAMILY, weight: CARD.title.weight }, CARD.title.size * s)}, ${DISPLAY_FALLBACK}`;
  ctx.font = titleFont;
  ctx.fillStyle = CARD.ink;
  ctx.fillText(words.title, middle, at.y(CARD.title.y));

  // The glint: a leaning band of light kept to the letters of the title, and a soft glow that travels with it.
  const u = cardGlint(seconds);
  const m = u === null ? null : mask.getContext('2d', { willReadFrequently: true });
  if (u !== null && m) {
    const G = CARD_GLINT;
    const x = at.x(G.from + (G.to - G.from) * u);
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.globalCompositeOperation = 'source-over';
    m.clearRect(0, 0, width, height);
    m.textAlign = 'center';
    m.textBaseline = 'alphabetic';
    m.font = titleFont;
    m.fillStyle = '#fff';
    m.fillText(words.title, middle, at.y(CARD.title.y));
    m.globalCompositeOperation = 'source-in';
    m.translate(x, at.y(G.y));
    m.rotate(G.lean);
    const band = m.createLinearGradient(-G.halfWidth * s, 0, G.halfWidth * s, 0);
    band.addColorStop(0, `rgba(${G.edge.join(',')},0)`);
    band.addColorStop(0.5, `rgba(${G.core.join(',')},${G.coreStrength})`);
    band.addColorStop(1, `rgba(${G.edge.join(',')},0)`);
    m.fillStyle = band;
    m.fillRect(-G.halfWidth * s, -300 * s, 2 * G.halfWidth * s, 600 * s);
    m.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(mask, 0, 0);
    glow(ctx, x, at.y(G.glow.y), G.glow.reach * s, G.glow.colour, G.glow.strength * exact.sin(Math.PI * u));
    ctx.globalCompositeOperation = 'source-over';
  }

  // The rule, drawn out from its middle, with a spark at each end while it grows.
  const rule = cardRule(seconds);
  ctx.fillStyle = CARD.gold;
  ctx.fillRect(middle - (CARD.rule.width / 2) * rule * s, at.y(CARD.rule.y), CARD.rule.width * rule * s, CARD.rule.thick * s);
  const K = CARD_RULE_SPARK;
  if (rule > K.from && rule < K.to) {
    ctx.globalCompositeOperation = 'lighter';
    for (const side of [1, -1]) sparkle(ctx, middle + side * (CARD.rule.width / 2) * rule * s, at.y(K.y), K.reach * s, K.colour, K.strength, K.turn, s);
    ctx.globalCompositeOperation = 'source-over';
  }
  // The line under it.
  if (words.subLine) {
    ctx.font = `${fontOf({ family: UI_FAMILY, weight: CARD.subLine.weight }, CARD.subLine.size * s)}, ${UI_FALLBACK}`;
    ctx.fillStyle = CARD.ink;
    ctx.globalAlpha = CARD.subLine.ink;
    ctx.fillText(words.subLine, middle, at.y(CARD.subLine.y));
    ctx.globalAlpha = 1;
  }
}

export function buildEndCard(words: CardWords): EndCard {
  // Without a page to draw letters on (a test) the card is its plain dark ground.
  const material = new THREE.MeshBasicMaterial({ color: typeof document === 'undefined' ? CARD.ground : 0xffffff, transparent: true, opacity: 0, depthTest: false, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  mesh.name = 'the end card (stand-in)';
  mesh.userData = { standIn: true, part: 'title', title: words.title, kicker: words.kicker, subLine: words.subLine };
  mesh.renderOrder = 998;
  mesh.frustumCulled = false;
  const ahead3 = new THREE.Vector3();
  const right3 = new THREE.Vector3();
  const up3 = new THREE.Vector3();
  // The shape of the frame the card's picture was drawn for, as width over height times a thousand, whole, and the
  // time it was drawn at.
  let drawnFor = 0;
  let drawnAt = Number.NaN;
  let canvas: HTMLCanvasElement | null = null;
  let mask: HTMLCanvasElement | null = null;
  let map: THREE.CanvasTexture | null = null;
  const drawFor = (aspect: number, seconds: number): void => {
    const shape = Math.round(aspect * 1000);
    if (typeof document === 'undefined' || !(aspect > 0)) return;
    if (shape === drawnFor && seconds === drawnAt) return;
    if (shape !== drawnFor || !canvas || !mask) {
      canvas = document.createElement('canvas');
      canvas.width = aspect >= 1 ? CARD_POINTS : Math.max(1, Math.round(CARD_POINTS * aspect));
      canvas.height = aspect >= 1 ? Math.max(1, Math.round(CARD_POINTS / aspect)) : CARD_POINTS;
      mask = document.createElement('canvas');
      mask.width = canvas.width;
      mask.height = canvas.height;
      map?.dispose();
      map = new THREE.CanvasTexture(canvas);
      map.colorSpace = THREE.SRGBColorSpace;
      material.map = map;
      material.needsUpdate = true;
    }
    drawnFor = shape;
    drawnAt = seconds;
    drawCard(canvas, mask, words, seconds);
    if (map) map.needsUpdate = true;
  };
  return {
    mesh,
    place(camera, ahead, shown, seconds, shift) {
      drawFor(camera.aspect, Number.isFinite(seconds) ? Math.max(0, seconds) : 0);
      const { width, height } = cardSize(camera.fov, camera.aspect, ahead);
      camera.getWorldDirection(ahead3);
      mesh.position.copy(camera.position).addScaledVector(ahead3, ahead);
      mesh.quaternion.copy(camera.quaternion);
      if (shift && (shift[0] !== 0 || shift[1] !== 0)) {
        // The point the lens looks straight at stands at 0.5 + shift in the frame, so the frame's middle lies that far
        // the other way: left of it by the shift across, above it by the shift down, in the frame's own size there.
        const frameWidth = 2 * ahead * exact.tan((camera.fov * Math.PI) / 360) * camera.aspect;
        right3.setFromMatrixColumn(camera.matrixWorld, 0);
        up3.setFromMatrixColumn(camera.matrixWorld, 1);
        mesh.position.addScaledVector(right3, -shift[0] * frameWidth).addScaledVector(up3, (shift[1] * frameWidth) / camera.aspect);
      }
      mesh.scale.set(width, height, 1);
      material.opacity = Math.min(1, Math.max(0, shown));
    },
    dispose() {
      material.map?.dispose();
      material.dispose();
      mesh.geometry.dispose();
    },
  };
}
