// The page's copy of the config (src/core/pageConfig.ts): what it leaves out, what it keeps, and that the tests
// themselves read the whole file.
import { describe, expect, it } from 'vitest';
import full from '../config/showcase.json';
import { rawConfig } from '../src/core/config';
import { KIT_ONLY, isPageCopy, pageCopy } from '../src/core/pageConfig';

describe('the page copy of the config', () => {
  const whole = full as unknown as Record<string, unknown>;
  const copy = pageCopy(full);

  it('leaves out every kit-only key, and each of them is a key of the whole file', () => {
    for (const k of KIT_ONLY) {
      expect(k in whole, k).toBe(true);
      expect(k in copy, k).toBe(false);
    }
  });

  it('keeps every other key as it is, but for the one note of the catalogue', () => {
    const kept = Object.keys(whole).filter((k) => !(KIT_ONLY as readonly string[]).includes(k));
    expect(Object.keys(copy).sort()).toEqual([...kept, 'pageCopy'].sort());
    for (const k of kept) if (k !== 'catalogue') expect(copy[k], k).toEqual(whole[k]);
    const catalogue = copy.catalogue as { roomSwap: Record<string, unknown> };
    expect('state' in catalogue.roomSwap).toBe(false);
    expect({ ...catalogue, roomSwap: { ...catalogue.roomSwap, state: full.catalogue.roomSwap.state } }).toEqual(full.catalogue);
  });

  it('names no person, no repository and no mail address', () => {
    const text = JSON.stringify(copy);
    for (const line of [full.repo.url, full.repo.author, full.sharedRules.repo]) expect(text).not.toContain(line);
    expect(text).not.toContain(full.repo.author.split(' ')[0]);
    expect(text).not.toMatch(/github\.com|noreply|[\w.+-]+@[\w-]+\.[a-z]/i);
    expect(text).not.toMatch(/\bPartner\b/);
  });

  it('leaves the whole file as it was', () => {
    const before = JSON.stringify(full);
    pageCopy(full);
    expect(JSON.stringify(full)).toBe(before);
  });

  it('is not what the tests read: the test runner has the whole file and checks it', () => {
    // loadConfig checks the file wherever this is true and takes the page copy as it is where it is false.
    expect(import.meta.env.SSR).toBe(true);
    expect(isPageCopy(rawConfig)).toBe(false);
    expect(isPageCopy(copy)).toBe(true);
    expect(isPageCopy(null)).toBe(false);
  });
});
