// The look word of the film's tools (decision (666) 8 (a)): tools/animatic.mjs and tools/whole-film.mjs take --look
// and pass it into the page's address. Without the option the address, the folder, the sheet's name and the words
// handed to the animatic are as they were before the option was there.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error a plain module of the tools, with no types of its own
import { animaticFolder, animaticWords, filmQuery, lookTag, sheetFile } from '../tools/lib/film-look.mjs';

const tool = (name: string): string => readFileSync(join(__dirname, '..', 'tools', name), 'utf8');

describe('the look word of the film tools', () => {
  it('leaves the address, the folder, the sheet and the words as they were without the option', () => {
    expect(filmQuery()).toBe('scene=blockout');
    expect(filmQuery(null)).toBe('scene=blockout');
    expect(animaticFolder()).toBe('animatic');
    expect(sheetFile()).toBe('whole-film-sheet.jpg');
    expect(lookTag()).toBe('');
    expect(animaticWords({ from: 840, to: 959, tier: 'look', format: 'preview' })).toEqual(['--from', '840', '--to', '959', '--tier', 'look', '--format', 'preview']);
  });

  it('passes the look into the address and keeps the film with real units apart', () => {
    expect(filmQuery('all')).toBe('scene=blockout&look=all');
    expect(filmQuery('fraser,room')).toBe('scene=blockout&look=fraser%2Croom');
    expect(new URLSearchParams(filmQuery('fraser,room')).get('look')).toBe('fraser,room');
    expect(animaticFolder('all')).toBe('animatic-look-all');
    expect(animaticFolder('fraser,room')).toBe('animatic-look-fraser-room');
    expect(sheetFile('all')).toBe('whole-film-sheet-look-all.jpg');
    expect(animaticWords({ from: 0, to: 119, tier: 'preview', format: 'preview', look: 'all' })).toEqual(['--from', '0', '--to', '119', '--tier', 'preview', '--format', 'preview', '--look', 'all']);
  });

  it('is what both tools open their page and name their folder by', () => {
    const animatic = tool('animatic.mjs');
    expect(animatic).toContain("const look = arg('look', null);");
    expect(animatic).toContain('openFilm({ format, size, query: filmQuery(look) })');
    expect(animatic).toContain('openCapture({ query: `format=${format}&${filmQuery(look)}` })');
    expect(animatic).toContain("join(root, 'out', 'work', animaticFolder(look))");
    expect(animatic).not.toContain("'scene=blockout'");
    const whole = tool('whole-film.mjs');
    expect(whole).toContain("const look = arg('look', null);");
    expect(whole).toContain('...animaticWords({ from: s.from, to: s.to, tier, format, look })');
    expect(whole).toContain("join(root, 'out', 'work', animaticFolder(look))");
    expect(whole).toContain("join(root, 'out', 'work', 'film', sheetFile(look))");
  });
});
