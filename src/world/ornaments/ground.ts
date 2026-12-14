// The door's ground as the picture shows it. The page's finish (src/core/renderer.ts, FINISH_FRAG) stands between
// what a scene draws and what the picture holds: the balance, the tone curve, the grade and the display's own
// encoding. A ground handed to the scene as its colour comes out another colour (3E3D45 came out 50 to 56 where 62,
// 61, 69 was asked). So the door asks for the straight finish (no glow, no vignette, no grain) and hands the scene
// the colour that this finish turns INTO the ground asked for.
//
// `finished` is the straight finish in plain numbers, the same sums as the shader's, in its order; `sceneFor` is
// its way back. tests/world-ground.test.ts holds the two against each other and against the shader's own numbers.
import { pow } from '../../core/exact';
import { defaultLook, type Look } from '../../core/renderer';

type Rgb = readonly [number, number, number];

const luma = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number): number => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** The shader's filmic curve: scene-linear in, display-linear out. */
const curve = (x: number): number => clamp01((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14));
/** The display's own encoding, and its way back. */
export const toDisplay = (c: number): number => (c >= 0.0031308 ? 1.055 * pow(Math.max(c, 0), 1 / 2.4) - 0.055 : c * 12.92);
export const fromDisplay = (v: number): number => (v <= 0.04045 ? v / 12.92 : pow((v + 0.055) / 1.055, 2.4));

/** What the straight finish makes of a scene's colour (linear): the picture's own, 0 to 1, before the dither. */
export function finished(scene: Rgb, look: Look = defaultLook): [number, number, number] {
  const e = pow(2, look.exposure);
  const col: [number, number, number] = [scene[0] * e * (1 + look.warmth), scene[1] * e, scene[2] * e * (1 - look.warmth)];
  // The tone curve: part of it on each colour alone, part on the brightness alone.
  const l = luma(col);
  const cl = curve(l);
  const far = smooth(0.8, 6, l);
  const mapped = col.map((x) => {
    const byLuma = x * (cl / Math.max(l, 1e-5));
    return curve(x) + (clamp01(byLuma + (cl - byLuma) * far) - curve(x)) * 0.35;
  }) as [number, number, number];
  // The grade: saturation about the brightness, contrast about mid grey.
  const m = luma(mapped);
  return mapped.map((x) => toDisplay(clamp01(pow(Math.max(m + (x - m) * look.saturation, 0), look.contrast) * pow(0.18, 1 - look.contrast)))) as [number, number, number];
}

/**
 * The scene's colour (linear) that the straight finish turns into `display` (0 to 1). Found by steps, each
 * weighing every colour by how far the finish left it from the one asked; where the picture cannot hold the colour
 * (a 0 or a 1 the curve never reaches) the nearest it can.
 */
export function sceneFor(display: Rgb, look: Look = defaultLook): [number, number, number] {
  const want = display.map((v) => Math.max(fromDisplay(clamp01(v)), 1e-6));
  const x: [number, number, number] = [want[0]!, want[1]!, want[2]!];
  for (let step = 0; step < 200; step += 1) {
    const got = finished(x, look).map((v) => Math.max(fromDisplay(v), 1e-6));
    let off = 0;
    for (let k = 0; k < 3; k += 1) {
      const by = want[k]! / got[k]!;
      off = Math.max(off, Math.abs(by - 1));
      x[k] = Math.min(64, Math.max(1e-7, x[k]! * pow(by, 0.7)));
    }
    if (off < 1e-9) break;
  }
  return x;
}

/** Six digits to a colour of the picture, 0 to 1 each. */
export function hexDisplay(hex: string): [number, number, number] {
  const n = parseInt(hex, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** The six digits of the picture's colour that the straight finish makes of a scene's colour. */
export function finishedHex(scene: Rgb, look: Look = defaultLook): string {
  return finished(scene, look).map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}
