// The pale glitter's ground (a debt of the body's word: every pale glitter ball is dark for its name): behind one
// word, the share of the room's soft light a pale ball's lacquer gives back under its flakes is raised by a share
// the ball's paleness gives. A strong colour takes none of it. No picture is drawn here: the tests read the
// glass's drawing text with the word on and with it off, and work the rule by number.
import { afterEach, describe, expect, it } from 'vitest';
import { ballFragment } from '../src/world/ornaments/balls';
import { ornamentSettings, setFlakeHueLook } from '../src/world/ornaments/ornamentSettings';

const B = ornamentSettings.glitter.ground as { on: boolean; share: number };
const soft = ornamentSettings.glitter.soft;
const pale = ornamentSettings.glitter.pale;

// What a reading gives with the word turned on or off; the word is put back after.
function ground<T>(on: boolean, read: () => T): T {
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

// The rule by number: the share of the soft light a ball's lacquer gives back.
function gives(hex: string): number {
  return soft + B.share * (1 - strong(hex));
}

afterEach(() => setFlakeHueLook(null));

describe("the pale glitter's ground gives back more soft light, behind one word", () => {
  it('ships with the word off', () => {
    expect(B.on).toBe(false);
    expect(ballFragment()).not.toContain('groundBy');
  });

  it('is in the text with the word on and not a letter of it with the word off', () => {
    const off = ground(false, () => ballFragment());
    const on = ground(true, () => ballFragment());
    for (const word of ['glitter.ground', 'groundBy']) {
      expect(off).not.toContain(word);
      expect(on).toContain(word);
    }
    // With the word off the text is the text with the word's lines taken out and the lacquer's share bare.
    const cut = on
      .replace(/\/\/ The pale glitter's ground \(glitter\.ground\)[\s\S]*?float groundBy = [^\n]*\n    /, '')
      .replace('vLacquer * (uGlitterOf.z + groundBy) * soft', 'vLacquer * uGlitterOf.z * soft');
    expect(cut).toBe(off);
  });

  it("raises the lacquer's share by the settings' number, after the ball's paleness is known, in the glitter's colour alone", () => {
    const on = ground(true, () => ballFragment());
    expect(on).toContain(`float groundBy = ${glslOf(B.share)} * (1.0 - strong);`);
    expect(on.split('groundBy').length - 1).toBe(2);
    const at = on.indexOf('float groundBy');
    expect(on.lastIndexOf('float strong = smoothstep(', at)).toBeGreaterThan(-1);
    const colour = on.indexOf('col = vLacquer * (uGlitterOf.z + groundBy) * soft + uGlitterOf.x * thin * edge', at);
    expect(colour).toBeGreaterThan(at);
    // Between the word's line and the glitter's colour no other finish begins.
    expect(on.slice(at, colour)).not.toContain('else if');
  });

  it("is not drawn while the pale glitter's own hue is off, for then the glass does not know a pale ball", () => {
    setFlakeHueLook(false);
    expect(ground(true, () => ballFragment())).not.toContain('groundBy');
    expect(ground(true, () => ballFragment())).toBe(ground(false, () => ballFragment()));
  });
});

describe('the rule by number', () => {
  it('gives a Silver and a Pearl the whole share, an Ice Blue a part of it, a red none', () => {
    expect(gives('#C5CAD0')).toBeCloseTo(soft + B.share, 12);
    expect(gives('#F2EEE6')).toBeCloseTo(soft + B.share, 12);
    expect(gives('#9CC6DA')).toBeGreaterThan(soft + 0.2 * B.share);
    expect(gives('#9CC6DA')).toBeLessThan(soft + 0.8 * B.share);
    expect(gives('#B3121E')).toBe(soft);
  });

  it('never takes soft light from a ball', () => {
    for (const hex of ['#C5CAD0', '#F2EEE6', '#9CC6DA', '#E3A3AE', '#E2CEA5', '#B3121E', '#1F5A3A', '#1B2A52']) {
      expect(gives(hex)).toBeGreaterThanOrEqual(soft);
      expect(gives(hex)).toBeLessThanOrEqual(soft + B.share);
    }
  });
});
