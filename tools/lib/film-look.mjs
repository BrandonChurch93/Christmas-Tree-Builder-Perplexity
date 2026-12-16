// THE LOOK WORD OF THE FILM'S TOOLS (decision (666) 8 (a)). tools/animatic.mjs and tools/whole-film.mjs take --look
// (fraser, a comma list, or all, as tools/still.mjs does) and pass it into the page's address, so that a shot or the
// whole film is drawn with a part's real look in place of its stand-in. WITHOUT THE OPTION NOTHING CHANGES: the
// address, the folder, the names and the words handed to the animatic are as they were (tests/film-look-tools.test.ts).
// WITH IT the shots, the film cut of them and its sheet lie apart from the stand-in film's, so that a kept shot of one
// is never cut into the other.

/** The look as it stands in a name: as tools/still.mjs writes it. */
export function lookTag(look = null) {
  return look ? `look-${String(look).replace(/[^a-z0-9]+/gi, '-')}` : '';
}

/** The page's address words for a film shot: `scene=blockout`, and the look where one is asked. */
export function filmQuery(look = null) {
  return `scene=blockout${look ? `&look=${encodeURIComponent(look)}` : ''}`;
}

/** The folder under out/work/ the shots and the film cut of them lie in. */
export function animaticFolder(look = null) {
  return look ? `animatic-${lookTag(look)}` : 'animatic';
}

/** The name of the whole film's contact sheet under out/work/film/. */
export function sheetFile(look = null) {
  return look ? `whole-film-sheet-${lookTag(look)}.jpg` : 'whole-film-sheet.jpg';
}

/** The words tools/whole-film.mjs hands tools/animatic.mjs for one shot. */
export function animaticWords({ from, to, tier, format, look = null }) {
  return ['--from', String(from), '--to', String(to), '--tier', tier, '--format', format, ...(look ? ['--look', look] : [])];
}
