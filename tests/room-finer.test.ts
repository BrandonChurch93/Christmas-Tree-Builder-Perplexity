import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The steps finer than the first view holds (Decision (624)). The surfaces drawn by rule were fitted at 1600 across
// and ran out of detail on a screen of 3840. Each cure adds a finer step by rule, drawn by its own width on the
// screen: none at two picture points or less, whole at four, and sized so that the first view at 1600 across draws
// none of it. Constants of the text, no uniform, and drawn by the same rule at every level.
describe('the steps finer than the first view holds', () => {
  const plan = roomPlan('living');
  const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
  const set = roomSettings.living;
  const materials = (room: ReturnType<typeof buildLivingRoom>): THREE.ShaderMaterial[] => {
    const seen = new Set<THREE.ShaderMaterial>();
    room.group.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (material && material.defines && 'SHELF_SHADE' in material.defines) seen.add(material);
    });
    return [...seen];
  };
  // The most picture points a metre of the surface covers in the first view and at the hero lens, 1600 across
  // (counted in the stills at 3840 across and divided by 2.4): the chair's nearest face.
  const CHAIR_NEAREST_AT_1600 = 479;
  const HIDE = { on: true, cells: 250, tone: 0.12, gleam: 0.8, pull: [8, 0.26] };
  const PULL_WORD = `vec2(${HIDE.pull[0]!.toFixed(4)}, ${HIDE.pull[1]!.toFixed(4)})`;
  const KNIT = { on: true, cells: 250, tone: 0.4, furrow: 0.4 };
  const HIDE_WORD = `vec3(${HIDE.cells.toFixed(4)}, ${HIDE.tone.toFixed(4)}, ${HIDE.gleam.toFixed(4)})`;
  const KNIT_WORD = `vec3(${KNIT.cells.toFixed(4)}, ${KNIT.tone.toFixed(4)}, ${KNIT.furrow.toFixed(4)})`;

  it('draws a cell by its own width on the screen, the narrower way: none at two picture points or less, whole at four', () => {
    expect(text).toContain('float wide = 1.0 / (cells * max(max(length(dFdx(q)), length(dFdy(q))), 0.0000001));');
    expect(text).toContain('float drawn = smoothstep(2.0, 4.0, wide);');
    // Where none is drawn nothing is read, and a cell moves its surface about a mean of 0.
    expect(text).toContain('if (drawn <= 0.0) return 0.0;');
    expect(text).toContain('return drawn * (2.0 * mix(na, nb, f.z) - 1.0);');
    // The grid closes on itself, so the numbers it is told by stay small.
    expect(text).toContain('vec3 a = mod(i, 128.0), b = mod(i + 1.0, 128.0);');
  });

  it('the chair: the hide\'s pebble, the wool\'s fuzz and a stitch\'s furrow stand on, and none is drawn at 1600 across', () => {
    const hide = set.armchair.hide.finer, knit = set.armchair.knit.finer;
    expect(hide).toEqual(HIDE);
    expect(knit).toEqual(KNIT);
    // A cell stays under two picture points on the chair's nearest face, and a stitch under four.
    for (const cells of [hide.cells, knit.cells]) expect(CHAIR_NEAREST_AT_1600 / cells).toBeLessThan(2);
    expect(CHAIR_NEAREST_AT_1600 * set.armchair.knit.stitch).toBeLessThan(4);
    expect(text).toContain('float held = smoothstep(4.0, 6.0, uKnit.w / max(length(vec2(dFdx(vUv.y), dFdy(vUv.y))), 0.00001));');
    // The older grain and the stitches stand where they stood.
    expect(set.armchair.hide.grain).toEqual([160, 0.06]);
    expect(set.armchair.knit.stitch).toBe(0.008);
    expect(set.armchair.knit.stitches).toBe(0.26);
  });

  it('the chair: they are constants of the text on every material of the surface text, and no uniform', () => {
    const all = materials(buildLivingRoom(plan));
    expect(all.length).toBeGreaterThan(10);
    for (const m of all) {
      expect(m.defines?.HIDE_FINER).toBe(HIDE_WORD);
      expect(m.defines?.HIDE_PULL).toBe(PULL_WORD);
      expect(m.defines?.KNIT_FINER).toBe(KNIT_WORD);
    }
    expect(text).not.toMatch(/uniform\s+\w+\s+(?:\w+,\s*)*(HIDE_FINER|HIDE_PULL|KNIT_FINER|uHideFiner|uHidePull|uKnitFiner)\b/);
    // Each is read in one place: the hide's in the tone and the gleam, the wool's in the tone.
    expect(text).toContain('float pebble = finerCell(p, HIDE_FINER.x);');
    // A line of pull is a cell drawn long down an upright face; a face that looks up has none.
    expect(text).toContain('float pull = HIDE_PULL.y * (1.0 - w.y) * finerCell(vec3(p.x, p.y / HIDE_PULL.x, p.z) + 13.7, HIDE_FINER.x);');
    expect(text).toContain('albedo *= 1.0 + HIDE_FINER.y * pebble + pull;');
    expect(text).toContain('gloss *= 1.0 + HIDE_FINER.z * pebble + pull;');
    expect(text).toContain('albedo *= (1.0 + KNIT_FINER.y * finerCell(p, KNIT_FINER.x)) * (1.0 - KNIT_FINER.z * held * inBody * (stitch * stitch * stitch - 0.27));');
    expect(text.split('HIDE_FINER.x').length - 1).toBe(2);
    expect(text.split('KNIT_FINER.x').length - 1).toBe(1);
  });

  it('the chair: each is off by its word, and the text then reads nothing of it', () => {
    const hide = set.armchair.hide.finer as { on: boolean }, knit = set.armchair.knit.finer as { on: boolean };
    hide.on = false;
    knit.on = false;
    try {
      for (const m of materials(buildLivingRoom(plan))) {
        expect(m.defines?.HIDE_FINER).toBe(`vec3(${HIDE.cells.toFixed(4)}, 0.0000, 0.0000)`);
        expect(m.defines?.HIDE_PULL).toBe(`vec2(${HIDE.pull[0]!.toFixed(4)}, 0.0000)`);
        expect(m.defines?.KNIT_FINER).toBe(`vec3(${KNIT.cells.toFixed(4)}, 0.0000, 0.0000)`);
      }
    } finally {
      hide.on = true;
      knit.on = true;
    }
    expect(text).toContain('if (HIDE_FINER.y + HIDE_FINER.z + HIDE_PULL.y > 0.0) {');
    expect(text).toContain('if (KNIT_FINER.y + KNIT_FINER.z > 0.0) {');
  });

  it('a change of level remakes no material for them: the same rule of picture points stands at High, Medium and Low', () => {
    const room = buildLivingRoom(plan);
    const all = materials(room).filter((m) => m.name !== 'room floor');
    const made = all.map((m) => m.version);
    for (const level of ['low', 'medium', 'high'] as const) {
      room.setQuality(level);
      for (const m of all) expect(m.defines?.HIDE_FINER).toBe(HIDE_WORD);
      expect(all.map((m) => m.version)).toEqual(made);
    }
  });
});
