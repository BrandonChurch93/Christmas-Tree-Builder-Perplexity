import { describe, expect, it } from 'vitest';
import { roomSettings } from '../src/world/rooms/roomSettings';
import livingText from '../src/world/rooms/living.ts?raw';

// The coals' bed (Tuesday Dec 15, Decisions (580) 6 and (586) 4): a darker red bed with brighter coals lying in
// layers, where it read as bright orange grains. The lumps stay 200 to the metre; a coal's level for its glow is
// drawn more from a slow noise and less from its own number. The pulse and the thinning do not move.
describe('the coals\' bed', () => {
  const bed = roomSettings.living.grate.bed;
  // The room's text: a coal's glow is glow * rise(from, whole, level) * (1 + rise(0.6, 0.8, level)).
  const rise = (e0: number, e1: number, v: number): number => {
    const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  const glowAt = (level: number): number => bed.glow * rise(bed.lump.from, bed.lump.whole, level) * (1 + rise(0.6, 0.8, level));

  // The text's own noise, by the same rule: h21, a noise through a space whose layers are the flat noise moved
  // aside, and three turns of it.
  const fract = (v: number): number => v - Math.floor(v);
  const h21 = (x: number, y: number): number => {
    let px = fract(x * 123.34);
    let py = fract(y * 456.21);
    const d = px * (px + 45.32) + py * (py + 45.32);
    px += d;
    py += d;
    return fract(px * py);
  };
  const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
  const vnoise3 = (x: number, y: number, z: number): number => {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    const s = (t: number): number => t * t * (3 - 2 * t);
    const fx = s(x - ix), fy = s(y - iy), fz = s(z - iz);
    const ax = ix + iz * 37, ay = iy + iz * 17, bx = ax + 37, by = ay + 17;
    const layer = (u: number, v: number): number => mix(mix(h21(u, v), h21(u + 1, v), fx), mix(h21(u, v + 1), h21(u + 1, v + 1), fx), fy);
    return mix(layer(ax, ay), layer(bx, by), fz);
  };
  const fbm3 = (x: number, y: number, z: number): number =>
    (0.5 * vnoise3(x, y, z) + 0.25 * vnoise3(x * 2.03 + 7.1, y * 2.03 + 7.1, z * 2.03 + 7.1) + 0.125 * vnoise3(x * 4.1 + 3.3, y * 4.1 + 3.3, z * 4.1 + 3.3)) / 0.875;
  // The slow noise's part of a coal's level at a place of the bed, metres.
  const drift = (x: number, y: number, z: number): number =>
    Math.min(1, Math.max(0, 0.5 + (fbm3(x * bed.drift.grain, y * bed.drift.rise * bed.drift.grain, z * bed.drift.grain) - 0.5) * bed.drift.spread));
  // Places over the bed's breadth, height and depth, by a fixed rule (no chance in a test).
  const places: [number, number, number][] = [];
  for (let k = 0; k < 4000; k++) places.push([fract(k * 0.6180339887) * 0.8 - 0.4, 0.06 + fract(k * 0.7548776662) * 0.05, fract(k * 0.5698402910) * 0.4]);

  it('holds the numbers of its lumps and of its slow noise', () => {
    expect(bed.lump).toEqual({ char: 0.3, rim: 0.05, from: 0, whole: 1.3, deep: 2, red: 0.9 });
    expect(bed.glow).toBe(1.05);
    // The lumps stay: 200 to the metre, 5 mm across.
    expect(bed.grain).toBe(200);
    expect(bed.drift).toEqual({ share: 0.9, spread: 1.8, grain: 55, rise: 1.6 });
  });

  it('is a dull red bed with points: a middle coal glows at under a quarter of a high one', () => {
    // Before, a middle coal (level 0.5) stood at 0.42 of a high one (level 0.9) and the bed read as even chips.
    const share = glowAt(0.5) / glowAt(0.9);
    expect(share).toBeGreaterThan(0.15);
    expect(share).toBeLessThan(0.25);
    // Every coal glows a little (the bed is red between its points), and the glow rises with the level.
    expect(glowAt(0.2)).toBeGreaterThan(0.05);
    for (let k = 1; k <= 10; k++) expect(glowAt(k / 10)).toBeGreaterThan(glowAt((k - 1) / 10));
    // No coal glows brighter than the brightest did before (1.3 twice over at a whole glow).
    expect(glowAt(1)).toBeLessThan(1.3 * 2);
  });

  it('draws a coal\'s level more from the slow noise than from its own number, and names the noise in the text once', () => {
    expect(bed.drift.share).toBeGreaterThan(0.5);
    expect(bed.drift.share).toBeLessThan(1);
    // The lump's own share stays under a quarter: at 0.25 the step from dot to dot passed its bars at the hero
    // lens (0.512 lit over 0.50, 0.556 with the lamps out over 0.55, measured on the third drawing).
    expect(1 - bed.drift.share).toBeLessThan(0.25);
    expect(livingText).toContain('float level = mix(lump.y, clamp(0.5 + (fbm3(vec3(p.x, p.y * COAL_DRIFT.w, p.z) * COAL_DRIFT.z) - 0.5) * COAL_DRIFT.y, 0.0, 1.0), COAL_DRIFT.x);');
    expect(livingText).toContain('float heat = smoothstep(uLump.z, uLump.w, level);');
    // A constant of the text, no uniform: the room's rows stay as they were.
    expect(livingText).toContain('COAL_DRIFT: `vec4(${set.grate.bed.drift.share.toFixed(4)}, ${set.grate.bed.drift.spread.toFixed(4)}, ${set.grate.bed.drift.grain.toFixed(4)}, ${set.grate.bed.drift.rise.toFixed(4)})`');
    expect(livingText).not.toMatch(/^\s*uniform (float|vec[234]) [^;\n]*COAL_DRIFT/m);
  });

  it('reads the level from the place alone: no face\'s turn and no dot\'s size enters the bed\'s text', () => {
    // A level that went by a face's turn to the eye showed the heap's own faces as streaks (drawing 1 of this mend).
    const from = livingText.indexOf('} else if (uKind == 17) {');
    const to = livingText.indexOf('} else if (uKind == 11) {');
    expect(from).toBeGreaterThan(0);
    expect(to).toBeGreaterThan(from);
    const text = livingText.slice(from, to);
    expect(text).not.toMatch(/dFdx|dFdy|fwidth/);
    const level = text.split('\n').find((line) => line.includes('float level ='))!;
    expect(level).not.toMatch(/\bn\.|\bv\b|plan/);
  });

  it('leaves the thinning, the beat and the char on the coal\'s own level', () => {
    expect(livingText).toContain('float coal = 0.6 * lump.y + 0.4 * fbm(p.xz * uBed.x * 0.15);');
    expect(livingText).toContain('if (p.z > uSpill.x && coal < 0.3 + 0.45 * smoothstep(uSpill.x, uSpill.y, p.z)) discard;');
    expect(livingText).toContain('albedo *= uLump.x * (0.6 + 0.8 * coal);');
    expect(livingText).toContain('sin(6.2832 * uPulse.y * uTime + coal * 12.0) + 0.4 * sin(6.2832 * uPulse.y * 2.3 * uTime + coal * 31.0 + 1.7)');
    expect(bed.pulse).toEqual({ deep: 0.5, beat: 0.6 });
    expect(bed.low).toBe(0.9);
  });

  it('lays the bright coals in layers: the slow noise changes faster upward than along the floor', () => {
    // The hero lens sees the heap's upright faces far more than its top. A noise of the floor's plan alone does
    // not change up a face at all and ran down it as stripes.
    const mean = (step: [number, number, number]): number =>
      places.reduce((sum, [x, y, z]) => sum + Math.abs(drift(x + step[0], y + step[1], z + step[2]) - drift(x, y, z)), 0) / places.length;
    const up = mean([0, 0.004, 0]);
    const along = mean([0.004, 0, 0]);
    const back = mean([0, 0, 0.004]);
    expect(up).toBeGreaterThan(0.02);
    expect(up / along).toBeGreaterThan(1.3);
    expect(up / back).toBeGreaterThan(1.3);
    // Along the floor it goes the same way to the side as back to front, within a quarter.
    expect(along / back).toBeGreaterThan(0.75);
    expect(along / back).toBeLessThan(1.33);
  });

  it('agrees from a lump to its neighbour and runs the range over the bed', () => {
    // A lump's own number differs from its neighbour's by a third of the range on the mean. The slow noise a
    // whole lump on differs by under half of that (0.107 on this head): neighbouring dots agree more than not.
    const near = places.reduce((sum, [x, y, z]) => sum + Math.abs(drift(x + 1 / bed.grain, y, z) - drift(x, y, z)), 0) / places.length;
    expect(near).toBeLessThan(0.33 / 2);
    // And over the bed it runs the range: dark coals, dull ones and bright ones, each a fair share.
    const levels = places.map(([x, y, z]) => bed.drift.share * drift(x, y, z) + (1 - bed.drift.share) * 0.5);
    const share = (test: (v: number) => boolean): number => levels.filter(test).length / levels.length;
    expect(share((v) => v > 0.7)).toBeGreaterThan(0.08);
    expect(share((v) => v > 0.7)).toBeLessThan(0.35);
    expect(share((v) => v < 0.35)).toBeGreaterThan(0.08);
    expect(share((v) => v < 0.35)).toBeLessThan(0.35);
    expect(share((v) => v >= 0.35 && v <= 0.7)).toBeGreaterThan(0.4);
  });
});
