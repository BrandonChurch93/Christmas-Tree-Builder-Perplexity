// The door's ground as the picture shows it (src/world/ornaments/ground.ts): the straight finish in plain numbers,
// held against the shader's own text, and its way back, held against it. No picture is drawn here; the picture's
// own number is measured where one is drawn (out/work/film/NOTES.md).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import config from '../config/showcase.json';
import { defaultLook } from '../src/core/renderer';
import { finished, finishedHex, fromDisplay, hexDisplay, sceneFor, toDisplay } from '../src/world/ornaments/ground';
import { ornamentSettings } from '../src/world/ornaments/ornamentSettings';

const hexes = [
  ...new Set([
    ornamentSettings.door.ground, '3E3D45', 'F4EFE6', '000000', 'FFFFFF', '101010', '202020', '808080', 'C0C0C0', 'FF0000', '00FF00', '0000FF',
    ...(config.catalogue.colours as string[][]).map((c) => c[1]!.replace('#', '').toUpperCase()),
  ]),
];

describe("the door's ground", () => {
  it('holds the sums of the finish that the shader holds', () => {
    const text = readFileSync(new URL('../src/core/renderer.ts', import.meta.url), 'utf8');
    // The curve, the mix of its two ways, the grade and the display's encoding, as the shader writes them.
    for (const line of [
      'const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;',
      'return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);',
      'float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }',
      'vec3 byLuma = col * (curve(vec3(l)).r / max(l, 1e-5));',
      'byLuma = mix(byLuma, vec3(curve(vec3(l)).r), smoothstep(0.8, 6.0, l));',
      'return mix(perChannel, clamp(byLuma, 0.0, 1.0), 0.35);',
      'col *= exp2(uExposure);',
      'col *= vec3(1.0 + uWarmth, 1.0, 1.0 - uWarmth);',
      'col = mix(vec3(l), col, uSaturation);',
      'col = pow(max(col, vec3(0.0)), vec3(uContrast)) * pow(0.18, 1.0 - uContrast);',
      'vec3 lo = c * 12.92;',
      'vec3 hi = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;',
      'return mix(lo, hi, step(vec3(0.0031308), c));',
    ]) expect(text.includes(line), line).toBe(true);
    // The order: the balance, the curve, the grade, the encoding.
    const order = ['col *= exp2(uExposure);', 'col = toneMap(col);', 'col = mix(vec3(l), col, uSaturation);', 'col = toDisplay(col);'].map((l) => text.indexOf(l));
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    // A straight finish takes off the glow, the vignette and the grain and nothing else.
    for (const line of ['u.uGlow!.value = straight ? 0 : look.glow;', 'u.uGlowAdd!.value = straight ? 0 : look.glowAdd;', 'u.uVignette!.value = straight ? 0 : look.vignette;', 'u.uGrain!.value = straight ? 0 : look.grain;']) {
      expect(text.includes(line), line).toBe(true);
    }
  });

  it('finishes a plain colour as the shader does, by hand', () => {
    // Mid grey under a look that changes nothing but the curve: every colour alike, so both ways of the curve agree.
    const plain = { ...defaultLook, exposure: 0, warmth: 0, contrast: 1, saturation: 1 };
    const x = 0.18;
    const curve = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
    for (const v of finished([x, x, x], plain)) expect(v).toBeCloseTo(toDisplay(curve), 12);
    // One stop up doubles the light before the curve.
    const up = finished([x, x, x], { ...plain, exposure: 1 });
    expect(up[0]).toBeCloseTo(finished([2 * x, 2 * x, 2 * x], plain)[0], 12);
    // The warmth lifts the red and lowers the blue.
    const warm = finished([x, x, x], { ...plain, warmth: 0.1 });
    expect(warm[0]).toBeGreaterThan(warm[1]);
    expect(warm[1]).toBeGreaterThan(warm[2]);
    // Black stays black, and the encoding goes there and back.
    expect(finished([0, 0, 0])).toEqual([0, 0, 0]);
    for (const v of [0, 0.002, 0.03, 0.05, 0.2, 0.5, 1]) expect(toDisplay(fromDisplay(v))).toBeCloseTo(v, 12);
  });

  it('finds for every ground the colour of the scene that the finish turns into it', () => {
    for (const hex of hexes) {
      const scene = sceneFor(hexDisplay(hex));
      const got = finished(scene);
      const want = hexDisplay(hex);
      // What the picture can hold it holds to a thousandth of one step of 255; a full 255 the curve only nears.
      for (let k = 0; k < 3; k += 1) {
        if (want[k]! * 255 <= 250) expect(Math.abs(got[k]! - want[k]!) * 255, `${hex} ${k}`).toBeLessThan(0.001);
        else expect(Math.abs(got[k]! - want[k]!) * 255, `${hex} ${k}`).toBeLessThan(4);
      }
      if (hexDisplay(hex).every((v) => v * 255 <= 250)) expect(finishedHex(scene), hex).toBe(hex);
      for (const v of scene) expect(Number.isFinite(v) && v >= 0, hex).toBe(true);
    }
    // The ground the lead asked for and the door's own, to the digit.
    expect(finishedHex(sceneFor(hexDisplay('3E3D45')))).toBe('3E3D45');
    expect(finishedHex(sceneFor(hexDisplay(ornamentSettings.door.ground)))).toBe(ornamentSettings.door.ground);
    // Handed to the scene as it stands, 3E3D45 comes out darker: the fault this cures.
    const raw = finished(hexDisplay('3E3D45').map(fromDisplay) as [number, number, number]).map((v) => Math.round(v * 255));
    expect(raw[0]).toBeLessThan(0x3e - 4);
  });
});
