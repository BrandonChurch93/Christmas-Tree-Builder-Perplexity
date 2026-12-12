import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The preloader's ground (src/ui/loader-ground.css, written by tools/ui-ground.mjs): a small picture of our own room
// carried in the style sheet itself, so nothing is asked of the network before the preloader shows.
const read = (name: string): string => readFileSync(new URL(`../src/ui/${name}`, import.meta.url), 'utf8');
const ground = read('loader-ground.css');
const ui = read('ui.css');

/** The width and height a JPEG file names in its frame header. */
function jpegSize(bytes: Uint8Array): [number, number] | null {
  let i = 2;
  while (i + 9 < bytes.length) {
    if (bytes[i] !== 0xff) return null;
    const kind = bytes[i + 1];
    const length = bytes[i + 2] * 256 + bytes[i + 3];
    if (kind >= 0xc0 && kind <= 0xc3) return [bytes[i + 7] * 256 + bytes[i + 8], bytes[i + 5] * 256 + bytes[i + 6]];
    i += 2 + length;
  }
  return null;
}

describe('the preloader\'s ground', () => {
  const rule = /^#loader \.bg\{background-image:url\("data:image\/jpeg;base64,([A-Za-z0-9+/=]+)"\)\}$/m.exec(ground);

  it('is one rule that carries its picture as its own data', () => {
    expect(rule).not.toBeNull();
    expect(ground.match(/url\(/g)?.length).toBe(1);
    expect(ground.replace(/\/\*[\s\S]*?\*\//g, '').trim().split('\n').length).toBe(1);
  });

  it('is a small picture: 48 by 27 px and under 2,000 bytes', () => {
    const bytes = Uint8Array.from(Buffer.from(rule?.[1] ?? '', 'base64'));
    expect([bytes[0], bytes[1]]).toEqual([0xff, 0xd8]);
    expect(jpegSize(bytes)).toEqual([48, 27]);
    expect(bytes.length).toBeLessThan(2000);
  });

  it('is taken into the interface\'s style sheet, which draws no other ground and asks the network for none', () => {
    expect(ui).toContain("@import './loader-ground.css';");
    const rules = ui.split('\n').filter((l) => /#loader \.bg\{/.test(l));
    expect(rules.length).toBe(1);
    expect(rules[0]).toContain('background-size:cover');
    expect(rules[0]).not.toMatch(/gradient|url\(/);
  });
});
