// The star's holes seen through (decisions (886) point 4, (892), (941) point 3): on with no word since (941). Here:
// the rule is on unless star=plain is said or the one line is turned, the star's metal carries share 1 by the rule
// and share 0 by the hand, and nothing of it is run at share 0. The picture itself is judged in a browser, not here.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { trimLight } from '../src/world/trim/light';
import { starMetal } from '../src/world/trim/starMetal';
import { STAR_DEEP_ON, setStarDeep, starDeep, starDeepFromAddress, starPlainFromAddress, trimSettings } from '../src/world/trim/trimSettings';

const text = readFileSync(new URL('../src/world/trim/starMetal.ts', import.meta.url), 'utf8');
const D = trimSettings.star.through;
const made = (): Record<string, THREE.IUniform> => starMetal(trimLight({ lowest: 0.32 }), 0.27, 0.15).material.uniforms;

afterEach(() => setStarDeep(null));

describe('the star\'s holes seen through: the word', () => {
  it('is on where nothing says it (decision (941), point 3), and only star=plain says the star as it was', () => {
    // MOVED with the commit that turns the word on: was false.
    expect(STAR_DEEP_ON).toBe(true);
    expect(starDeep()).toBe(true);
    expect(starPlainFromAddress('?star=plain')).toBe(true);
    expect(starPlainFromAddress('?scene=blockout&star=plain&look=all')).toBe(true);
    for (const other of ['', '?star', '?star=', '?star=off', '?star=Plain', '?plain=star', '?star=deep', '?look=all']) expect(starPlainFromAddress(other)).toBe(false);
    // The trial's own word is still read.
    expect(starDeepFromAddress('?star=deep')).toBe(true);
    expect(starDeepFromAddress('?scene=blockout&star=deep&look=all')).toBe(true);
    for (const other of ['', '?star', '?star=', '?star=on', '?star=Deep', '?deep=star', '?look=all']) expect(starDeepFromAddress(other)).toBe(false);
  });

  it('gives the star\'s metal share 1 by the rule, and share 0 or 1 by the hand', () => {
    // MOVED with the commit that turns the word on: the first share was 0.
    expect((made().uDeep!.value as THREE.Vector4).x).toBe(1);
    setStarDeep(false);
    expect(starDeep()).toBe(false);
    expect((made().uDeep!.value as THREE.Vector4).x).toBe(0);
    setStarDeep(true);
    expect(starDeep()).toBe(true);
    expect((made().uDeep!.value as THREE.Vector4).toArray()).toEqual([1, D.thick, D.inside, D.rim]);
    expect((made().uDeepOn!.value as THREE.Vector4).toArray()).toEqual([D.straight[0], D.straight[1], D.wall, D.wallGlow]);
  });

  it('keeps its numbers in their bounds', () => {
    expect(D).toEqual({ thick: 0.35, inside: 0.6, straight: [0.25, 0.8], wall: 0.45, wallGlow: 0.35, rim: 0.25 });
    expect(D.thick).toBeGreaterThan(0);
    expect(D.thick).toBeLessThan(1);
    expect(D.straight[0]).toBeLessThan(D.straight[1]);
    for (const share of [D.inside, D.wall, D.wallGlow, D.rim]) {
      expect(share).toBeGreaterThan(0);
      expect(share).toBeLessThanOrEqual(1);
    }
  });
});

describe('the star\'s holes seen through: the program', () => {
  it('runs nothing of the trial at share 0: every line that reads it stands inside the one branch, after the picture\'s own last line', () => {
    const last = text.indexOf('  colour = vec4(mix(mix(onMetal, inHole, ringed), inHole, hole), 1.0);');
    const branch = text.indexOf('  if (uDeep.x > 0.0) {');
    const end = text.indexOf('\n}`;', branch);
    expect(last).toBeGreaterThan(0);
    expect(branch).toBeGreaterThan(last);
    expect(end).toBeGreaterThan(branch);
    // Before the branch the two names stand only where they are declared.
    const before = text.slice(0, branch);
    expect(before.split('uDeep').length - 1).toBe(2);
    expect(before).toContain('uniform vec4 uDeep; //');
    expect(before).toContain('uniform vec4 uDeepOn; //');
    // The branch is the last thing the program does, and it only mixes toward its own picture by its share.
    const block = text.slice(branch, end);
    expect(block).toContain('float deep = uDeep.x * told * clear;');
    expect(block.trimEnd().endsWith('colour.rgb = mix(colour.rgb, drawn, deep);\n  }')).toBe(true);
  });

  it('draws the trial close alone: its share falls with the holes\' own telling, so far off the mean is as it was', () => {
    expect(text).toContain('float told = 1.0 - smoothstep(uPunchOn.z, uPunchOn.w, grain);');
    expect(text).toContain('vec3 shaded = onMetal * (1.0 - uDeep.w * pressed * (1.0 - face));');
    expect(text).toContain('uGlow.rgb * (mix(uDeepOn.w, 1.0, face) * min(uGlow.a, 1.0))');
    expect(text).toMatch(/float pressed = [^\n]* \* within \* told \* clear;/);
  });
});
