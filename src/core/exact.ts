// Exact maths: the same number in every browser (kit/02-SUBJECT.md, Consistency; kit/05-ARCHITECTURE.md, Determinism).
//
// A browser must give + - * / and the square root to the last digit, so those are the same number everywhere.
// It need not for sine, cosine, powers and the like, and they do differ: MEASURED Dec 10, 2026, headless Chromium 159
// and Node 20 gave a different last digit for 143 to 936 of 4,000 inputs, and the same theme then hung an ornament
// one hang point over. So everything that decides a place (the grower, the strand, the trimmings, the placing rule)
// takes the functions in this file. Each is built only from + - * / and the square root, with whole number steps
// (round, trunc, the remainder) that are exact too, so its result is the same number on every machine.
//
// They agree with the built-in functions to a few parts in 10^16 (tests/exact.test.ts). They are not rounded to the
// nearest number, and need not be: what matters is that everyone gets the same one. Drawing code that only reaches
// a pixel may keep the built-in functions.

const HALF_PI = Math.PI / 2;
const QUARTER_PI = Math.PI / 4;

// Half of pi and the logarithm of 2, each cut in two: the first 32 bits, and the rest. A whole number of up to
// 21 bits times the first part is exact, so taking whole turns or whole doublings off a number loses nothing.
const PIO2_HI = 1.5707963267341256;
const PIO2_LO = 6.077100506506192e-11;
const LN2_HI = 0.6931471803691238;
const LN2_LO = 1.9082149292705877e-10;
const TWO_OVER_PI = 2 / Math.PI;
const ONE_OVER_LN2 = 1 / Math.LN2;

/** Which quarter turn the last reduced angle fell in, 0 to 3. */
let quarter = 0;

/** Takes whole quarter turns off an angle. What is left lies between minus and plus an eighth of a turn. */
function reduce(x: number): number {
  const k = Math.round(x * TWO_OVER_PI);
  quarter = ((k % 4) + 4) % 4;
  return x - k * PIO2_HI - k * PIO2_LO;
}

// The series of the sine and the cosine, summed from the small end. On an eighth of a turn the terms left out are
// under 1 part in 10^18.
function sineOf(r: number): number {
  const z = r * r;
  let p = 1 / 355687428096000;
  p = p * z - 1 / 1307674368000;
  p = p * z + 1 / 6227020800;
  p = p * z - 1 / 39916800;
  p = p * z + 1 / 362880;
  p = p * z - 1 / 5040;
  p = p * z + 1 / 120;
  p = p * z - 1 / 6;
  return r + r * z * p;
}

function cosineOf(r: number): number {
  const z = r * r;
  let p = -1 / 6402373705728000;
  p = p * z + 1 / 20922789888000;
  p = p * z - 1 / 87178291200;
  p = p * z + 1 / 479001600;
  p = p * z - 1 / 3628800;
  p = p * z + 1 / 40320;
  p = p * z - 1 / 720;
  p = p * z + 1 / 24;
  p = p * z - 1 / 2;
  return 1 + z * p;
}

/** The sine of an angle in radians. */
export function sin(x: number): number {
  if (!Number.isFinite(x)) return NaN;
  if (x === 0) return x; // keeps the sign of a zero, as the built-in function does
  const r = reduce(x);
  if (quarter === 0) return sineOf(r);
  if (quarter === 1) return cosineOf(r);
  if (quarter === 2) return -sineOf(r);
  return -cosineOf(r);
}

/** The cosine of an angle in radians. */
export function cos(x: number): number {
  if (!Number.isFinite(x)) return NaN;
  const r = reduce(x);
  if (quarter === 0) return cosineOf(r);
  if (quarter === 1) return -sineOf(r);
  if (quarter === 2) return -cosineOf(r);
  return sineOf(r);
}

/** The tangent of an angle in radians. */
export function tan(x: number): number {
  return sin(x) / cos(x);
}

/** The arc tangent of a number from 0 to 1: the angle is halved twice, then the series is summed. */
function atanUnit(a: number): number {
  let t = a / (1 + Math.sqrt(1 + a * a));
  t = t / (1 + Math.sqrt(1 + t * t));
  const z = t * t;
  let p = -1 / 23;
  p = p * z + 1 / 21;
  p = p * z - 1 / 19;
  p = p * z + 1 / 17;
  p = p * z - 1 / 15;
  p = p * z + 1 / 13;
  p = p * z - 1 / 11;
  p = p * z + 1 / 9;
  p = p * z - 1 / 7;
  p = p * z + 1 / 5;
  p = p * z - 1 / 3;
  p = p * z + 1;
  return 4 * (t * p);
}

/** The arc tangent, between minus and plus a quarter turn. */
export function atan(x: number): number {
  if (x !== x) return NaN;
  if (x === 0) return x;
  const a = x < 0 ? -x : x;
  const r = a > 1 ? HALF_PI - atanUnit(1 / a) : atanUnit(a);
  return x < 0 ? -r : r;
}

const isNegative = (v: number): boolean => v < 0 || (v === 0 && 1 / v < 0);

/** The angle of the point (x, y) from the x axis, between minus and plus half a turn. */
export function atan2(y: number, x: number): number {
  if (x !== x || y !== y) return NaN;
  if (y === 0) {
    if (!isNegative(x)) return y;
    return isNegative(y) ? -Math.PI : Math.PI;
  }
  if (x === 0) return y > 0 ? HALF_PI : -HALF_PI;
  const xFar = x === Infinity || x === -Infinity;
  const yFar = y === Infinity || y === -Infinity;
  if (xFar && yFar) {
    const a = x > 0 ? QUARTER_PI : 3 * QUARTER_PI;
    return y > 0 ? a : -a;
  }
  if (yFar) return y > 0 ? HALF_PI : -HALF_PI;
  if (xFar) {
    if (x > 0) return y > 0 ? 0 : -0;
    return y > 0 ? Math.PI : -Math.PI;
  }
  const a = atan(y / x);
  if (x > 0) return a;
  return y > 0 ? a + Math.PI : a - Math.PI;
}

/** The arc sine, between minus and plus a quarter turn. */
export function asin(x: number): number {
  if (!(x >= -1 && x <= 1)) return NaN;
  return atan2(x, Math.sqrt((1 - x) * (1 + x)));
}

/** The arc cosine, between 0 and half a turn. */
export function acos(x: number): number {
  if (!(x >= -1 && x <= 1)) return NaN;
  return atan2(Math.sqrt((1 - x) * (1 + x)), x);
}

/** 2 to a whole power, exact wherever the answer is a number the machine can hold. */
function twoTo(n: number): number {
  let s = 1;
  let p = n < 0 ? 0.5 : 2;
  let e = n < 0 ? -n : n;
  while (e > 0) {
    if (e % 2 === 1) s *= p;
    e = Math.trunc(e / 2);
    if (e > 0) p *= p;
  }
  return s;
}

/** e to the power x. */
export function exp(x: number): number {
  if (x !== x) return NaN;
  if (x > 710) return Infinity;
  if (x < -746) return 0;
  const k = Math.round(x * ONE_OVER_LN2);
  const r = x - k * LN2_HI - k * LN2_LO;
  let p = 1 / 20922789888000;
  p = p * r + 1 / 1307674368000;
  p = p * r + 1 / 87178291200;
  p = p * r + 1 / 6227020800;
  p = p * r + 1 / 479001600;
  p = p * r + 1 / 39916800;
  p = p * r + 1 / 3628800;
  p = p * r + 1 / 362880;
  p = p * r + 1 / 40320;
  p = p * r + 1 / 5040;
  p = p * r + 1 / 720;
  p = p * r + 1 / 120;
  p = p * r + 1 / 24;
  p = p * r + 1 / 6;
  p = p * r + 1 / 2;
  p = p * r + 1;
  p = p * r + 1;
  const half = Math.trunc(k / 2);
  return p * twoTo(half) * twoTo(k - half);
}

const bits = new DataView(new ArrayBuffer(8));

/** The natural logarithm. */
export function log(x: number): number {
  if (x !== x || x < 0) return NaN;
  if (x === 0) return -Infinity;
  if (x === Infinity) return Infinity;
  let m = x;
  let e = 0;
  if (m < 2.2250738585072014e-308) {
    m *= 18014398509481984; // 2 to the 54th, exact
    e = -54;
  }
  // Cut the number into a whole power of 2 and a part from 1 to 2, by its own bits.
  bits.setFloat64(0, m);
  const high = bits.getUint32(0);
  e += ((high >>> 20) & 0x7ff) - 1023;
  bits.setUint32(0, (high & 0x000fffff) | 0x3ff00000);
  m = bits.getFloat64(0);
  if (m > Math.SQRT2) {
    m *= 0.5;
    e += 1;
  }
  const s = (m - 1) / (m + 1);
  const z = s * s;
  let p = 1 / 23;
  p = p * z + 1 / 21;
  p = p * z + 1 / 19;
  p = p * z + 1 / 17;
  p = p * z + 1 / 15;
  p = p * z + 1 / 13;
  p = p * z + 1 / 11;
  p = p * z + 1 / 9;
  p = p * z + 1 / 7;
  p = p * z + 1 / 5;
  p = p * z + 1 / 3;
  p = p * z + 1;
  return e * LN2_HI + (2 * s * p + e * LN2_LO);
}

/** x to the power y. A whole power is made by multiplying; any other needs x to be 0 or more. */
export function pow(x: number, y: number): number {
  if (y === 0) return 1;
  if (x !== x || y !== y) return NaN;
  const n = y < 0 ? -y : y;
  if (Number.isInteger(y) && n <= 1024) {
    let s = 1;
    let p = x;
    let e = n;
    while (e > 0) {
      if (e % 2 === 1) s *= p;
      e = Math.trunc(e / 2);
      if (e > 0) p *= p;
    }
    return y < 0 ? 1 / s : s;
  }
  if (x < 0) return NaN;
  if (x === 0) return y > 0 ? 0 : Infinity;
  return exp(y * log(x));
}

/** The length of the line from the origin to (a, b, c). */
export function hypot(a: number, b: number, c = 0): number {
  return Math.sqrt(a * a + b * b + c * c);
}

/** Every function of this file by name, for the checks that compare one machine with another. */
export const EXACT = { sin, cos, tan, atan, atan2, asin, acos, exp, log, pow, hypot } as const;
