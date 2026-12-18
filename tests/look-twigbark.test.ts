// THE TWIG'S BARK FROM NEAR (decision (1020), points 2 and 3): the look word `twigbark`, a trial, off, outside the
// word all (lookSettings.fraser.twigBark). M1's twig is a rough red brown bark, lit above and shaded under; ours read
// a smooth tan stick with dark dashes. With the word, paint alone: round specks, dark and light, in cells held near
// 2.5 pixels and laid fixed on the wood at each size; the side turned down by the world's up darker; the colour
// toward M1's red brown; all of it grown with the twig's breadth in the picture, from none under 3 pixels.
// Held here: the word and its numbers; the marks the shader is handed; that every mark is read and none is read that
// is not handed; where the paint stands; that the grain is laid on the wood and the round goes by the world's up;
// and no triangle more in any make.

import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { twigBarkDefines } from '../src/world/tree/fraser';
import { makeTwig } from '../src/world/tree/twig';

const F = lookSettings.fraser;
const text = readFileSync(new URL('../src/world/tree/fraser.ts', import.meta.url), 'utf8');

afterEach(() => {
  for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
});

/** The lines of the shader between #ifdef NAME and its own #endif or #else, every such place together. */
function block(name: string): string[] {
  const out: string[] = [];
  let deep = 0;
  for (const line of text.split('\n')) {
    const word = line.trim();
    if (deep === 0 && word === `#ifdef ${name}`) deep = 1;
    else if (deep === 1 && word === '#else') deep = 0;
    else if (deep > 0 && /^#if/.test(word)) { deep += 1; out.push(line); }
    else if (deep > 0 && word === '#endif') { deep -= 1; if (deep > 0) out.push(line); }
    else if (deep > 0) out.push(line);
  }
  return out;
}

describe('the twig\'s bark from near: the word twigbark', () => {
  // RESTATED for the on state (decision (1041), point 4). It read: a trial word, off, outside the word all;
  // off under ?look=all and on by ?look=all,twigbark.
  it('is a trial word, off by itself and on under the word all, its fifty-first; a word takes it off', () => {
    expect(LOOK_TRIALS).toContain('twigbark');
    expect(LOOK_KEPT).not.toContain('twigbark');
    expect(LOOK_WITH_ALL[50]).toBe('twigbark');
    // The pin was 51; limbbark is the fifty-second (decision (1047), point 5). The twig's bark keeps its place, the fifty-first.
    expect(LOOK_WITH_ALL.length).toBe(56);
    expect(lookOn('twigbark')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('twigbark')).toBe(true);
    lookFromAddress('?look=all,-twigbark');
    expect(lookOn('twigbark')).toBe(false);
    lookFromAddress('?look=twigbark');
    expect(lookOn('twigbark')).toBe(true);
  });

  it('has its numbers: cells of 2.5 pixels, specks dark and light, the under side darker, none under 3 pixels broad', () => {
    expect(F.twigBark).toEqual({ cell: 2.5, share: [0.45, 0.2], deep: [1.0, 0.6], tone: 0.4, speck: [0.3, 0.55], round: 0.6, lies: [0.15, 0.5], tint: [2.28, 1.71, 1.66], broad: [3, 5], near: [1.2, 2.0] });
    // A cell is never under two pixels, the least a speck needs to be a round and not one dot.
    expect(F.twigBark.cell).toBeGreaterThanOrEqual(2);
    // Dark specks and light ones, and cells with neither: the shares leave room for a faint tone.
    expect(F.twigBark.share[0]).toBeGreaterThan(0);
    expect(F.twigBark.share[1]).toBeGreaterThan(0);
    expect(F.twigBark.share[0] + F.twigBark.share[1]).toBeLessThan(1);
    // A speck fades out inside its own cell: none runs into the next as a dash.
    expect(F.twigBark.speck[0]).toBeLessThan(F.twigBark.speck[1]);
    expect(F.twigBark.speck[1]).toBeLessThanOrEqual(0.71);
    // The round darkens the under side and never takes all its light.
    expect(F.twigBark.round).toBeGreaterThan(0);
    expect(F.twigBark.round).toBeLessThan(1);
    // Red brown: more red than green, more green than blue.
    expect(F.twigBark.tint[0]).toBeGreaterThan(F.twigBark.tint[1]);
    expect(F.twigBark.tint[1]).toBeGreaterThan(F.twigBark.tint[2]);
    expect(F.twigBark.broad[0]).toBeLessThan(F.twigBark.broad[1]);
    // Held to the near wood by the near blade's own two distances, so the first view keeps its picture.
    expect(F.twigBark.near).toEqual(F.nearBlade.near);
  });

  it('hands the shader its numbers under one mark, with the word alone; every mark is read and none is read that is not handed', () => {
    expect(twigBarkDefines()).toEqual({
      TWIG_BARK: '', TB_CELL: '2.50', TB_DARK: '0.450', TB_LIGHT: '0.200', TB_DEEP: '1.000', TB_PALE: '0.600', TB_TONE: '0.400', TB_SPECK: '0.300', TB_SPECK_TO: '0.550',
      TB_ROUND: '0.600', TB_LIES: '0.150', TB_LIES_TO: '0.500', TB_TINT: 'vec3(2.280, 1.710, 1.660)', TB_PX_FROM: '3.0', TB_PX_WHOLE: '5.0', TB_NEAR: '1.200', TB_NEAR_TO: '2.000',
    });
    expect(text).toContain('...(lookOn(\'twigbark\') ? twigBarkDefines() : {}), ');
    const own = block('TWIG_BARK').join('\n');
    for (const mark of Object.keys(twigBarkDefines())) if (mark !== 'TWIG_BARK') expect(own, mark).toContain(mark);
    for (const mark of own.match(/\bTB_[A-Z_]+\b/g) ?? []) expect(Object.keys(twigBarkDefines()), mark).toContain(mark);
    const outside = text.split('\n').filter((line) => !block('TWIG_BARK').includes(line)).join('\n');
    expect(outside.slice(0, outside.indexOf('export function twigBarkDefines')).match(/\bTB_[A-Z_]+\b/g)).toBeNull();
    expect(outside.slice(0, outside.indexOf('export function twigBarkDefines'))).not.toMatch(/\btb[A-Z]\w*/);
    expect(outside.slice(0, outside.indexOf('export function twigBarkDefines'))).not.toContain('twigSpecks');
  });

  it('grows with the twig\'s breadth in the picture, and the square scars go as it comes', () => {
    const own = block('TWIG_BARK').join('\n');
    expect(own).toContain('float tbBroad = 2.0 * abs(dot(tbFlat, V)) / (sqrt(max(1.0 - dot(T, V) * dot(T, V), 0.04)) * max(tbTurn, 1e-5));');
    expect(own).toContain('float tbOn = smoothstep(float(TB_PX_FROM), float(TB_PX_WHOLE), tbBroad);');
    // And it is held to the near wood: whole to its nearer distance from the lens, none from the farther.
    expect(own).toContain('tbOn *= 1.0 - smoothstep(float(TB_NEAR), float(TB_NEAR_TO), distance(cameraPosition, vWorld));');
    expect(own.indexOf('tbOn *= 1.0 - smoothstep(float(TB_NEAR)')).toBeLessThan(own.indexOf('scar *= 1.0 - tbOn;'));
    expect(own).toContain('scar *= 1.0 - tbOn;');
    // All its paint is one line, mixed by that measure: with none of it the wood's colour is times one.
    expect(own).toContain('albedo *= mix(vec3(1.0), vec3(TB_TINT) * (exp(tbTone) * (1.0 + tbUnder)), tbOn);');
    expect(own.match(/albedo \*=/g)).toHaveLength(1);
    // It stands in the wood's own place and before the wood's colour is handed on; nothing is cut away.
    const at = text.indexOf('albedo *= mix(vec3(1.0), vec3(TB_TINT)');
    expect(at).toBeGreaterThan(text.indexOf('} else if (vKind < 2.5) {'));
    expect(at).toBeLessThan(text.indexOf('    albedoUpper = albedo;\n    albedoLower = albedo;\n    gloss = 0.04;'));
    expect(own).not.toContain('discard');
    expect(own).not.toMatch(/\b(light|pool) [*+-]?=/);
  });

  it('lays each size of its grid fixed on the wood: a speck\'s place is read from the twig\'s own two measures and from nothing of the lens', () => {
    const own = block('TWIG_BARK').join('\n');
    // The place on the wood: along the twig and round it, in the scars' own grid.
    expect(own).toContain('vec2 tbAt = vec2(along * 120.0, vNeedle.x * 9.0);');
    // A size is a whole number of doublings; the lens picks which sizes are seen and how much of each, no more.
    expect(own).toContain('vec2 tbLow = floor(tbLevel);');
    expect(own).toContain('vec2 skin = at * exp2(level);');
    expect(own).toContain('twigSpecks(tbAt, tbLow)');
    expect(own).toContain('twigSpecks(tbAt, tbLow + vec2(1.0))');
    // Inside twigSpecks nothing of the lens or the picture is read: no pixel's step, no place in the world.
    const specks = own.slice(own.indexOf('float twigSpecks(vec2 at, vec2 level) {'), own.indexOf('return speck * tone;'));
    expect(specks.length).toBeGreaterThan(200);
    expect(specks).not.toMatch(/dFdx|dFdy|fwidth|cameraPosition|vWorld|gl_FragCoord|\bV\b/);
    // A speck is a round in its cell.
    expect(specks).toContain('float speck = 1.0 - smoothstep(float(TB_SPECK), float(TB_SPECK_TO), length(fract(skin) - 0.5));');
  });

  it('darkens the side turned down by the world\'s up, by the twig\'s own facing and not by the lens; an upright twig takes none', () => {
    const own = block('TWIG_BARK').join('\n');
    expect(own).toContain('float tbLies = sqrt(max(1.0 - T.y * T.y, 1e-4));');
    expect(own).toContain('float tbUnder = float(TB_ROUND) * clamp(tbRound.y / tbLies, -1.0, 1.0) * smoothstep(float(TB_LIES), float(TB_LIES_TO), tbLies);');
    expect(own).toContain('vec3 tbRound = normalize(vNormal);');
    const under = own.split('\n').find((line) => line.includes('float tbUnder ='))!;
    expect(under).not.toMatch(/\bV\b|cameraPosition/);
  });

  it('adds no triangle: the full make, the lighter make and the thin make are the same, byte for byte', () => {
    for (const level of [0, 1, 3] as const) {
      // RESTATED for the on state: without the word is now ?look=all,-twigbark (it read ?look=all).
      setLook('twigbark', false);
      lookFromAddress('?look=all,-twigbark');
      expect(lookOn('twigbark')).toBe(false);
      const a = makeTwig(level, 0, F.modelSeed);
      lookFromAddress('?look=all');
      expect(lookOn('twigbark')).toBe(true);
      const b = makeTwig(level, 0, F.modelSeed);
      expect(b.triangles, `level ${level}`).toBe(a.triangles);
      expect(Array.from(b.position)).toEqual(Array.from(a.position));
      expect(a.triangles).toBeGreaterThan(0);
    }
  }, 120000);
});
