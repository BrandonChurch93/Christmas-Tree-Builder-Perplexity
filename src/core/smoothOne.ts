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

// The look word `dot` (row 139, decision (474)): the same rule, and one hold after it. The blur is of the light as it
// is, so a dark pixel beside a bulb (many times white) takes a share of the bulb's light that clips to the bulb's own
// cream: a bulb of three pixels stands as a flat tile of four or five. With the word, where the brightest of a
// pixel's five (itself and its four corners) is a bright thing and the smoothing makes the pixel brighter than it
// was, what the eye has of it is held to `hold` of the way from the pixel to that brightest: its colour is the
// blur's, its light no more than that. A pixel made darker, an edge with no bright thing at it, and what counts as
// an edge are as they were. The text above stands to the letter for a page without the word.
const SMOOTH_ONE_END = `  return lb < least || lb > most ? a : b;
}`;
const SMOOTH_ONE_DOT_END = `  vec3 r = lb < least || lb > most ? a : b;
  float bite = smoothstep(uSmoothHold.y, uSmoothHold.z, most);
  float top = mid + mix(1.0, uSmoothHold.x, bite) * (most - mid);
  if (bite > 0.0 && seenLight(r) > top) {
    float want = top * top / max(1.0 - top * top, 1e-4);
    r *= want / max(luma(r) * exp2(uExposure), 1e-6);
  }
  return r;
}`;
/**
 * GLSL of the finish pass with the look word `dot`: the rule and its hold; expects uSmoothHold besides (the hold,
 * and the two bright marks as the eye has them: dotHoldOf).
 */
export const SMOOTH_ONE_DOT_GLSL = `uniform vec3 uSmoothHold;${SMOOTH_ONE_GLSL.replace(SMOOTH_ONE_END, SMOOTH_ONE_DOT_END)}`;

/** The look word `dot`'s numbers (lookSettings.smooth.dot). */
export interface DotHold {
  /** Of the way from the pixel to the brightest of its five, as the eye has it, what a pixel made brighter may take. */
  readonly hold: number;
  /**
   * The light after the exposure of the brightest of the five from which the hold begins, and from which it is
   * whole. Under the first nothing is held: an edge with no bright thing at it is the plain rule's to the last bit.
   */
  readonly bright: readonly [number, number];
}

/** What the pass is told (uSmoothHold): the hold, and the two bright marks as the eye has them. */
export function dotHoldOf(dot: DotHold): [number, number, number] {
  const seen = (l: number): number => Math.sqrt(l / (1 + l));
  return [dot.hold, seen(dot.bright[0]), seen(dot.bright[1])];
}

/**
 * The finish's other text (decision (486), point 3 (a)). With the look word `dot` on the finish has two texts: dot's
 * for a frame of one sample, the plain one for a frame of more. The first frame of a page is drawn while its
 * preloader stands and draws one of the two; the other is compiled then, once, so that neither the first still nor
 * the first move compiles a text under the visitor's hand. With the word off there is one text and none is named.
 */
export function otherFinishText(word: boolean, drewDot: boolean): 'plain' | 'dot' | null {
  if (!word) return null;
  return drewDot ? 'plain' : 'dot';
}

/**
 * THE SMOOTHING AT A LOWER LEVEL'S REST (lookSettings.ts; decision (1650), point 4; the trial word `restsmooth`):
 * whether a frame of `samples` samples takes the finish smoothing a frame of one sample takes. `kept`: the frame
 * is a kept one (a film frame at any tier, a pin, a capture's still). `rule`: lookSettings.smooth's `restOn` (the
 * word is on and the level asks less than High) and `restMost`. A frame of one sample is not asked here: it is
 * smoothed as before, kept or not. Without the word, on a kept frame and above `restMost`: never.
 */
export function restSmoothed(samples: number, kept: boolean, rule: { restOn: boolean; restMost: number }): boolean {
  return rule.restOn && !kept && samples > 1 && samples <= rule.restMost;
}

/**
 * THE SMOOTHING OF A LEVEL DASH ALONE AT A LOWER LEVEL'S REST (lookSettings.ts; decision (1666); the trial word
 * `restdash`): whether a frame of `samples` samples takes the dash rule below in its finish. `rule`:
 * lookSettings.smooth's `dashOn` (the word is on and the level asks less than High), `restOn` (the wider word
 * restsmooth stands: then that one smooths, not this) and `restMost`. Without the word, on a kept frame, on a frame
 * of one sample (the move's own smoothing stands there) and above `restMost`: never.
 */
export function restDashed(samples: number, kept: boolean, rule: { dashOn: boolean; restOn: boolean; restMost: number }): boolean {
  return rule.dashOn && !rule.restOn && !kept && samples > 1 && samples <= rule.restMost;
}

/** The dash rule's numbers (lookSettings.smooth.dash). */
export interface DashRule {
  /** The least step of brightness (0 to 1, as the eye has it) to the dot over and the dot under. */
  readonly from: number;
  /** How far a dot of a dash goes to the dots that bound it: 0 not at all, 1 wholly. */
  readonly weight: number;
  /** The least dots side by side that are a dash; the rule looks three dots to either side, so 4 is the most. */
  readonly run: number;
  /**
   * The bright mark (0 to 1, as the eye has it): where the brightest of a dot's column of five (two under to two
   * over) reaches it, the dot is left alone. A bead string's thread, a lamp, a glint and a ball's rib are level
   * and thin and are things, not dashes.
   */
  readonly bright: number;
  /**
   * The green mark: a light dash is of the fir where the dot itself is green, a dark one where the dot over it or
   * the dot under it is: green no less than red, and over blue by this factor (of the light as it is). A bead's
   * rim, a ball's edge, a hook, a ribbon and a thread are not, and are left.
   */
  readonly green: number;
}

/**
 * GLSL of the finish pass with the trial word `restdash`, in the place of SMOOTH_ONE_GLSL (the same name is
 * called): expects tScene, vUv, uSize, uExposure, luma() and uDashRule (from, weight, run, bright) and uDashGreen. A dot is of a dash
 * where it stands off from the dot under it and the dot over it to the same side (kind 1), or stands with the dot
 * over it (kind 2) or under it (kind 3) and the pair stands off from the dots that bound the pair; and where
 * `run` dots of its kind and its side stand side by side with it. It goes `weight` of the way to its bounds: the
 * mean of the two (kind 1), or the one on its own side (kinds 2 and 3). Where the brightest of its column of five
 * reaches `bright` it is a thing (a thread, a lamp, a glint) and is left; and a light dot that is not green
 * itself, and a dark one with no green over or under it (`green`), is no dash of the fir and is left. Every other dot is returned as
 * it was read. Two reads tell most dots that they are none.
 */
export const SMOOTH_DASH_GLSL = /* glsl */ `
uniform vec4 uDashRule;
uniform float uDashGreen;
bool firGreen(vec3 c) {
  return c.g >= c.r && c.g > uDashGreen * c.b;
}
float seenLight(vec3 c) {
  float x = max(luma(c), 0.0) * exp2(uExposure);
  return sqrt(x / (1.0 + x));
}
float dashKind(float d2, float d1, float c, float u1, float u2, float s) {
  float f = uDashRule.x;
  float a = s * (c - d1);
  float b = s * (c - u1);
  if (a >= f && b >= f) return 1.0;
  if (a >= f && abs(b) < 0.5 * f && s * (c - u2) >= f) return 2.0;
  if (b >= f && abs(a) < 0.5 * f && s * (c - d2) >= f) return 3.0;
  return 0.0;
}
float dashAt(vec2 uv, float s) {
  float ty = 1.0 / uSize.y;
  return dashKind(
    seenLight(texture2D(tScene, uv - vec2(0.0, 2.0 * ty)).rgb), seenLight(texture2D(tScene, uv - vec2(0.0, ty)).rgb),
    seenLight(texture2D(tScene, uv).rgb),
    seenLight(texture2D(tScene, uv + vec2(0.0, ty)).rgb), seenLight(texture2D(tScene, uv + vec2(0.0, 2.0 * ty)).rgb), s);
}
vec3 smoothOne(vec3 m) {
  vec2 t = 1.0 / uSize;
  vec3 under = texture2D(tScene, vUv - vec2(0.0, t.y)).rgb;
  vec3 over = texture2D(tScene, vUv + vec2(0.0, t.y)).rgb;
  float c = seenLight(m);
  float d1 = seenLight(under);
  float u1 = seenLight(over);
  if (abs(c - d1) < uDashRule.x && abs(c - u1) < uDashRule.x) return m;
  float d2 = seenLight(texture2D(tScene, vUv - vec2(0.0, 2.0 * t.y)).rgb);
  float u2 = seenLight(texture2D(tScene, vUv + vec2(0.0, 2.0 * t.y)).rgb);
  float s = 1.0;
  float kind = dashKind(d2, d1, c, u1, u2, 1.0);
  if (kind == 0.0) {
    s = -1.0;
    kind = dashKind(d2, d1, c, u1, u2, -1.0);
  }
  if (kind == 0.0) return m;
  if (max(max(c, max(d1, u1)), max(d2, u2)) >= uDashRule.w) return m;
  if (s > 0.0 ? !firGreen(m) : (!firGreen(under) && !firGreen(over))) return m;
  float run = 1.0;
  for (int i = 1; i <= 3; i++) {
    if (run >= uDashRule.z || dashAt(vUv - vec2(float(i) * t.x, 0.0), s) != kind) break;
    run += 1.0;
  }
  for (int i = 1; i <= 3; i++) {
    if (run >= uDashRule.z || dashAt(vUv + vec2(float(i) * t.x, 0.0), s) != kind) break;
    run += 1.0;
  }
  if (run < uDashRule.z) return m;
  vec3 to = kind == 1.0 ? 0.5 * (under + over) : (kind == 2.0 ? under : over);
  return mix(m, to, uDashRule.y);
}`;

type Rgb3 = [number, number, number];

/**
 * The same rule in plain numbers, for the tests: `read(x, y)` gives the picture's light at a place in pixels (a
 * pixel's middle is at a whole number), between pixels as the graphics card reads it; `gain` is 2 to the exposure.
 * Returns the smoothed light of the pixel (x, y). y grows upward, as in the pass. `dot`, where it is given, is the
 * look word `dot`'s rule (lookSettings.smooth.dot); left out, the rule is the plain one to the last bit.
 */
export function smoothOneAt(read: (x: number, y: number) => Rgb3, x: number, y: number, rule: SmoothRule, gain = 1, dot?: DotHold): Rgb3 {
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
  const out = lb < least || lb > most ? a : b;
  // The look word `dot`: beside a bright thing, a pixel made brighter is held to `hold` of the way to the brightest of its five.
  if (dot === undefined) return out;
  const [hold, from, whole] = dotHoldOf(dot);
  const t = Math.min(1, Math.max(0, (most - from) / (whole - from)));
  const bite = t * t * (3 - 2 * t);
  const top = mid + (1 + (hold - 1) * bite) * (most - mid);
  if (!(bite > 0) || seen(out) <= top) return out;
  const want = (top * top) / Math.max(1 - top * top, 1e-4);
  const scale = want / Math.max((0.2126 * out[0] + 0.7152 * out[1] + 0.0722 * out[2]) * gain, 1e-6);
  return [out[0] * scale, out[1] * scale, out[2] * scale];
}

/**
 * The dash rule (SMOOTH_DASH_GLSL) in plain numbers, for the tests: `read(x, y)` gives the picture's light at a
 * pixel, `gain` is 2 to the exposure, y grows upward as in the pass. Returns the light of the pixel (x, y): its own
 * array, the very one read, where the rule leaves it alone.
 */
export function smoothDashAt(read: (x: number, y: number) => Rgb3, x: number, y: number, rule: DashRule, gain = 1): Rgb3 {
  const seen = (c: Rgb3): number => {
    const l = Math.max(0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], 0) * gain;
    return Math.sqrt(l / (1 + l));
  };
  const f = rule.from;
  const kindOf = (d2: number, d1: number, c: number, u1: number, u2: number, s: number): number => {
    const a = s * (c - d1);
    const b = s * (c - u1);
    if (a >= f && b >= f) return 1;
    if (a >= f && Math.abs(b) < 0.5 * f && s * (c - u2) >= f) return 2;
    if (b >= f && Math.abs(a) < 0.5 * f && s * (c - d2) >= f) return 3;
    return 0;
  };
  const kindAt = (px: number, s: number): number => kindOf(seen(read(px, y - 2)), seen(read(px, y - 1)), seen(read(px, y)), seen(read(px, y + 1)), seen(read(px, y + 2)), s);
  const m = read(x, y);
  const under = read(x, y - 1);
  const over = read(x, y + 1);
  const c = seen(m);
  const d1 = seen(under);
  const u1 = seen(over);
  if (Math.abs(c - d1) < f && Math.abs(c - u1) < f) return m;
  const d2 = seen(read(x, y - 2));
  const u2 = seen(read(x, y + 2));
  let s = 1;
  let kind = kindOf(d2, d1, c, u1, u2, 1);
  if (kind === 0) {
    s = -1;
    kind = kindOf(d2, d1, c, u1, u2, -1);
  }
  if (kind === 0) return m;
  if (Math.max(c, d1, u1, d2, u2) >= rule.bright) return m;
  const firGreen = (v: Rgb3): boolean => v[1] >= v[0] && v[1] > rule.green * v[2];
  if (s > 0 ? !firGreen(m) : !firGreen(under) && !firGreen(over)) return m;
  let run = 1;
  for (let i = 1; i <= 3; i += 1) {
    if (run >= rule.run || kindAt(x - i, s) !== kind) break;
    run += 1;
  }
  for (let i = 1; i <= 3; i += 1) {
    if (run >= rule.run || kindAt(x + i, s) !== kind) break;
    run += 1;
  }
  if (run < rule.run) return m;
  const w = rule.weight;
  const to: Rgb3 = kind === 1 ? [0.5 * (under[0] + over[0]), 0.5 * (under[1] + over[1]), 0.5 * (under[2] + over[2])] : kind === 2 ? under : over;
  return [m[0] + (to[0] - m[0]) * w, m[1] + (to[1] - m[1]) * w, m[2] + (to[2] - m[2]) * w];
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
export function keenRuleAt(keen: { strength: number; white: number; dense: { strength: number; white: number }; all?: boolean }, ratio: number): Required<KeenRule> {
  const hold = Number.isFinite(ratio) ? Math.min(1, Math.max(0, ratio - 1)) : 0;
  // The look word keenall (a trial): told to the pass in the same number, as the hold and KEEN_ALL more.
  return { strength: keen.strength + (keen.dense.strength - keen.strength) * hold, white: keen.white + (keen.dense.white - keen.white) * hold, hold: keen.all ? hold + KEEN_ALL : hold };
}

/**
 * What is added to a rule's hold (0 to 1) where keen is laid on the smoothed places too (the look word `keenall`).
 * The pass has one number for both: over 1.5 it is the word, and the hold is that number less this.
 */
export const KEEN_ALL = 2;

/** Whether a rule's hold tells the word keenall. */
export function keenAllOf(hold: number | undefined): boolean {
  return (hold ?? 0) > 1.5;
}

/** A rule's hold as the rule reads it, 0 to 1, with or without the word keenall. */
export function keenHoldOf(hold: number | undefined): number {
  return keenAllOf(hold) ? (hold ?? 0) - KEEN_ALL : (hold ?? 0);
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
/** Whether the rule tells the look word keenall: keen on the places the smoothing has changed too. */
bool keenAll(vec3 rule) {
  return rule.z > 1.5;
}
vec3 keen(vec3 m, vec3 rule) {
  float hold = keenAll(rule) ? rule.z - 2.0 : rule.z;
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
  if (hold > 0.0) top = mix(most, vec3(max(most.r, max(most.g, most.b))), hold);
  vec3 pull = -sqrt(clamp(min(least, 1.0 - top) / max(most, 1e-4), 0.0, 1.0)) * rule.x * 0.2;
  vec3 seen = max((mid + (s + w + e + n) * pull) / (1.0 + 4.0 * pull), 0.0);
  // And no pixel is pushed darker than the darkest of its five.
  if (hold > 0.0) seen = mix(seen, max(seen, least), hold);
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
  const dense = keenHoldOf(rule.hold);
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
