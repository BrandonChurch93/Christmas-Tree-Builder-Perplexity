// Sample positions for one computed frame: where in the pixel, where on the lens, when in the shutter.
// Every value depends only on the sample index and the count, so a frame renders the same alone or in a run.

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = ['sampler'] as const;

/** Radical inverse of i in the given base, in [0, 1). */
export function halton(i: number, base: number): number {
  let f = 1;
  let r = 0;
  let n = i;
  while (n > 0) {
    f /= base;
    r += f * (n % base);
    n = Math.floor(n / base);
  }
  return r;
}

/** Offset inside the pixel for sample i of n, each axis in [-0.5, 0.5). One sample sits at the centre. */
export function pixelJitter(i: number, n: number): [number, number] {
  if (n <= 1) return [0, 0];
  return [halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5];
}

/** Point on the unit disc for sample i of n (Shirley's concentric map). One sample sits at the centre. */
export function lensSample(i: number, n: number): [number, number] {
  if (n <= 1) return [0, 0];
  const a = 2 * halton(i + 1, 5) - 1;
  const b = 2 * halton(i + 1, 7) - 1;
  if (a === 0 && b === 0) return [0, 0];
  let r: number;
  let phi: number;
  if (Math.abs(a) > Math.abs(b)) {
    r = a;
    phi = (Math.PI / 4) * (b / a);
  } else {
    r = b;
    phi = Math.PI / 2 - (Math.PI / 4) * (a / b);
  }
  return [r * Math.cos(phi), r * Math.sin(phi)];
}

/** Moment inside the open shutter for sample i of n, in [0, 1). Stratified, in a scrambled order. */
export function shutterSample(i: number, n: number): number {
  if (n <= 1) return 0.5;
  // Walk the strata with a stride coprime to n so neighbouring samples are far apart in time.
  let stride = Math.max(1, Math.round(n * 0.6180339887));
  while (gcd(stride, n) !== 1) stride++;
  const slot = (i * stride) % n;
  return (slot + 0.5) / n;
}

function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}
