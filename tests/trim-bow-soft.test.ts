// The bow's soft side (decision (963), point 6): one trial behind the word bow=soft, which is off. Here: the word is
// off unless said, a ribbon carries share 0 without it, the line of the one-sided light is the old line at share 0,
// and the share is in order. The picture itself is judged in a browser, not here.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ribbonMaterial } from '../src/world/trim/giftRibbon';
import { trimLight } from '../src/world/trim/light';
import { bowSoft, bowSoftFromAddress, setBowSoft, trimSettings } from '../src/world/trim/trimSettings';

const text = readFileSync(new URL('../src/world/trim/giftRibbon.ts', import.meta.url), 'utf8');
const made = (): Record<string, THREE.IUniform> => ribbonMaterial(trimLight({ lowest: 0.32 }), '#b3121c').uniforms;

afterEach(() => setBowSoft(null));

describe("the bow's soft side: the word", () => {
  it('is off where nothing says it, and only bow=soft says it', () => {
    expect(bowSoft()).toBe(false);
    expect(bowSoftFromAddress('?bow=soft')).toBe(true);
    expect(bowSoftFromAddress('?scene=blockout&bow=soft&look=all')).toBe(true);
    for (const other of ['', '?bow', '?bow=', '?bow=on', '?bow=Soft', '?soft=bow', '?ribbon=woven', '?look=all']) expect(bowSoftFromAddress(other)).toBe(false);
  });

  it('gives a ribbon share 0 without the word and its own share with it, by the hand', () => {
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
