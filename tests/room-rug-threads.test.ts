import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The rug's fringe as soft threads (Decision (901) point 3): by rule in the strip that is there, behind the word
// rug.threads, on since Decision (913) point 3 (it held in a slow tilt at High and at Medium and Low), kept as a
// word that one line turns off. No triangle, no file, no uniform and no draw call is added. No picture is drawn
// here: that a tassel reads as threads and the hero lens shows no dashed line is judged by eye on the sheets.
describe('the rug\'s fringe as soft threads', () => {
  const plan = roomPlan('living');
  const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
  const word = roomSettings.living.rug.threads as { on: boolean };
  const materials = (room: ReturnType<typeof buildLivingRoom>): THREE.ShaderMaterial[] => {
    const seen = new Set<THREE.ShaderMaterial>();
    room.group.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (material && material.defines && 'SHELF_SHADE' in material.defines) seen.add(material);
    });
    return [...seen];
  };
  const set = roomSettings.living.rug.threads;
  const four = (a: number, b: number, c: number, d: number): string => `vec4(${a.toFixed(4)}, ${b.toFixed(4)}, ${c.toFixed(4)}, ${d.toFixed(4)})`;
  const DRAWN = four(set.wide, set.waves, set.wave, set.cut);
  const OFF = four(0, set.waves, set.wave, set.cut);
  const SPREAD = four(set.spread[0], set.spread[1], set.edge, set.single);
  const LIE = `vec2(${set.lean.toFixed(4)}, ${set.even.toFixed(4)})`;

  it('stands on, at the numbers of its second drawing', () => {
    expect(roomSettings.living.rug.threads).toEqual({ on: true, wide: 0.2, waves: 45, wave: 0.35, cut: 0.06, spread: [0.14, 0.2], edge: 0.55, single: 0.3, lean: 0.5, even: 0.8 });
    for (const m of materials(buildLivingRoom(plan))) {
      expect(m.defines?.RUG_THREADS).toBe(DRAWN);
      expect(m.defines?.RUG_SPREAD).toBe(SPREAD);
      expect(m.defines?.RUG_LIE).toBe(LIE);
    }
  });

  it('one line turns it off: the word off gives a strand no width on every material', () => {
    const was = word.on;
    word.on = false;
    try {
      const all = materials(buildLivingRoom(plan));
      expect(all.length).toBeGreaterThan(10);
      for (const m of all) expect(m.defines?.RUG_THREADS).toBe(OFF);
    } finally {
      word.on = was;
    }
  });

  it('off by its word leaves the fringe as it stood: the old rule is whole and is the other branch of one test', () => {
    expect(text.split('if (RUG_THREADS.x > 0.0) {').length - 1).toBe(1);
    expect(text).toContain('if (mix(band, cover, seen) < 0.5) discard;');
    expect(text).toContain('if (past < len && off < 0.5 * uRugTassel.x * (1.0 - 0.45 * past / len)) { cover = 1.0; tone = 0.8 + 0.4 * h2; }');
    expect(text).toContain('albedo = mix(uRugCream, vec3(dot(uRugCream, vec3(0.2126, 0.7152, 0.0722))), uRugTassel.z) * 1.7 * tone * weave;\n      }\n    } else if (uRugOn > 0.5) {');
    const from = text.indexOf('if (RUG_THREADS.x > 0.0) {');
    const to = text.indexOf('      } else {\n      float cover = 0.0, tone = 1.0;');
    expect(from).toBeGreaterThan(0);
    expect(to).toBeGreaterThan(from);
    // Nothing of the threads is read in the old rule's branch.
    const done = text.indexOf('} else if (uRugOn > 0.5) {', to);
    expect(done).toBeGreaterThan(to);
    expect(text.slice(to, done).split(/RUG_(THREADS|SPREAD|UNDER|LIE)/).length - 1).toBe(0);
  });

  it('on by its word is constants of the text on every material, and no uniform', () => {
    const was = word.on;
    word.on = true;
    try {
      const all = materials(buildLivingRoom(plan));
      expect(all.length).toBeGreaterThan(10);
      for (const m of all) expect(m.defines?.RUG_THREADS).toBe(DRAWN);
    } finally {
      word.on = was;
    }
    expect(text).not.toMatch(/uniform\s+\w+\s+(RUG_THREADS|RUG_SPREAD|RUG_UNDER|RUG_LIE|uRugThreads)\b/);
    // The boards' own brown lies under a strand that covers a pixel in part.
    const floor = roomSettings.living.surfaces.floor;
    const under = `vec3(${floor[0].toFixed(4)}, ${floor[1].toFixed(4)}, ${floor[2].toFixed(4)})`;
    for (const m of materials(buildLivingRoom(plan))) expect(m.defines?.RUG_UNDER).toBe(under);
  });

  it('draws a strand with an edge one pixel soft, never thinner than half a pixel, and gives a pixel its share of strand and of board', () => {
    expect(text).toContain('float wide = max(wk, 0.5 * dots.y);');
    expect(text).toContain('float c = clamp((wide - off) / dots.y + 0.5, 0.0, 1.0) * (wk / wide) * clamp((lk - past) / dots.x + 0.5, 0.0, 1.0);');
    expect(text).toContain('held += c * (1.0 - held);');
    expect(text).toContain('if (held < RUG_THREADS.w) discard;');
    expect(text).toContain('albedo = mix(RUG_UNDER, pale, held);');
  });

  it('keeps a tassel\'s strands inside reach of the three tassels the rule reads', () => {
    // A strand's middle at its tip lies no further from its tassel's middle than the spread, half the wave and the
    // lean; with its half width that stays inside one pitch and a half, so no strand is cut where the rule stops
    // reading (drawing one leaned 1.5 pitches and was cut: the fault this line holds off).
    const far = set.spread[0] + set.spread[1] + 0.5 * set.wave + set.wide + set.lean;
    expect(far).toBeLessThan(1.5);
    expect(text).toContain('float mid = (id + 0.5) * uRugTassel.x + uRugTassel.x * RUG_LIE.x * (2.0 * h2 - 1.0) * past / uRugSize.z;');
    expect(set.even).toBeGreaterThan(0.5);
    expect(set.even).toBeLessThanOrEqual(1);
    expect(set.cut).toBeGreaterThan(0);
    expect(set.cut).toBeLessThan(0.2);
  });

  it('adds no triangle: the rug is still its top, four sides and a strip past each short end', () => {
    const room = buildLivingRoom(plan);
    let rug: THREE.Mesh | undefined;
    room.group.traverse((o) => {
      if (o.name === 'rug') rug = o as THREE.Mesh;
    });
    if (!rug) throw new Error('the room has no rug');
    expect(rug.geometry.getAttribute('position').count / 3).toBe(14);
  });
});
