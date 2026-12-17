import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { roomSettings } from '../src/world/rooms/roomSettings';
import { STANDIN_SET_COLOURS } from '../src/world/lights/standin';

// The room's share of the tree's light taking the lit strand's colour further (strandFollow), behind a word that is
// off (Decision (788), point 3). The level by the frame is not the room's to make: it draws the strength handed.
describe('the strand\'s colour followed further behind a word', () => {
  const tree = roomSettings.living.layers.tree;
  const word = roomSettings.living.strandFollow;
  const seen = (c: readonly number[]): number => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
  const mean = (name: string): number[] => {
    const sum = new THREE.Color(0, 0, 0);
    const set = STANDIN_SET_COLOURS[name]!;
    for (const c of set) sum.add(new THREE.Color(c));
    sum.multiplyScalar(1 / set.length);
    return [sum.r, sum.g, sum.b];
  };
  /** The room's rule (living.ts, setTreeGlow) at a power: the shift against warm white, then the two caps. */
  const room = (colour: readonly number[], follow: number): number[] => {
    const shift = colour.map((v, i) => tree.colour[i]! * Math.exp(follow * Math.log(Math.max(1e-300, v / tree.strand[i]!))));
    const hold = Math.min(1, Math.max(...colour) / Math.max(...shift));
    const even = seen(tree.colour) / seen(shift);
    return shift.map((v) => v * Math.min(hold, even));
  };

  it('is off, and the power of the rule stays the settings\' own', () => {
    expect(word.on).toBe(false);
    expect(tree.follow).toBe(0.3);
    const text = readFileSync('src/world/rooms/living.ts', 'utf8');
    expect(text).toContain('const follow = set.strandFollow.on ? set.strandFollow.follow : tree.follow;');
    expect(text).toContain('const r = tree.colour[0] * pow(Math.max(0, colour.r) / tree.strand[0], follow);');
    expect(text).toContain('const g = tree.colour[1] * pow(Math.max(0, colour.g) / tree.strand[1], follow);');
    expect(text).toContain('const b = tree.colour[2] * pow(Math.max(0, colour.b) / tree.strand[2], follow);');
  });

  it('on, lays more of a strand\'s own colour: under Frost blue stands over red further, and warm white is not moved', () => {
    expect(word.follow).toBeGreaterThan(tree.follow);
    expect(word.follow).toBeLessThanOrEqual(1);
    const was = room(mean('frost'), tree.follow);
    const now = room(mean('frost'), word.follow);
    expect(now[2]! / now[0]!).toBeGreaterThan(was[2]! / was[0]!);
    // Read at the hero lens, lamps out, the plain wall's own tone takes red over blue 1.84 times (3.28 on the
    // wall under warm white over the rule's 0.75 to 0.42): the wall reads bluer than grey from there on.
    const wall = 3.28 / (tree.colour[0] / tree.colour[2]);
    expect((was[0]! / was[2]!) * wall).toBeGreaterThan(1);
    expect((now[0]! / now[2]!) * wall).toBeLessThan(1);
    const warm = room(mean('warm'), word.follow);
    for (let i = 0; i < 3; i += 1) expect(warm[i]).toBeCloseTo(tree.colour[i]!, 9);
  });

  it('keeps both caps at its power: no strand of the design lights the room more than warm white, none past its strongest', () => {
    for (const name of Object.keys(STANDIN_SET_COLOURS)) {
      const colour = mean(name);
      const drawn = room(colour, word.follow);
      expect(seen(drawn), name).toBeLessThanOrEqual(seen(tree.colour) + 1e-12);
      for (let i = 0; i < 3; i += 1) expect(drawn[i]!, name).toBeLessThanOrEqual(Math.max(...colour) + 1e-12);
    }
  });
});
