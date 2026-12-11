import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/core/config';
import { FRAME_FORMAT, frameFormat, frameSize, guideOf } from '../src/ui/photo';

const config = loadConfig();

describe('photo frames', () => {
  it('gives every frame of the catalogue a format of the config, and no other', () => {
    expect(Object.keys(FRAME_FORMAT).sort()).toEqual([...config.catalogue.photoFrames].sort());
    for (const frame of config.catalogue.photoFrames) expect(frameSize(config, frame)).toEqual(config.formats[frameFormat(frame)]);
    expect(frameFormat('Wide')).toBe('hd');
    expect(frameFormat('Square')).toBe('square');
    expect(frameFormat('Tall')).toBe('tall');
    expect(() => frameFormat('Round')).toThrow(/Round/);
  });

  it('draws the guide as the largest rectangle of the frame shape inside what the window keeps clear, centred', () => {
    const windows = [
      { width: 1440, height: 900 },
      { width: 1194, height: 834 },
      { width: 834, height: 1194 },
      { width: 390, height: 844 },
    ];
    const safe = { top: 88, right: 24, bottom: 124, left: 24 };
    for (const window of windows) {
      for (const frame of config.catalogue.photoFrames) {
        const size = frameSize(config, frame);
        const g = guideOf(config, frame, window, safe);
        const free = { width: window.width - safe.left - safe.right, height: window.height - safe.top - safe.bottom };
        expect(g.width / g.height).toBeCloseTo(size.width / size.height, 9);
        expect(g.x).toBeGreaterThanOrEqual(safe.left - 1e-9);
        expect(g.y).toBeGreaterThanOrEqual(safe.top - 1e-9);
        expect(g.x + g.width).toBeLessThanOrEqual(window.width - safe.right + 1e-9);
        expect(g.y + g.height).toBeLessThanOrEqual(window.height - safe.bottom + 1e-9);
        // The largest: it fills the free width or the free height.
        expect(Math.min(free.width - g.width, free.height - g.height)).toBeCloseTo(0, 9);
        // Centred in what is free.
        expect(g.x + g.width / 2).toBeCloseTo(safe.left + free.width / 2, 9);
        expect(g.y + g.height / 2).toBeCloseTo(safe.top + free.height / 2, 9);
      }
    }
  });
});
