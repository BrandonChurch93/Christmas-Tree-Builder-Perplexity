// The pick the land hook reads is found in the film's own cues (decisions (897), (898)): the cut changes, and a
// frame written into the tool went stale when the light show took the place of shots 13 to 18.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { filmPickFrame, type FilmStateRead } from '../tools/ui-review-lib.mjs';

const at = (list: readonly (FilmStateRead | null)[]) => (f: number): FilmStateRead | null => list[f] ?? null;
const shows = (shot: string, id: string | null, step: unknown = 'light'): FilmStateRead => ({ shot, step, picked: id === null ? null : { id } });

describe("the land hook's pick, from the film's own cues", () => {
  it('finds the first frame where a card takes the ring from another card', () => {
    const film = [null, shows('S05', null), shows('S05', 'warm'), shows('S05', 'warm'), shows('S05', 'cool'), shows('S05', 'gold')];
    expect(filmPickFrame(at(film), film.length)).toEqual({ frame: 4, kind: 'takes', shot: 'S05', card: 'cool', left: 'warm' });
  });

  it('where no card takes a ring from another, gives the first pick of a card and says which kind it is', () => {
    const film = [null, null, shows('S05', null), shows('S05', 'warm'), shows('S05', 'warm'), null, shows('S07', 'warm', 'ornament')];
    expect(filmPickFrame(at(film), film.length)).toEqual({ frame: 3, kind: 'first', shot: 'S05', card: 'warm', left: null });
  });

  it('a card picked across a clean frame, or with no step open, takes no ring: the panel is not drawn there', () => {
    const film = [shows('S05', 'warm'), null, shows('S13', 'cool'), shows('S13', 'cool', null), shows('S13', 'gold', null)];
    expect(filmPickFrame(at(film), film.length)).toEqual({ frame: 2, kind: 'first', shot: 'S13', card: 'cool', left: null });
  });

  it('a cut with no pick of a card gives null, and a cue that names no card is no pick', () => {
    expect(filmPickFrame(at([null, null, null]), 3)).toBeNull();
    expect(filmPickFrame(at([shows('S07', null), shows('S07', null)]), 2)).toBeNull();
  });

  it('the tool writes no frame of its own and reads a page with no interface plainly', () => {
    const tool = readFileSync('tools/ui-film.mjs', 'utf8');
    expect(tool).not.toContain("argOf('frames', '1230')");
    expect(tool).toContain('filmPickFrame((f) => filmInterfaceAt(tl, f / tl.grid.fps, config.catalogue), tl.frames)');
    expect(tool).toContain('if (!app) return { none: true,');
  });
});
