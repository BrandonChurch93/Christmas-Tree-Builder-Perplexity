// Row 93, item (d): the saved photo of photo mode is asked at tier preview, not at tier look. A photo averages the
// tier's jittered samples (kit/03-METHOD.md); the number of samples is the kit's, read from config/showcase.json.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';

const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
const api = readFileSync(new URL('../src/capture/api.ts', import.meta.url), 'utf8');

describe('the saved photo', () => {
  it('is asked at tier preview, once, by the live page', () => {
    const asks = main.split('\n').filter((l) => l.includes('api.photo('));
    expect(asks).toHaveLength(1);
    expect(asks[0]).toContain("api.photo(frameFormat(frame), 'preview', clock)");
  });

  it('is drawn with the samples the kit sets for that tier: 4 today, where look has 1 and final 32', () => {
    expect(raw.tiers.look.samples).toBe(1);
    expect(raw.tiers.preview.samples).toBe(4);
    expect(raw.tiers.final.samples).toBe(32);
    // The page's own entry draws a photo with the samples of the tier it is asked at.
    expect(api).toContain('config.tiers[tier].samples');
  });
});
