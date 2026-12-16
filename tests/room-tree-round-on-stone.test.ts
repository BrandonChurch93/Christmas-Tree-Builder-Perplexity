import { describe, expect, it } from 'vitest';
import { lampsAtEvening, treeBesideLampsAt } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';
import livingText from '../src/world/rooms/living.ts?raw';

// The tree's baked light on the chimney's stone is of two kinds: what came straight from the tree's lights keeps the
// lean to the tree's place, what came round the room is taken by how far a stone lies as the wall does. The shares
// are the bake's own (the settings' baked.treeRoundOnStone tells where they were read).
describe('the tree\'s baked light that came round the room, on the chimney\'s stone', () => {
  const set = roomSettings.living;
  const round = set.baked.treeRoundOnStone;

  it('holds the shares the bake has, each a share', () => {
    expect(round).toEqual({ breast: 0.26, cheekLeft: 1, cheekRight: 0.43 });
    for (const share of Object.values(round)) {
      expect(share).toBeGreaterThanOrEqual(0);
      expect(share).toBeLessThanOrEqual(1);
    }
    // The left cheek faces away from the tree and has no straight light of it; the right cheek, turned to the
    // tree's side, has more straight light than the left and less than the breast's front, which faces the tree.
    expect(round.cheekLeft).toBe(1);
    expect(round.cheekRight).toBeLessThan(round.cheekLeft);
    expect(round.breast).toBeLessThan(round.cheekRight);
  });

  it('is a constant of the stones\' text and no uniform, on the chimney\'s three faces alone', () => {
    const lines = livingText.split('\n').filter((l) => l.includes('STONE_TREE_ROUND') && !l.trim().startsWith('//'));
    expect(lines.length).toBe(2);
    const line = 'if (piece >= 5 && piece <= 7) rakeT = mix(rakeT, soft, piece == 5 ? STONE_TREE_ROUND.x : (piece == 6 ? STONE_TREE_ROUND.y : STONE_TREE_ROUND.z));';
    expect(livingText).toContain(line);
    expect(livingText).toContain('STONE_TREE_ROUND: `vec3(${set.baked.treeRoundOnStone.breast.toFixed(4)}, ${set.baked.treeRoundOnStone.cheekLeft.toFixed(4)}, ${set.baked.treeRoundOnStone.cheekRight.toFixed(4)})`');
    expect(livingText).not.toMatch(/^uniform [a-z0-9]+ [^;\n]*STONE_TREE_ROUND/m);
    // It stands after the lean to the tree and the turn to the wall's face are in hand, and before the lights are
    // summed; the tree's light alone is taken by it.
    const at = livingText.indexOf(line);
    expect(at).toBeGreaterThan(livingText.indexOf('float rakeT = mix(1.0, clamp((dot(n, lt) * 0.85 + 0.15) / max(dot(face, lt) * 0.85 + 0.15, 0.25), 0.0, 2.5), uRake);'));
    expect(at).toBeGreaterThan(livingText.indexOf('float soft = mix(1.0, 0.55 + 0.45 * max(dot(n, face), 0.0), uRake);'));
    expect(at).toBeLessThan(livingText.indexOf('+ tT * uSheetRange.y * gain.y * uTreeCol * uTree * rakeT\n      + tL * uSheetRange.z * gain.z * uSheetLampTint * uLamps * lampsTaken'));
    // The faces are the sheet's regions 5, 6 and 7 in that order: the breast, the left cheek, the right cheek.
    expect(livingText).toContain('vec3 face = uRegFacing[piece];');
  });

  it('is the rule in numbers: a flat front takes the bake whole, a turned face leans by the straight share', () => {
    const rake = set.baked.rake;
    const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
    const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
    // toTree: how far the face itself looks to the tree's place; turned: how far the stone's own face does;
    // asWall: how far the stone's face lies as the wall does.
    const taken = (share: number, toTree: number, turned: number, asWall: number): number => {
      const lean = mix(1, clamp((turned * 0.85 + 0.15) / Math.max(toTree * 0.85 + 0.15, 0.25), 0, 2.5), rake);
      const soft = mix(1, 0.55 + 0.45 * Math.max(asWall, 0), rake);
      return mix(lean, soft, share);
    };
    // A front that lies as the wall does takes what the sheet holds, whatever the share.
    for (const share of [0, round.breast, round.cheekRight, 1]) expect(taken(share, 0.55, 0.55, 1)).toBeCloseTo(1, 10);
    // A face turned from the tree loses less than with the lean on the whole, one turned to it gains less.
    const away = taken(round.breast, 0.55, 0.3, 0.95), awayBefore = taken(0, 0.55, 0.3, 0.95);
    const toward = taken(round.breast, 0.55, 0.8, 0.95), towardBefore = taken(0, 0.55, 0.8, 0.95);
    expect(awayBefore).toBeLessThan(1);
    expect(away).toBeGreaterThan(awayBefore);
    expect(away).toBeLessThan(1);
    expect(towardBefore).toBeGreaterThan(1);
    expect(toward).toBeLessThan(towardBefore);
    expect(toward).toBeGreaterThan(1);
    // The two lie alike to the wall, so the spread between them is the straight share of what it was.
    expect((toward - away) / (towardBefore - awayBefore)).toBeCloseTo(1 - round.breast, 6);
    // On the left cheek no lean to the tree is left at all.
    expect(taken(round.cheekLeft, -0.6, -0.2, 0.9)).toBeCloseTo(mix(1, 0.55 + 0.45 * 0.9, rake), 10);
  });

  it('cannot move the lit state: beside the lamps the chimney\'s stone keeps none of the tree\'s baked light', () => {
    expect(set.baked.besidePlaces.stone).toBe(0);
    expect(treeBesideLampsAt(lampsAtEvening())[1]).toBe(0);
    expect(treeBesideLampsAt(1)[1]).toBe(0);
    expect(treeBesideLampsAt(0)[1]).toBe(1);
    expect(livingText.indexOf('if (piece >= 5 && piece <= 7) { tT *= uPlaceKeeps.y;')).toBeGreaterThan(0);
  });
});
