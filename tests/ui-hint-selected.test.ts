// The hint and the name of a selected ornament do not lie over one another (decision (1409)): no hint while a hung
// ornament is selected and nothing is armed; while Move or Copy is armed the hint stays and the name is not drawn.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hintShows, nameShows } from '../src/ui/first';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
const mount = read('../src/ui/mount.ts');
const css = read('../src/ui/ui.css');

describe('the hint while a hung ornament is selected (decision (1409), line 1)', () => {
  it('is not drawn while one is selected, nothing is armed and the hint is the pointer\'s', () => {
    expect(hintShows(true, false, false)).toBe(false);
  });
  it('is drawn with no selection, whatever else holds: it returns when the selection goes', () => {
    for (const armed of [false, true]) for (const keys of [false, true]) expect(hintShows(false, armed, keys)).toBe(true);
  });
  it('stays while Move or Copy is armed, and while the keys hold the hint', () => {
    expect(hintShows(true, true, false)).toBe(true);
    expect(hintShows(true, false, true)).toBe(true);
    expect(hintShows(true, true, true)).toBe(true);
  });
  it('the page asks the rule with the hung ornament the marker shows, never in the film and never in the photo', () => {
    expect(mount).toContain('const chosen = !v.photo && v.selected !== null && d.ornaments.some((x) => x.at === v.selected);');
    expect(mount).toContain("$('#hint').toggleAttribute('data-away', !host.film && !hintShows(chosen, armed !== null, keys));");
  });
  it('goes and comes at once, with no glide, and keeps its place and its width while away', () => {
    expect(css).toContain('#hint[data-away]{visibility:hidden}');
    const rule = css.split('\n').find((line) => line.startsWith('#hint{')) ?? '';
    expect(rule).not.toBe('');
    expect(rule).not.toMatch(/transition[^;]*visibility/);
  });
});

describe('the name under the ring while Move or Copy is armed (decision (1409), line 2)', () => {
  it('is drawn on the page while nothing is armed, and not while Move or Copy is', () => {
    expect(nameShows(false, false)).toBe(true);
    expect(nameShows(true, false)).toBe(false);
  });
  it('is always drawn in the film (decision (1373), 3)', () => {
    expect(nameShows(false, true)).toBe(true);
    expect(nameShows(true, true)).toBe(true);
  });
  it('the page asks the rule where it writes the name, on every frame the marker is drawn', () => {
    expect(mount).toContain("tag.style.visibility = nameShows(armed !== null, !!host.film) ? '' : 'hidden';");
  });
});
