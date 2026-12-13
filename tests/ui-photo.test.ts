import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/core/config';
import { readFileSync } from 'node:fs';
import { FRAME_FORMAT, FRAME_RULE_PICKED, FRAME_RULE_START, SHEET_FRAME, crossed, frameFormat, frameOnOpen, frameSize, guideOf, insideGuide, markLines } from '../src/ui/photo';

const config = loadConfig();

describe('photo frames', () => {
  it('opens photo mode in Tall on a sheet layout as UI-P11 shows, as before on the others, and a chosen frame stands above both', () => {
    const frames = config.catalogue.photoFrames;
    expect(frames).toContain(SHEET_FRAME);
    expect(SHEET_FRAME).toBe('Tall');
    // A visit begins in the catalogue's first frame. On a sheet layout photo mode opens in Tall and the first is put aside.
    const first = frames[0]!;
    const onSheet = frameOnOpen('sheet', first, FRAME_RULE_START, frames);
    expect(onSheet).toEqual({ frame: 'Tall', rule: { picked: false, before: first } });
    // Opened again on the sheet: Tall still, and what was put aside is kept.
    expect(frameOnOpen('sheet', 'Tall', onSheet.rule, frames)).toEqual({ frame: 'Tall', rule: onSheet.rule });
    // On the other layouts it opens in the frame the view holds, whatever that is.
    for (const layoutName of ['wide', 'compact']) for (const now of frames) expect(frameOnOpen(layoutName, now, FRAME_RULE_START, frames).frame).toBe(now);
    // The screen is turned on its side between two openings: the frame the rule put aside comes back, once.
    const turned = frameOnOpen('compact', 'Tall', onSheet.rule, frames);
    expect(turned).toEqual({ frame: first, rule: FRAME_RULE_START });
    expect(frameOnOpen('compact', first, turned.rule, frames).frame).toBe(first);
    // A frame the visitor chose stands on every layout, Wide on a phone too.
    for (const layoutName of ['sheet', 'wide', 'compact']) for (const now of frames) expect(frameOnOpen(layoutName, now, FRAME_RULE_PICKED, frames)).toEqual({ frame: now, rule: FRAME_RULE_PICKED });
    // A catalogue with no Tall frame is left alone.
    expect(frameOnOpen('sheet', 'Wide', FRAME_RULE_START, ['Wide', 'Square'])).toEqual({ frame: 'Wide', rule: FRAME_RULE_START });
    // The page asks the rule at both places photo mode is opened, and a press on a frame is the visitor's choice.
    const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
    expect(mount.split('host.changeView({ photo: true, selected: null });').slice(1).map((after) => after.trimStart().startsWith('openFrame();'))).toEqual([true, true]);
    expect(mount).toContain('frameRule = FRAME_RULE_PICKED;\n        host.changeView({ photoFrame: v });');
  });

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

describe("the guide's corner marks and the look's name", () => {
  // The mark at the foot left: lines at its left and its foot, 1.5 px wide, 28 px long.
  const footLeft = (left: number, bottom: number) => ({ left, top: bottom - 28, right: left + 28, bottom, widths: [0, 0, 1.5, 1.5] });
  // The words as they lay at 1920 by 1080 in the Wide frame, at the approved place: the name and the line under it.
  const words = [
    { left: 112, top: 880.4, right: 428.7, bottom: 915.6 },
    { left: 112, top: 920.4, right: 428.7, bottom: 936 },
  ];

  it('draws only the lines a mark has', () => {
    expect(markLines(footLeft(197.3, 952))).toEqual([
      { left: 197.3, top: 950.5, right: 225.3, bottom: 952 },
      { left: 197.3, top: 924, right: 198.8, bottom: 952 },
    ]);
    expect(markLines({ left: 0, top: 0, right: 28, bottom: 28, widths: [0, 0, 0, 0] })).toEqual([]);
  });

  it("finds the mark of the Wide guide at 1920 by 1080 running through the line under the name", () => {
    // The guide there is 1525.3 by 858 at 197.3, 94: its foot left mark stands under the words, 85 px in from their start.
    expect(crossed(words, [footLeft(197.3, 952)])).toBe(true);
  });

  it('finds nothing where the mark stands as the approved picture draws it, left of the words and under them', () => {
    // 5.5 rem from the left and 7.75 rem from the foot at 16 px a rem.
    expect(crossed(words, [footLeft(88, 956)])).toBe(false);
  });

  it('does not count a mark that only touches the words, or words with no size', () => {
    expect(crossed(words, [footLeft(428.7, 990)])).toBe(false);
    expect(crossed(words, [{ left: 100, top: 936, right: 128, bottom: 964, widths: [1.5, 0, 0, 1.5] }])).toBe(false);
    expect(crossed([{ left: 197.3, top: 930, right: 197.3, bottom: 930 }], [footLeft(197.3, 952)])).toBe(false);
  });
});

describe("the look's name and the guide", () => {
  // The Tall guide at 834 by 1194, and the words as they lay at the approved place there (UI-TP7).
  const tall = { x: 136.7, y: 74.6, width: 560.5, height: 996.5 };
  const atWindow = [
    { left: 35.1, top: 975.2, right: 333, bottom: 1006.6 },
    { left: 35.1, top: 1011.9, right: 420, bottom: 1029 },
  ];

  it('finds the words at the approved place of the upright tablet outside the Tall guide', () => {
    expect(insideGuide(atWindow, tall)).toBe(false);
  });

  it('finds words inside the guide, to the pixel at its edges, and leaves out words with no size', () => {
    const inside = atWindow.map((w) => ({ ...w, left: w.left + 125.6, right: w.right + 125.6 }));
    expect(insideGuide(inside, tall)).toBe(true);
    expect(insideGuide([{ left: 135.8, top: 74, right: 697.9, bottom: 1071.9 }], tall)).toBe(true);
    expect(insideGuide([{ left: 135.6, top: 100, right: 300, bottom: 120 }], tall)).toBe(false);
    expect(insideGuide([{ left: 0, top: 0, right: 0, bottom: 0 }], tall)).toBe(true);
  });
});
