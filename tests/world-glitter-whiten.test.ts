// The glitter's paler light (fault 3 of the Release A line: the glitter's sparkles are orange where the approved's
// are white): behind one word, the light a flake gives back is drawn to its own greatest part where it is bright,
// before the lacquer colours it, by the law the mirror and the satin have. The word is on since decision (576).
// No picture is drawn here: the tests read the glass's drawing text with the word on and with it off, and work
// the rule by number.
import { describe, expect, it } from 'vitest';
import { ballFragment } from '../src/world/ornaments/balls';
import { ornamentSettings } from '../src/world/ornaments/ornamentSettings';

const W = ornamentSettings.glitter.whiten as { on: boolean; sheen: number; from: number; to: number };

// What a reading gives with the word turned on or off; the word is put back after.
function whiten<T>(on: boolean, read: () => T): T {
  const was = W.on;
  W.on = on;
  try {
    return read();
  } finally {
    W.on = was;
  }
}

// A number as the glass's text writes it.
const glslOf = (x: number): string => (Number.isInteger(x) ? x.toFixed(1) : String(x));

// The rule by number: a light drawn to its greatest part by the share its brightness gives.
function drawn(light: readonly [number, number, number]): [number, number, number] {
  const top = Math.max(...light);
  const t = Math.min(1, Math.max(0, (top - W.from) / (W.to - W.from)));
  const share = W.sheen * t * t * (3 - 2 * t);
  return [light[0] + (top - light[0]) * share, light[1] + (top - light[1]) * share, light[2] + (top - light[2]) * share];
}

describe('the glitter shows a bright light paler, behind one word', () => {
  it('ships with the word on, by decision (576)', () => {
    expect(W.on).toBe(true);
    // What ships is the text with the word on.
    expect(ballFragment()).toBe(whiten(true, () => ballFragment()));
    expect(ballFragment()).toContain('whitenPoints');
  });

  it('is in the text with the word on and not a letter of it with the word off', () => {
    const off = whiten(false, () => ballFragment());
    const on = whiten(true, () => ballFragment());
    for (const word of ['glitter.whiten', 'whitenLit', 'whitenPoints']) {
      expect(off).not.toContain(word);
      expect(on).toContain(word);
    }
    // With the word off the text is the text with the word's lines taken out.
    const cut = on.replace(/\/\/ The glitter shows a bright light paler \(glitter\.whiten\)[\s\S]*?whitenPoints\)\);\n    /, '');
    expect(cut).toBe(off);
  });

  it('draws both of a flake\'s lights by the settings\' numbers, before the lacquer colours them', () => {
    const on = whiten(true, () => ballFragment());
    const by = `${glslOf(W.sheen)} * smoothstep(${glslOf(W.from)}, ${glslOf(W.to)}, `;
    expect(on).toContain(`lit = mix(lit, vec3(whitenLit), ${by}whitenLit));`);
    expect(on).toContain(`points = mix(points, vec3(whitenPoints), ${by}whitenPoints));`);
    const at = on.indexOf('whitenPoints));');
    const coloured = on.indexOf('(tint * lit + uGlitterDrift.w * max(vec3(0.0), vec3(1.0) - tint) * points)');
    expect(at).toBeGreaterThan(0);
    expect(coloured).toBeGreaterThan(at);
    // In the glitter's branch alone: once each.
    expect(on.split('whitenLit =').length - 1).toBe(1);
    expect(on.split('whitenPoints =').length - 1).toBe(1);
  });
});

describe('the rule by number', () => {
  it('leaves a dim light as it is', () => {
    expect(drawn([W.from, W.from * 0.8, W.from * 0.5])).toEqual([W.from, W.from * 0.8, W.from * 0.5]);
    expect(drawn([0.1, 0.08, 0.05])).toEqual([0.1, 0.08, 0.05]);
  });

  it('draws a bright warm light nearly white and keeps its greatest part', () => {
    const [r, g, b] = drawn([2, 1.6, 1]);
    expect(r).toBe(2);
    expect(g).toBeCloseTo(1.6 + 0.4 * W.sheen, 12);
    expect(b).toBeCloseTo(1 + 1 * W.sheen, 12);
    // The share of the light's own colour that is left: one less the sheen.
    expect((r - b) / (2 - 1)).toBeCloseTo(1 - W.sheen, 12);
  });

  it('never darkens a part and never lifts one over the greatest', () => {
    for (const light of [[0.3, 0.2, 0.1], [0.5, 0.45, 0.2], [1, 0.8, 0.57], [4, 3.2, 2]] as const) {
      const out = drawn(light);
      for (let c = 0; c < 3; c += 1) {
        expect(out[c]!).toBeGreaterThanOrEqual(light[c]!);
        expect(out[c]!).toBeLessThanOrEqual(Math.max(...light));
      }
    }
  });
});
