import { describe, expect, it } from 'vitest';
import { roomPlan } from '../src/world/rooms/plan';
import { lampsAtEvening, treeBesideLampsAt } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';
import livingText from '../src/world/rooms/living.ts?raw';
import settingsText from '../src/world/rooms/roomSettings.ts?raw';

// The tree's baked light under the mantel's beam (Decision (763) 4): a named departure from the bake, on the head of
// the fire's opening and the row under the beam, bounded by the lead's terms.
describe('the tree\'s baked light under the mantel\'s beam', () => {
  const plan = roomPlan('living');
  const set = roomSettings.living;
  const under = set.baked.treeUnderBeam;

  it('keeps a share inside the bound it was granted, and its note names it a departure', () => {
    expect(under.keeps).toBe(0.53);
    // Decision (763) 4c: a share from 0.4 to 0.8; outside that, a word to the lead first.
    expect(under.keeps).toBeGreaterThanOrEqual(0.4);
    expect(under.keeps).toBeLessThanOrEqual(0.8);
    expect(under.edge).toBe(0.04);
    const at = settingsText.indexOf('treeUnderBeam: {');
    const note = settingsText.slice(settingsText.lastIndexOf('/**', at), at);
    expect(note).toContain('A NAMED DEPARTURE from the bake (Decision (763) 4), because');
    expect(livingText).toContain('// A NAMED DEPARTURE from the bake (Decision (763) 4)');
  });

  it('is a constant of the stones\' text and no uniform, on the breast\'s front under the beam alone', () => {
    const lines = livingText.split('\n').filter((l) => l.includes('STONE_TREE_UNDER') && !l.trim().startsWith('//'));
    expect(lines.length).toBe(2);
    const line = 'if (piece == 5 && beamUnder > 0.0) tT *= mix(1.0, STONE_TREE_UNDER.x, smoothstep(uMouthTop.y - max(STONE_TREE_UNDER.y, 0.001), uMouthTop.y, p.y));';
    expect(livingText).toContain(line);
    expect(livingText).toContain('STONE_TREE_UNDER: `vec2(${set.baked.treeUnderBeam.keeps.toFixed(4)}, ${set.baked.treeUnderBeam.edge.toFixed(4)})`');
    expect(livingText).not.toMatch(/^uniform [a-z0-9]+ [^;\n]*STONE_TREE_UNDER/m);
    // It stands where the tree's own light is in hand and before the lights are summed; no other light is touched by it.
    const at = livingText.indexOf(line);
    expect(at).toBeGreaterThan(livingText.indexOf('vec3 tT = eT * eT, tW = eW * eW, tL = eL * eL;'));
    expect(at).toBeGreaterThan(livingText.indexOf('float beamUnder = uBeam.x - 0.5 * uBeam.y - p.y;'));
    expect(at).toBeLessThan(livingText.indexOf('+ tT * uSheetRange.y * gain.y * uTreeCol * uTree * rakeT\n      + tL * uSheetRange.z * gain.z * uSheetLampTint * uLamps * lampsTaken'));
  });

  it('runs from the opening\'s head to the beam, and comes in below the head over less than a course', () => {
    const mouth = plan.boxes.find((b) => b.name === 'firebox')!, beam = plan.boxes.find((b) => b.name === 'mantel')!;
    const head = mouth.at[1] + mouth.size[1] / 2, beamFoot = beam.at[1] - beam.size[1] / 2;
    expect(head).toBeCloseTo(0.88, 6);
    expect(beamFoot).toBeCloseTo(1.26, 6);
    // The rule in numbers, as the text has it.
    const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const keeps = (y: number): number => (beamFoot - y > 0 ? 1 + (under.keeps - 1) * smooth(head - Math.max(under.edge, 0.001), head, y) : 1);
    // The head's stones and the row under the beam keep the share, whole.
    for (const y of [head, head + 0.01, 1.0, 1.2, beamFoot - 0.001]) expect(keeps(y)).toBeCloseTo(under.keeps, 10);
    // The breast over the mantel keeps the bake whole, and so do the piers from the edge down.
    for (const y of [beamFoot + 0.001, 1.5, 2.6]) expect(keeps(y)).toBe(1);
    for (const y of [head - under.edge, 0.6, 0.2]) expect(keeps(y)).toBe(1);
    // The edge is narrower than the lowest course a stone may have, so it lies over the joint and a stone's top only.
    expect(under.edge).toBeLessThan(set.stone.wall.coursed!.height[0]);
    expect(under.edge).toBeGreaterThan(0);
    // It never lightens.
    for (const y of [0.85, 0.86, 0.87, 0.9, 1.1]) expect(keeps(y)).toBeLessThanOrEqual(1);
  });

  it('cannot move the lit state: beside the lamps the chimney\'s stone keeps none of the tree\'s baked light', () => {
    expect(set.baked.besidePlaces.stone).toBe(0);
    expect(treeBesideLampsAt(lampsAtEvening())[1]).toBe(0);
    expect(treeBesideLampsAt(1)[1]).toBe(0);
    expect(treeBesideLampsAt(0)[1]).toBe(1);
    // The stones' share of the tree stands on the tree's light before this line, so the product is nothing there.
    expect(livingText.indexOf('if (piece >= 5 && piece <= 7) { tT *= uPlaceKeeps.y;')).toBeGreaterThan(0);
    expect(livingText.indexOf('if (piece >= 5 && piece <= 7) { tT *= uPlaceKeeps.y;')).toBeLessThan(livingText.indexOf('tT *= mix(1.0, STONE_TREE_UNDER.x'));
  });
});
