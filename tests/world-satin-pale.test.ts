// The satin's paler light (decision (485), the golds at the first view): behind one word, a share of the light a
// Satin ball reads is drawn to its own greatest part before the lacquer colours it. No picture is drawn here: the
// tests read the glass's drawing text with the word on and with it off, and work the rule by number.
import { describe, expect, it } from 'vitest';
import { ballFragment } from '../src/world/ornaments/balls';
import { ornamentSettings } from '../src/world/ornaments/ornamentSettings';

const P = ornamentSettings.satin.pale as { on: boolean; share: number };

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
      '    // The satin shows the light it reads paler (satin.pale): a share of it drawn to its own greatest part.',
      `    gleam = mix(gleam, vec3(max(gleam.r, max(gleam.g, gleam.b))), ${glslOf(P.share)});`,
      `    soft = mix(soft, vec3(max(soft.r, max(soft.g, soft.b))), ${glslOf(P.share)});`,
    ];
    for (const line of lines) expect(on).toContain(line);
    // The two texts differ by those three lines and nothing else.
    expect(on.replace(`\n${lines.join('\n')}`, '')).toBe(off);
    // Both the wide gleam and the soft light are paled before the lacquer and the white face take them.
    const at = (text: string): number => on.indexOf(text);
    expect(at(lines[1]!)).toBeGreaterThan(at('vec3 gleam = wideRoom('));
    expect(at(lines[2]!)).toBeLessThan(at('col = vLacquer * (uSatin.x * gleam + uSatin.y * soft) + face * gleam;'));
  });

  it('keeps the greatest part of the light, pales the rest, and leaves a dark light dark', () => {
    const rule = (c: readonly number[]): number[] => c.map((x) => x + (Math.max(...c) - x) * P.share);
    expect(P.share).toBeGreaterThan(0);
    expect(P.share).toBeLessThan(1);
    const warm = [1, 0.54, 0.24];
    const paled = rule(warm);
    expect(paled[0]).toBe(1);
    expect(paled[1]!).toBeGreaterThan(warm[1]!);
    expect(paled[2]!).toBeGreaterThan(warm[2]!);
    // Paler, and of the same hue's order: red over green over blue still.
    expect(paled[1]!).toBeLessThan(paled[0]!);
    expect(paled[2]!).toBeLessThan(paled[1]!);
    expect(rule([0, 0, 0])).toEqual([0, 0, 0]);
    // A light with no colour is not changed.
    expect(rule([0.3, 0.3, 0.3])).toEqual([0.3, 0.3, 0.3]);
  });

  it('stands off until the lead turns it', () => {
    expect(ornamentSettings.satin.pale.on).toBe(false);
  });
});
