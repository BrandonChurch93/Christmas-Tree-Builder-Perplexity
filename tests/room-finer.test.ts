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
  const KNIT = { on: true, cells: 250, tone: 0.4, furrow: 0.4 };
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

  it('the chair: the wool\'s fuzz and a stitch\'s furrow stand on, and none is drawn at 1600 across', () => {
    const knit = set.armchair.knit.finer;
    expect(knit).toEqual(KNIT);
    // A cell stays under two picture points on the chair's nearest face, and a stitch under four.
    expect(CHAIR_NEAREST_AT_1600 / knit.cells).toBeLessThan(2);
    expect(CHAIR_NEAREST_AT_1600 * set.armchair.knit.stitch).toBeLessThan(4);
    expect(text).toContain('float held = smoothstep(4.0, 6.0, uKnit.w / max(length(vec2(dFdx(vUv.y), dFdy(vUv.y))), 0.00001));');
    // The stitches stand where they stood.
    expect(set.armchair.knit.stitch).toBe(0.008);
    expect(set.armchair.knit.stitches).toBe(0.26);
  });

  it('the chair: it is a constant of the text on every material of the surface text, and no uniform', () => {
    const all = materials(buildLivingRoom(plan));
    expect(all.length).toBeGreaterThan(10);
    for (const m of all) {
      expect(m.defines?.KNIT_FINER).toBe(KNIT_WORD);
    }
    expect(text).not.toMatch(/uniform\s+\w+\s+(?:\w+,\s*)*(KNIT_FINER|uKnitFiner)\b/);
    // It is read in one place: the wool's in the tone.
    expect(text).toContain('albedo *= (1.0 + KNIT_FINER.y * finerCell(p, KNIT_FINER.x)) * (1.0 - KNIT_FINER.z * held * inBody * (stitch * stitch * stitch - 0.27));');
    expect(text.split('KNIT_FINER.x').length - 1).toBe(1);
  });

  it('the chair: it is off by its word, and the text then reads nothing of it', () => {
    const knit = set.armchair.knit.finer as { on: boolean };
    knit.on = false;
    try {
      for (const m of materials(buildLivingRoom(plan))) {
        expect(m.defines?.KNIT_FINER).toBe(`vec3(${KNIT.cells.toFixed(4)}, 0.0000, 0.0000)`);
      }
    } finally {
      knit.on = true;
    }
    expect(text).toContain('if (KNIT_FINER.y + KNIT_FINER.z > 0.0) {');
  });

  it('a change of level remakes no material for them: the same rule of picture points stands at High, Medium and Low', () => {
    const room = buildLivingRoom(plan);
    const all = materials(room).filter((m) => m.name !== 'room floor');
    const made = all.map((m) => m.version);
    // Restated when the plaster's relief went on by default (Decision (938) point 3): the wall's program and the
    // ceiling's are made again when the level goes to Low or leaves it, by the relief's own word and no other
    // (tests/room-plaster-relief.test.ts holds that rule), so those two count the crossings of Low; every other
    // material stays as it was made. The paint's program counts them likewise where the rod's iron is on by its
    // word (tests/room-rod-iron.test.ts).
    const near = roomSettings.living.surfaces.plasterNear;
    const walls = (m: THREE.ShaderMaterial): boolean =>
      (near.on && near.relief.on && (m.name === 'room plaster' || m.name === 'room ceiling')) || (roomSettings.living.curtain.iron.on && m.name === 'room darkPaint');
    let low = false;
    let crossed = 0;
    // Restated again when the drapes' near thread went on by default (Decision (968) point 4): the linen's program
    // is made again when the level goes to High or leaves it, by the thread's own word and no other
    // (tests/room-drape-thread-near.test.ts holds that rule), so the linen counts the crossings of High. The
    // drapes' hem, on by default since Decision (972) point 5, makes the same program again at the same change.
    // The hearth stone's sheet, on by default since Decision (993) point 3, makes the stones' program again at that
    // change too, by its own word and no other (tests/room-hearth-sheet.test.ts holds that rule).
    const linen = (m: THREE.ShaderMaterial): boolean =>
      ((roomSettings.living.curtain.threadNear.on || roomSettings.living.curtain.hem.on) && m.name === 'room linen') || (roomSettings.living.stone.flagSheet.on && m.name === 'room fieldstone');
    let high = true;
    let crossedHigh = 0;
    for (const level of ['low', 'medium', 'high'] as const) {
      room.setQuality(level);
      if ((level === 'low') !== low) { low = level === 'low'; crossed += 1; }
      if ((level === 'high') !== high) { high = level === 'high'; crossedHigh += 1; }
      for (const m of all) expect(m.defines?.KNIT_FINER).toBe(KNIT_WORD);
      expect(all.map((m) => m.version)).toEqual(made.map((v, i) => v + (walls(all[i]!) ? crossed : 0) + (linen(all[i]!) ? crossedHigh : 0)));
    }
  });
});
