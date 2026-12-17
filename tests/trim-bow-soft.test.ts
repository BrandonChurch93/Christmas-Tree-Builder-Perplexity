// The bow's soft side (decision (963), point 6): a trial behind the word bow=soft, and ON with no word by decision
// (990), point 5. Here: it is on unless bow=plain is said, a ribbon carries share 0 with that word, the line of the
// one-sided light is the old line at share 0, and the share is in order. The picture is judged in a browser.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ribbonMaterial } from '../src/world/trim/giftRibbon';
import { trimLight } from '../src/world/trim/light';
import { BOW_SOFT_ON, bowPlainFromAddress, bowSoft, bowSoftFromAddress, setBowSoft, trimSettings } from '../src/world/trim/trimSettings';

const text = readFileSync(new URL('../src/world/trim/giftRibbon.ts', import.meta.url), 'utf8');
const made = (): Record<string, THREE.IUniform> => ribbonMaterial(trimLight({ lowest: 0.32 }), '#b3121c').uniforms;

afterEach(() => setBowSoft(null));

describe("the bow's soft side: the word", () => {
  it('is on where nothing says it (decision (990), point 5), and only bow=plain says the bow as it was', () => {
    expect(BOW_SOFT_ON).toBe(true);
    expect(bowSoft()).toBe(true);
    expect(bowPlainFromAddress('?bow=plain')).toBe(true);
    expect(bowPlainFromAddress('?scene=blockout&bow=plain&look=all')).toBe(true);
    for (const other of ['', '?bow', '?bow=', '?bow=off', '?bow=Plain', '?plain=bow', '?bow=soft', '?ribbon=plain', '?look=all']) expect(bowPlainFromAddress(other)).toBe(false);
    expect(bowSoftFromAddress('?bow=soft')).toBe(true);
    expect(bowSoftFromAddress('?scene=blockout&bow=soft&look=all')).toBe(true);
    for (const other of ['', '?bow', '?bow=', '?bow=on', '?bow=Soft', '?soft=bow', '?ribbon=woven', '?look=all']) expect(bowSoftFromAddress(other)).toBe(false);
  });

  it('gives a ribbon its own share by the rule, and share 0 or its own by the hand', () => {
    expect(made().uBowSoft!.value).toBe(trimSettings.gifts.bowSoft.share);
    setBowSoft(false);
    expect(bowSoft()).toBe(false);
    expect(made().uBowSoft!.value).toBe(0);
    setBowSoft(true);
    expect(bowSoft()).toBe(true);
    expect(made().uBowSoft!.value).toBe(trimSettings.gifts.bowSoft.share);
    setBowSoft(false);
    expect(made().uBowSoft!.value).toBe(0);
  });

  it('keeps its share a share: over nothing, under the whole of the lit side', () => {
    expect(trimSettings.gifts.bowSoft.share).toBeGreaterThan(0);
    expect(trimSettings.gifts.bowSoft.share).toBeLessThan(1);
    // No share over 0.8 without the lead's word (decision (991), point 3).
    expect(trimSettings.gifts.bowSoft.share).toBeLessThanOrEqual(0.8);
  });
});

describe("the bow's soft side: the text", () => {
  it('adds only its share times the far half of the one-sided light, on a bow alone, and reads no light anew', () => {
    // At share 0 the sum is the lit half and nothing: the line as it was.
    expect(text).toContain('  vec3 wide = (max(sided, vec3(0.0)) + (uBowSoft * bow) * max(-sided, vec3(0.0))) * (uSatinWide * mix(1.0, uBow.z, bow) * shade);');
    // The one-sided light is read once: four readings of the lights in its line, as before the trial.
    const line = text.split('\n').find((l) => l.startsWith('  vec3 sided = '))!;
    expect(line).toBe('  vec3 sided = trimRoom(vWorld, toward) + trimBulbs(vWorld, toward) - trimRoom(vWorld, -toward) - trimBulbs(vWorld, -toward);');
    const from = text.indexOf('void main() {', text.indexOf('uniform float uBowSoft;'));
    const shader = text.slice(from, text.indexOf('\n}`;', from));
    expect(shader.split('toward)').length - 1).toBe(4);
    expect(shader.split('uBowSoft').length - 1).toBe(1);
  });
});
