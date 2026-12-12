# The interface beside the approved pictures: what differs

Written anew 8:41 PM MT, December 11, from `node tools/ui-compare.mjs` on the build of
agent/ui2 at 05c8ad4 (the interface's code is the same at 6c89b13). Laptop and phone were
read at 8:29 and 8:32 PM MT. The pairs are the pictures of `out/work/ui/compare/` put side
by side, approved on the left, ours on the right.

How it was measured: our page and the reference mock page (`references/drafts/mock/`) were
opened at the same window and brought to the same step, and every id and class box, type
size and colour was read from both. The mock is STATED to be the page the approved pictures
show; its scene pictures and icons are not in the repo, so plain ones of the same size stand
in. The sliders are read from the picture itself, along the track's middle line.

## Equal states (MEASURED)

Every pair starts from the look the approved picture wears, pressed anew, so no choice of
the picture before stays on. Window, layout, step and the sheet's top edge read the same in
all thirteen pairs: 1440 by 900, panel at 17 px, on the laptop; 390 by 844, sheet top at
436 px, on the phone; photo mode with the sheet away on UI-P11. The words read from both
pages are the same pair by pair: the title, the line under it, the step's heading and the
name or count at its right, the first tile's name, the hint.

Equal boxes: 65 of 75 parts on UI-N1, 59 of 69 on UI-N2; on the phone 35 of 41 (P1), 40 of
43 (P2), 42 of 49 (P3, P4), 42 of 50 (P5), 39 of 44 (P6), 38 of 41 (P7), 41 of 44 (P8),
31 of 42 (P9), 37 of 42 (P10), 16 of 24 (P11). Among the equal: the panel 474.8 by 865.5 at
17.3, 17.3; the sheet 390 by 408 at y 436; the title 24.8 px; the rail's buttons 83.2 by
67.3 on the laptop and 70.4 by 61.4 on the phone; tiles 111.1 by 133.9 on the laptop and
114 by 130.7 on the phone; chips 33.7 high; segment buttons 36.7 high.

Where the states still are not equal, and why:

- UI-N2 and UI-P3, Lights: the approved picture shows a tree with lights and no ornaments
  (its count reads 0), ours wears the look's 48. The count pill is 8.8 px wider for it on
  the laptop (160.7 against 151.9). Not a difference of the interface.
- UI-N1 and UI-P5: another ornament is selected (ours takes the first one in sight), so the
  ring, the three buttons over it and the tag sit elsewhere on the tree. Their places about
  the ring are equal: the buttons 57 px over the ring's top, the tag 9.5 px under its foot,
  centred.
- The tree, the room and the gifts are the stand-in scene's.

## Differences, largest first

1. UI-P11, the look's name. Ours 131.8 by 83.7 at 24, 89.1 (head left, on three lines);
   approved 326 by 49 at 32, 644.6 (foot left, one line). The page hands the interface no
   box of the tree, so the name goes by the interface's own estimate, which sends it to the
   head. With a box clear of the foot the name goes to the foot left (MEASURED by a
   stand-in, 250.8 px wide at 24, 670.9). Waits on the scene's box of the tree.
2. Where the tree stands beside the panel on the laptop (the scene's framing, not the
   interface's). Ours: the green of the tree from x 668 to 1065 and y 165 to 773, middle at
   x 866. The free area right of the panel has its middle at x 966, and the approved tree
   stands near x 971 (read with a grid, give or take 15 px). So ours stands about 100 px
   left of the middle. On the phone both stand at x 195; ours fills y 64 to 361 of the 436
   px above the sheet (the green alone), the approved about y 20 to 415 with star and skirt.
3. UI-P9, the chosen room's tile. Ours rests at x 75.5, the approved at x 37.5, which is
   the middle of the window for a tile 314.5 wide. Ours is 38 px right of the middle. Open,
   mine to mend.
4. The slider thumbs where the approved page sets them by hand. The track is the same in
   both: same start, same end, a line 3 px high, a thumb 16 px wide. Ours puts the thumb by
   the value; the mock by a fixed per cent. 5 rows of garland (UI-P6): ours at x 224, three
   steps of seven between 2 and 9; approved at x 249, 55 per cent: 25 px. 400 lights
   (UI-N2, UI-P3): ours at the middle stop, x 298 and 234; approved at 46 per cent, x 288.5
   and 226: 9.5 and 8 px. Equal within 1 px: 200 lights (UI-P4, 187 against 186) and the
   lamps (UI-P9 252 and 252, UI-P10 145 and 145).
5. The slider's box. Ours is a range input 44 px high, for touch; the approved draws a box
   24 px high on the phone and 25.9 on the laptop. What is drawn is equal; only the area
   that takes a press is taller.
6. The ring round the selected ornament on the laptop: ours 26.9 px, approved 39.4. Ours
   follows the size of the ornament on the screen, and another ornament is selected. Equal
   on the phone (22.4). Whether it is equal for the same ornament: UNKNOWN.
7. UI-P1, Themes on the phone. Ours has a "Start over" row the approved lacks, 390 by 60 at
   y 770.4, under the tiles and behind the row of steps: it comes into sight when the sheet
   is scrolled. Nothing of it shows in the picture, and the tiles are equal (114 by 130.7).

## Mended since the list of 5:50 PM MT

The states (Winter White no longer stays on; the selected ornament is Ribbed; UI-P11 names
the look); the tiles on Themes on the phone, 30 px short before; the rows of tiles that
rested at another scroll on UI-P2, UI-P4 and UI-P8; the caption on a colour band.

## Not differences of the interface

The drawn tile pictures (`.art`, `.band`), which the mock's plain pictures do not have; ids
that only one page names for a thing both draw (`#grab`, `#btn-photo`, `.corners`,
`#frames`, the range input against `.trk`); one `.on` fewer on every page (the mock's scene
picture carries it); ten colour buttons against eleven on UI-N1, where the eleventh of ours
is a colour picker under a label and is drawn the same.
