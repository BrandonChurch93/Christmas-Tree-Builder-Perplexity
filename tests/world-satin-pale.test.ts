// The satin's paler light (decisions (485) and (499), the golds at the first view): behind one word, a share of
// the gleam a Satin ball reads is drawn to its own greatest part before the lacquer colours it, a low share where
// the gleam is dim (the body) and a high one where it is bright (the sheen). No picture is drawn here: the tests
// read the glass's drawing text with the word on and with it off, and work the rule by number.
import { describe, expect, it } from 'vitest';
import { ballFragment } from '../src/world/ornaments/balls';
import { ornamentSettings } from '../src/world/ornaments/ornamentSettings';

const P = ornamentSettings.satin.pale as { on: boolean; body: number; sheen: number; from: number; to: number };

// What a reading gives with the word turned on or off; the word is put back after.
function pale<T>(on: boolean, read: () => T): T {
  const was = P.on;
  P.on = on;
  try {
    return read();
  } finally {
    P.on = was;
  }
}

// A number as the glass's text writes it.
const glslOf = (x: number): string => (Number.isInteger(x) ? x.toFixed(1) : String(x));

describe('the satin shows its light paler, behind one word', () => {
  it('is in the text with the word on and not a letter of it with the word off', () => {
    const off = pale(false, () => ballFragment());
    const on = pale(true, () => ballFragment());
    expect(off).not.toContain('satin.pale');
    expect(off).not.toContain('max(gleam.r');
    const lines = [
      '    // The satin shows the light it reads paler (satin.pale): a share of the gleam drawn to its own greatest part,',
      "    // the body's share where the gleam is dim and the sheen's where it is bright; the soft light by the body's.",
      '    float top = max(gleam.r, max(gleam.g, gleam.b));',
      `    gleam = mix(gleam, vec3(top), mix(${glslOf(P.body)}, ${glslOf(P.sheen)}, smoothstep(${glslOf(P.from)}, ${glslOf(P.to)}, top)));`,
      `    soft = mix(soft, vec3(max(soft.r, max(soft.g, soft.b))), ${glslOf(P.body)});`,
    ];
    for (const line of lines) expect(on).toContain(line);
    // The two texts differ by those five lines and nothing else.
    expect(on.replace(`\n${lines.join('\n')}`, '')).toBe(off);
    // Both the wide gleam and the soft light are paled before the lacquer and the white face take them.
    const at = (text: string): number => on.indexOf(text);
    expect(at(lines[2]!)).toBeGreaterThan(at('vec3 gleam = wideRoom('));
    expect(at(lines[4]!)).toBeLessThan(at('col = vLacquer * (uSatin.x * gleam + uSatin.y * soft) + face * gleam;'));
  });

  it('keeps the greatest part of the light, pales the bright gleam more than the dim, and leaves a dark light dark', () => {
    const step = (x: number): number => { const t = Math.min(1, Math.max(0, (x - P.from) / (P.to - P.from))); return t * t * (3 - 2 * t); };
    const shareAt = (top: number): number => P.body + (P.sheen - P.body) * step(top);
    const rule = (c: readonly number[]): number[] => { const top = Math.max(...c); return c.map((x) => x + (top - x) * shareAt(top)); };
    // Two shares, the body's the lower, and a step of some width between two brightnesses of the scene's light.
    expect(P.body).toBeGreaterThanOrEqual(0);
    expect(P.sheen).toBeGreaterThan(P.body);
    expect(P.sheen).toBeLessThanOrEqual(1);
    expect(P.from).toBeGreaterThan(0);
    expect(P.to).toBeGreaterThan(P.from);
    expect(shareAt(P.from / 2)).toBe(P.body);
    expect(shareAt(P.to * 2)).toBe(P.sheen);
    // The same warm light, dim and bright: the greatest part is kept, and the bright one comes out the paler.
    const saturation = (c: readonly number[]): number => 1 - Math.min(...c) / Math.max(...c);
    const warm = (top: number): number[] => [top, 0.65 * top, 0.37 * top];
    const dim = rule(warm(P.from / 2));
    const bright = rule(warm(P.to * 2));
    expect(dim[0]).toBe(P.from / 2);
    expect(bright[0]).toBe(P.to * 2);
    expect(saturation(bright)).toBeLessThan(saturation(dim));
    expect(saturation(dim)).toBeLessThanOrEqual(saturation(warm(1)));
    // Paler, and of the same hue's order: red over green over blue still.
    for (const c of [dim, bright]) {
      expect(c[1]!).toBeLessThan(c[0]!);
      expect(c[2]!).toBeLessThan(c[1]!);
    }
    // No step in the ball: a little brighter is a little paler, never a jump.
    for (let top = 0.01; top < 2 * P.to; top += 0.01) expect(Math.abs(shareAt(top + 0.01) - shareAt(top))).toBeLessThan(0.05);
    expect(rule([0, 0, 0])).toEqual([0, 0, 0]);
    // A light with no colour is not changed.
    expect(rule([0.3, 0.3, 0.3])).toEqual([0.3, 0.3, 0.3]);
  });

  it('stands on, by the lead\'s word on the second drawing (decision (518))', () => {
    expect(ornamentSettings.satin.pale.on).toBe(true);
  });
});
