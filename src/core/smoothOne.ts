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
