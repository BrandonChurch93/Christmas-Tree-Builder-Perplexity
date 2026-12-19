// THE WASH IN THE LAMP'S OWN COLOUR (decisions (989), point 6, and (1017), point 3): the look word `lamphue`, a
// trial, off by itself and on under the word all, its fiftieth. The wash of the word lampwash was the lamp's colour
// paled by 0.3 toward white: the clear middle of a red or an orange glass read pale beside its lamp. With the word
// the wash's tint is the lamp's colour itself (read at the nearest view: the fill's saturation 0.73 at red and 0.84
// at orange, the edge 1.68 to 2.16 times the clear middle at five colours, the first view not moved by a pixel).
// Held here: the word; that it stands on the word lampwash and is nothing without it; that it changes one line of
// the wash and nothing else of the glass; and that the wash's sum, its share and its most are untouched.

import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { MICRO_LAMP_FRAGMENT, MICRO_LAMP_WASH, MICRO_LAMP_WASH_HUE, microLampFragment, microLampUniforms, setTexture } from '../src/world/lights/microglass';

afterEach(() => {
  for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
});

describe('the look word lamphue: the glow\'s wash in the lamp\'s own colour', () => {
  it('is a trial, off by itself and on under the word all, its fiftieth; a word takes it off', () => {
    expect(LOOK_TRIALS).toContain('lamphue');
    expect(LOOK_KEPT).not.toContain('lamphue');
    expect(LOOK_WITH_ALL[49]).toBe('lamphue');
    // The pin was 51; limbbark is the fifty-second (decision (1047), point 5). The lamp's own colour keeps its place, the fiftieth.
    expect(LOOK_WITH_ALL.length).toBe(62);
    expect(lookOn('lamphue')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('lamphue')).toBe(true);
    lookFromAddress('?look=all,-lamphue');
    expect(lookOn('lamphue')).toBe(false);
    expect(lookOn('lampwash')).toBe(true);
    lookFromAddress('?look=lamphue');
    expect(lookOn('lamphue')).toBe(true);
  });

  it('changes one line of the wash, its tint, and nothing else', () => {
    const paled = MICRO_LAMP_WASH.split('\n');
    const own = MICRO_LAMP_WASH_HUE.split('\n');
    expect(own).toHaveLength(paled.length);
    const moved = own.map((line, i) => [line, paled[i]] as const).filter(([a, b]) => a !== b);
    expect(moved).toEqual([['  vec3 washTint = hue;', '  vec3 washTint = mix(hue, pale, 0.3);']]);
    // The sum, the share of the edge and the most are the wash's own: the edge stays the brightest of the glass.
    for (const text of [MICRO_LAMP_WASH, MICRO_LAMP_WASH_HUE]) {
      expect(text).toContain('float washRoom = uWash.x * dot(washEdge, washWeigh) - dot(min(burning, vec3(1.0)), washWeigh) - uWash.y * level * dot(hue, washWeigh);');
      expect(text).toContain('burning += washTint * (clamp(washRoom, 0.0, uWash.z) * (1.0 - line) * burn / max(1e-4, dot(washTint, washWeigh)));');
      expect(text.match(/burning \+=/g)).toHaveLength(1);
    }
  });

  it('lays the wash in the lamp\'s own colour under the word all, and the paled wash without the word', () => {
    lookFromAddress('?look=all');
    const on = microLampFragment();
    expect(on.split(MICRO_LAMP_WASH_HUE).length).toBe(2);
    expect(on).not.toContain('vec3 washTint = mix(hue, pale, 0.3);');
    lookFromAddress('?look=all,-lamphue');
    const off = microLampFragment();
    expect(off.split(MICRO_LAMP_WASH).length).toBe(2);
    expect(off).not.toContain('vec3 washTint = hue;');
    // The two glasses differ by that one line alone, and take the same uniforms.
    expect(on.replace(MICRO_LAMP_WASH_HUE, MICRO_LAMP_WASH)).toBe(off);
    lookFromAddress('?look=all');
    const withWord = Object.keys(microLampUniforms(setTexture([new THREE.Color('#ffffff')], 1)));
    lookFromAddress('?look=all,-lamphue');
    expect(Object.keys(microLampUniforms(setTexture([new THREE.Color('#ffffff')], 1)))).toEqual(withWord);
    expect(lookSettings.lights.lampWash).toEqual([0.36, 0.19, 0.064]);
  });

  it('stands on the word lampwash: without the wash the glass is byte for byte its own, with the word or without', () => {
    lookFromAddress('?look=all,-lampwash');
    expect(lookOn('lamphue')).toBe(true);
    expect(microLampFragment()).toBe(MICRO_LAMP_FRAGMENT);
    lookFromAddress('?look=lamphue');
    expect(microLampFragment()).toBe(MICRO_LAMP_FRAGMENT);
    expect(MICRO_LAMP_FRAGMENT).not.toContain('washTint');
  });
});
