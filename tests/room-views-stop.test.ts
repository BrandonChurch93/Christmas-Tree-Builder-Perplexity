import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { visitorsSearch } from '../src/app/doors';
import { keptWords, wordNotKept, wordsLost } from '../tools/ui-review-lib.mjs';

// The stop line of the room's views (decision (665), point 7). With --level the tool opens a live page by a look
// word, and by a programs word where one is asked. A release build closes both on a live page and goes to a
// visitor's page: the tool then stops with one line, by the helpers the interface's tools stop by.
describe('the stop line of the room\'s views on a page that did not keep its word', () => {
  const views = readFileSync(new URL('../tools/room-views.mjs', import.meta.url), 'utf8');

  it('what a release build goes to from the tool\'s live address holds neither word, and the line is stopped by it', () => {
    const asked = '?mode=live&level=medium&scene=blockout&look=fraser,room&roomPrograms=six';
    expect(wordsLost(asked, { look: null, roomPrograms: null })).toEqual([]);
    expect(wordsLost(visitorsSearch(asked), { look: null, roomPrograms: null })).toEqual(['look', 'roomPrograms']);
    // With no programs asked the look word alone is asked of the page.
    expect(wordsLost(visitorsSearch('?mode=live&level=low&scene=blockout&look=all'), { look: null })).toEqual(['look']);
    // The level stays in a release build: a page that kept only its level is still stopped.
    expect(visitorsSearch(asked)).toBe('?mode=live&level=medium&scene=blockout');
  });

  it('the capture page keeps both words in a release build, so the tool\'s other door needs no stop', () => {
    const asked = '?mode=capture&format=preview&scene=blockout&look=fraser,room&roomPrograms=six';
    expect(wordsLost(visitorsSearch(asked), { look: null, roomPrograms: null })).toEqual([]);
  });

  it('stops with one line, the page closed first; a page that kept its words goes on', async () => {
    const said: string[] = [];
    const cap = (search: string): { page: { evaluate: () => Promise<string> }; close: () => Promise<void> } => ({
      page: { evaluate: async () => search },
      close: async () => void said.push('closed'),
    });
    const stop = (line: string): void => void said.push(line);
    await expect(keptWords(cap('?mode=live&level=high&scene=blockout&look=all&roomPrograms=none'), { look: null, roomPrograms: null }, stop)).resolves.toBeUndefined();
    expect(said).toEqual([]);
    await expect(keptWords(cap('?mode=live&level=high&scene=blockout'), { look: null, roomPrograms: null }, stop)).rejects.toThrow('did not keep its word');
    expect(said).toEqual(['closed', wordNotKept(['look', 'roomPrograms'])]);
    expect(wordNotKept(['look', 'roomPrograms'])).toMatch(/^STOPPED: the page did not keep its word: look, roomPrograms\. .*VITE_CTB_REVIEW=1.*Nothing was read\.$/);
  });

  it('stands in the tool: on the live page only, after the page is opened and before a view is drawn', () => {
    expect(views).toContain("import { keptWords } from './ui-review-lib.mjs';");
    const line = "if (level) await keptWords(cap, { look: null, ...(programs ? { roomPrograms: null } : {}) });";
    expect(views).toContain(line);
    expect(views.split(line).length).toBe(2);
    const opened = views.indexOf("const cap = await openCapture(level ? { mode: 'live'");
    expect(opened).toBeGreaterThan(0);
    expect(opened).toBeLessThan(views.indexOf(line));
    expect(views.indexOf(line)).toBeLessThan(views.indexOf('for (const view of VIEWS) {'));
    // The live page is asked for by both words, as the line reads them.
    expect(views).toContain('look=${look}${programsWord}');
    expect(views).toContain("const programsWord = programs ? `&roomPrograms=${programs}` : '';");
  });
});
