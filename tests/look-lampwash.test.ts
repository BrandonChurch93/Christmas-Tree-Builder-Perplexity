// THE GLOW'S WASH IN THE GLASS (decision (971), point 3): the look word `lampwash`, a trial, off by itself and on
// under the word all, its forty-seventh, by decision (981), point 4 (lookSettings.lights.lampWash). Seen through, the middle of a burning glass read darker than the lit
// needles beside it. With the word the glass lays the lamp's own light over its clear part, up to a share of the
// edge's own light less an allowance for what stands behind, and never over a set most; so the edge stays the
// brightest of the glass after the filament (bar (b): the edge 1.5 times the middle, as the picture reads).
// Held here: the word and its numbers; that the glass is byte for byte its own without the word; that with it only
// the wash and its one uniform are added; and the wash's own sum: none dark, none on the edge line, capped.

import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { MICRO_LAMP_FRAGMENT, MICRO_LAMP_WASH, microLampFragment, microLampUniforms, setTexture } from '../src/world/lights/microglass';

const W = lookSettings.lights.lampWash;
const B = lookSettings.lights.lampBody;

afterEach(() => {
  for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
});

/** The wash's sum as the shader does it, for a white lamp: what it adds, in linear light. */
function washAdds(level: number, own: number, line: number): number {
  const burn = Math.min(1, Math.max(0, level));
  const edge = Math.min(1, level * (B.edge[2] + B.thick[2]) + level * B.wall);
  const room = W[0] * edge - Math.min(1, own) - W[1] * level;
  return Math.min(W[2], Math.max(0, room)) * (1 - line) * burn;
}

describe('the look word lampwash: the glow\'s wash in a burning glass', () => {
  // RESTATED for the on state (decision (981), point 4). It read: a trial, off, and outside the word all, which
  // counted 46; off under ?look=all and on by ?look=all,lampwash.
  it('is a trial, off by itself and on under the word all, its forty-seventh; a word takes it off', () => {
    expect(LOOK_TRIALS).toContain('lampwash');
    expect(LOOK_KEPT).not.toContain('lampwash');
    expect(LOOK_WITH_ALL[46]).toBe('lampwash');
    // The pin was 51; limbbark is the fifty-second (decision (1047), point 5). The wash keeps its place, the forty-seventh.
    expect(LOOK_WITH_ALL.length).toBe(53);
    expect(lookOn('lampwash')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('lampwash')).toBe(true);
    lookFromAddress('?look=all,-lampwash');
    expect(lookOn('lampwash')).toBe(false);
    lookFromAddress('?look=lampwash');
    expect(lookOn('lampwash')).toBe(true);
  });

  it('has its numbers, and its share stands under what bar (b) allows of the edge', () => {
    expect(W).toEqual([0.36, 0.19, 0.064]);
    // The picture reads the edge 1.5 times the middle; in linear light that is 1.5 to the power 2.2.
    expect(W[0]).toBeLessThan(1 / Math.pow(1.5, 2.2));
  });

  // RESTATED for the on state: without the word is now ?look=all,-lampwash (it read ?look=all).
  it('leaves the glass byte for byte its own without the word', () => {
    lookFromAddress('?look=all,-lampwash');
    expect(microLampFragment()).toBe(MICRO_LAMP_FRAGMENT);
    expect(MICRO_LAMP_FRAGMENT).not.toContain('uWash');
    expect(Object.keys(microLampUniforms(setTexture([new THREE.Color('#ffffff')], 1)))).not.toContain('uWash');
  });

  // RESTATED for the on state: with the word is now ?look=all (it read ?look=all,lampwash).
  // RESTATED for the word lamphue under all (decision (1017), point 3): the wash as this test holds it, paled, is
  // now asked by ?look=all,-lamphue (it read ?look=all); the wash in the lamp's own colour is held in
  // tests/look-lamphue.test.ts.
  it('adds only the wash and its one uniform with the word, laid in before the dark glass', () => {
    lookFromAddress('?look=all,-lamphue');
    const on = microLampFragment();
    expect(on.split(MICRO_LAMP_WASH).length).toBe(2);
    const head = on.split('\n').filter((line) => line.startsWith('uniform vec3 uWash;'));
    expect(head).toHaveLength(1);
    expect(on.replace(MICRO_LAMP_WASH, '').replace(`${head[0]}\n`, '')).toBe(MICRO_LAMP_FRAGMENT);
    expect(on.indexOf('vec3 burning =')).toBeLessThan(on.indexOf(MICRO_LAMP_WASH));
    expect(on.indexOf(MICRO_LAMP_WASH)).toBeLessThan(on.indexOf('vec3 dark ='));
    const uniforms = microLampUniforms(setTexture([new THREE.Color('#ffffff')], 1));
    expect((uniforms.uWash!.value as THREE.Vector3).toArray()).toEqual([0.36, 0.19, 0.064]);
  });

  it('does the sum held here: up to the room under the edge, never over the most, none dark, none on the edge line', () => {
    expect(MICRO_LAMP_WASH).toContain('float washRoom = uWash.x * dot(washEdge, washWeigh) - dot(min(burning, vec3(1.0)), washWeigh) - uWash.y * level * dot(hue, washWeigh);');
    expect(MICRO_LAMP_WASH).toContain('clamp(washRoom, 0.0, uWash.z) * (1.0 - line) * burn');
    expect(MICRO_LAMP_WASH.match(/burning \+=/g)).toHaveLength(1);
    // A white lamp burning whole, its clear middle: the most, no more.
    expect(washAdds(1, 0.09, 0)).toBeCloseTo(0.064, 12);
    // Where the glass already burns bright (by the filament) there is no room, so no wash.
    expect(washAdds(1, 0.5, 0)).toBe(0);
    // A dark lamp takes none; a lamp half dimmed takes less than one burning whole; the edge line takes none.
    expect(washAdds(0, 0, 0)).toBe(0);
    expect(washAdds(0.5, 0.045, 0)).toBeLessThan(washAdds(1, 0.09, 0));
    expect(washAdds(1, 0.09, 1)).toBe(0);
    // It never lifts the inside over the share of the edge: what it adds and the glass's own stay under it.
    for (const own of [0, 0.05, 0.1, 0.15, 0.2]) expect(own + washAdds(1, own, 0)).toBeLessThanOrEqual(Math.max(own, W[0]));
  });
});
