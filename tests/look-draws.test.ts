// tools/look-draws.mjs (decision (635), point 5 (d)): the draw calls of the LIVE page at a view, read the judged
// way: the page as a card holds it, frames of one sample at rest, the page's own count, at the first view and at the
// nearest. Held here without a browser: what the tool would read (--plan), the words of its text that make the read
// the judged one and keep a sitting under 4 minutes and under the lock, and that a record is judged by the budget's
// own rule (--read).
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import { judgedOf } from '../src/app/budget';
import { visitorsSearch } from '../src/app/doors';
import { keptWords, wordNotKept, wordsLost } from '../tools/ui-review-lib.mjs';

const tool = new URL('../tools/look-draws.mjs', import.meta.url).pathname;
const text = readFileSync(tool, 'utf8');
const run = (...more: string[]) => {
  const r = spawnSync(process.execPath, [tool, ...more], { encoding: 'utf8' });
  return { status: r.status, lines: r.stdout.split('\n').filter((l) => l.length > 0), said: r.stdout + r.stderr };
};
const HIGH = raw.levels.high;
const limits = { maxDrawCalls: HIGH.maxDrawCalls, maxTriangles: HIGH.maxTriangles };
/** A live frame of one sample that took one face of a mirror picture: `main` draws of its own and `face` of the face. */
const frame = (main: number, face: number, i: number) => ({ drawCalls: main + face, triangles: 690000 + i, passes: 16, time: i * 0.2, faces: 1, faceDraws: face, samples: 1, at: i * 200 });
const record = (views: object[]) => {
  const file = join(mkdtempSync(join(tmpdir(), 'look-draws-')), 'look-draws.json');
  writeFileSync(file, JSON.stringify({ tool: 'look-draws 1', query: 'level=high&budget=card&look=all', window: [1920, 1080], ratio: 2, level: 'high', look: 'all', design: '', graphics: 'a card', software: false, counts: null, framesWanted: 16, views, left: [], errors: [] }));
  return file;
};

describe('the tool that reads the live page\'s draw calls at a view', () => {
  it('reads the live page as a card holds it, at the first view and at the nearest, by its plan', () => {
    const p = run('--plan');
    expect(p.status).toBe(0);
    expect(p.lines[0]).toContain('?mode=live&level=high&budget=card&look=all');
    expect(p.lines[0]).toContain(`1920x1080 at ratio ${HIGH.pixelRatioMax}, high`);
    expect(p.lines[0]).toContain(`limits: ${HIGH.maxDrawCalls} draw calls, ${HIGH.maxTriangles} triangles`);
    expect(p.lines[1]).toContain('the first view (closeness 0): 16 frames of one sample at rest');
    expect(p.lines[2]).toContain('the nearest view (closeness 1): 16 frames of one sample at rest');
    expect(p.lines.length).toBe(4);
    // Another level, window and view by their words.
    const m = run('--plan', '--level', 'medium', '--window', '1440x900', '--views', '0.5', '--frames', '8', '--design', '#d=abc');
    expect(m.lines[0]).toContain('level=medium&budget=card&look=all#d=abc');
    expect(m.lines[0]).toContain(`1440x900 at ratio ${raw.levels.medium.pixelRatioMax}, medium`);
    expect(m.lines[1]).toContain('the view 0.5 of the way in (closeness 0.5): 8 frames');
    for (const bad of [['--level', 'best'], ['--views', '2'], ['--frames', '0'], ['--design', 'abc']]) expect(run('--plan', ...bad).status, bad.join(' ')).toBe(2);
  });

  it('is the judged read by its text: the live page, the card\'s word, one sample, the page\'s own count, the budget\'s own rule', () => {
    expect(text).toContain("mode: 'live'");
    expect(text).toContain('const queryOf = (words) => `level=${level}&budget=card&look=${encodeURIComponent(words)}${design}`;');
    expect(text).toContain('window.__CTB_BUDGET.still(1) === 1');
    expect(text).toContain('window.__CTB_BUDGET.report()');
    expect(text).toContain("(await load('/src/app/budget.ts')).judgedOf");
    // The view is set by the page's own entry, closeness alone.
    expect(text).toContain('window.__CTB.setView({ ...v, closer: c })');
    // No still is taken: that is the capture page's count.
    expect(text).not.toContain('__CTB.still(');
    // One sitting, under the lock, under 4 minutes.
    expect(text).toContain('const LIMIT = 225;');
    expect(text).toContain('const END = 236;');
    expect(text).toContain("process.env.CTB_BROWSER_LOCK ?? '/tmp/ctb-browser.lock'");
    expect(text).toContain("['flock', '-o', '-w', wait, lock, ...own]");
  });

  it('judges a record by the budget\'s own rule: the heaviest main picture and the heaviest face together', () => {
    // The first view: faces of 27, 18 and 47 draws, one a frame, on a main picture of 90: 137, inside 260.
    const first = Array.from({ length: 16 }, (_, i) => frame(90, [27, 18, 47, 27, 18, 27][i % 6]!, i));
    // The nearest view: a main picture of 150 and faces of an own picture, the heaviest 120, which the page tells
    // (the frames read saw none heavier than 100): 270, outside 260.
    const near = Array.from({ length: 16 }, (_, i) => frame(150, [60, 100, 80][i % 3]!, i));
    const file = record([
      { closer: 0, shown: 0, level: 'high', faces: { shared: 47, own: 0 }, framesWanted: 16, limits, seconds: 12, frames: first },
      { closer: 1, shown: 1, level: 'high', faces: { shared: 47, own: 120 }, framesWanted: 16, limits, seconds: 30, frames: near },
    ]);
    const r = run('--read', file);
    expect(r.status, r.said).toBe(5);
    expect(judgedOf(first, 47)!.drawCalls).toBe(137);
    expect(judgedOf(near, 120)!.drawCalls).toBe(270);
    expect(r.lines[1]).toContain('the first view (closeness 0), high: draw calls 137 of 260 (the most of one frame 137; the heaviest main picture 90 + the heaviest face 47)');
    expect(r.lines[1]).toMatch(/16 frames of one sample in 12 s \| inside$/);
    expect(r.lines[2]).toContain('the nearest view (closeness 1), high: draw calls 270 of 260 (the most of one frame 250; the heaviest main picture 150 + the heaviest face 120)');
    expect(r.lines[2]).toContain('faces told by the page: shared 47, own 120');
    expect(r.lines[2]).toMatch(/\| OUTSIDE$/);
    // Both inside: the tool ends with 0.
    const light = record([{ closer: 1, shown: 1, level: 'high', faces: { shared: 47, own: 60 }, framesWanted: 16, limits, seconds: 30, frames: Array.from({ length: 16 }, (_, i) => frame(150, 60, i)) }]);
    expect(run('--read', light).status).toBe(0);
  }, 60000);

  it('judges no view on a part of its frames, and leaves a frame of more samples out', () => {
    const part = Array.from({ length: 5 }, (_, i) => frame(90, 27, i));
    const still = { ...frame(180, 54, 9), samples: 2 };
    const file = record([{ closer: 1, shown: 1, level: 'high', faces: { shared: 47, own: 0 }, framesWanted: 16, limits, seconds: 100, frames: [...part, still] }]);
    const r = run('--read', file);
    expect(r.status, r.said).toBe(5);
    expect(r.lines[1]).toContain('draw calls 137 of 260');
    expect(r.lines[1]).toContain('5 frames of one sample in 100 s, 1 of more samples left out');
    expect(r.lines[1]).toMatch(/NOT JUDGED: 5 of 16 frames read$/);
    // No frame at all is said plainly.
    const none = record([{ closer: 0, shown: 0, level: 'high', faces: null, framesWanted: 16, limits, seconds: 110, frames: [] }]);
    expect(run('--read', none).lines[1]).toContain('NO FRAME of one sample was read in 110 s');
  }, 60000);

  // THE STOP LINE (decision (667), point 6). The tool opens a live page by a look word, and a release build closes
  // that word on a live page (src/app/doors.ts): it would read a visitor's page and say nothing of it.
  it('stops with one line where the page did not keep its look word, before anything is read', async () => {
    expect(text).toContain("import { keptWords } from './ui-review-lib.mjs';");
    expect(text).toContain('await keptWords(cap, { look: looks[p] });');
    // Asked as soon as the page is open, and before the page's budget, its still or a frame is read.
    const asked = text.indexOf('await keptWords(cap, { look: looks[p] });');
    expect(text.indexOf("const cap = await openLive({ query: queryOf(looks[p]), viewport: { width, height }, mode: 'live', ratio });")).toBeGreaterThan(-1);
    expect(text.indexOf('const cap = await openLive(')).toBeLessThan(asked);
    for (const read of ['!!window.__CTB_BUDGET', 'window.__CTB_BUDGET.still(1)', 'window.__CTB_BUDGET.report()', 'window.__CTB.info()', 'record.errors.push(']) {
      expect(text.indexOf(read, text.indexOf('async function sitting()')), read).toBeGreaterThan(asked);
    }
    // The address the tool opens, as a review build keeps it and as a release build leaves it.
    for (const look of ['all', 'all,lit', 'fraser,room,lights']) {
      const opened = `?mode=live&level=high&budget=card&look=${encodeURIComponent(look)}`;
      expect(wordsLost(opened, { look })).toEqual([]);
      // The level's word and the budget's stay open in a release; the look alone is closed.
      expect(visitorsSearch(opened)).toBe('?mode=live&level=high&budget=card');
      expect(wordsLost(visitorsSearch(opened), { look })).toEqual([`look=${look}`]);
    }
    // A page that stands at another look than the one asked did not keep its word either.
    expect(wordsLost('?mode=live&level=high&budget=card&look=all', { look: 'all,lit' })).toEqual(['look=all,lit']);
    // The stop itself: the page is closed, one line is said, and nothing after it runs.
    const said: string[] = [];
    const cap = (search: string) => ({ page: { evaluate: async () => search }, close: async () => void said.push('closed') });
    const stop = (line: string) => void said.push(line);
    await expect(keptWords(cap('?mode=live&level=high&budget=card&look=all'), { look: 'all' }, stop)).resolves.toBeUndefined();
    expect(said).toEqual([]);
    await expect(keptWords(cap('?mode=live&level=high&budget=card'), { look: 'all' }, stop)).rejects.toThrow('did not keep its word');
    expect(said).toEqual(['closed', wordNotKept(['look=all'])]);
    expect(wordNotKept(['look=all'])).toMatch(/^STOPPED: the page did not keep its word: look=all\. .*VITE_CTB_REVIEW=1.*Nothing was read\.$/);
  });
});
