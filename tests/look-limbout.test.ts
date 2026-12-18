// THE LIMB TUBES FACE OUTWARD (decision (1063), point 5): the look word `limbout`, a trial, off, outside the word all.
// The two side directions of a limb's tube are left-handed about its axis, so each triangle's front faced the axis.
// The bark draws fronts alone: the lens saw each tube's far wall from within, lit as the side turned from the lens
// and one tube's breadth too deep. With the word each triangle is wound the other way: its front faces outward, as
// its normal does.
// Held here: the word; that without it the tubes are as they were, fronts to the axis; that with it every front faces
// outward; and that nothing else of the tubes differs: no place, no normal, no colour, no triangle.

import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, setLook } from '../src/core/lookSettings';
import { growTree } from '../src/world/tree/grow';
import { limbGeometry } from '../src/world/tree/standin';
import { limbBarkDefines } from '../src/world/tree/limbs';
import { lookSettings } from '../src/core/lookSettings';

const tree = growTree('fraser', 7.5, config.seed);

afterEach(() => {
  for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
});

/** For each triangle: its own facing (the cross of its edges) times the mean of its corners' normals. Over 0: the front faces outward. */
function facings(g: ReturnType<typeof limbGeometry>): number[] {
  const p = g.getAttribute('position').array as Float32Array;
  const n = g.getAttribute('normal').array as Float32Array;
  const ix = g.index!.array;
  const out: number[] = [];
  for (let t = 0; t < ix.length; t += 3) {
    const [a, b, c] = [ix[t]! * 3, ix[t + 1]! * 3, ix[t + 2]! * 3];
    const e1 = [p[b]! - p[a]!, p[b + 1]! - p[a + 1]!, p[b + 2]! - p[a + 2]!];
    const e2 = [p[c]! - p[a]!, p[c + 1]! - p[a + 1]!, p[c + 2]! - p[a + 2]!];
    const x = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!];
    const m = [n[a]! + n[b]! + n[c]!, n[a + 1]! + n[b + 1]! + n[c + 1]!, n[a + 2]! + n[b + 2]! + n[c + 2]!];
    const size = Math.hypot(x[0]!, x[1]!, x[2]!) * Math.hypot(m[0]!, m[1]!, m[2]!);
    out.push(size > 0 ? (x[0]! * m[0]! + x[1]! * m[1]! + x[2]! * m[2]!) / size : 0);
  }
  return out;
}

describe('the limb tubes face outward: the word limbout', () => {
  it('is a trial word, off, outside the word all; a page asks for it by name', () => {
    expect(LOOK_TRIALS).toContain('limbout');
    expect(LOOK_KEPT).not.toContain('limbout');
    expect(LOOK_WITH_ALL).not.toContain('limbout');
    expect(lookOn('limbout')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('limbout')).toBe(false);
    lookFromAddress('?look=all,limbout');
    expect(lookOn('limbout')).toBe(true);
  });

  it('without the word leaves the tubes as they were: every triangle\'s front faces the axis', () => {
    const f = facings(limbGeometry(tree));
    expect(f.length).toBe(tree.limbCount * 10);
    expect(f.filter((v) => v < -0.5).length).toBe(f.length);
  });

  it('with the word turns every triangle\'s front outward, as its normal faces', () => {
    setLook('limbout', true);
    const f = facings(limbGeometry(tree));
    expect(f.length).toBe(tree.limbCount * 10);
    expect(f.filter((v) => v > 0.5).length).toBe(f.length);
  });

  it('changes nothing else: the same places, normals and colours, the same triangles each with its corners in the other order', () => {
    const off = limbGeometry(tree);
    setLook('limbout', true);
    const on = limbGeometry(tree);
    for (const name of ['position', 'normal', 'color']) {
      expect(Array.from(on.getAttribute(name).array), name).toEqual(Array.from(off.getAttribute(name).array));
    }
    const a = off.index!.array;
    const b = on.index!.array;
    expect(b.length).toBe(a.length);
    let same = 0;
    for (let t = 0; t < a.length; t += 3) {
      const x = [a[t]!, a[t + 1]!, a[t + 2]!].sort((p, q) => p - q);
      const y = [b[t]!, b[t + 1]!, b[t + 2]!].sort((p, q) => p - q);
      if (x[0] === y[0] && x[1] === y[1] && x[2] === y[2]) same += 1;
    }
    expect(same).toBe(a.length / 3);
  });

  it('with the word paints the round for the wall that is seen (limbOut.round); without it the round is limbBark\'s', () => {
    const was = lookSettings.fraser.limbBark.round;
    expect(limbBarkDefines().LB_UP).toBe(was[0].toFixed(3));
    expect(limbBarkDefines().LB_UNDER).toBe(was[1].toFixed(3));
    setLook('limbout', true);
    const set = lookSettings.fraser.limbOut.round;
    expect(set).toEqual([-0.75, -0.5]);
    expect(limbBarkDefines().LB_UP).toBe('-0.750');
    expect(limbBarkDefines().LB_UNDER).toBe('-0.500');
    // The upper wall is painted as the lens saw it before the turn; the under wall no darker than it was.
    expect(set[0]).toBe(-was[1]);
    expect(-set[1]).toBeGreaterThanOrEqual(was[0]);
  });
});
