// THE LIMB'S BARK FROM NEAR (decision (1041), point 7): the look word `limbbark`, a trial, off, outside the word all
// (lookSettings.fraser.limbBark). Beside a barked twig a limb read a plain orange stick. With the word, paint alone:
// the twig's own paint on a near limb, round specks in cells held near 2.5 pixels and laid fixed on the wood, the
// side turned down by the world's up darker, under the twig's own gate by distance.
// Held here: the word and its numbers; the marks the shader is handed, the twig's own among them; that the paint
// stands only under its mark; that the grain is laid on the wood and the round goes by the world's up.

import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { twigBarkDefines } from '../src/world/tree/fraser';
import { limbBarkDefines } from '../src/world/tree/limbs';

const F = lookSettings.fraser;
const text = readFileSync(new URL('../src/world/tree/limbs.ts', import.meta.url), 'utf8');

afterEach(() => {
  for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
});

/** The lines of the shader between #ifdef LIMB_BARK and its own #endif, every such place together. */
function block(): string[] {
  const out: string[] = [];
  let deep = 0;
  for (const line of text.split('\n')) {
    const word = line.trim();
    if (deep === 0 && word === '#ifdef LIMB_BARK') deep = 1;
    else if (deep > 0 && /^#if/.test(word)) { deep += 1; out.push(line); }
    else if (deep > 0 && word === '#endif') { deep -= 1; if (deep > 0) out.push(line); }
    else if (deep > 0) out.push(line);
  }
  return out;
}
const own = block().join('\n');

describe('the limb\'s bark from near: the word limbbark', () => {
  // RESTATED for the on state (decision (1047), point 5). It read: a trial word, off, outside the word all;
  // off under ?look=all and on by ?look=all,limbbark.
  it('is a trial word, off by itself and on under the word all, its fifty-second; a word takes it off', () => {
    expect(LOOK_TRIALS).toContain('limbbark');
    expect(LOOK_KEPT).not.toContain('limbbark');
    expect(LOOK_WITH_ALL[51]).toBe('limbbark');
    expect(LOOK_WITH_ALL.length).toBe(64);
    expect(lookOn('limbbark')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('limbbark')).toBe(true);
    lookFromAddress('?look=all,-limbbark');
    expect(lookOn('limbbark')).toBe(false);
    lookFromAddress('?look=limbbark');
    expect(lookOn('limbbark')).toBe(true);
  });

  it('has its numbers: the limb\'s own grid and tint; all else is the twig\'s', () => {
    expect(F.limbBark).toEqual({ cells: [1200, 9], tint: [1.303, 1.489, 1.723], round: [0.3, 0.75], edge: [0.45, 2] });
    // The side turned full down keeps some light, and so does the outline.
    expect(F.limbBark.round[1]).toBeLessThan(1);
    expect(F.limbBark.edge[0]).toBeGreaterThan(0);
    expect(F.limbBark.edge[0]).toBeLessThan(1);
    // Round the limb the grid closes on itself: a whole number of cells in half a turn.
    expect(Number.isInteger(F.limbBark.cells[1])).toBe(true);
    // Less orange: the tint lifts blue most and red least.
    expect(F.limbBark.tint[2]).toBeGreaterThan(F.limbBark.tint[1]);
    expect(F.limbBark.tint[1]).toBeGreaterThan(F.limbBark.tint[0]);
  });

  // THE BIG LIMB AS DRAWN (film frame 60 of 2040 (120 of 4080), 3840 by 2160; decisions (1047), point 3, and (1055),
  // points 2 to 4). Its colour with the word off was (116.3, 66.6, 33.6). With the word the paint leaves 0.78 of
  // the tint on it in the mean (the specks, the round and the outline together), read from the drawing.
  it('holds the big limb as drawn: saturation by the tint alone, luma by the tint and the paint\'s mean share', () => {
    const off = [116.3, 66.6, 33.6];
    const on = off.map((c, i) => c * F.limbBark.tint[i]! * 0.78);
    // Saturation, bar 0.58 or more: drawn 0.617, met.
    const saturation = 1 - Math.min(...on) / Math.max(...on);
    expect(saturation).toBeGreaterThanOrEqual(0.58);
    expect(saturation).toBeCloseTo(0.617, 2);
    // LUMA, BAR 80 OR UNDER: drawn 83.7, MISSED BY 3.7, TAKEN ON BY DECISION (1055). The one line eased: it holds
    // the drawn 83.7 within 1, where the bar asks 80 or under. It was under 106, the first drawing's pale cloth.
    const luma = 0.2126 * on[0]! + 0.7152 * on[1]! + 0.0722 * on[2]!;
    expect(luma).toBeGreaterThan(74.8);
    expect(luma).toBeLessThanOrEqual(84.7);
    expect(Math.abs(luma - 83.7)).toBeLessThan(1);
  });

  it('hands the shader its own marks and the twig\'s numbers, not the twig\'s mark, tint or breadths', () => {
    const marks = limbBarkDefines();
    const twig = twigBarkDefines();
    expect(marks.LIMB_BARK).toBe('');
    expect(marks.LB_ALONG).toBe('1200.0');
    expect(marks.LB_ROUND).toBe('9.0');
    expect(marks.LB_TINT).toBe('vec3(1.303, 1.489, 1.723)');
    expect([marks.LB_UP, marks.LB_UNDER, marks.LB_EDGE, marks.LB_EDGE_POW]).toEqual(['0.300', '0.750', '0.450', '2.000']);
    for (const name of ['TWIG_BARK', 'TB_TINT', 'TB_PX_FROM', 'TB_PX_WHOLE', 'TB_ROUND']) expect(marks, name).not.toHaveProperty(name);
    for (const name of ['TB_CELL', 'TB_DARK', 'TB_LIGHT', 'TB_DEEP', 'TB_PALE', 'TB_TONE', 'TB_SPECK', 'TB_SPECK_TO', 'TB_LIES', 'TB_LIES_TO', 'TB_NEAR', 'TB_NEAR_TO']) expect(marks[name], name).toBe(twig[name]);
    // Every mark handed is read in the paint, and none is read that is not handed.
    for (const name of Object.keys(marks).filter((n) => n !== 'LIMB_BARK')) expect(own, name).toMatch(new RegExp(`\\b${name}\\b`));
    for (const name of own.match(/\b(?:TB|LB)_[A-Z_]+\b/g) ?? []) expect(marks, name).toHaveProperty(name);
    expect(text).toContain('...(lookOn(\'limbbark\') ? limbBarkDefines() : {}) },');
  });

  it('stands only under its mark: outside it the shader names none of its numbers', () => {
    const shader = text.slice(text.indexOf('const FRAG'), text.indexOf('export interface BarkLimbs'));
    const outside = shader.split('\n').filter((line) => !block().includes(line)).join('\n');
    expect(outside.match(/\b(?:TB|LB)_[A-Z_]+\b/g)).toBeNull();
    expect(outside).not.toMatch(/\blb[A-Z]\w*/);
    expect(outside).not.toContain('limbSpecks');
  });

  it('lays the grain on the wood, gates it by distance, and shades the round by the world\'s up', () => {
    // The place is the limb's own: along its axis and round it, from the limb's own position and normal.
    expect(own).toContain('vec2 lbAt = vec2(dot(vOwn, lbRun) * float(LB_ALONG), atan(dot(lbFace, lbOver), dot(lbFace, lbSide)) * (float(LB_ROUND) / 3.14159265));');
    const at = own.split('\n').find((line) => line.includes('vec2 lbAt ='))!;
    expect(at).not.toMatch(/vWorld|cameraPosition|gl_FragCoord/);
    // The twig's own two distances.
    expect(own).toContain('float lbOn = (1.0 - smoothstep(float(TB_NEAR), float(TB_NEAR_TO), distance(cameraPosition, vWorld))) * step(1e-7, lbLong);');
    // The under side by the world's normal, never by the lens.
    expect(own).toContain('float lbTurned = clamp(lbWorld.y / lbLies, -1.0, 1.0) * smoothstep(float(TB_LIES), float(TB_LIES_TO), lbLies);');
    expect(own).toContain('float lbUnder = float(LB_UP) * max(lbTurned, 0.0) + float(LB_UNDER) * min(lbTurned, 0.0);');
    // The round to the lens: across the limb's round alone, through either side of the wall, never in the grain's place.
    expect(own).toContain('float lbFacing = min(abs(dot(lbWorld, lbEye / max(length(lbEye), 1e-6))), 1.0);');
    expect(own).toContain('float lbEdge = mix(float(LB_EDGE), 1.0, pow(lbFacing, float(LB_EDGE_POW)));');
    expect(own).toContain('vec3 lbWorld = normalize(vNormal);');
    // One multiply of the limb's brown, none of it with the word's share at nothing.
    expect(own).toContain('albedo *= mix(vec3(1.0), vec3(LB_TINT) * (exp(lbTone) * (1.0 + lbUnder) * lbEdge), lbOn);');
  });
});
