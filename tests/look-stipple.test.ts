// THE NEEDLE'S MEND (decisions (949), points 3 and 4, and (956), point 5): the look word `stipple`, a trial which
// the word all switches on, its forty-fifth (decision (961), point 3; lookSettings.fraser.stipple). With the word paleline a blade 20 to 27 pixels broad showed
// one line of pale dashes, and at 80 pixels blocks like a road's centre line. With the word, on a broad blade: two
// fine lines beside the rib with the green rib between them, each a band of fine dots, silver grey, and both lit
// by one lamp at the blade's side. A narrower blade is as without the word.
// Held here: the word and its numbers; the marks the shader is handed, only with nearblade and paleline; the
// rule's own lines (two bands beside the rib, the rib left green; dots by a rule and no texture; a dot too fine
// drawn at its mean, and that mean the dot's own; the breadth's bar; the silver, its blue under its green; the
// flat facing on the bands alone); and no triangle more.

import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { stippleDefines } from '../src/world/tree/fraser';
import { makeTwig } from '../src/world/tree/twig';

const F = lookSettings.fraser;
const S = F.stipple;
const text = readFileSync(new URL('../src/world/tree/fraser.ts', import.meta.url), 'utf8');

afterEach(() => {
  for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
});

/** The lines of the shader between #ifdef NAME and its own #endif or #else. */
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

describe('the needle\'s mend: the word stipple', () => {
  // The pin was: off and outside the word all, which kept its forty-four. By decision (961), point 3 the word all
  // switches it on, its forty-fifth; a page is asked without it by a minus before it.
  it('is a trial word that the word all switches on, the forty-fifth (decision (961), point 3), left out by its own minus', () => {
    expect(LOOK_TRIALS).toContain('stipple');
    expect(LOOK_KEPT).not.toContain('stipple');
    expect(LOOK_WITH_ALL.indexOf('stipple')).toBe(44);
    // The pin was 51; limbbark is the fifty-second (decision (1047), point 5). The stipple keeps its place.
    expect(LOOK_WITH_ALL.length).toBe(58);
    expect(lookOn('stipple')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('stipple')).toBe(true);
    lookFromAddress('?look=all,-stipple');
    expect(lookOn('stipple')).toBe(false);
    // It paints where the pale line paints and nowhere else: without those two words it has nothing to stand on.
    expect([lookOn('nearblade'), lookOn('paleline')]).toEqual([true, true]);
  });

  it('has its numbers', () => {
    expect(S).toEqual({ line: [0.3, 0.2], rows: 8, along: 160, dot: 0.15, round: [0.2, 0.45], shift: 0.05, base: 0.3, mean: 0.1964, broad: [8, 12], silver: [0.33, 0.34, 0.2], flat: 0.8 });
  });

  it('hands the shader its numbers under one mark, and only with the words nearblade and paleline', () => {
    expect(stippleDefines()).toEqual({ NEAR_STIPPLE: '', NS_AT: '0.300', NS_WIDE: '0.200', NS_ROWS: '8.0', NS_ALONG: '160.0', NS_DOT_LEAST: '0.150', NS_DOT_IN: '0.200', NS_DOT_OUT: '0.450', NS_SHIFT: '0.050', NS_MEAN: '0.1964', NS_BASE: '0.300', NS_PX_FROM: '8.00', NS_PX_WHOLE: '12.00', NS_SILVER: 'vec3(0.330, 0.340, 0.200)', NS_FLAT: '0.800' });
    expect(text).toContain('lookOn(\'nearblade\') && lookOn(\'paleline\') && lookOn(\'stipple\') ? stippleDefines() : {}');
    // Every mark the rule reads is handed to it, and none is handed that it does not read.
    const own = block('NEAR_STIPPLE').join('\n');
    for (const mark of Object.keys(stippleDefines())) if (mark !== 'NEAR_STIPPLE') expect(own, mark).toContain(mark);
    for (const mark of own.match(/\bNS_[A-Z_]+\b/g) ?? []) expect(Object.keys(stippleDefines()), mark).toContain(mark);
  });

  it('draws two lines beside the rib with the green rib between them', () => {
    // A line's middle and its half breadth, as shares of the half width: it ends short of the rib and of the edge.
    const [at, wide] = S.line;
    expect(at - wide).toBeGreaterThanOrEqual(0.1 - 1e-12);
    expect(at + wide).toBeLessThanOrEqual(0.5 + 1e-12);
    // Nearer the rib than the pale line's own (0.5), so the round facing turns neither far from a lamp.
    expect(at).toBeLessThan(F.paleLine.line[0]);
    // It stands under the under face's own breadth in the make.
    expect(at + wide).toBeLessThan(F.needleMake.section.under);
    const own = block('NEAR_STIPPLE').join('\n');
    // `across` is the share of the half width on either side of the rib, so one rule draws both lines.
    expect(text).toContain('float across = abs(vNeedle.x);');
    expect(own).toContain('smoothstep(float(NS_AT) - float(NS_WIDE), float(NS_AT) - 0.5 * float(NS_WIDE), across)');
    expect(own).toContain('(1.0 - smoothstep(float(NS_AT) + 0.5 * float(NS_WIDE), float(NS_AT) + float(NS_WIDE), across))');
  });

  it('breaks each line into fine dots by a rule, no dashes and no texture, and draws a dot too fine at its mean', () => {
    const own = block('NEAR_STIPPLE').join('\n');
    expect(own).not.toMatch(/texture/);
    // A dot's place is as long as it is broad on the blade: the pale line's dashes were 24 to a blade.
    expect(S.along).toBeGreaterThan(4 * F.paleLine.dots);
    const broad = (F.needleWidth * F.needleMake.wide) / 2 / S.rows;
    const long = (((F.needleLength[0] + F.needleLength[1]) / 2) * F.needleMake.long) / S.along;
    expect(long / broad).toBeGreaterThan(0.6);
    expect(long / broad).toBeLessThan(1.6);
    // Every other row stands half a dot on; each dot has its own strength and stands a little off its middle.
    expect(own).toContain('nsAt.y += 0.5 * mod(floor(nsAt.x), 2.0);');
    expect(own).toContain('mix(float(NS_DOT_LEAST), 1.0, nsOwn)');
    expect(own).toContain('vNeedle.w');
    // A whole dot with its shift stays inside its place.
    expect(S.round[1] + S.shift).toBeLessThanOrEqual(0.5 + 1e-12);
    // The mean drawn for a dot too fine is the dot's own mean over its place: a round dot whole to round[0] and
    // gone by a smooth step at round[1], times its mean strength.
    const [a, b] = S.round;
    const mean = (Math.PI * a * a + 2 * Math.PI * (b - a) * (0.5 * a + 0.15 * (b - a))) * ((S.dot + 1) / 2);
    expect(Math.abs(S.mean - mean)).toBeLessThan(0.0001);
    expect(own).toContain('nsDot = mix(nsDot, float(NS_MEAN), smoothstep(0.2, 0.5, nsFine));');
    expect(own).toContain('float nsFine = max(nsStep * float(NS_ROWS), fwidth(along) * float(NS_ALONG));');
    // The ground under the dots is pale too, so a band is one line with a grain and not loose dots.
    expect(S.base).toBeGreaterThan(0.1);
    expect(S.base).toBeLessThan(0.6);
  });

  it('leaves a narrower blade as without the word: all its paint goes by the blade\'s breadth', () => {
    const own = block('NEAR_STIPPLE').join('\n');
    // The breadth is read from the signed place across the blade, which does not fold at the rib.
    expect(own).toContain('float nsStep = fwidth(vNeedle.x);');
    expect(own).toContain('float nsWhole = smoothstep(float(NS_PX_FROM), float(NS_PX_WHOLE), 2.0 / max(nsStep, 1e-5));');
    // The bands, the silver and the flat facing each go by the same share, nothing at a narrow blade.
    expect(own).toContain('nbNear * nsWhole);');
    expect((own.match(/nbNear \* nsWhole/g) ?? []).length).toBe(3);
    // The app's nearest view at rest draws a blade about 6 pixels broad: under the bar, so it does not move.
    expect(S.broad[0]).toBeGreaterThan(6);
    expect(S.broad[1]).toBeGreaterThan(S.broad[0]);
    // The pale line's own bar is lower: between the two the blade is drawn as the pale line draws it.
    expect(S.broad[0]).toBeGreaterThan(F.paleLine.broad[1]);
  });

  it('paints the band silver grey, its blue under its green (decision (949), point 3)', () => {
    const [r, g, b] = S.silver;
    expect(b).toBeLessThan(g);
    expect(b).toBeLessThan(F.colour.band[2]);
    // Grey, not green: red stands close to green.
    expect(Math.abs(r - g)).toBeLessThan(0.03);
    // No darker than the far band's own paint.
    expect(g).toBeGreaterThanOrEqual(F.colour.band[1]);
    expect(block('NEAR_STIPPLE').join('\n')).toContain('under += (NS_SILVER - uBand) * (bands * float(NB_BAND) * npGain * nbNear * nsWhole);');
  });

  it('lays the bands flat: the round facing leans less on them alone, so one lamp lights both lines', () => {
    const own = block('NEAR_STIPPLE').join('\n');
    expect(own).toContain('vec3 nsFlat = N;');
    expect(own).toContain('float nsLay = float(NS_FLAT) * nsBand * nbNear * nsWhole;');
    // Where there is no band, or the blade is narrow, the facing is not touched: the same to the last bit.
    expect(own).toContain('if (nsLay > 0.0) N = normalize(mix(N, nsFlat, nsLay));');
    expect(S.flat).toBeGreaterThan(0);
    expect(S.flat).toBeLessThanOrEqual(1);
    // The facing kept is taken before the round lean and laid on after it, before the light reads the facing.
    const at = (line: string): number => text.indexOf(line);
    expect(at('      vec3 nsFlat = N;')).toBeGreaterThan(0);
    expect(at('      vec3 nsFlat = N;')).toBeLessThan(at('      vec3 nbB = cross(T, N);'));
    expect(at('N = normalize(mix(N, nsFlat, nsLay));')).toBeGreaterThan(at('      vec3 nbB = cross(T, N);'));
    expect(at('N = normalize(mix(N, nsFlat, nsLay));')).toBeLessThan(at('      Nd = N;'));
  });

  it('adds no triangle: the near make is the same, byte for byte', () => {
    // The pin was the word all against the word all with stipple; now the word all without it against the word all.
    lookFromAddress('?look=all,-stipple');
    const a = makeTwig(0, 0, F.modelSeed);
    lookFromAddress('?look=all');
    expect(lookOn('stipple')).toBe(true);
    const b = makeTwig(0, 0, F.modelSeed);
    expect(b.triangles).toBe(a.triangles);
    expect(Array.from(b.position)).toEqual(Array.from(a.position));
    expect(a.triangles).toBeGreaterThan(0);
  }, 60000);
});
