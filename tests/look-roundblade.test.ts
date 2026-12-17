// Step 2 of the near needles (decision (893), point 5): two trial words, each off by itself, so one
// can be taken without the other; the word all switches both on (decision (910), point 2). THE ROUND, `roundblade`: the near blade's facing leans out further toward its
// edges and its groove keeps a share of its dark, so no fold reads. THE GREEN, `bladegreen`: the near blade's green
// toward M1's, measured off M1, its foot pale and its upper face lighter toward the tip. Both stand on the word
// nearblade, inside its own lines of the needles' shader, and cost no triangle.

import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { bladeGreenDefines, nearBladeDefines, roundBladeDefines } from '../src/world/tree/fraser';

const F = lookSettings.fraser;
const text = readFileSync(new URL('../src/world/tree/fraser.ts', import.meta.url), 'utf8');

afterEach(() => {
  for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
});

/** The lines of the shader between #ifdef NAME and its own #endif. */
function block(name: string): string[] {
  const out: string[] = [];
  let deep = 0;
  for (const line of text.split('\n')) {
    const word = line.trim();
    if (deep === 0 && word === `#ifdef ${name}`) deep = 1;
    else if (deep > 0 && /^#if/.test(word)) { deep += 1; out.push(line); }
    else if (deep > 0 && word === '#endif') { deep -= 1; if (deep > 0) out.push(line); }
    else if (deep > 0) out.push(line);
  }
  return out;
}

describe('step 2 of the near needles: the round and the green, each behind its own word', () => {
  // The pin was: both off and outside the word all (decision (893), point 5). By decision (910), point 2 the word
  // all switches both on, its fortieth and forty-first; a page is asked without one by a minus before it.
  it('both are trials that the word all switches on, the fortieth and the forty-first (decision (910), point 2); each is left out by its own minus', () => {
    for (const word of ['roundblade', 'bladegreen'] as const) {
      expect(LOOK_TRIALS).toContain(word);
      expect(LOOK_KEPT).not.toContain(word);
      expect(lookOn(word)).toBe(false);
    }
    expect([LOOK_WITH_ALL.indexOf('roundblade'), LOOK_WITH_ALL.indexOf('bladegreen')]).toEqual([39, 40]);
    lookFromAddress('?look=all');
    expect([lookOn('roundblade'), lookOn('bladegreen')]).toEqual([true, true]);
    lookFromAddress('?look=all,-bladegreen');
    expect([lookOn('roundblade'), lookOn('bladegreen')]).toEqual([true, false]);
    lookFromAddress('?look=all,-roundblade');
    expect([lookOn('roundblade'), lookOn('bladegreen')]).toEqual([false, true]);
    lookFromAddress('?look=all,-roundblade,-bladegreen');
    expect([lookOn('roundblade'), lookOn('bladegreen')]).toEqual([false, false]);
    // And each by its own name, without the word all.
    for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
    lookFromAddress('?look=roundblade');
    expect([lookOn('roundblade'), lookOn('bladegreen')]).toEqual([true, false]);
  });

  it('the round holds its numbers: rounder than the near blade, and no groove', () => {
    expect(F.roundBlade).toEqual({ round: 1.5, groove: 0 });
    expect(F.roundBlade.round).toBeGreaterThan(F.nearBlade.round);
    expect(roundBladeDefines()).toEqual({ NEAR_ROUND: '', NR_ROUND: '1.500', NR_GROOVE: '0.000' });
  });

  it('the green holds its numbers: less green, more blue, no more red; a pale foot and a lighter tip', () => {
    const G = F.bladeGreen;
    expect(G).toEqual({ tint: [1, 0.92, 1.8], foot: 0.2, footPale: [1.45, 1.4, 1.1], tipFrom: 0.55, tip: [1.15, 1.12, 0.95] });
    // Toward M1: blue over green rises, red over green rises a little; the whole way would be 5 times the blue.
    expect(G.tint[2] / G.tint[1]).toBeGreaterThan(1.5);
    expect(G.tint[2] / G.tint[1]).toBeLessThan(5);
    expect(G.tint[0] / G.tint[1]).toBeLessThan(1.2);
    expect(bladeGreenDefines()).toEqual({
      NEAR_GREEN: '',
      NG_TINT: 'vec3(1.000, 0.920, 1.800)',
      NG_FOOT: '0.200',
      NG_FOOT_PALE: 'vec3(1.450, 1.400, 1.100)',
      NG_TIP_FROM: '0.550',
      NG_TIP: 'vec3(1.150, 1.120, 0.950)',
    });
  });

  it('a material is told of them only with the word, and only on the word nearblade', () => {
    expect(text).toContain("...(lookOn('nearblade') ? nearBladeDefines() : {}), ...(lookOn('nearblade') && lookOn('roundblade') ? roundBladeDefines() : {}), ...(lookOn('nearblade') && lookOn('bladegreen') ? bladeGreenDefines() : {}),");
    // The near blade's own numbers are as they were.
    expect(nearBladeDefines().NB_ROUND).toBe('0.600');
    expect(nearBladeDefines().NB_GROOVE).toBe('0.450');
  });

  it('their lines stand inside the near blade\'s own lines of the shader, and the lines without them are kept', () => {
    const near = block('NEAR_BLADE').join('\n');
    for (const name of ['NEAR_ROUND', 'NEAR_GREEN']) {
      expect(near).toContain(`#ifdef ${name}`);
      // Nowhere else in the text.
      expect(text.split(`#ifdef ${name}`).length - 1).toBe(near.split(`#ifdef ${name}`).length - 1);
    }
    // Without the word roundblade the groove and the facing are the near blade's, line for line.
    expect(near).toContain('      top *= 1.0 - float(NB_GROOVE) * nbNear * (1.0 - smoothstep(0.5 * float(NB_GROOVE_WIDE), float(NB_GROOVE_WIDE), across));');
    expect(near).toContain('      N = normalize(N + nbB * ((nbWay < 0.0 ? -1.0 : 1.0) * float(NB_ROUND) * vNeedle.x * nbNear));');
    // The round reads the near blade's distance, so it fades where the near blade's paint does.
    const round = block('NEAR_ROUND').join('\n');
    expect(round).toContain('mix(float(NB_ROUND), float(NR_ROUND), nbNear)');
    expect(round).toContain('float(NB_GROOVE) * float(NR_GROOVE)');
    // The green paints both faces by the same tint, and the foot and the tip on the upper face.
    const green = block('NEAR_GREEN').join('\n');
    expect(green).toContain('top *= ngTint;');
    expect(green).toContain('under *= ngTint;');
    expect(green).toContain('NG_FOOT_PALE');
    expect(green).toContain('NG_TIP');
  });
});
