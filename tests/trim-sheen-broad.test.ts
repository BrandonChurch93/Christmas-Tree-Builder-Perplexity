// The broad sheen along a band (decision (963), point 7). Since decision (1034), point 1, it is on with the loops'
// by default (tests/trim-sheen-loops.test.ts); the word sheen=broad stays and asks for the band's sheen alone.
// Here: the word is said only by sheen=broad, the hand turns the band's sheen on alone or the whole sheen off, the
// line is one that changes nothing at share 0, a bow is left out, and the numbers are in order. The picture itself is judged in a browser, not here.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ribbonMaterial } from '../src/world/trim/giftRibbon';
import { trimLight } from '../src/world/trim/light';
import { setSheenBroad, sheenBroad, sheenBroadFromAddress, trimSettings } from '../src/world/trim/trimSettings';

const text = readFileSync(new URL('../src/world/trim/giftRibbon.ts', import.meta.url), 'utf8');
const made = (): Record<string, THREE.IUniform> => ribbonMaterial(trimLight({ lowest: 0.32 }), '#b3121c').uniforms;
const B = trimSettings.gifts.sheenBroad;

afterEach(() => setSheenBroad(null));

describe('the broad sheen along a band: the word', () => {
  it('is off where nothing says it, and only sheen=broad says it', () => {
    expect(sheenBroad()).toBe(false);
    expect(sheenBroadFromAddress('?sheen=broad')).toBe(true);
    expect(sheenBroadFromAddress('?scene=blockout&sheen=broad&look=all')).toBe(true);
    for (const other of ['', '?sheen', '?sheen=', '?sheen=on', '?sheen=Broad', '?broad=sheen', '?bow=soft', '?ribbon=woven', '?look=all']) expect(sheenBroadFromAddress(other)).toBe(false);
  });

  it('gives a ribbon its own share by the hand, and share 0 where the hand turns the sheen off', () => {
    setSheenBroad(true);
    expect(sheenBroad()).toBe(true);
    expect((made().uSheenBroad!.value as THREE.Vector2).x).toBe(B.share);
    expect((made().uSheenBroad!.value as THREE.Vector2).y).toBe(B.wide);
    setSheenBroad(false);
    expect((made().uSheenBroad!.value as THREE.Vector2).x).toBe(0);
  });

  it('keeps its numbers in order: a share over nothing and under the whole, a reach that is no nothing', () => {
    expect(B.share).toBeGreaterThan(0);
    expect(B.share).toBeLessThan(1);
    expect(B.wide).toBeGreaterThan(0.25);
  });
});

describe('the broad sheen along a band: the text', () => {
  it('is one line in the woven branch, after the hold and before the last line: 1 at share 0, and no bow', () => {
    const line = '    woven *= 1.0 + (uSheenBroad.x * (1.0 - bow)) * exp(-across * across / (uSheenBroad.y * uSheenBroad.y));';
    expect(text.split(line).length - 1).toBe(1);
    expect(text.split('uSheenBroad.x').length - 1).toBe(1);
    const at = text.indexOf(line);
    expect(at).toBeGreaterThan(text.indexOf('    float woven = (held / max(top, 1e-6))'));
    expect(at).toBeLessThan(text.indexOf('    colour.rgb += lit * (uWoven.x * (woven - 1.0));'));
  });

  it('falls off softly: whole on the middle, about a third at its reach, by the same rule in numbers', () => {
    const gain = (across: number, share: number): number => 1 + share * Math.exp(-(across * across) / (B.wide * B.wide));
    expect(gain(0, 0)).toBe(1);
    expect(gain(0.7, 0)).toBe(1);
    expect(gain(0, B.share)).toBe(1 + B.share);
    expect(gain(B.wide, B.share) - 1).toBeCloseTo(B.share / Math.E, 12);
    for (let a = 0; a < 1; a += 0.1) expect(gain(a + 0.1, B.share)).toBeLessThan(gain(a, B.share));
  });
});
