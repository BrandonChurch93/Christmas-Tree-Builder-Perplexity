// The pale glitter's body (fault 6 of the Release A line: a visitor who asks for Silver is given a brown-grey ball):
// behind one word, the room's light in a pale ball's flakes and the soft light on its lacquer are drawn to their
// own greatest part at every brightness, by a share the ball's paleness gives. A strong colour takes none of it.
// No picture is drawn here: the tests read the glass's drawing text with the word on and with it off, and work
// the rule by number.
import { afterEach, describe, expect, it } from 'vitest';
import { ballFragment } from '../src/world/ornaments/balls';
import { ornamentSettings, setFlakeHueLook } from '../src/world/ornaments/ornamentSettings';

const B = ornamentSettings.glitter.body as { on: boolean; share: number };
const pale = ornamentSettings.glitter.pale;

// What a reading gives with the word turned on or off; the word is put back after.
function body<T>(on: boolean, read: () => T): T {
  const was = B.on;
  B.on = on;
  try {
    return read();
  } finally {
    B.on = was;
  }
}

// A number as the glass's text writes it.
const glslOf = (x: number): string => (Number.isInteger(x) ? x.toFixed(1) : String(x));

// A colour as the glass has it: the screen's number of each part, made straight.
function straight(hex: string): [number, number, number] {
  const part = (at: number): number => {
    const c = parseInt(hex.slice(at, at + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return [part(1), part(3), part(5)];
}

// The glass's own measure of a strong colour, by number.
function strong(hex: string): number {
  const [r, g, b] = straight(hex);
  const x = 1 - Math.min(r, g, b) / Math.max(r, g, b, 1e-6);
  const t = Math.min(1, Math.max(0, (x - pale[0]) / (pale[1] - pale[0])));
  return t * t * (3 - 2 * t);
}

// The rule by number: a light drawn to its greatest part by the share a ball's paleness gives.
function drawn(light: readonly [number, number, number], hex: string): [number, number, number] {
  const top = Math.max(...light);
  const by = B.share * (1 - strong(hex));
  return [light[0] + (top - light[0]) * by, light[1] + (top - light[1]) * by, light[2] + (top - light[2]) * by];
}

afterEach(() => setFlakeHueLook(null));

describe("the pale glitter's body is drawn paler, behind one word", () => {
  it('ships with the word on, by decision (585)', () => {
    expect(B.on).toBe(true);
    // What ships is the text with the word on.
    expect(ballFragment()).toBe(body(true, () => ballFragment()));
    expect(ballFragment()).toContain('bodyBy');
  });

  it('is in the text with the word on and not a letter of it with the word off', () => {
    const off = body(false, () => ballFragment());
    const on = body(true, () => ballFragment());
    for (const word of ['glitter.body', 'bodyBy']) {
      expect(off).not.toContain(word);
      expect(on).toContain(word);
    }
    // With the word off the text is the text with the word's lines taken out.
    const cut = on.replace(/\/\/ The pale glitter's body \(glitter\.body\)[\s\S]*?bodyBy\);\n    soft = [^\n]*bodyBy\);\n    /, '');
    expect(cut).toBe(off);
  });

  it("draws the flakes' light and the soft light by the settings' number, after the ball's paleness is known and before the colour is made", () => {
    const on = body(true, () => ballFragment());
    expect(on).toContain(`float bodyBy = ${glslOf(B.share)} * (1.0 - strong);`);
    expect(on).toContain('lit = mix(lit, vec3(max(lit.r, max(lit.g, lit.b))), bodyBy);');
    expect(on).toContain('soft = mix(soft, vec3(max(soft.r, max(soft.g, soft.b))), bodyBy);');
    const at = on.indexOf('float bodyBy');
    expect(on.lastIndexOf('float strong = smoothstep(', at)).toBeGreaterThan(-1);
    expect(on.indexOf('float strong = smoothstep(', at)).toBe(-1);
    const colour = on.indexOf('col = vLacquer * uGlitterOf.z * soft', at);
    expect(colour).toBeGreaterThan(at);
    // Between the word's lines and the glitter's colour no other finish begins.
    expect(on.slice(at, colour)).not.toContain('else if');
    expect(on.split('float bodyBy').length - 1).toBe(1);
  });

  it("is not drawn while the pale glitter's own hue is off, for then the glass does not know a pale ball", () => {
    setFlakeHueLook(false);
    expect(body(true, () => ballFragment())).not.toContain('bodyBy');
    expect(body(true, () => ballFragment())).toBe(body(false, () => ballFragment()));
  });
});

describe('the rule by number', () => {
  it('gives a Silver and a Pearl the whole share, an Ice Blue a part of it, a red none', () => {
    expect(strong('#C5CAD0')).toBe(0);
    expect(strong('#F2EEE6')).toBe(0);
    expect(strong('#9CC6DA')).toBeGreaterThan(0.2);
    expect(strong('#9CC6DA')).toBeLessThan(0.8);
    expect(strong('#B3121E')).toBe(1);
  });

  it('draws a warm light on a Silver ball nearly grey and keeps its greatest part', () => {
    const [r, g, b] = drawn([0.3, 0.22, 0.12], '#C5CAD0');
    expect(r).toBe(0.3);
    expect(g).toBeCloseTo(0.22 + 0.08 * B.share, 12);
    expect(b).toBeCloseTo(0.12 + 0.18 * B.share, 12);
  });

  it('leaves the light on a red ball as it is, and never darkens a part on any', () => {
    expect(drawn([0.3, 0.22, 0.12], '#B3121E')).toEqual([0.3, 0.22, 0.12]);
    for (const hex of ['#C5CAD0', '#F2EEE6', '#9CC6DA', '#E3A3AE', '#E2CEA5']) {
      const light = [0.5, 0.4, 0.2] as const;
      const out = drawn(light, hex);
      for (let c = 0; c < 3; c += 1) {
        expect(out[c]!).toBeGreaterThanOrEqual(light[c]!);
        expect(out[c]!).toBeLessThanOrEqual(0.5);
      }
    }
  });
});
