import { describe, expect, it } from 'vitest';
import * as exact from '../src/core/exact';
import { EXACT } from '../src/core/exact';
import { hash01 } from '../src/core/random';
import { MATHS_INPUTS, mathsMarks } from '../src/scenes/fingerprint';

const sources = import.meta.glob('../src/**/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const sourceText = new Map(Object.entries(sources).map(([path, text]) => [path.replace(/^\.\.\//, ''), text]));

/** How far a is from b, as a share of b. */
const off = (a: number, b: number): number => Math.abs(a - b) / Math.max(Math.abs(b), Number.MIN_VALUE);
const u = (i: number, k: number): number => hash01(i, k, 91);
const N = 20000;

describe('the exact maths', () => {
  // The built-in functions are right to the last digit or the one before it, so a function of ours that stays
  // this close to them is right too. MEASURED Dec 10, 2026 on Node 20: sine, cosine, exp and log within 2.3 parts
  // in 10^16, the arc functions, the tangent and the length within 6.8, a power within 22.
  const near: [string, number, (i: number) => [number, number]][] = [
    ['sin', 5e-16, (i) => [exact.sin((u(i, 1) - 0.5) * 200), Math.sin((u(i, 1) - 0.5) * 200)]],
    ['cos', 5e-16, (i) => [exact.cos((u(i, 2) - 0.5) * 200), Math.cos((u(i, 2) - 0.5) * 200)]],
    ['tan', 1e-15, (i) => [exact.tan((u(i, 3) - 0.5) * 200), Math.tan((u(i, 3) - 0.5) * 200)]],
    ['atan', 1e-15, (i) => [exact.atan((u(i, 4) - 0.5) * 40), Math.atan((u(i, 4) - 0.5) * 40)]],
    ['atan2', 1e-15, (i) => [exact.atan2((u(i, 5) - 0.5) * 20, (u(i, 6) - 0.5) * 20), Math.atan2((u(i, 5) - 0.5) * 20, (u(i, 6) - 0.5) * 20)]],
    ['asin', 1e-15, (i) => [exact.asin(u(i, 7) * 2 - 1), Math.asin(u(i, 7) * 2 - 1)]],
    ['acos', 1e-15, (i) => [exact.acos(u(i, 8) * 2 - 1), Math.acos(u(i, 8) * 2 - 1)]],
    ['exp', 5e-16, (i) => [exact.exp((u(i, 9) - 0.5) * 40), Math.exp((u(i, 9) - 0.5) * 40)]],
    ['log', 5e-16, (i) => [exact.log(u(i, 10) * 1000 + 1e-9), Math.log(u(i, 10) * 1000 + 1e-9)]],
    ['pow of a share', 4e-15, (i) => [exact.pow(u(i, 11), 0.3 + u(i, 12) * 3), Math.pow(u(i, 11), 0.3 + u(i, 12) * 3)]],
    ['pow of a larger number', 4e-15, (i) => [exact.pow(u(i, 11) * 50, 0.3 + u(i, 12) * 3), Math.pow(u(i, 11) * 50, 0.3 + u(i, 12) * 3)]],
    ['hypot', 1e-15, (i) => [exact.hypot((u(i, 13) - 0.5) * 8, (u(i, 14) - 0.5) * 8, (u(i, 15) - 0.5) * 8), Math.hypot((u(i, 13) - 0.5) * 8, (u(i, 14) - 0.5) * 8, (u(i, 15) - 0.5) * 8)]],
  ];
  for (const [name, bound, both] of near) {
    it(`${name} stays within ${bound} of the built-in function`, () => {
      let worst = 0;
      for (let i = 0; i < N; i++) {
        const [ours, theirs] = both(i);
        worst = Math.max(worst, off(ours, theirs));
      }
      expect(worst).toBeLessThan(bound);
    });
  }

  it('holds for large angles, tiny numbers and both ends of a range', () => {
    for (let i = 0; i < 4000; i++) {
      const x = (u(i, 20) - 0.5) * 2e5;
      expect(off(exact.sin(x), Math.sin(x)), `sin ${x}`).toBeLessThan(1e-11);
      expect(off(exact.cos(x), Math.cos(x)), `cos ${x}`).toBeLessThan(1e-11);
      const small = u(i, 21) * 1e-6;
      expect(off(exact.sin(small), Math.sin(small)), `sin ${small}`).toBeLessThan(5e-16);
      expect(off(exact.atan(small), Math.atan(small)), `atan ${small}`).toBeLessThan(1e-15);
      expect(off(exact.log(1 + small), Math.log(1 + small)), `log ${1 + small}`).toBeLessThan(1e-15);
      expect(off(exact.exp(small), Math.exp(small)), `exp ${small}`).toBeLessThan(5e-16);
    }
    for (const x of [1e-300, 5e-324, 1e-10, 0.5, 1, 2, 10, 1e10, 1e300, Number.MAX_VALUE]) {
      expect(off(exact.log(x), Math.log(x)), `log ${x}`).toBeLessThan(5e-16);
    }
    for (const x of [-745, -700, -1, 1, 100, 700, 709.7]) {
      expect(off(exact.exp(x), Math.exp(x)), `exp ${x}`).toBeLessThan(1e-15);
    }
  });

  it('gives the plain answers exactly', () => {
    expect(exact.sin(0)).toBe(0);
    expect(Object.is(exact.sin(-0), -0)).toBe(true);
    expect(exact.cos(0)).toBe(1);
    expect(exact.tan(0)).toBe(0);
    expect(Object.is(exact.tan(-0), -0)).toBe(true);
    expect(Object.is(exact.atan(-0), -0)).toBe(true);
    expect(exact.atan(0)).toBe(0);
    expect(exact.atan(Infinity)).toBe(Math.PI / 2);
    expect(exact.atan(-Infinity)).toBe(-Math.PI / 2);
    expect(exact.atan(1)).toBeCloseTo(Math.PI / 4, 15);
    expect(exact.asin(0)).toBe(0);
    expect(exact.asin(1)).toBe(Math.PI / 2);
    expect(exact.asin(-1)).toBe(-Math.PI / 2);
    expect(exact.acos(1)).toBe(0);
    expect(exact.acos(-1)).toBe(Math.PI);
    expect(exact.acos(0)).toBe(Math.PI / 2);
    expect(exact.exp(0)).toBe(1);
    expect(exact.exp(-Infinity)).toBe(0);
    expect(exact.exp(Infinity)).toBe(Infinity);
    expect(exact.log(1)).toBe(0);
    expect(exact.log(0)).toBe(-Infinity);
    expect(exact.log(Infinity)).toBe(Infinity);
    expect(exact.hypot(3, 4)).toBe(5);
    expect(exact.hypot(2, 3, 6)).toBe(7);
    expect(exact.hypot(0, 0, 0)).toBe(0);
  });

  it('gives whole powers by multiplying, so they are exact', () => {
    for (let n = 0; n <= 60; n++) expect(exact.pow(2, n), `2 to the ${n}`).toBe(Number(1n << BigInt(n)));
    expect(exact.pow(2, -3)).toBe(0.125);
    expect(exact.pow(3, 4)).toBe(81);
    expect(exact.pow(-2, 3)).toBe(-8);
    expect(exact.pow(10, 15)).toBe(1e15);
    expect(exact.pow(7, 0)).toBe(1);
    expect(exact.pow(NaN, 0)).toBe(1); // anything to the power 0 is 1, as with the built-in function
    expect(exact.pow(0, 0)).toBe(1);
    expect(exact.pow(0, 2)).toBe(0);
    expect(exact.pow(0, 1.5)).toBe(0);
    expect(exact.pow(0, -1.5)).toBe(Infinity);
    expect(exact.pow(1, 123.456)).toBe(1);
    expect(exact.pow(4, 0.5)).toBeCloseTo(2, 15);
  });

  it('puts an angle in the right quarter', () => {
    const at: [number, number, number][] = [
      [0, 1, 0],
      [1, 1, Math.PI / 4],
      [1, 0, Math.PI / 2],
      [1, -1, (3 * Math.PI) / 4],
      [0, -1, Math.PI],
      [-1, -1, (-3 * Math.PI) / 4],
      [-1, 0, -Math.PI / 2],
      [-1, 1, -Math.PI / 4],
    ];
    for (const [y, x, angle] of at) expect(exact.atan2(y, x), `atan2(${y}, ${x})`).toBeCloseTo(angle, 15);
    expect(Object.is(exact.atan2(-0, 1), -0)).toBe(true);
    expect(exact.atan2(-0, -1)).toBe(-Math.PI);
    expect(exact.atan2(0, 0)).toBe(0);
    expect(exact.atan2(Infinity, Infinity)).toBe(Math.PI / 4);
    expect(exact.atan2(-Infinity, -Infinity)).toBe((-3 * Math.PI) / 4);
    expect(exact.atan2(1, Infinity)).toBe(0);
    expect(exact.atan2(1, -Infinity)).toBe(Math.PI);
    // Each quarter turn of the sine and the cosine, by the angle's own quarter.
    for (let k = -9; k <= 9; k++) {
      const x = 0.3 + (k * Math.PI) / 2;
      expect(exact.sin(x), `sin, quarter ${k}`).toBeCloseTo(Math.sin(x), 14);
      expect(exact.cos(x), `cos, quarter ${k}`).toBeCloseTo(Math.cos(x), 14);
    }
  });

  it('answers what has no answer with not-a-number, as the built-in functions do', () => {
    for (const f of [exact.sin, exact.cos, exact.tan]) {
      expect(f(NaN)).toBeNaN();
      expect(f(Infinity)).toBeNaN();
      expect(f(-Infinity)).toBeNaN();
    }
    expect(exact.atan(NaN)).toBeNaN();
    expect(exact.atan2(NaN, 1)).toBeNaN();
    expect(exact.atan2(1, NaN)).toBeNaN();
    expect(exact.asin(1.0000001)).toBeNaN();
    expect(exact.asin(NaN)).toBeNaN();
    expect(exact.acos(-1.0000001)).toBeNaN();
    expect(exact.exp(NaN)).toBeNaN();
    expect(exact.log(-1)).toBeNaN();
    expect(exact.log(NaN)).toBeNaN();
    expect(exact.pow(NaN, 2)).toBeNaN();
    expect(exact.pow(2, NaN)).toBeNaN();
    expect(exact.pow(-8, 1 / 3)).toBeNaN();
  });

  it('gives the numbers it gave when they were pinned', () => {
    // Every bit of each function over fixed inputs, pinned Dec 10, 2026 on Node 20.20.2. `npm run determinism`
    // asks the page for the same marks. If this fails on a new engine and no code here changed, the functions are
    // not the same number everywhere after all: find out which step differs before pinning anything again.
    expect(MATHS_INPUTS).toBe(2000);
    expect(mathsMarks()).toEqual({
      sin: 'aea08a529421b1b8',
      cos: 'b3fd4b2566f4dae7',
      tan: '3d5ff625b03bb085',
      atan: '18ddb72db0a1b2fd',
      atan2: 'c6b038c09943eae8',
      asin: 'bdb31465cec5196f',
      acos: '8cc6b2d05dca10e8',
      exp: '57f117dc5a765f22',
      log: '9614b5f56af80911',
      pow: '261522706eb0a27c',
      hypot: 'c509422f0d6cf3f7',
    });
    expect(Object.keys(mathsMarks()).sort()).toEqual(Object.keys(EXACT).sort());
  });
});

/** A file's code with its comments taken out, line numbers kept. */
function codeOf(text: string): string[] {
  const noBlocks = text.replace(/\/\*[\s\S]*?\*\//g, (block) => block.replace(/[^\n]/g, ' '));
  return noBlocks.split('\n').map((line) => line.replace(/\/\/.*$/, ''));
}

// What a browser may round its own way (the language standard calls these implementation-approximated), and
// the power sign, which is the same function.
const LOOSE = /Math\.(sin|cos|tan|asin|acos|atan2|atan|sinh|cosh|tanh|asinh|acosh|atanh|exp|expm1|log1p|log10|log2|log|pow|cbrt|hypot)\b|\*\*/;

// Files that only reach a pixel: they draw, light or aim the camera and decide no place. Each may keep the
// built-in functions. A file leaves this list when it starts to decide where something goes.
const DRAWING_ONLY = [
  'src/core/sampler.ts', // where in the pixel, on the lens and in the shutter a sample falls
  'src/film/lens.ts', // a lens's angle of view
  'src/scenes/blockout.ts', // the first view's camera and the room's brightness
  'src/scenes/framing.ts', // where the camera stands and what its lens is in a window of a size
  'src/scenes/testScene.ts', // the Phase 0 test scene
  'src/ui/land.ts', // how the ring under the mouse and the line to it are drawn; the scene names the place (listed by the lead at the seventieth cut, Dec 18)
  'src/ui/tiles.ts', // what a tile's picture is multiplied by to show a colour (listed by the lead at the fifty-first cut, Dec 16)
  'src/world/lights/standin.ts', // how bright a bulb is at a moment
  'src/world/ornaments/glints.ts', // how bright a ball's flash stands at a moment (listed by the lead at the fifty-first cut, Dec 16)
  'src/world/tree/standin.ts', // the shape and shade of a stand-in twig
];

describe('what decides a place', () => {
  it('calls none of the functions a browser may round its own way', () => {
    const found: string[] = [];
    for (const [path, text] of sourceText) {
      if (DRAWING_ONLY.includes(path)) continue;
      codeOf(text).forEach((line, i) => {
        if (LOOSE.test(line)) found.push(`${path}:${i + 1}: ${line.trim()}`);
      });
    }
    expect(found).toEqual([]);
  });

  it('keeps the list of drawing-only files honest', () => {
    for (const path of DRAWING_ONLY) {
      const text = sourceText.get(path);
      expect(text, `${path} is on the list and does not exist`).toBeDefined();
      // A file that no longer calls one of them has no business on the list.
      expect(codeOf(text ?? '').some((line) => LOOSE.test(line)), `${path} calls none of them any more`).toBe(true);
    }
    // The files that do decide a place are not on it.
    for (const path of ['src/core/exact.ts', 'src/core/random.ts', 'src/app/design.ts', 'src/scenes/placing.ts', 'src/scenes/themes.ts', 'src/scenes/trees.ts', 'src/scenes/fingerprint.ts', 'src/world/tree/grow.ts', 'src/world/lights/strand.ts', 'src/world/trim/standin.ts', 'src/world/ornaments/standin.ts']) {
      expect(sourceText.has(path), path).toBe(true);
      expect(DRAWING_ONLY, path).not.toContain(path);
    }
  });

  it('builds the exact maths from sums, products, quotients, square roots and whole number steps alone', () => {
    const allowed = new Set(['sqrt', 'round', 'trunc', 'PI', 'LN2', 'SQRT2']);
    const used = new Set<string>();
    for (const line of codeOf(sourceText.get('src/core/exact.ts') ?? '')) {
      for (const m of line.matchAll(/Math\.(\w+)/g)) used.add(m[1]!);
    }
    expect(used.size).toBeGreaterThan(0);
    expect([...used].filter((name) => !allowed.has(name))).toEqual([]);
  });

  it('finds a planted call, so the scan itself works', () => {
    expect(codeOf('const a = Math.sin(x); // fine').some((l) => LOOSE.test(l))).toBe(true);
    expect(codeOf('const a = b ** 2;').some((l) => LOOSE.test(l))).toBe(true);
    expect(codeOf('const a = Math.log2(8);').some((l) => LOOSE.test(l))).toBe(true);
    expect(codeOf('/** Math.sin(x) and 2 ** 3 in a comment */\nconst a = exact.sin(x); // Math.cos(x)').some((l) => LOOSE.test(l))).toBe(false);
    expect(codeOf('const a = Math.sqrt(x) + Math.round(y) * 2;').some((l) => LOOSE.test(l))).toBe(false);
  });
});
