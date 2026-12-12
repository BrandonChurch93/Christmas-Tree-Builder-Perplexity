# The interface beside the approved pictures: what differs

Written 5:50 PM MT, December 11, by `node tools/ui-compare.mjs` on the build of agent/ui2
(merge of main 53c4f01). The sheets are `out/work/ui/compare/` pairs composed into two
pictures, approved on the left, ours on the right. Nothing in this list is mended yet.

How it was measured: our page and the reference mock page (`references/drafts/mock/`) were
opened at the same window and brought to the same step, and every id and class box, type
size and colour was read from both. The mock is STATED to be the page the approved pictures
show. Two spot readings of the approved pictures agree with it (the phone rail's top line at
y 768 to 782 of 844, the laptop panel's edge at 17 px); the sheet's top edge is too soft in
the picture to read to the pixel. The tree's size is read off the pictures with a grid,
give or take 8 px on the phone and 15 px on the laptop.

Equal in every pair (MEASURED): the panel 474.8 by 865.5 at 17.3, 17.3 on the laptop; the
sheet 390 by 408 at y 436 on the phone; the title 24.8 px; the rail 84.2 wide with buttons
83.2 by 67.3 on the laptop, the icon row 62.4 high with buttons 70.4 by 61.4 on the phone;
tiles 111.1 by 133.9 with 10.4 px between on the laptop; chips 33.7 and 32 high; segment
buttons 36.7 high; the buttons at the foot 45.3 high; type sizes 12 to 17.3 px.
63 of 74 parts are equal on UI-N1, 58 of 69 on UI-N2, 25 of 40 to 38 of 41 on the phone.

## Differences, largest first

1. UI-P11, the look's name. Ours 131.8 by 83.7 at 24, 89 (head left, wrapped on three
   lines); approved 326 by 49 at 32, 644.6 (foot left, one line). Decided: stays until
   row 25 lands.
2. The tree above the sheet and beside the panel (for the film builder's framing rule).
   Phone, UI-P7: approved from about y 20 to 415 (395 px, 91% of the 436 px above the
   sheet), ours from about y 42 to 405 (363 px, 83%); both centred near x 195.
   Laptop, UI-N2: approved from about y 115 to 811 (696 px, 77% of 900) centred near
   x 971; ours from about y 124 to 866 (742 px, 82%) centred near x 867. The middle of the
   free area right of the panel is x 966, so ours stands about 100 px left of it, and its
   gifts reach under the hint line at y 850.
3. UI-P1, Themes on the phone. Ours has a row under the tiles the approved lacks: the
   "Start over" row 390 by 60 at y 710.4 with a button 125.4 by 44. Each tile is 30 px
   shorter for it (114 by 100.7 against 114 by 130.7; the tiles box 209.5 against 269.5).
4. Rows of tiles rest at another scroll. UI-P8 ours 38 px further left; UI-P9 ours 38 px
   less; UI-P2 18.4 px; UI-P4 colour row 10.1 px. Part of this follows the choice shown.
5. Sliders. Ours is a range input 44 px high; the approved draws a track 24 px high on the
   phone and 25.9 on the laptop, at the same x, width and middle (UI-N2, P3, P4, P6, P9,
   P10).
6. The ring round a selected ornament on the laptop: ours 36.2 px, approved 39.4. Equal on
   the phone (22.4).
7. The caption on a colour band: ours 1.2 to 2.1 px shorter (40 against 41.2; 43.2
   against 44.5; 83.4 against 85.5), and it starts as much lower.
8. UI-N1: ten colour swatches against eleven in the approved.
9. The stats pill on UI-N2 is 8.8 px wider (160.7 against 151.9): ours counts 48, the
   approved 0.

## Not differences of the interface

Words and widths that follow the choice shown (counts, the chosen name, the tag on another
ornament); the drawn tile pictures (`.art`, `.band`); the stand-in scene; ids that only
one page names (`#grab`, `#btn-photo`, `.corners`, `#frames`); one `.on` fewer on every
page (the mock's scene picture carries it).

## Where the pairs are not in the same state (my fault, not the interface)

Winter White was pressed for UI-P1 and stayed on for UI-P2 to UI-P11: a white tree, 350
lights, 52 on tree, Cool White chosen. On UI-N1 the selected ornament shows its own design
(Matte, Large, Satin), not Ribbed. On UI-P11 the name reads "Decorate Your Tree".
