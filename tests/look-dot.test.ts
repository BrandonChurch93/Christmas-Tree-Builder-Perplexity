// The look word `dot` (row 139, decision (474)): a hold in the smoothing of a one-sample frame. The smoothing blurs
// the light as it is, so a dark pixel beside a bulb takes light that clips to the bulb's cream and a bulb of three
// pixels stands as a tile of four. With the word no pixel beside a bright thing is made brighter than it was.
// Kept under the word all (decision (486)); without the word the finish's text is the same to the letter.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { SMOOTH_ONE_DOT_GLSL, SMOOTH_ONE_GLSL, dotHoldOf, otherFinishText, smoothOneAt } from '../src/core/smoothOne';

type Rgb3 = [number, number, number];
const rule = lookSettings.smooth;
const D = lookSettings.smooth.dot;

const off = (): void => {
  for (const word of ['fraser', 'room', 'lights', 'dot', ...LOOK_WITH_ALL] as const) setLook(word, false);
};

afterEach(off);

/** A picture from a rule for a pixel's light, read between pixels as a graphics card reads it. */
function picture(of: (x: number, y: number) => Rgb3): (x: number, y: number) => Rgb3 {
  return (x, y) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const a = of(x0, y0);
    const b = of(x0 + 1, y0);
    const c = of(x0, y0 + 1);
    const d = of(x0 + 1, y0 + 1);
    return [0, 1, 2].map((i) => a[i]! * (1 - fx) * (1 - fy) + b[i]! * fx * (1 - fy) + c[i]! * (1 - fx) * fy + d[i]! * fx * fy) as Rgb3;
  };
}
const light = (c: Rgb3): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** A bulb of three pixels by three, many times white and warm, on dark needles. */
const BULB: Rgb3 = [6, 4.2, 2];
const NEEDLES: Rgb3 = [0.03, 0.05, 0.02];
const bulb = picture((x, y) => (Math.abs(x - 10) <= 1 && Math.abs(y - 10) <= 1 ? BULB : NEEDLES));
/** The ring of pixels round the bulb, and the bulb's own. */
const RING: [number, number][] = [];
const OWN: [number, number][] = [];
for (let y = 7; y <= 13; y++) for (let x = 7; x <= 13; x++) (Math.abs(x - 10) <= 1 && Math.abs(y - 10) <= 1 ? OWN : RING).push([x, y]);

describe('the smoothing of a one-sample frame holds what it adds beside a bright thing, behind the word dot', () => {
  it('is kept: off with no word, on under the word all as its nineteenth, and off again by -dot (decision (486), point 3 (b))', () => {
    expect(LOOK_TRIALS).toContain('dot');
    expect(LOOK_KEPT).not.toContain('dot');
    // The pin was 37; the word nearfill is the thirty-eighth (decision (861), point 7).
    // The pin was 38; restneedle, roundblade and bladegreen are the thirty-ninth to the forty-first (decisions (909), point 4 and (910), point 2).
    // The pin was 41; toplay is the forty-second (decision (931), point 1).
    // The pin was 42; glowlast is the forty-third (decision (940), point 3).
    // The pin was 43; paleline is the forty-fourth (decision (946), point 3).
    // The pin was 51; limbbark is the fifty-second (decision (1047), point 5).
    expect(LOOK_WITH_ALL).toHaveLength(62);
    expect(LOOK_WITH_ALL[18]).toBe('dot');
    expect(lookOn('dot')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('dot')).toBe(true);
    off();
    lookFromAddress('?look=all,-dot');
    expect(lookOn('dot')).toBe(false);
    off();
    lookFromAddress('?look=dot');
    expect(lookOn('dot')).toBe(true);
  });

  it('holds its numbers: no pixel beside a bright thing is made brighter, and a bright thing is from half of white', () => {
    expect(D).toEqual({ hold: 0, bright: [0.5, 1] });
    const [hold, from, whole] = dotHoldOf(D);
    expect(hold).toBe(0);
    expect(from).toBeCloseTo(Math.sqrt(0.5 / 1.5), 12);
    expect(whole).toBeCloseTo(Math.sqrt(0.5), 12);
  });
});

describe('the word dot in the rule (its twin in plain numbers)', () => {
  it('without the word the rule is the plain one: the smoothing lifts the pixels round a bulb to many times their light', () => {
    let lifted = 0;
    for (const [x, y] of RING) {
      const plain = smoothOneAt(bulb, x, y, rule);
      if (light(plain) > light(bulb(x, y)) * 4) lifted++;
    }
    // The tile: pixels of the ring that the plain rule lifts to four times their light and over.
    expect(lifted).toBeGreaterThanOrEqual(8);
  });

  it('with the word no pixel beside the bulb is made brighter than it was', () => {
    for (const [x, y] of RING) {
      const held = smoothOneAt(bulb, x, y, rule, 1, D);
      expect(light(held)).toBeLessThanOrEqual(light(bulb(x, y)) * (1 + 1e-9));
    }
  });

  it('a pixel the smoothing makes darker is as the plain rule has it: the bulb gives its rim to the dark as before', () => {
    let darker = 0;
    for (const [x, y] of OWN) {
      const plain = smoothOneAt(bulb, x, y, rule);
      if (light(plain) < light(bulb(x, y))) darker++;
      expect(smoothOneAt(bulb, x, y, rule, 1, D)).toEqual(plain);
    }
    expect(darker).toBeGreaterThan(0);
  });

  it('a held pixel keeps the colour the smoothing gave it, dimmer', () => {
    // The pixel of the ring that the plain rule lifts most.
    const [x, y] = RING.reduce((most, at) => (light(smoothOneAt(bulb, at[0], at[1], rule)) > light(smoothOneAt(bulb, most[0], most[1], rule)) ? at : most));
    const plain = smoothOneAt(bulb, x, y, rule);
    const held = smoothOneAt(bulb, x, y, rule, 1, D);
    expect(light(plain)).toBeGreaterThan(light(bulb(x, y)) * 4);
    expect(light(held)).toBeLessThan(light(plain));
    expect(held[0] / held[1]).toBeCloseTo(plain[0] / plain[1], 9);
    expect(held[2] / held[1]).toBeCloseTo(plain[2] / plain[1], 9);
  });

  it('an edge with no bright thing at it is the plain rule to the last bit', () => {
    // A slanting edge, one pixel up every four across: 0.3 over 0.02, both under the first bright mark.
    const stair = picture((x, y) => (y > Math.floor(x / 4) ? [0.3, 0.3, 0.3] : [0.02, 0.02, 0.02]));
    let changed = 0;
    for (let y = 0; y <= 6; y++) {
      for (let x = 2; x <= 20; x++) {
        const plain = smoothOneAt(stair, x, y, rule);
        if (plain[0] !== stair(x, y)[0]) changed++;
        expect(smoothOneAt(stair, x, y, rule, 1, D)).toEqual(plain);
      }
    }
    expect(changed).toBeGreaterThan(0);
  });
});

describe('the word dot in the finish pass', () => {
  const renderer = readFileSync(new URL('../src/core/renderer.ts', import.meta.url), 'utf8');

  it('leaves the text without the word the same to the letter', () => {
    // The smoothing's text as it stood at ccaf3ba, before the word.
    expect(createHash('sha256').update(SMOOTH_ONE_GLSL).digest('hex').slice(0, 16)).toBe('e5f074f3dd37402a');
    expect(SMOOTH_ONE_GLSL).not.toContain('uSmoothHold');
    expect(renderer).toContain('${SMOOTH_ONE_GLSL}');
  });

  it('has a text of its own: the plain rule and the hold after it, no read more', () => {
    expect(SMOOTH_ONE_DOT_GLSL.startsWith('uniform vec3 uSmoothHold;')).toBe(true);
    const cut = SMOOTH_ONE_GLSL.lastIndexOf('  return lb');
    expect(SMOOTH_ONE_DOT_GLSL).toContain(SMOOTH_ONE_GLSL.slice(0, cut));
    const reads = (s: string): number => s.split('texture2D(').length - 1;
    expect(reads(SMOOTH_ONE_GLSL)).toBe(8);
    expect(reads(SMOOTH_ONE_DOT_GLSL)).toBe(8);
    // And it holds the hold (decision (551), point 5 (c)): after the plain rule's body, the bite between the two
    // bright marks, the top it leaves, and the pixel brought down to that top; the plain text has none of it.
    const after = SMOOTH_ONE_DOT_GLSL.slice(SMOOTH_ONE_DOT_GLSL.indexOf(SMOOTH_ONE_GLSL.slice(0, cut)) + cut);
    expect(after).toContain('vec3 r = lb < least || lb > most ? a : b;');
    expect(after).toContain('float bite = smoothstep(uSmoothHold.y, uSmoothHold.z, most);');
    expect(after).toContain('float top = mid + mix(1.0, uSmoothHold.x, bite) * (most - mid);');
    expect(after).toContain('if (bite > 0.0 && seenLight(r) > top) {');
    expect(after).toMatch(/r \*= want \/ max\(luma\(r\) \* exp2\(uExposure\), 1e-6\);\s*\}\s*return r;\s*\}$/);
    expect(SMOOTH_ONE_GLSL).not.toContain('bite');
  });

  it('is drawn only for a frame of one sample with the word on', () => {
    expect(renderer).toContain('const FINISH_DOT_FRAG = FINISH_FRAG.replace(SMOOTH_ONE_GLSL, SMOOTH_ONE_DOT_GLSL);');
    expect(renderer).toContain("const dot = u.uSmooth!.value === 1 && lookOn('dot');");
    expect(renderer).toContain('this.blit(dot ? this.finishDotMat : this.finishMat, null);');
  });

  it('compiles the finish\'s other text once, with the word on only (decision (486), point 3 (a))', () => {
    // With the word off there is one text: none is named and nothing is compiled beside the one drawn.
    expect(otherFinishText(false, false)).toBeNull();
    expect(otherFinishText(false, true)).toBeNull();
    // With the word on: a frame of one sample draws dot's text, the plain one is compiled; a frame of more, the other way.
    expect(otherFinishText(true, true)).toBe('plain');
    expect(otherFinishText(true, false)).toBe('dot');
    // The renderer asks it right after the finish is drawn, once, and compiles without drawing.
    const at = renderer.indexOf('this.blit(dot ? this.finishDotMat : this.finishMat, null);');
    const after = renderer.slice(at, at + 700);
    expect(after).toContain("const other = this.finishBoth ? null : otherFinishText(lookOn('dot'), dot);");
    expect(after).toContain("this.quad.material = other === 'dot' ? this.finishDotMat : this.finishMat;");
    expect(after).toContain('this.gl.compile(this.quadScene, this.quadCam);');
    expect(after).toContain('this.finishBoth = true;');
    expect(renderer.split('this.gl.compile(').length - 1).toBe(1);
  });
});
