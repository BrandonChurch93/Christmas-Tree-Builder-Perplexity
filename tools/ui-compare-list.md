# The interface beside the approved pictures: what differs

Written anew 8:41 PM MT, December 11, from `node tools/ui-compare.mjs` on the build of
agent/ui2 at 05c8ad4 (the interface's code is the same at 767ad06). Laptop and phone were
read at 8:29 and 8:32 PM MT, the desktop at 9:03 and 9:15 PM MT. The pairs are the pictures
of `out/work/ui/compare/` put side by side, approved on the left, ours on the right. The
lead's rulings of 9:10 PM MT are marked on the lines they close.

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

1. UI-P11, the look's name. Ruled: waits, the box comes with main's move. Ours 131.8 by 83.7 at 24, 89.1 (head left, on three lines);
   approved 326 by 49 at 32, 644.6 (foot left, one line). The page hands the interface no
   box of the tree, so the name goes by the interface's own estimate, which sends it to the
   head. With a box clear of the foot the name goes to the foot left (MEASURED by a
   stand-in, 250.8 px wide at 24, 670.9). Waits on the scene's box of the tree.
2. Where the tree stands beside the panel on the laptop (the scene's framing, not the
   interface's; ruled: the film builder's mend, nothing here). Ours: the green of the tree from x 668 to 1065 and y 165 to 773, middle at
   x 866. The free area right of the panel has its middle at x 966, and the approved tree
   stands near x 971 (read with a grid, give or take 15 px). So ours stands about 100 px
   left of the middle. On the phone both stand at x 195; ours fills y 64 to 361 of the 436
   px above the sheet (the green alone), the approved about y 20 to 415 with star and skirt.
3. UI-P9, the chosen room's tile. Ours rests at x 75.5, the approved at x 37.5, which is
   the middle of the window for a tile 314.5 wide. Ours is 38 px right of the middle. The
   cause: the compare's press scrolled the half-seen tile whole into sight before pressing
   it, and a row that is scrolled keeps its place when the step is drawn again, so the
   fitting's centring was undone. MENDED 9:25 PM MT in `src/ui/mount.ts`: on a sheet a row
   whose chosen tile changed with the drawing rests as the fitting leaves it, the new
   choice in the middle; a row moved by hand still keeps its place for any other press.
   `node tools/ui-check.mjs --rests` holds both: the pressed tile's middle at x 194.7 where
   the window's is 195. Read again 9:43 PM MT on the build with the mend: no tile differs,
   37 of 42 parts equal (the rest are names the approved page does not have). The approved
   picture also wears another look here (Scandinavian), which the compare now wears too.
4. CLOSED, ruled: the value rules, ours stands. The slider thumbs where the approved page
   sets them by hand. The track is the same in
   both: same start, same end, a line 3 px high, a thumb 16 px wide. Ours puts the thumb by
   the value; the mock by a fixed per cent. 5 rows of garland (UI-P6): ours at x 224, three
   steps of seven between 2 and 9; approved at x 249, 55 per cent: 25 px. 400 lights
   (UI-N2, UI-P3): ours at the middle stop, x 298 and 234; approved at 46 per cent, x 288.5
   and 226: 9.5 and 8 px. Equal within 1 px: 200 lights (UI-P4, 187 against 186) and the
   lamps (UI-P9 252 and 252, UI-P10 145 and 145).
5. CLOSED, stands as ruled in the ninth brief. The slider's box. Ours is a range input 44 px high, for touch; the approved draws a box
   24 px high on the phone and 25.9 on the laptop. What is drawn is equal; only the area
   that takes a press is taller.
6. The ring round the selected ornament on the laptop: ours 26.9 px, approved 39.4. Ours
   follows the size of the ornament on the screen, and another ornament is selected. Equal
   on the phone (22.4). Whether it is equal for the same ornament: UNKNOWN. Ruled: read
   again after main's move on a Ribbed ball, medium, near the approved one's place.
7. CLOSED, stands as ruled in the ninth brief. UI-P1, Themes on the phone. Ours has a "Start over" row the approved lacks, 390 by 60 at
   y 770.4, under the tiles and behind the row of steps: it comes into sight when the sheet
   is scrolled. Nothing of it shows in the picture, and the tiles are equal (114 by 130.7).

## The desktop, UI-D1 to UI-D12 at 1920 by 1080 (MEASURED)

Window, layout (wide), step and the panel's top read the same in all twelve pairs. Equal
parts: 54 of 61 (D1), 51 of 66 (D2), 59 of 75 (D3), 64 of 75 (D4), 68 of 83 (D5), 58 of 67
(D6), 60 of 67 (D7, D8), 53 of 67 (D9), 58 of 67 (D10, D11), 16 of 24 (D12). Largest first:

1. The hint at the foot. Ours stands in the middle of the part the panel leaves free (its
   box at x 1163.1 with the words "Drag to rotate"). The approved one stands under the
   trunk of the tree in its picture: 70 px right of ours on the nine pictures of the living
   room (at x 1233.1), 135 px in the Blue Hour Cabin (1298.1) and 126 px in the Dark Studio
   (1289.1). On the laptop the two rules give the same place. MENDED 9:25 PM MT in
   `src/ui/mount.ts` as far as the interface goes: the hint stands under the middle of the
   scene's box of the tree (`treeBox`, the trunk), kept whole inside the free part, and in
   the middle of the free part where the scene gives no box. The scene on main gives none
   yet, so the pairs keep their 70 px until the box comes with main's move. `--rests` holds
   the rule with a stand-in box from x 1188 to 1488: the hint's middle at 1338.0, which is
   the approved one's place.
2. UI-D12, photo mode in Wide. The look's name: ours 316.7 by 55.6 at 221.3, 876.4,
   approved the same size at 112, 880.4: ours 109 px right and 4 px up. Ours stands inside
   the guide of the frame's shape (16 to 9, 1525.3 by 858 at 197.3, 94); the approved
   stands by the window's edge. Not ruled yet.
3. The ring on UI-D5: ours 32.3 px, approved 47.3, with another ornament selected, as on
   the laptop. The tag is 8.4 px narrower for its other words.
4. CLOSED with the laptop's line 4: the thumbs set by hand. 400 lights 414 against 403,
   200 lights 347 against 344, 5 rows 398 against 433. Equal: the lamps on D9, D10 and D11
   (442, 290, 442), and the track's ends on all (548 and 548, 563 against 562).
5. The count pill: 27.8 px wider on D2 (ours counts 48 ornaments and 400 lights where the
   approved bare tree counts 0 and 0), 8.5 px on D3, 2.4 px narrower on D9.

Three desktop pairs were not read right the first time, the compare's faults and not the
page's, and were read again at 9:43 PM MT. UI-D9 was read with the Classic look on where
the approved shows the Scandinavian one; with Scandinavian on, the line under the title
reads "Noble Fir · 7.5 ft" against the approved "Noble Fir · 7 ft": the look's height in
`config/showcase.json` is 7.5 ft, which is the kit's to say. UI-D6: the compare did not
press the look in the 4 seconds it gave itself; with 15 seconds it does, and the reading
is the same, 58 of 67. UI-D2: the colours of the rail's buttons read the other way round
in the numbers while the picture taken straight after showed them right. The numbers were
read while the colour change of 0.18 s had not run out; the compare now waits for changes
to end, and the rail's colours read equal.

## The tablet on its side, UI-TL1 to UI-TL6 at 1194 by 834 (MEASURED 9:46 PM MT)

Read on the build with the mends of 9:25 PM MT. Window, layout (compact), step and the
panel's top read the same in all six pairs. Equal parts: 52 of 57 (TL1), 54 of 60 (TL2),
59 of 69 (TL3), 65 of 75 (TL4), 51 of 61 (TL5), 16 of 24 (TL6). Largest first:

1. UI-TL6, photo mode in Wide. The look's name: ours at 51.7, 645, approved at 84, 647.4:
   ours 32 px left and 2 px up, the same size. The same rule as on UI-D12 (ours inside the
   guide of the frame's shape, the approved by the window's edge), the other way round
   here. Not ruled yet.
2. The ring on UI-TL4: ours 25 px, approved 36.5, with another ornament selected (ours low
   on the tree, the approved one high). Waits on the same reading as the laptop's line 6.
3. CLOSED with the laptop's line 4: 400 lights, the thumb at 277 against 267 by hand.
   Equal: the lamps on UI-TL5 (300 and 300).
4. UI-TL1: the Start over row stands on ours only (328 by 60), as on UI-P1, which stands
   as ruled.
5. The count pill: 27 px wider on UI-TL2 (48 and 400 against the bare tree's 0 and 0),
   8.1 px on UI-TL3.
6. UI-TL5: the hint 1 px right of the approved one (730.4 against 729.4); the line under
   the title reads 7.5 ft against 7 ft, as on UI-D9.

## The upright tablet, UI-TP1 to UI-TP4 at 834 by 1194 (MEASURED 9:48 PM MT)

Window, layout (sheet), step and the sheet's top (702) read the same in the four pairs.
Equal parts: 25 of 40 (TP1), 41 of 44 (TP2), 42 of 49 (TP3), 47 of 56 (TP4). UI-TP5 to
UI-TP7 are named in the compare and not read yet. Largest first:

1. UI-TP1, Themes. Our tiles are 222.5 by 278.1, the approved 271.8 by 339.7: ours 49 px
   narrower and 62 px lower, and five stand in sight where the approved shows three. The
   row is 61.6 px lower because the Start over row (61.5 px high, ours only) stands under
   it inside the same sheet. The row also rests elsewhere: ours with the chosen look in the
   middle, the approved at its start. Open: the Start over row stands as ruled for the
   phone, and here it costs the previews a fifth of their size. Needs a ruling.
2. The ring on UI-TP4: ours 28.8 px, approved 33.6, with another ornament selected.
3. CLOSED with the laptop's line 4: 400 lights, the thumb at 459.5 against 435 by hand.

## The upright tablet, UI-TP5 to UI-TP7 at 834 by 1194 (MEASURED 9:51 PM MT)

Window, layout (sheet), step and the sheet's top (702; 0 in photo mode) read the same.
Equal parts: 41 of 44 (TP5), 37 of 42 (TP6), 16 of 24 (TP7).

1. UI-TP5, Base: nothing differs but the ids one page names (`#grab`, `#btn-photo`).
2. UI-TP6, Room: the same, and the slider's box 44 px high as ruled. The lamps slider
   draws equal: thumb middle 528.5, gold 142 to 520, grey to 765 on both.
3. UI-TP7, photo mode in Tall: the look's name stood at the head (201.8 by 119.3 at 149.9,
   90.4) against the approved foot (763.8 by 53.8 at 35.1, 975.2). Ruled 10:05 PM MT: the
   approved picture decides. See the next part.

## After main moved to 5365aca (MEASURED 9:56 PM to 10:17 PM MT, merged build)

1. UI-P11, the look's name by the scene's own box of the tree: 250.8 by 38.1 at 24, 672.9
   against the approved 326 by 49 at 32, 644.6. It stands at the foot now (before the
   merge at the head, 24, 89.1), 8 px left and 28 px lower, inside the guide.
2. UI-N2, the laptop tree's place: the hint stands 9.4 px right of the approved one (the
   trunk within about 10 px; before the merge about 100 px left). Line 2 of the laptop's
   list is CLOSED by the film builder's place.
3. UI-D5, the desktop: the hint 58.2 px left of the approved one (before, 70). Ruled: the
   first view's framing, the film builder's; a request passed on by the lead, the reading
   kept here.
4. The ring, read on a Ribbed ball, medium, the one in sight nearest the approved ring's
   middle (10:17 PM MT). Laptop UI-N1: ours 26.2 px at 915.1, 323.3, approved 39.4 at
   904.5, 320.3; the tag equal, 204.3 by 29.2. Desktop UI-D5: ours 32.8 at 1271.1, 356.7,
   approved 47.3 at 1263.7, 384.2; the tag equal, 189.6 by 27.2. Phone UI-P5: equal, 22.4.
   What the ring is sized by: on both pages its radius is the larger of 1.4 times the
   ornament's radius on the screen and 0.7 rem. Ours takes the radius from the scene, where
   a medium ball is 9.4 px on the laptop and 11.7 px on the desktop; the mock takes a number
   written in its script (`marker: r: 24` in the still's own pixels, 14.1 px on the laptop,
   16.9 px on the desktop). So ours is two thirds of the approved because the scene's medium
   ball is two thirds of the mock's written one, not because of the ring's rule. On the
   phone both are at the floor of 0.7 rem. A difference of the scene's, not the interface's.
   Ruled 10:46 PM MT: KNOWN DIFFERENCE, the ring's size on the laptop and the desktop. The
   scene's medium ball follows the kit's 67 mm and the mock's written ball is half as large
   again; it is settled against S1e when the glass ornaments are built.

## Ruled 10:05 PM MT

1. UI-TP1: the approved picture decides. The tiles stand at the approved size, three in
   sight, and no row stands under them. None of UI-TP1 to UI-TP7 shows Start over (the
   mock hides it on the sheet), so on the upright tablet it stands as the last item of the
   tile row, reached by scrolling the row. KNOWN DIFFERENCE, accepted 10:46 PM MT: Start
   over as the last item of the Themes row on the upright tablet. MENDED in 38cd5c2 and
   MEASURED by touch at 10:43 PM MT: a tile 271.8 by 339.7, three in sight, Start over in
   sight after 2 strokes of a finger along the row.
2. The look's name in photo mode: the approved picture decides at each size. In the frame
   the approved pictures show (Wide on a screen on its side, Tall on an upright one) the
   name stands at their place by the window's edge; in the other frames, which no approved
   picture shows, it stands inside the guide as before.
3. Known difference, by name: Scandinavian's height. The approved UI-D9, UI-P9 and UI-TL5
   read "Noble Fir · 7 ft"; ours reads "Noble Fir · 7.5 ft". The catalogue has two heights,
   6 ft and 7.5 ft, and stands.
4. UI-D5, the trunk 58 px left: the film builder's, see above.

## Since the rulings of 10:46 PM MT (MEASURED Dec 11, 11:01 PM to Dec 12, 12:30 AM MT)

1. REPLACED for the desktop and the laptop in Wide by the mend of 3:39 AM MT and the ruling
   of 3:50 AM MT (6b37f8f, see "The three largest left at the desktop", item 1): there the
   name stands inside the guide, 109.3 px right and 4 px up on the desktop. What follows is
   the reading of that night, kept as it was read.
   The look's name in photo mode, mended in 38cd5c2 and read on its build at 11:01 and
   11:07 PM MT: UI-D12 at 112, 880.4 and UI-TL6 at 84, 647.4, both 0, 0 px off the approved
   place; UI-TP7 at 35.1, 975.2, equal; UI-P11 326 by 49 at 32, 647.6 against 644.6, 3 px
   low (the half rem ruled to stand). The caption check reads 0, 0 px off at the desktop,
   the laptop and both tablets and 0, 2 to 3 px on the phone.
2. A fault behind the sheet's heading on the upright tablet, Themes. Hard-edged shapes show
   through the glass over the heading: on main's interface (aa2be12) a darker box from x 367
   to 734, a step of 13 of 255 at x 366, at rest and after a press; with the tiles at the
   approved size (38cd5c2, 88e9b4e) also a tile's tree, its garland and star, steps up to 49.
   No element lies there. It goes with the sheet's blur off and changes with the blur's
   radius, so it is the browser's own drawing of the blur. It was there before the tiles
   grew and grew plainer with them.
   Tried and not a cure: containment on the row, the tile, the content or the sheet; a clip
   on the picture; the content on a layer of its own (clean at times, 17 to 18 at others).
   MENDED: the glass and its blur are a layer of their own under the sheet's content
   (`#panel::before` on the sheet), so nothing the sheet holds is drawn into the blur. The
   check line (`node tools/ui-check.mjs --heading presses=N`) presses a look N times and
   reads the band after each press and as soon as the row is moved. The readings are in
   the report of 12:35 AM MT. UNKNOWN: whether a visitor's browser shows the fault at all;
   it is read only in the check's own browser, which draws without a graphics card.
3. The theme names (ordered 11:38 PM MT, agent/ui-label 134b62f): on one line on the card
   at the three panel sizes; on the phone the tree is drawn whole above a name of two
   lines. No other tile's name stands on two lines at the five sizes.

## The preloader, PL-A1 to PL-A5 and the laptop (MEASURED Dec 12, 2:10 AM to 2:14 AM MT, build ad93dc7)

Run with `node tools/ui-compare.mjs PL` (or the keys by name). Our page is held with
`&loader=<share>` and the mock with `?s=loading&p=<share>`; the line waits until our page
shows that number, so each pair is at the same percent. Only the preloader is measured: the
place, size, type and colour of each of its parts.

| Pair | Window | Percent on the built page | Words under it | Parts that differ, 2:10 AM | Parts that differ, read again 1:10 PM to 1:14 PM |
| --- | --- | --- | --- | --- | --- |
| PL-A1 | 1920 by 1080 | 78 | Stoking the fire | 1 of 22 | 0 of 22 |
| PL-A2 | 1920 by 1080 | 100 | Ready | 1 of 21 | 0 of 21 |
| PL-A3 | 1194 by 834 | 78 | Stoking the fire | 1 of 22 | 0 of 22 |
| PL-A4 | 834 by 1194 | 78 | Stoking the fire | 1 of 22 | 0 of 22 |
| PL-A5 | 390 by 844 | 78 | Stoking the fire | 1 of 22 | 0 of 22 |
| PL-laptop | 1440 by 900 | 78 | Stoking the fire | 1 of 22 | 0 of 22 |

The second reading (MEASURED Dec 12, 1:10 PM to 1:14 PM MT) is of the build of 008bf40's tree, where
the preloader stands in the page from the first paint. PL-A1 was read on the build of 9fa4250 as
well, at 1:12 PM MT: 0 of 22 there too. So the count is 0 on both builds today, and the standing
form did not move it. Why the tool counted 1 at 2:10 AM and counts 0 now is UNKNOWN here. The
tool's own line for the ground in the second reading, mean light of the whole picture, ours then
approved: A1 27.2 and 27.0, A2 27.4 and 27.2, A3 29.9 and 29.4, A4 31.0 and 29.5, A5 31.5 and 32.4,
the laptop 28.8 with no approved picture. Points 1 and 2 below are the reading of 2:10 AM and are
left as they were written.

A third reading (MEASURED Dec 12, 2:33 PM to 2:36 PM MT) is of the build of d895c82's tree, after
the faces are waited for before a word is shown and the count goes by the five marks: 0 of 22 on
PL-A1, A3, A4, A5 and the laptop, 0 of 21 on PL-A2. The held page shows the same number and the
same words under it as before (78 and Stoking the fire, 100 and Ready). The ground's mean light,
ours then approved, is as in the second reading: A1 27.2 and 27.0, A2 27.4 and 27.2, A3 29.9 and
29.4, A5 31.5 and 32.4.

The laptop has no approved picture: PL-laptop is our page beside the mock at that window.

1. The one part that differs, on all six: the ground behind the preloader (`.bg`). Ours is
   a drawn ground, rgb(18, 14, 10) with four soft lights; the approved picture is a blurred
   picture of a room. Mean light of the whole picture, 0 to 255: ours 14.0 to 18.3, approved
   27.0 to 32.5 (A1 14.0 and 27.0, A2 14.3 and 27.2, A3 15.0 and 29.4, A4 15.5 and 29.5,
   A5 18.3 and 32.5). The room is seen in the approved pictures and not in ours.
2. Everything else is equal (place and size under 1 px, type under 0.3 px, the same colour): the string and its
   bulbs, the star, the small heading, the title, the number, the words under it and the line
   at the foot. The box around all bright things (the lit bulbs and the words), ours against
   the approved file brought to the window's size: equal within 1 px on A1 to A4; on A5 the
   approved one is 2 px in at the left and 11 px wider at the right, where its room is bright.
3. The preloader in motion, read once under a slowed load (MEASURED Dec 12, 12:36 PM to
   12:40 PM MT, the build of 9fa4250). Slowed by the browser's own network switch: 200,000
   bytes a second down, 93,750 up, 150 ms of latency; software drawing, 2 CPUs. The page
   wrote down what each drawn frame held; a second run a size took a picture each second.
   Laptop, 1440 by 900: to 0.85 s the browser's empty window; 0.85 to 6.0 s the dark ground
   alone (10, 9, 7), no word and no mark; 6.03 s the preloader for the first time, already
   at 40 with 12 of 31 bulbs, the title in the browser's own serif, 491 px wide; 7.73 s 70,
   for one frame, the title in its own face, 454 px wide; 7.75 s 100 and the star, held
   1.0 s; 8.78 s the fade begins; 9.26 s gone. Phone, 390 by 844: 6.03 s at 40 with 11 of 27
   bulbs; 7.08 s 70; 7.39 s 100; 7.93 s the fade; 8.54 s gone. Why: the script is 1,038,402
   bytes and came from 0.19 to 5.81 s, and the preloader is made by it; the six faces were
   asked for only at 6.02 s; 40, 70 and 100 are the only shares ever set. So for 6.0 s of
   9.3 s there is no preloader, three numbers are ever drawn (0 never), three of the six
   lines under the number are never seen, and the title changes face. Short of the plan
   (kit/02-SUBJECT.md line 105). Ruled 12:47 PM MT: the standing form goes into index.html
   from the first paint, the faces of the first paint are asked for in the head and the
   title waits for its own, the marks are tied to real steps, and the reading becomes a
   check. UNKNOWN: the fade on a real machine (2 to 3 frames drawn in it here), whether
   the host packs the script (306,445 bytes with gzip), reduced motion, a real phone.

## The preloader's ground, built to the approved picture (MEASURED Dec 12, 2:50 AM to 3:02 AM MT, the tree of 082a7fe)

Ruled 2:28 AM MT. The ground is now a picture of our own room: the first view of the live
page at 1920 by 1080 with the real room and the real fir (`look=all`), lamps on, drawn at
480 by 270 with no interface and brought down to 48 by 27 px (1,308 bytes). It is carried
in the style sheet itself (`src/ui/loader-ground.css`), so no request goes out for it, and
scaled up soft by the mock's own rule but for one number (cover at 60% 50%, blur 2.4rem,
saturate 1.15, under the veil; the brightness is .64 since Dec 15, the mock's .78 before:
see under the table). `node tools/ui-ground.mjs` draws it anew.
It is a stand-in until the room stands on the first view of main: today the room is drawn
only with the switch in the address. Draw it again when the room is finished.

| Pair | Mean light, ours | Approved | Apart | Parts that differ |
| --- | --- | --- | --- | --- |
| PL-A1 | 26.0 | 27.0 | 1.0 under | 0 of 22 |
| PL-A2 | 26.2 | 27.2 | 1.0 under | 0 of 21 |
| PL-A3 | 28.4 | 29.4 | 1.0 under | 0 of 22 |
| PL-A4 | 29.5 | 29.5 | 0.0 | 0 of 22 |
| PL-A5 | 33.4 | 32.4 | 1.0 over | 0 of 22 |
| PL-laptop | 27.6 (28.8 on Dec 12) | no approved picture | | 0 of 22 |

All five within 3, the worst 1.0. The weight is no longer the mock's: brightness .64 for
the mock's .78, FITTED Dec 15, 11:29 to 11:33 PM MT, on a review build of main 1a165d27.
Why: the ground's picture was drawn anew on Dec 15 from the finished room (row 140: 1,367
bytes, mean light 71.3 against 62.4 for the picture of Dec 12, COMPUTED from the two
files). Under the mock's .78 the new picture read 30.3, 30.5, 32.9, 34.1 and 38.3 at the
five pairs, 3.3 to 5.9 over the approved: none within 3. How: the tool's own word
(`CTB_GROUND_TRY=0.62,0.64,0.66`) set the weight on the page and read the mean at each.
.62 gave 25.4, 25.6, 27.7, 28.8 and 32.7 (worst 1.7 under); .64 gave the table; .66 gave
26.6, 26.8, 29.0, 30.2 and 34.1 (worst 1.7 over). So the table's means were read with the
weight set on the page, before .64 was written in the style sheet; the parts that differ
were read in the same sitting with .78 on the page (the tool does not read the filter).
On Dec 12, with the picture of that day and .78, nothing fitted: 27.2, 27.4, 29.9, 31.0
and 31.5 at the five pairs (0.2, 0.2, 0.5, 1.5 over and 0.9 under), 28.8 on the laptop.
The laptop's row was read by itself on Dec 16, 12:47 AM MT, on a review build of b887e68e,
with .64 written in the style sheet: 27.6, 0 of 22 parts differ, least contrast of the
three faces of type 6.81 to 1 against the ground's brightest pixel.
What follows was read on Dec 12 and not since.
Mean colour of the left, middle and right third at A1, ours then approved: 28, 18, 11 and
28, 20, 12; 41, 30, 19 and 41, 30, 17; 34, 28, 24 and 30, 28, 26. The fire is at the left,
the tree in the middle and the window at the right.

1. Still different to the eye: the fire and the window are fainter in ours. In our first
   view the fire is small (about 25 px of 480 wide), so after the blur it is a dark red
   patch where the approved has an orange glow; the window is a darker blue. A stronger
   colour (saturate 1.7 for 1.15) brings both out and leaves the mean light where it is
   (worked out off the page: 26.0 to 26.2 at A1). Not done: it is another weight than the
   mock's.
   Ruled 3:07 AM MT: accepted as built, as a stand-in. The weights stay the mock's and
   saturate stays 1.15: the difference lies in the picture the ground is drawn from, not
   in the rule. The tool (`npm run ground`) runs again when the lead says so, after the
   room's next tuning (the Evening flame) has reached main, and once more at the freeze.
   (That was Dec 12. The weight is brightness .64 since Dec 15: told above, under this
   section's table.)
2. The type's contrast against the ground behind it, least of the six windows: the small
   heading (12 to 13.2 px, gold) 8.37 to 1 against the ground's mean and 7.89 to 1 against
   its brightest pixel; the words under the number (13 to 14.3 px) 7.94 and 7.79; the foot
   line (13 to 15.1 px) 7.64 and 6.77. All above 4.5 to 1.

## The desktop and the phone read again (MEASURED Dec 12, 3:17 AM to 3:39 AM MT, build ad93dc7)

`node tools/ui-compare.mjs` on UI-D1 to UI-D12 and UI-P1 to UI-P11, five lines, each exit 0.
Parts that differ: D1 7 of 61, D2 12 of 66, D3 16 of 75, D4 11 of 75, D5 15 of 83, D6 9 of
67, D7 7 of 67, D8 7 of 67, D9 11 of 67, D10 12 of 67, D11 9 of 67, D12 7 of 24; P1 6 of 41,
P2 3 of 43, P3 7 of 49, P4 7 of 49, P5 8 of 50, P6 5 of 44, P7 3 of 41, P8 3 of 44, P9 5 of
42, P10 5 of 42, P11 8 of 24. Most are the names only one page has (see the last section)
and the known differences by name: the hint 60.5 to 61.6 px left on the desktop (the trunk,
the film builder's), the ring 32.5 against 47.3 px on UI-D5, 7.5 ft on UI-D9, the thumbs.

The three largest left at the desktop, largest first:

1. UI-D12, photo mode in Wide: a corner mark of the guide ran through the line under the
   look's name. A fault of the interface, in since the name went to the approved place
   (38cd5c2). The guide has the frame's own shape, 16 to 9: 1525.3 by 858 at 197.3, 94. The
   approved marks stand by the window's edge whatever the frame: a box of 1744 by 868 at
   88, 88, about 2 to 1. So our foot left mark stood at x 197 to 198, y 924 to 952, and the
   name's line lay at x 112 to 429, y 920 to 936. The same on the laptop: the mark at x 110
   to 111, y 740 to 771, the words from x 91, y 697 to 751. Not on the tablets or the phone.
   MENDED 3:39 AM MT in `src/ui/mount.ts` and `src/ui/photo.ts`: where a mark's line would
   run through the words at the approved place, the name stands inside the guide, as in
   the frames the approved pictures do not show. The check line (`node tools/ui-check.mjs
   --caption`, "no line of the guide's corner marks runs through the look's name") was red
   on the build before the mend (3 of 4, exit 1, desktop and laptop named) and holds after
   it (4 of 4, exit 0, 15 states). After the mend the name stands 109.3 px right and 4 px
   up of the approved place on the desktop, 40.8 px right and 2.6 px up on the laptop; on
   both tablets 0, 0 px off, on the phone 0, 2 px.
   Ruled 3:50 AM MT: the mend stands. One rule for every window and every frame: the name
   and its line stand inside the guide, at the approved distances from the guide's foot
   left mark, and the guide is the shape of what Save image saves. The ruling of 10:05 PM
   MT is taken back for the desktop and the laptop in Wide, where the guide is narrower
   than the window. KNOWN DIFFERENCE, by name: the look's name in photo mode in Wide on the
   desktop and the laptop, 109.3 px right and 4 px up of the approved place on the desktop
   and 40.8 px right and 2.6 px up on the laptop, and with it the guide's size, its marks
   109 px further in at each side on the desktop than the approved ones.
2. The pictures on the tiles, on every step: ours are drawn signs in gold on a dark band,
   the approved are pictures of the things themselves (the six looks on UI-D1, the ball on
   each ornament tile and the eight finishes on UI-D5, the three rooms on UI-D9 to UI-D11).
   Boxes, names and places are equal; only what is drawn in them differs. Not measured in
   pixels. Pictures of the real things need the built looks, ornaments and rooms.
3. The guide's own size in photo mode (UI-D12): 1525.3 by 858 against the approved marks'
   1744 by 868, so our marks stand 109 px further in at each side. It follows from the
   guide being the frame's shape and stands with line 1, a known difference by name.

The three largest left at phone size, largest first:

1. The pictures on the tiles and the finishes, as line 2 above (UI-P1 to UI-P10).
2. The guide in photo mode (UI-P11, Tall): ours 366 by 650.7 at 12, 74.7, the frame's own
   shape 9 to 16; the approved marks 350 by 632 at 20, 76. Ours 8 px further out at each
   side and 17 px lower at the foot. No mark crosses the name there.
3. The look's name on UI-P11: 2 px lower than the approved (646.6 against 644.6), the step
   clear of the tree's box that was ruled to stand. Nothing else differs in a box on the
   phone but the selected ornament's place on UI-P5 (1.5 px right, 6 px up, another ball).

Two readings of the compare itself were wrong and are mended in `tools/ui-compare.mjs`:
UI-D10 read the rail's colours the other way round and UI-D12 read the Lights out switch
grey, while the pictures taken straight after show both as approved (the rail's brightest
pixel 183 for Themes and 255 for Room, approved 177 and 247). The colours were read while
a change of 0.18 s was still on its way; the changes are now ended for the reading.

## Three mended after the ruling of 3:50 AM MT (MEASURED Dec 12, 4:01 AM to 5:04 AM MT)

The tablets and the laptop were read again first (4:01 to 4:05 AM MT, build 6b37f8f), the
parts that differ of the parts read: TP1 3 of 38, TP2 3 of 44, TP3 7 of 49, TP4 10 of 56,
TP5 3 of 44, TP6 5 of 42, TP7 6 of 24, N1 14 of 75, N2 14 of 69. On N1 and N2 the hint
stands 6.7 px right; the ring is the known difference.

1. UI-TP7, photo mode in Tall on the upright tablet: the look's name stood outside the
   guide. Its words began at x 35.1, the guide (560.5 by 996.5) at x 136.7: 101.6 px
   outside what Save image saves. No mark crossed the words, so the check of 3:39 AM MT
   did not see it. MENDED in `src/ui/mount.ts` and `src/ui/photo.ts` (0dba22c): the name
   stands inside the guide wherever the approved place would put a word outside it. The
   check line (`node tools/ui-check.mjs --caption`, "lies over neither the tree nor its
   base, and inside the guide") now holds inside the guide for all 15 states, the shown
   frames too: 4 of 4, exit 0, 4:18 AM MT. KNOWN DIFFERENCE, by name, accepted 4:35 AM MT:
   the look's name in photo mode in Tall on the upright tablet, 114.8 px right and 26.4 px
   down of the approved place, at the guide's foot left.
2. The colour tiles of the Lights step (UI-D3, D4, N2, TL3, TP3, P3, P4): ours drew a haze
   of the set's colours, the approved show four lit bulbs on a wire. MENDED in
   `src/ui/art.ts` (cbf119d): a drawn sign of four bulbs on one wire, each bulb in the
   next colour of the set's own list. It is a sign, not a picture of the lights; that
   waits on the built lights. The first build was red in the browser (4:20 AM MT, 7 of 9,
   exit 1, "a bulb outside the tile" on all five tiles): the shapes were named `bulb`, and
   the preloader's rule `.bulb` in `ui.css` moved them. They carry names of their own now
   and a test holds that no rule of `ui.css` names them. The tile check's new line (four
   bulbs, one wire, inside the tile, above the wire, a quarter of the tile apart, no two
   tiles in the same four colours) holds at the laptop and the phone: 9 of 9, exit 0,
   4:39 AM MT.
3. The compare's own states, where the interface was equal and the page was not in the
   approved state. The count at the foot: the approved Tree pictures show a bare tree (0
   ornaments, 0 lights) and the Lights pictures lights alone (0 and 400), ours showed the
   look dressed (48 and 400), so the count's box was wider (UI-D2 27.8 px, UI-D3 8.5,
   UI-N2 8.8, UI-TL2 27, UI-TL3 8.1). And UI-TP4 showed Size Small, the selected ball's,
   where the approved shows Medium. MENDED in `tools/ui-compare.mjs` only, no change to the
   interface: our page is opened on the look's design with the approved counts, through
   the app's own writer of a saved design (`counts`, nine pairs), and UI-TP4 presses
   Medium as UI-N1 and UI-TL4 do. Start over does not clear the tree (it puts the first
   look back), so it is not used.
   Read after the mend (4:46 AM to 5:04 AM MT, the tree of cbf119d with the compare's mend): the
   count's box differs on none of UI-D2 (7 of 66 parts differ), UI-D3 (9 of 73), UI-TL2
   (6 of 60) and UI-TL3 (8 of 67); what is left there is the hint, 61.6 px left on the
   desktop and 6.1 px right on the tablet on its side (the trunk, the film builder's).
   UI-TL1 8 of 57: the hint 7 px right, and Start over's row, which only our page names.
   UI-N2 8 of 67 (14 of 69 before): the hint 6.7 px right. UI-TP4 9 of 56 (10 before): the
   size no longer differs; left are the ring (known), the bar over the selected ball 2.2 px
   right (another ball) and ten colour buttons against eleven (not a difference).
   A line of four pairs with three of them opened again did not end in 175 s at a load of
   4 to 6 (exit 124, 4:48 AM MT): such lines hold three pairs at the most.

## The known differences by name, as they stand (Dec 12, 5:25 AM MT, head f528795)

One line each: the name, the pairs it shows on, the latest reading, the cause, and when it
is settled. "This phase" means it waits on nothing and is settled or closed in the
interface's own building. "Finished interface" means it waits on a built unit or on the
scene's framing and is weighed when the interface is finished (Phase 4).

Waiting on something built (finished interface):

1. The hint's place. Pairs: UI-D1 to UI-D11, UI-N1, UI-N2, UI-TL1 to UI-TL5. Ours 60.5 to
   61.9 px left of the approved on the nine desktop pairs of the living room, 126.1 px
   left in the Blue Hour Cabin (UI-D9), 114.6 px left in the Dark Studio (UI-D10); 6.7 px
   right on the laptop; 6.1 to 7.5 px right on the tablet on its side. Equal on the phone and
   the upright tablet. The interface's rule is the approved one (under the trunk, by the
   scene's box of the tree); the trunk stands elsewhere in the scene's first view. The
   film builder's framing.
2. The ring round the selected ornament. Pairs: UI-N1 (26.2 px against 39.4), UI-D5 (32.5
   to 32.8 against 47.3), UI-TL4 (24.3 against 36.5), UI-TP4 (24.6 against 33.6). Equal on
   the phone (22.4). Ours follows the scene's medium ball, the kit's 67 mm; the mock's
   written ball is half as large again. Settled against S1e when the glass ornaments are
   built. With it the bar over the selected ball, 2.2 px on UI-TP4, since another ball is
   selected.
3. The colour tiles as drawn signs. Pairs: UI-D3, UI-D4, UI-N2, UI-TL3, UI-TP3, UI-P3,
   UI-P4. Ours four drawn bulbs on a wire in the set's colours (cbf119d), the approved a
   picture of lit bulbs. Boxes and names equal. The picture waits on the built lights.
4. The other tile pictures as drawn signs. Pairs: the looks (UI-D1, UI-P1, UI-TL1, UI-TP1),
   the bulbs (the Lights pairs), the ornaments and the eight finishes (UI-D5, UI-N1, UI-P5,
   UI-TL4, UI-TP4), garland, topper and base (UI-D6 to UI-D8, UI-P6 to UI-P8, UI-TP5), the
   rooms (UI-D9 to UI-D11, UI-P9, UI-P10, UI-TL5, UI-TP6). Boxes and names equal; only
   what is drawn in them differs. Not measured in pixels. They wait on the built looks,
   ornaments and rooms.
5. The preloader's ground. Pairs: PL-A1 to PL-A5 and PL-laptop. A stand-in drawn from our
   own room. The mean light is within 3 of the approved on every pair (PL-A1 27.2 against
   27, read 5:09 AM MT); the colour differs (a paler patch where the approved has an
   orange glow, a darker blue window). Drawn again on the lead's word when the room's
   tuning has reached main, and once more at the freeze.
   (That reading is Dec 12's. The weight is brightness .64 since Dec 15: told in the
   section "The preloader's ground, built to the approved picture", under its table.)
6. The tree, the room and the gifts behind the interface, on every pair: the stand-in
   scene's. Not the interface's.

Settled and closed by a ruling (this phase), nothing waits:

7. The look's name in photo mode, and the guide's size. Pairs: UI-D12 (109.3 px right and
   4 px up; the guide's marks 109 px further in at each side), the laptop in Wide (40.8
   px right and 2.6 px up; no approved picture), UI-TP7 (114.8 px right and 26.4 px down),
   UI-P11 (0, 2 px; the guide 366 by 650.7 against the approved marks' 350 by 632),
   UI-TL6 (0, 0). One rule, ruled 3:50 AM MT: the name stands inside the guide, and the
   guide is the shape of what Save image saves.
8. Start over. Pairs: UI-TP1 (the last item of the Themes row on the upright tablet),
   UI-P1 and UI-TL1 (a row of ours the approved lacks, 390 by 60 and 328 by 60).
9. Scandinavian's height. Pairs: UI-D9, UI-P9, UI-TL5, UI-TP6. Ours 7.5 ft, the approved
   7 ft. The catalogue has 6 ft and 7.5 ft and stands.
10. The slider thumbs. Pairs: UI-N2, UI-P3, UI-D3, UI-TL3 (400 lights: 8 to 11 px right),
    UI-D4 (200 lights: 3 px right), UI-P6 and UI-D6 (5 rows: 25 and 35 px left). Ours by
    the value, the mock by a per cent written by hand. Equal on the lamps (UI-D9 to
    UI-D11, UI-P9).
11. The slider's box. Every pair with a slider. Ours 44 px high for touch, the approved 24
    to 25.9; what is drawn is equal.
12. The names only one page has. Every pair. `.art` (the drawn tile pictures), `#grab`,
    `#btn-photo`, `.corners`, `#frames`, the range input against `.trk`, `.over-row` and
    `.quiet` (Start over), one `.on` fewer, one `.no-sheet` fewer on the Ornaments pairs,
    ten colour buttons against eleven. Both pages
    draw the same thing under another name. Not a difference of the interface; it stays
    in the compare's count of parts.

13. The small grey text (`--ink-3`). Every pair with a heading over a group, words beside
    a slider, or Start over in the rail. Ours 54 per cent of the ink, the approved 46.
    Ruled 5:58 AM MT, the lead's decision: the kit asks at least 4.5 to 1 for text on
    glass (kit/07-QUALITY-BAR.md, Interface) and 46 per cent reads 3.72 to 4.16 to 1; 54 is
    the least that meets it over a room of mid grey (4.54 on the panel's head, 5.06 on its
    foot). Held by `tests/ui-contrast.test.ts`, plain arithmetic, no browser. Known and
    kept in the same test: over the lightest spot of the approved living room (the fire,
    240, 211, 175 once blurred) the grey text reads 3.73 on the panel's head and 4.61 on
    its foot. Not yet read in the compare. What that number is, what the approved
    pictures themselves measure and what settles it: the Phase 4 list below, item 2.

Struck, agreeing with both:

14. Whether the saved photo carries the look's name. Ruled 5:58 AM MT: it stays as it is.
    On the screen the name stands inside the guide's corner marks, as the approved UI-D12,
    UI-TL6, UI-TP7 and UI-P11 show it (24, 20, 13.2 and 12 px in from the left marks). The
    saved file is the scene alone, as the film draft's print in S20 is
    (references/drafts/film-draft-02/src/ui.js, `drawPhoto`: no words on the picture or in
    its border). The mock saves nothing. No difference.

## UI-TL4 to UI-TL6 and UI-TP7 read on f528795 (MEASURED Dec 12, 5:23 AM to 5:29 AM MT)

Two lines of two pairs, both exit 0, on the build of f528795, one in the queue at a time.
Window, layout, step and the panel's top read the same in all four pairs. Every line is
one of the known differences by name; nothing new.

1. UI-TL4, Ornaments: 14 of 75 parts differ. The ring 24.3 px against 36.5, 9.8 px right
   and 2.5 px down (another ball selected); the tag 3.8 px right and 9.8 px up, equal in
   size (189.6 by 27.2); the bar over the ball 3.8 px right and 2.5 px down; the hint 6.1
   px right. The rest are names only one page has.
2. UI-TL5, Room: 10 of 61. The hint 7.5 px right; "Noble Fir · 7.5 ft · Blue Hour Cabin"
   against "7 ft". The lamps slider equal: the thumb's middle at 300 on both.
3. UI-TL6, photo mode in Wide: 6 of 24, all of them names only one page has. The look's
   name stands at 84, 647.4, the approved place: 0, 0 px off. The guide 1130.7 by 636 at
   31.7, 78.
4. UI-TP7, photo mode in Tall: 8 of 24. The look's name 114.8 px right and 26.4 px down,
   inside the guide (560.5 by 996.5 at 136.7, 74.6), as accepted 4:35 AM MT. The rest are
   names only one page has.

A fault of the builder's: the tablet touch walk's sheet half was cut at 178 s (exit 124, 6
of 7, the one red the cut's own) at 5:22 AM MT, a fourth hold of the lock for no whole
reading. Its tree half read 12 of 12, exit 0. The walk is read whole on the lead's copy.

## The four judged pictures read on the build of d895c82's tree (MEASURED Dec 12, 2:36 PM to 2:38 PM MT)

Two lines of two pairs, both exit 0, one in the queue at a time. Window, layout, step and the
panel's top read the same in all four pairs. Parts that differ: UI-D5 19 of 85, UI-N1 17 of
77, UI-TP3 9 of 49, UI-P4 9 of 49. Every line is the same, word for word and number for
number, as in the last reading of each before (UI-P4 7:16 AM MT, UI-TP3 7:21 AM, UI-D5 8:00 AM,
UI-N1 12:33 PM; the lists set side by side: 0 lines differ on each of the four). Nothing new since the faces, the count by
the five marks, the card's landing in the film and the notice's width.

1. UI-D5, desktop Ornaments: the hint 61.6 px left (the trunk, the film builder's); the ring
   32.5 px against 47.3 (the scene's, known); the tag and the bar over the ball 2.5 px left and
   44.7 and 30.1 px up (another ball selected); ten colour buttons against eleven; the grey
   words .54 against .46 (ruled, Way C); the rest are names only one page has.
2. UI-N1, laptop Ornaments: the hint 6.7 px right; the ring 26.2 px against 39.4; the tag equal
   in size, 204.3 by 29.2; the grey words; the names only one page has.
3. UI-TP3, upright tablet Lights: the thumb's middle at 459.5 against 435 (the thumbs, closed);
   the grey words; the names only one page has.
4. UI-P4, phone Lights: the thumb's middle at 187 against 186; the grey words; the names only
   one page has.

## Mended since the list of 5:50 PM MT

The states (Winter White no longer stays on; the selected ornament is Ribbed; UI-P11 names
the look); the tiles on Themes on the phone, 30 px short before; the rows of tiles that
rested at another scroll on UI-P2, UI-P4 and UI-P8; the caption on a colour band.

## Not differences of the interface

The drawn tile pictures (`.art`; `.band` until the colour tiles were drawn as bulbs on a
wire, cbf119d), which the mock's plain pictures do not have; ids
that only one page names for a thing both draw (`#grab`, `#btn-photo`, `.corners`,
`#frames`, the range input against `.trk`); one `.on` fewer on every page (the mock's scene
picture carries it); ten colour buttons against eleven on UI-N1, where the eleventh of ours
is a colour picker under a label and is drawn the same.


Three part names the logs print on every pair or on every desktop pair, which draw nothing
that differs (named here Dec 12, 8:36 AM MT, so the list holds every kind the logs print):
`#say` and `.vh` are one part of ours, the polite live region that says what the keys and a
loading card did; it is 1 by 1 px and not seen. `#zv` is the id ours gives the "1.0x" of
the zoom control at the desktop; the approved page draws the same words without that id.

## Not differences: what the interface still waits for (Dec 12, 7:25 AM MT)

Waits on the scene (kit/REQUESTS.md, rows 71 and 72, open):

1. The loading state of a card is drawn and said (`ui.loading`), and no loader calls it on
   this branch yet: the scene's call is row 71's one line of `src/main.ts`, which comes
   with the next checked copy. Until then it is seen only by the review address. A load
   with a share: `?busy=species:noble:40` (a gold line as wide as the share). A load the
   scene cannot measure, as a room's wait is (Dec 12, 12:14 PM MT):
   `?busy=room:cabin:unmeasured`. The card's picture dims as for any load, and a gold piece
   one third of the tile wide and 3 px high travels along its foot, left to right, again
   and again, one pass in 1.2 s at an even pace (`--load-pass` in `src/ui/ui.css`, one
   value, to be tuned beside the approved pictures). No per cent is drawn or said. With
   reduced motion and in the film the piece stands in the middle third (33.3 to 66.7 per
   cent of the tile), the card still marked as loading. Read by
   `node tools/ui-check.mjs --busy laptop unmeasured` (and `phone`): 1 of 6 on the page
   before at the laptop size, 6 of 6 after at both sizes.
   Until row 71's line hands in the word `unmeasured` in place of 0, a room's wait would
   be drawn at a true 0: a dimmed card with no line.
   The end of a load: the ready line is said only if the design still holds that value for
   that part, so a load the scene let go (another room pressed before this one came) ends
   in silence. NAMED LIMIT until row 76 lands: the scene ends a load that failed as it ends
   one that came, so a failed load of the room still chosen is said ready.
2. Hanging by keys steps among the hang points in sight, and at the edge the tree turns 30
   degrees. With each hang point's height and bearing (row 72) the marker goes round the
   tree itself.
3. The interface finds the hang points by trying numbers until 600 in a row are not placed
   (today's trees have 286 and 525). The count is the scene's to tell; on that day
   `seenPoints` in `src/ui/mount.ts` reads it.

For Phase 4, with the finished interface:

1. DONE in Phase 4 (b), Dec 12, 9:52 AM MT. The notice's 3.2 s (12 s with a link to copy
   by hand) count from the frame that drew it (`src/ui/notice.ts`), not from the press.
   Check line: `node tools/ui-check.mjs --notice`. On the build before the change, with
   the page's frames held back 4.5 s after the press, the notice was gone before a frame
   had drawn it (3 of 4, exit 1, 9:43 AM MT); with the change it is still there and stands
   its time once frames come again. On this machine at the laptop size, with other jobs
   running, that is 5.4 to 6.9 s after the press.
   The ten reads, Dec 12, 9:51 PM MT, CLOSED until the judged clip on the real units, no cure built (ruled 9:39 PM): ms from the ask until the notice is drawn whole, least, middle, most, on stand-ins: laptop not packed 2555, 3804.5, 8042, packed 2897, 3512, 5754; phone not packed 1742, 1941.5, 2989, packed 1723, 2500, 5208; with the fade it takes 5 to 7 presented frames; with no fade the laptop draws it on the first frame (20, 510, 1489 ms) and the phone still takes 5 frames (763, 1242, 2666 ms) while the page's own reading is 43, 92, 118 ms: that one cause is UNKNOWN.
2. The small grey text (`--ink-3`, 54 per cent). WAITS, ruled Dec 12, 12:29 PM MT: no
   change; `--ink-3` stays at .54 and `--glass-a` at .76. The 3.73 to 1 is worked out, not
   seen: the top of the panel's glass over the fire of the approved living room S1e (240,
   211, 175 once blurred), a place no approved picture has and not a place seen in ours.
   Down the panel the same sum gives 4.16 at the middle and 4.61 at the foot. Measured on
   the approved pictures themselves (the JPG: the cores of the strokes against the ground
   between the letters), their grey text at 46 per cent reads 4.34 to 4.56 to 1 (UI-D2
   HEIGHT 4.34; UI-N1 FINISH 4.47, COLOR 4.56, SIZE 4.54; UI-TL2 HEIGHT 4.42, SNOW 4.52;
   UI-TP2 HEIGHT 4.37, SNOW 4.45; UI-P2 HEIGHT 4.40, SNOW 4.40). The lightest glass behind
   grey text in them is 39, 24, 12 (UI-TP2) and 38, 26, 17 (UI-TL2); on those ours at 54
   per cent reads 5.09 to 5.11. The mark is kit/07-QUALITY-BAR.md line 43, "contrast of
   text on glass at least 4.5 to 1"; it names no ground behind the glass. The test on a
   room of mid grey stays as it is (`tests/ui-contrast.test.ts`).
   What settles it: a browser reading where the grey text really stands, over each real
   room at the five sizes, in that room's brightest state; the living room first, once its
   look is at the bar. A change only if a reading falls under 4.5, and then for that
   place: the text to .64 reads 4.55 over the fire at the top of the glass, or the glass's
   top to .87 reads 4.56.
3. DONE in Phase 4 (c), Dec 12, 10:25 AM MT. A seen hint for the tree's keys. While the
   picture has the keyboard's focus and a key was the last thing done on it (or the focus
   came to it by Tab), the hint at the foot of the picture reads "Arrow keys choose,
   Enter hangs", "Arrow keys choose, Enter selects" or "Arrow keys carry it, Enter drops
   it", with a sign of four arrow heads. A press of the mouse or a finger
   on the picture, or the focus leaving it, gives the hint back to the pointer's words. The
   long description is still said once at the focus and is still not drawn. Check line:
   `node tools/ui-check.mjs --keys`, 21 readings where there were 17; on the build before
   the change the four new ones fail (17 of 21, exit 1, 10:24 AM MT), with it 21 of 21.
   MENDED Dec 12, 11:31 AM MT, ruled way 1 at every size. The first words were longer
   ("Arrow keys choose a branch, Enter hangs" and "... Enter selects") and at the wide
   tablet's size, 1194 by 834, stood 8 px and 14 px over the pill of the counts; the
   pointer's four lines and the carry line were clear. Check line:
   `node tools/ui-check.mjs --hint [size]`, which reads all seven lines of the hint and
   asks 16 px or more to the counts, the panel and every pill in the hint's band, and no
   line over the counts at their widest (160 ornaments and 800 lights at most, from
   `config/showcase.json`). Before the mend at 1194 by 834: 7 of 10, exit 1. With it:
   "Arrow keys choose, Enter hangs" stands 656 to 1006, 35 px clear of the counts (28 px
   at their widest); "Arrow keys choose, Enter selects" 650 to 1012, 29 px (22 px); the
   carry line 644 to 1018, 23 px (16 px), the tightest of the seven. The hint's place is
   not moved: its middle is 831 in every line. At 1440 by 900 the tightest line is 102 px
   clear of the counts and at 1920 by 1080 it is 116 px clear (10 of 10 at each).
   NAMED LIMIT, not cured in this pass: the sheet layout does not draw the hint at all, so
   there the keys are said and not shown. The sheet layout holds in every window less than
   1.2 times as wide as it is high: of the five sizes the upright tablet (834 by 1194) and
   the phone (390 by 844). The hint is drawn at the desktop (1920 by 1080), the laptop
   (1440 by 900) and the wide tablet (1194 by 834); the check reads it at each of the three
   (`node tools/ui-check.mjs --hint [size]`).
4. DONE in Phase 4 (d), Dec 12, 10:22 AM MT. The eleven hover rules the approved page wrote
   bare (the rail, a tile, a chip, a segment, the two foot buttons, the icon buttons, the
   menu, the Start over row and tile) each stand where they stood in `src/ui/ui.css`, inside
   `@media (hover:hover)`. Check line: `node tools/ui-check.mjs --hover touch` and
   `--hover mouse`. On the build before the change, by touch at the wide tablet's size
   (1194 by 834, where the browser says no pointer can hover), the undo button stayed filled
   rgba(244, 236, 221, 0.1) after a tap and the browser still held the pointer over it
   (1 of 2, exit 1, 10:19 AM MT). With the change the browser still holds the pointer over
   it and it is drawn as at rest; by the mouse at the laptop size the three controls read
   are lighter under the pointer as before. The two foot buttons were drawn as at rest
   after a tap on both builds: the panel's content is drawn anew at a press, so this
   browser holds no pointer over the new button and a tap alone has no teeth for them.
   Teeth since Dec 12, 12:20 PM MT: the touch half also holds each of the three as under
   the pointer by the browser's own switch (CSS.forcePseudoState, no press, nothing drawn
   again) and reads it drawn as at rest. On the build before the change the quiet foot
   button held was filled rgba(244, 236, 221, 0.06) with its line at full strength, the
   gold one rgb(240, 206, 147) and undo rgba(244, 236, 221, 0.1) (1 of 3, exit 1, 12:18 PM
   MT); on a build after it each is as at rest (3 of 3, exit 0, 12:20 PM MT). A phone and
   an upright tablet do not draw the two foot buttons at all. Not read on a real phone.
5. DONE in Phase 4 (a), Dec 12, 9:35 AM MT. Move and Duplicate stop waiting at any change
   of the design (a colour for the selected ornament, a look, a slider, undo, redo) and at
   a change of the step or into photo mode; the page says "Move is off." or "Duplicate is
   off." Turn, zoom, the lights switch, a chip that only pages the panel and the sheet's
   handle leave it waiting, as do a branch, Escape and Move again as before. Check line:
   `node tools/ui-check.mjs --carry pointer` and `--carry touch`, readings 4 and 5.
