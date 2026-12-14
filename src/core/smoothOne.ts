// Row 90, way A: a frame of one sample is smoothed in the finish pass itself, where the picture is read for the
// grade. No buffer of its own and no pass of its own: nine reads of the picture the finish reads already. A frame
// of more samples smooths itself and is not touched (the film, a still, the picture at rest).
// The rule is the common one for a finished picture (edges found by brightness, a short blur along the edge):
// four corners and the middle say whether an edge is there and how it runs; four reads along it are the blur.
// Brightness is weighed as the eye has it (the square root of the light after the exposure, pressed under 1), so a
// dark edge in the needles counts like a bright one at the hearth. The blur itself is of the light as it is, the
// way four samples of a buffer were brought to one: a bulb's rim is shared with the dark beside it, not darkened.
// The numbers are lookSettings.smooth. The words below are held by tests/core-smooth-one.test.ts through the twin.

export interface SmoothRule {
  /** The least step of brightness (0 to 1, as the eye has it) that counts as an edge. */
  readonly from: number;
  /** And the least as a share of the brightest of the five: fine grain beside a bright thing is left alone. */
  readonly share: number;
  /** The most the blur reaches along an edge, in pixels. */
  readonly span: number;
}

/** GLSL of the finish pass: expects tScene, vUv, uSize, uExposure, luma() and uSmoothRule (from, share, span). */
export const SMOOTH_ONE_GLSL = /* glsl */ `
float seenLight(vec3 c) {
  float x = max(luma(c), 0.0) * exp2(uExposure);
  return sqrt(x / (1.0 + x));
}
vec3 smoothOne(vec3 m) {
  vec2 t = 1.0 / uSize;
  float nw = seenLight(texture2D(tScene, vUv + t * vec2(-1.0,  1.0)).rgb);
  float ne = seenLight(texture2D(tScene, vUv + t * vec2( 1.0,  1.0)).rgb);
  float sw = seenLight(texture2D(tScene, vUv + t * vec2(-1.0, -1.0)).rgb);
  float se = seenLight(texture2D(tScene, vUv + t * vec2( 1.0, -1.0)).rgb);
  float mid = seenLight(m);
  float least = min(mid, min(min(nw, ne), min(sw, se)));
  float most = max(mid, max(max(nw, ne), max(sw, se)));
  if (most - least < max(uSmoothRule.x, most * uSmoothRule.y)) return m;
  vec2 dir = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se));
  float reduce = max((nw + ne + sw + se) * 0.03125, 0.0078125);
  dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + reduce), -uSmoothRule.z, uSmoothRule.z) * t;
  vec3 a = 0.5 * (texture2D(tScene, vUv + dir * (1.0 / 3.0 - 0.5)).rgb + texture2D(tScene, vUv + dir * (2.0 / 3.0 - 0.5)).rgb);
  vec3 b = a * 0.5 + 0.25 * (texture2D(tScene, vUv - dir * 0.5).rgb + texture2D(tScene, vUv + dir * 0.5).rgb);
  float lb = seenLight(b);
  return lb < least || lb > most ? a : b;
}`;

type Rgb3 = [number, number, number];

/**
 * The same rule in plain numbers, for the tests: `read(x, y)` gives the picture's light at a place in pixels (a
 * pixel's middle is at a whole number), between pixels as the graphics card reads it; `gain` is 2 to the exposure.
 * Returns the smoothed light of the pixel (x, y). y grows upward, as in the pass.
 */
export function smoothOneAt(read: (x: number, y: number) => Rgb3, x: number, y: number, rule: SmoothRule, gain = 1): Rgb3 {
  const seen = (c: Rgb3): number => {
    const l = Math.max(0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], 0) * gain;
    return Math.sqrt(l / (1 + l));
  };
  const m = read(x, y);
  const nw = seen(read(x - 1, y + 1));
  const ne = seen(read(x + 1, y + 1));
  const sw = seen(read(x - 1, y - 1));
  const se = seen(read(x + 1, y - 1));
  const mid = seen(m);
  const least = Math.min(mid, nw, ne, sw, se);
  const most = Math.max(mid, nw, ne, sw, se);
  if (most - least < Math.max(rule.from, most * rule.share)) return m;
  let dx = -((nw + ne) - (sw + se));
  let dy = (nw + sw) - (ne + se);
  const reduce = Math.max((nw + ne + sw + se) * 0.03125, 0.0078125);
  const by = 1 / (Math.min(Math.abs(dx), Math.abs(dy)) + reduce);
  dx = Math.min(rule.span, Math.max(-rule.span, dx * by));
  dy = Math.min(rule.span, Math.max(-rule.span, dy * by));
  const at = (k: number): Rgb3 => read(x + dx * k, y + dy * k);
  const p = at(1 / 3 - 0.5);
  const q = at(2 / 3 - 0.5);
  const a: Rgb3 = [0.5 * (p[0] + q[0]), 0.5 * (p[1] + q[1]), 0.5 * (p[2] + q[2])];
  const r = at(-0.5);
  const s = at(0.5);
  const b: Rgb3 = [a[0] * 0.5 + 0.25 * (r[0] + s[0]), a[1] * 0.5 + 0.25 * (r[1] + s[1]), a[2] * 0.5 + 0.25 * (r[2] + s[2])];
  const lb = seen(b);
  return lb < least || lb > most ? a : b;
}

// The look word `keen` (decision (270), cure (i)): a light sharpening of the scene's light in the same pass, before
// the halo is added, on a frame of any number of samples. The common contrast-adaptive rule: the middle and its
// four neighbours. Each neighbour pulls against the middle by a weight that the least and the most of the five
// bound: where the five reach black or the bright mark the weight falls to nothing, so nothing is pushed under
// black, and a bulb and the needles beside it stay as they are: no pale rim grows round a bulb or a bough.
// Brightness is weighed as the eye has it (each colour's light after the exposure, as a share of the bright mark,
// its square root), and the result is brought back to light. Four reads of the picture the finish reads already.
// The numbers are lookSettings.keen.

export interface KeenRule {
  /** 0 none, 1 the rule's most: each neighbour pulls a fifth of the middle where the five allow it. */
  readonly strength: number;
  /** The bright mark: the light, after the exposure, from which a place is bright and its neighbourhood is left alone. */
  readonly white: number;
  /**
   * From 0 to 1, how far the canvas is toward two real pixels to a CSS pixel (keenRuleAt). By this share no pixel
   * is pushed darker than the darkest of its five, and the bright test reads the brightest of the three colours.
   * Left out or 0: neither, and the rule is the plain one to the last bit.
   */
  readonly hold?: number;
}

/**
 * The rule for a canvas of `ratio` real pixels to one CSS pixel (decision (294)): `keen` as it stands at ratio 1 and
 * under, `keen.dense` at ratio 2 and over, a straight line between.
 */
export function keenRuleAt(keen: { strength: number; white: number; dense: { strength: number; white: number } }, ratio: number): Required<KeenRule> {
  const hold = Number.isFinite(ratio) ? Math.min(1, Math.max(0, ratio - 1)) : 0;
  return { strength: keen.strength + (keen.dense.strength - keen.strength) * hold, white: keen.white + (keen.dense.white - keen.white) * hold, hold };
}

/**
 * A canvas's real pixels to one CSS pixel, read from the canvas itself at the draw (decision (299)): its pixels
 * across over its width as the page lays it out (clientWidth), else the width its own style tells, and 1 where there
 * is neither, as in a test.
 */
export function canvasRatio(canvas: { clientWidth?: number; style?: { width?: string } } | null | undefined, pixelsAcross: number): number {
  const laid = canvas?.clientWidth ?? 0;
  const told = parseFloat(canvas?.style?.width ?? '');
  const cssWidth = laid > 0 ? laid : told > 0 ? told : 0;
  return cssWidth > 0 && pixelsAcross > 0 ? pixelsAcross / cssWidth : 1;
}

/** GLSL of the finish pass: expects tScene, vUv, uSize and uExposure. `rule` is (strength, white, hold). */
export const KEEN_GLSL = /* glsl */ `
vec3 keenSeen(vec3 c, float white) {
  return sqrt(max(c, 0.0) * exp2(uExposure) / white);
}
vec3 keen(vec3 m, vec3 rule) {
  vec2 t = 1.0 / uSize;
  vec3 s = keenSeen(texture2D(tScene, vUv + vec2(0.0, -t.y)).rgb, rule.y);
  vec3 w = keenSeen(texture2D(tScene, vUv + vec2(-t.x, 0.0)).rgb, rule.y);
  vec3 e = keenSeen(texture2D(tScene, vUv + vec2(t.x, 0.0)).rgb, rule.y);
  vec3 n = keenSeen(texture2D(tScene, vUv + vec2(0.0, t.y)).rgb, rule.y);
  vec3 mid = keenSeen(m, rule.y);
  vec3 least = min(mid, min(min(s, w), min(e, n)));
  vec3 most = max(mid, max(max(s, w), max(e, n)));
  // On a dense canvas the bright test reads the brightest of the three colours.
  vec3 top = most;
  if (rule.z > 0.0) top = mix(most, vec3(max(most.r, max(most.g, most.b))), rule.z);
  vec3 pull = -sqrt(clamp(min(least, 1.0 - top) / max(most, 1e-4), 0.0, 1.0)) * rule.x * 0.2;
  vec3 seen = max((mid + (s + w + e + n) * pull) / (1.0 + 4.0 * pull), 0.0);
  // And no pixel is pushed darker than the darkest of its five.
  if (rule.z > 0.0) seen = mix(seen, max(seen, least), rule.z);
  vec3 lit = seen * seen * rule.y * exp2(-uExposure);
  // Where nothing pulls, the light is the picture's own to the last bit.
  return mix(lit, m, step(0.0, pull));
}`;

/**
 * The same rule in plain numbers, for the tests: `read(x, y)` gives the picture's light at a pixel, `gain` is 2 to
 * the exposure. Returns the sharpened light of the pixel (x, y).
 */
export function keenAt(read: (x: number, y: number) => Rgb3, x: number, y: number, rule: KeenRule, gain = 1): Rgb3 {
  const seen = (c: Rgb3): Rgb3 => c.map((v) => Math.sqrt((Math.max(v, 0) * gain) / rule.white)) as Rgb3;
  const m = read(x, y);
  const five = [seen(m), seen(read(x, y - 1)), seen(read(x - 1, y)), seen(read(x + 1, y)), seen(read(x, y + 1))];
  const dense = rule.hold ?? 0;
  const brightest = Math.max(...five.map((f) => Math.max(f[0], f[1], f[2])));
  const out: Rgb3 = [0, 0, 0];
  for (let c = 0; c < 3; c += 1) {
    const v = five.map((f) => f[c]!);
    const least = Math.min(...v);
    const most = Math.max(...v);
    const top = dense > 0 ? most + (brightest - most) * dense : most;
    const pull = -Math.sqrt(Math.min(1, Math.max(0, Math.min(least, 1 - top) / Math.max(most, 1e-4)))) * rule.strength * 0.2;
    let s = Math.max(0, (v[0]! + (v[1]! + v[2]! + v[3]! + v[4]!) * pull) / (1 + 4 * pull));
    if (dense > 0) s += (Math.max(s, least) - s) * dense;
    out[c] = pull >= 0 ? m[c]! : (s * s * rule.white) / gain;
  }
  return out;
}
