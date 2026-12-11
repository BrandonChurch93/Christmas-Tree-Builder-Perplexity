import { describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { copy } from '../src/ui/copy';

/** Every string the copy can produce: plain strings as they are, functions called with sample values. */
function everyString(value: unknown, path: string, out: [string, string][]): void {
  if (typeof value === 'string') out.push([path, value]);
  else if (typeof value === 'function') {
    const fn = value as (...args: unknown[]) => unknown;
    let made = 0;
    for (const args of [['Fraser Fir', 7.5, 'Fireside Living Room'], [1, 1, 1], [2, 48, 400], ['Gold', 'Mirror', 'x'], ['Fraser Fir', 48, 400]]) {
      try {
        const text = fn(...args);
        if (typeof text === 'string') {
          out.push([`${path}()`, text]);
          made += 1;
        }
      } catch {
        // A sample of the wrong kind for this line. Another sample fits it.
      }
    }
    if (made === 0) out.push([`${path}()`, '']);
  } else if (Array.isArray(value)) value.forEach((v, i) => everyString(v, `${path}[${i}]`, out));
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) everyString(v, path ? `${path}.${k}` : k, out);
}

const strings: [string, string][] = [];
everyString(copy, '', strings);

describe('interface copy', () => {
  it('has something to check', () => {
    expect(strings.length).toBeGreaterThan(90);
  });

  it('has no em dashes, en dashes or exclamation points', () => {
    const bad = strings.filter(([, text]) => /[\u2014\u2013!]/.test(text)).map(([path]) => path);
    expect(bad).toEqual([]);
  });

  it('names no model, tool or maker', () => {
    const banned = /perplexity|claude|anthropic|openai|gpt|gemini|nano banana|elevenlabs|three\.?js|webgl|blender|vite|playwright/i;
    const bad = strings.filter(([, text]) => banned.test(text)).map(([path]) => path);
    expect(bad).toEqual([]);
  });

  it('has no empty or padded line', () => {
    const bad = strings.filter(([, text]) => text.length === 0 || text !== text.trim()).map(([path]) => path);
    expect(bad).toEqual([]);
  });

  it('keeps the names the config and the film use', () => {
    expect(copy.product.name).toBe(config.name);
    expect(copy.loader.overline).toBe(config.name);
    expect(copy.product.title).toBe(config.film.endTitle);
    expect(copy.loader.heading).toBe(config.film.endTitle);
  });

  it('orders the loading lines from 0 upward, below 100', () => {
    const marks = copy.loader.stages.map((s) => s.from);
    expect(marks[0]).toBe(0);
    expect([...marks].sort((a, b) => a - b)).toEqual(marks);
    expect(marks[marks.length - 1]).toBeLessThan(100);
  });

  it('counts in the singular and the plural', () => {
    expect(copy.lights.count(1)).toBe('1 light');
    expect(copy.lights.count(400)).toBe('400 lights');
    expect(copy.garland.rowsCount(5)).toBe('5 rows');
    expect(copy.photo.caption('Fraser Fir', 48, 400)).toBe('Fraser Fir, 48 ornaments, 400 lights');
    expect(copy.panel.meta('Fraser Fir', 7.5, 'Fireside Living Room')).toBe('Fraser Fir · 7.5 ft · Fireside Living Room');
    expect(copy.ornaments.tag('Gold', 'Mirror')).toBe('Gold, mirror finish');
    expect(copy.bar.zoom(1)).toBe('1.0x');
  });
});
