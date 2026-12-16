// The count of the interface's pictures that do not stand yet (tools/ui-pictures-lib.mjs), held without a browser:
// the helper is given a made-up page, once as it is and once as its own text, the way a tool sends it to the page.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { picturesWaiting, type PictureRead, type PicturesCounted } from '../tools/ui-pictures-lib.mjs';

/** A made-up picture: shown or not, taking room on the page or not. */
const pic = (shown: boolean, room: boolean): PictureRead => ({
  classList: { contains: (name: string): boolean => shown && name === 'in' },
  getClientRects: () => ({ length: room ? 1 : 0 }),
});

/** A made-up page that answers the one question the helper asks and remembers how it was asked. */
const page = (pics: PictureRead[]): { asked: string[]; querySelectorAll(selector: string): PictureRead[] } => {
  const asked: string[] = [];
  return {
    asked,
    querySelectorAll(selector: string): PictureRead[] {
      asked.push(selector);
      return pics;
    },
  };
};

describe('the count of the pictures that do not stand yet', () => {
  it('counts the pictures in the markup, those not shown, and of those the ones that take room', () => {
    const doc = page([pic(true, true), pic(true, false), pic(false, true), pic(false, true), pic(false, false)]);
    expect(picturesWaiting(doc)).toEqual({ all: 5, waiting: 3, inSight: 2 });
    // The pictures of the interface alone: under the app, by the class the tiles' markup gives them.
    expect(doc.asked).toEqual(['#app img.pic']);
  });

  it('tells nothing waiting where every picture stands, and where the step has none', () => {
    expect(picturesWaiting(page([pic(true, true), pic(true, false)]))).toEqual({ all: 2, waiting: 0, inSight: 0 });
    expect(picturesWaiting(page([]))).toEqual({ all: 0, waiting: 0, inSight: 0 });
  });

  it('names nothing outside itself, so it can be sent to the page as its own text', () => {
    const sent = new Function('document', `return (${picturesWaiting.toString()})();`) as (document: unknown) => PicturesCounted;
    // No page is given here but as the name `document`, which is what the helper falls back on in the page.
    expect(sent(page([pic(false, true), pic(true, true)]))).toEqual({ all: 2, waiting: 1, inSight: 1 });
  });

  it('is the one count the film\'s check reads: tools/ui-film.mjs asks the page by it and counts by no lines of its own', () => {
    const tool = readFileSync(new URL('../tools/ui-film.mjs', import.meta.url), 'utf8');
    expect(tool).toContain("import { picturesWaiting } from './ui-pictures-lib.mjs';");
    expect(tool.split('page.evaluate(picturesWaiting)').length).toBe(2);
    expect(tool.includes('img.pic\')')).toBe(false);
    // The count is taken after the show has answered and before the page is pictured.
    const at = tool.indexOf('page.evaluate(picturesWaiting)');
    const show = tool.indexOf('await window.__CTB_FILM_UI({ ui, design, seconds: 1 });');
    expect(show).toBeGreaterThan(0);
    expect(at).toBeGreaterThan(show);
    expect(tool.indexOf("page.screenshot({ type: 'png' })", at)).toBeGreaterThan(at);
    expect(tool.slice(at, tool.indexOf("page.screenshot({ type: 'png' })", at)).includes('page.evaluate(', 1)).toBe(false);
    // The held line: none waits at any asking.
    expect(tool).toContain('asked.every((a) => a.waiting === 0)');
  });
});
