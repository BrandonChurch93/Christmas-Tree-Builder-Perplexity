# The review page

A page of its own: the film at the top, then how the app and the film were made. Plain files, no build step.
Deploy this folder as it is, with `index.html` at its root.

Before a deploy:

1. The six font files may not lie in the repository (`public/fonts/LICENCE.md`). From the repository's root:
   `node tools/fonts.mjs && cp public/fonts/*.woff2 review/fonts/`. Without them the page falls back to Georgia
   and Helvetica.

What lies here already:

- The film, `film/christmas-tree-builder-film-1920x1080.mp4` (H.264, AAC, the index at the front), and its poster,
  `film/poster.jpg`. The film's size in bytes stands in `data-bytes` on the `video` element, so that the loading line
  can say how much has come where a host sends no length. A new film file needs that number set anew.
- The live app's address, twice, on the two gold buttons of `index.html` that say Try it out: one under the film,
  one in the foot. Were it taken out, the buttons would not be shown.

The page fetches the film whole and plays it from the loaded copy, so its position line works where a host serves
no part of a file. It asks for no fullscreen, offers no download and links only outward.

`NUMBERS.md` lists each number on the page with the file and row that holds it.
