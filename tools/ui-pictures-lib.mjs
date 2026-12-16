// The count of the interface's pictures that do not stand yet, for every tool that takes a frame of the page:
// tools/ui-film.mjs reads it here, and the film's shot tool may, so that a frame with a picture still on its way is
// told and need not be kept.
//
// The tiles and swatches of a step carry pictures (img.pic, src/ui/tiles.ts). A picture bears the class `in` once
// its file has loaded whole; one whose file failed is taken out of the page and is counted nowhere. Until then the
// drawn shape stands in its place, so a frame taken meanwhile differs from the same frame taken later.

/**
 * Runs IN THE PAGE: give it to the page whole, `await page.evaluate(picturesWaiting)`, straight before the frame is
 * taken. It names nothing outside itself, so it can be sent there as its own text. Tells how many pictures stand in
 * the markup, how many of them neither stand whole nor have failed, and how many of those take room on the page (a
 * picture in a part that is not shown takes none). `waiting` at 0: the frame may be kept.
 */
export function picturesWaiting(doc = document) {
  const pics = [...doc.querySelectorAll('#app img.pic')];
  const waiting = pics.filter((img) => !img.classList.contains('in'));
  return { all: pics.length, waiting: waiting.length, inSight: waiting.filter((img) => img.getClientRects().length > 0).length };
}
