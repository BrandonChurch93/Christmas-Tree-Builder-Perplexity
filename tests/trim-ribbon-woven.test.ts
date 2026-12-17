// The ribbon woven (decisions (934), (952), (963) points 3 and 4): on with no word since (963). Here: the rule is on
// unless ribbon=plain is said or the one line is turned, a ribbon carries share 1 by the rule and share 0 by the
// hand, nothing of it is run at share 0, and its numbers are in order. The picture is judged in a browser, not here.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ribbonMaterial } from '../src/world/trim/giftRibbon';
import { trimLight } from '../src/world/trim/light';
import { RIBBON_WOVEN_ON, ribbonPlainFromAddress, ribbonWoven, ribbonWovenFromAddress, setRibbonWoven, trimSettings } from '../src/world/trim/trimSettings';

const text = readFileSync(new URL('../src/world/trim/giftRibbon.ts', import.meta.url), 'utf8');
const W = trimSettings.gifts.ribbonWoven;
const made = (): Record<string, THREE.IUniform> => ribbonMaterial(trimLight({ lowest: 0.32 }), '#b3121c').uniforms;

afterEach(() => setRibbonWoven(null));

describe('the ribbon woven: the word', () => {
  it('is on where nothing says it (decision (963), point 4), and only ribbon=plain says the ribbon as it was', () => {
    // MOVED with the commit that turns the word on: was false.
    expect(RIBBON_WOVEN_ON).toBe(true);
    expect(ribbonWoven()).toBe(true);
    expect(ribbonPlainFromAddress('?ribbon=plain')).toBe(true);
    expect(ribbonPlainFromAddress('?scene=blockout&ribbon=plain&look=all')).toBe(true);
    for (const other of ['', '?ribbon', '?ribbon=', '?ribbon=off', '?ribbon=Plain', '?plain=ribbon', '?ribbon=woven', '?look=all']) expect(ribbonPlainFromAddress(other)).toBe(false);
    // The trial's own word is still read.
    expect(ribbonWovenFromAddress('?ribbon=woven')).toBe(true);
    expect(ribbonWovenFromAddress('?scene=blockout&ribbon=woven&look=all')).toBe(true);
    for (const other of ['', '?ribbon', '?ribbon=', '?ribbon=on', '?ribbon=Woven', '?woven=ribbon', '?look=all']) expect(ribbonWovenFromAddress(other)).toBe(false);
  });

  it('gives a ribbon share 1 by the rule, and share 0 or 1 by the hand', () => {
    // MOVED with the commit that turns the word on: the first share was 0.
    expect((made().uWoven!.value as THREE.Vector4).x).toBe(1);
    setRibbonWoven(false);
    expect(ribbonWoven()).toBe(false);
    expect((made().uWoven!.value as THREE.Vector4).x).toBe(0);
    setRibbonWoven(true);
    expect(ribbonWoven()).toBe(true);
    expect((made().uWoven!.value as THREE.Vector4).toArray()).toEqual([1, W.rib, W.lean, W.valley]);
    expect((made().uWovenOn!.value as THREE.Vector4).toArray()).toEqual([W.told[0], W.told[1], W.hold[0], W.hold[1]]);
    expect(made().uWovenDeep!.value).toBe(W.deep);
    setRibbonWoven(false);
    expect((made().uWoven!.value as THREE.Vector4).x).toBe(0);
  });
});

describe('the ribbon woven: the text', () => {
  it('runs nothing of the trial while its share is 0: two branches, and the picture\'s last line before the second', () => {
    expect(text.split('if (uWoven.x > 0.0) {').length - 1).toBe(2);
    expect(text).toContain('  float ribbed = 0.0;\n  if (uWoven.x > 0.0) {');
    // The picture's last line stands as it was, and the trial only takes from it after.
    expect(text).toContain('  colour = vec4(satin * (light * body + wide) + mix(satin, vec3(1.0), uSatin.z) * sheen, 1.0);\n  if (uWoven.x > 0.0) {\n    vec3 lit = satin * (light * body + wide);');
    expect(text).toContain('    colour.rgb += lit * (uWoven.x * (woven - 1.0));\n  }\n}`;');
  });

  it('tells a rib only where it is wider than a pixel, with a floor under the pixel\'s size', () => {
    expect(text).toContain('float fine = max(fwidth(vBand.y), 1e-7) / uWoven.y;');
    expect(text).toContain('ribbed = uWoven.x * (1.0 - smoothstep(uWovenOn.x, uWovenOn.y, fine)) * cos(6.2831853 * vBand.y / uWoven.y);');
  });

  it('keeps the hue where it holds the lit colour, and never divides by nothing', () => {
    expect(text).toContain('float top = max(lit.r, max(lit.g, lit.b));');
    expect(text).toContain('float room = uWovenOn.w - uWovenOn.z;');
    expect(text).toContain('float woven = (held / max(top, 1e-6)) * (1.0 - uWovenDeep * across * across) * (1.0 - uWoven.w * (0.5 - 0.5 * ribbed));');
  });

  it('reads no texture and runs no loop for it', () => {
    const shader = ribbonMaterial(trimLight({ lowest: 0.32 }), '#b3121c').fragmentShader;
    const from = shader.indexOf('float ribbed = 0.0;');
    const to = shader.indexOf('float rim = smoothstep(');
    const end = shader.indexOf('vec3 lit = satin * (light * body + wide);');
    for (const part of [shader.slice(from, to), shader.slice(end)]) {
      expect(part).not.toMatch(/\btexture\(/);
      expect(part).not.toMatch(/\bfor\s*\(/);
    }
    expect(from).toBeGreaterThan(0);
    expect(to).toBeGreaterThan(from);
    expect(end).toBeGreaterThan(to);
  });
});

describe('the ribbon woven: the numbers', () => {
  it('are in order: the hold bends between two amounts, a rib is told between two shares, and none darkens a band to nothing', () => {
    expect(W.hold[0]).toBeGreaterThan(0);
    expect(W.hold[0]).toBeLessThan(W.hold[1]);
    expect(W.told[0]).toBeGreaterThan(0);
    expect(W.told[0]).toBeLessThan(W.told[1]);
    // A rib under two pixels wide is not told at all.
    expect(W.told[1]).toBeLessThanOrEqual(0.5);
    expect(W.rib).toBeGreaterThan(0);
    for (const share of [W.deep, W.valley, W.lean]) {
      expect(share).toBeGreaterThan(0);
      expect(share).toBeLessThan(0.5);
    }
  });
});
