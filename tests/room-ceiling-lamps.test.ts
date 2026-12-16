import { describe, expect, it } from 'vitest';
import { roomSettings } from '../src/world/rooms/roomSettings';
import livingText from '../src/world/rooms/living.ts?raw';

// The lamps' pool on the ceiling (Decisions (466) and (468)): over a knee the baked light climbs toward a top and
// never passes it; under the knee it is left to the last bit. The text's own rule, said again here in numbers.
const { knee, over } = roomSettings.living.baked.ceilingLamps;
/** What the text makes of a level of the sheet (as stored and squared, the strongest colour). */
const pressed = (level: number): number => {
  const past = level - knee;
  return past > 0 ? knee + (over * past) / (over + past) : level;
};

describe("the lamps' pool on the ceiling", () => {
  it('is pressed by one line of the text, on the ceiling only, by a constant and no uniform', () => {
    expect(livingText).toContain('float mostLamps = max(max(tL.r, tL.g), tL.b), past = mostLamps - CEILING_LAMPS.x;');
    expect(livingText).toContain('if (past > 0.0) tL *= (CEILING_LAMPS.x + CEILING_LAMPS.y * past / (CEILING_LAMPS.y + past)) / mostLamps;');
    expect([...livingText.matchAll(/tL \*= /g)].length).toBe(1);
    const at = livingText.indexOf('if (past > 0.0) tL *=');
    const block = livingText.lastIndexOf('if (piece == 1) {', at);
    expect(block).toBeGreaterThan(0);
    // Nothing closes the ceiling's block between its opening and the line.
    expect(livingText.slice(block, at)).not.toContain('\n    }');
    expect(livingText).not.toMatch(/^uniform [a-z0-9]+ [^;\n]*CEILING_LAMPS/m);
    expect(livingText).toContain('CEILING_LAMPS: `vec2(${set.baked.ceilingLamps.knee.toFixed(4)}, ${set.baked.ceilingLamps.over.toFixed(4)})`');
    // The lamps' light of a baked piece goes into the sum once, by the pressed value.
    expect(livingText).toContain('+ tL * uSheetRange.z * gain.z * uSheetLampTint * uLamps * lampsTaken');
    expect(livingText).not.toContain('+ eL * eL * uSheetRange.z * gain.z * uSheetLampTint * uLamps * lampsTaken');
  });

  it('leaves the light under the knee as the bake has it and never lets it pass the top', () => {
    for (const level of [0, 0.001, 0.0157, 0.0179, knee * 0.5, knee]) expect(pressed(level)).toBe(level);
    let last: number = knee;
    for (let i = 1; i <= 1000; i += 1) {
      const level = knee + ((1 - knee) * i) / 1000;
      const now = pressed(level);
      // It rises all the way, so the pool keeps its heart and falls away from it.
      expect(now).toBeGreaterThan(last);
      expect(now).toBeLessThan(level);
      expect(now).toBeLessThan(knee + over);
      last = now;
    }
  });

  it('has the same slope just over the knee as under it, so no ring stands at the knee', () => {
    const step = 1e-6;
    expect((pressed(knee + step) - pressed(knee)) / step).toBeCloseTo(1, 3);
  });

  it('keeps the knee over the first views and the top where the picture stays under the bar', () => {
    // MEASURED on the sheet (pipeline/rooms/first-view.md): the ceiling in the first views holds 0.019 at the
    // most (the phone, its sheet up). A knee under that would move a first view.
    expect(knee).toBeGreaterThanOrEqual(0.02);
    // MEASURED: a level of 0.125 reads 0.45 on the picture, the bar the lead set for the pool's most.
    expect(knee + over).toBeLessThanOrEqual(0.125);
    expect(over).toBeGreaterThan(0);
  });
});
