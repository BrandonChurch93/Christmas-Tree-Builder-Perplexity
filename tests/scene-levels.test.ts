import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/core/config';
import { LEVEL_ORDER, LONGEST_FRAME_MS, createLevelMeter, fpsOf, levelAsk, lighter, pixelRatioFor, startLevel, stepDown } from '../src/scenes/levels';
import { themeDesign } from '../src/scenes/themes';

const config = loadConfig();
const L = config.levels;
const at = (fps: number, n = L.probeFrames): number[] => Array.from({ length: n }, () => 1000 / fps);

describe('quality levels', () => {
  it('reads frames a second by the middle frame and leaves out frames of a page not in view', () => {
    expect(fpsOf([])).toBeNull();
    expect(fpsOf(at(60, 9))).toBeCloseTo(60, 9);
    expect(fpsOf([...at(60, 9), 400])).toBeCloseTo(60, 9);
    expect(fpsOf([LONGEST_FRAME_MS + 1, Number.NaN, -1])).toBeNull();
  });

  it('starts at the best level a probe of the config\'s length shows the device can hold', () => {
    expect(startLevel(L, at(60, L.probeFrames - 1))).toBeNull();
    expect(startLevel(L, at(L.targetFps))).toBe('high');
    expect(startLevel(L, at(L.stepDownBelowFps))).toBe('high');
    const share = L.high.maxTriangles / L.medium.maxTriangles;
    expect(startLevel(L, at(L.stepDownBelowFps - 1))).toBe('medium');
    expect(startLevel(L, at(L.stepDownBelowFps / share + 0.5))).toBe('medium');
    expect(startLevel(L, at(L.stepDownBelowFps / share - 0.5))).toBe('low');
    expect(startLevel(L, at(3))).toBe('low');
    // The first frames, spent compiling, do not count against a device.
    const slowStart = [...at(5, Math.floor(L.probeFrames / 3)), ...at(60, L.probeFrames - Math.floor(L.probeFrames / 3))];
    expect(startLevel(L, slowStart)).toBe('high');
  });

  it('steps down one level below the config\'s rate, never up, and never past the lightest', () => {
    expect(stepDown(L, 'high', at(L.stepDownBelowFps - 1))).toBe('medium');
    expect(stepDown(L, 'medium', at(L.stepDownBelowFps - 1))).toBe('low');
    expect(stepDown(L, 'low', at(5))).toBe('low');
    expect(stepDown(L, 'medium', at(240))).toBe('medium');
    expect(stepDown(L, 'high', at(10, L.probeFrames - 1))).toBe('high');
    expect(lighter('low')).toBe('low');
    expect(LEVEL_ORDER).toEqual(['high', 'medium', 'low']);
  });

  it('asks of a level only what the config sets for it, and nothing that names the design', () => {
    const design = themeDesign(config.defaults.theme, config.catalogue, config.defaults, config.seed);
    for (const level of LEVEL_ORDER) {
      const ask = levelAsk(L, level);
      expect(ask.pixelRatioMax).toBe(L[level].pixelRatioMax);
      expect(ask.maxTriangles).toBe(L[level].maxTriangles);
      expect(ask.detail).toBeCloseTo(L[level].maxTriangles / L.high.maxTriangles, 12);
      for (const key of Object.keys(ask)) expect(Object.keys(design)).not.toContain(key);
    }
    expect(levelAsk(L, 'high').detail).toBe(1);
    expect(pixelRatioFor(L, 'low', 3)).toBe(L.low.pixelRatioMax);
    expect(pixelRatioFor(L, 'high', 1)).toBe(1);
    expect(pixelRatioFor(L, 'high', Number.NaN)).toBe(1);
  });

  it('meters a visit: the probe first, then one step for one slow stretch', () => {
    const m = createLevelMeter(L);
    expect(m.level).toBeNull();
    let said: (string | null)[] = at(60).map((ms) => m.push(ms));
    expect(said.filter((x) => x !== null)).toEqual(['high']);
    expect(said.indexOf('high')).toBe(L.probeFrames - 1);
    said = at(60, L.probeFrames * 2).map((ms) => m.push(ms));
    expect(said.every((x) => x === null)).toBe(true);
    said = at(30, L.probeFrames * 2).map((ms) => m.push(ms));
    expect(said.filter((x) => x !== null)).toEqual(['medium', 'low']);
    expect(m.level).toBe('low');
    // A long pause is not a slow device.
    expect(m.push(5000)).toBeNull();
    said = at(20, L.probeFrames).map((ms) => m.push(ms));
    expect(said.every((x) => x === null)).toBe(true);
    expect(m.level).toBe('low');
  });
});
