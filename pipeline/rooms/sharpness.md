# The living room's sharpness, in numbers

Asked in Decision (350) 5(b), after Brandon's word of Dec 14, 11:13 AM MT that our scenes read soft where his
picture is sharp. Nothing is built for it. The numbers are the tool's own print:

    npm run room:sharpness -- --size 1440x900 --ratio 2 --feet 7.5

It reads the files' sizes, the plan and the app's own camera (viewCamera in src/scenes/blockout.ts) and lays a grid of
40 by 40 places on each surface. Only places in the frame and before the lens count. What the tree or a piece of
furniture hides is not taken out. One check against a picture: the firebox mouth's corners worked out this way land
on the mouth's corners in the first view's 1440 by 900 picture within about 3 pixels, by eye.

A surface under 1 texel a real pixel is drawn larger than its file holds.

## What draws each surface

- Stone (the breast): two files, 1024 a side over 1.5 m (683 texels a metre) for High, 512 (341) for Medium and Low.
- Boards: two files, 1024 a side over 1.7 m (602 a metre), 512 (301); a grain by rule stands in where the file is
  drawn larger than it holds (2.5 mm streaks down to 0.6 mm).
- Baked light: four sheets of 512 a side over a sheet 12.985 m a side, 39.4 texels a metre, one texel 25.4 mm. It
  lies under every surface. The plaster and the ceiling have no drawing of their own beside it.
- Brick, drapes, rug, book spines, hearth slab: by rule in the room's text, no texels. Mantel greens: geometry.

## The print of Dec 14 (ratio 2 at 1440 by 900, the 7.5 ft tree)

```
room:sharpness: window 1440 by 900, pixel ratio 2 (2880 by 1800 real pixels), a 7.5 ft tree
baked light: 512 texels over a sheet 12.985 m a side: 39.4 texels a metre (a texel is 25.4 mm)
stone: 1024 over 1.5 m: 683 a metre; 512: 341. boards: 1024 over 1.7 m: 602 a metre; 512: 301

first view: camera -0.89, 1.03, 5.26 looks at -0.89, 1.03, 0.00, lens 34.5 degrees
  surface | share of it in the frame | real pixels a metre, least, middle, most | a pixel covers mm, middle | texels a pixel at the middle and where nearest: 1024 file; 512 file | baked light, middle and where nearest
  stone, the breast front | 99% | 509, 556, 617 | 1.80 | 1.23, 1.11; 0.61, 0.55 | 0.071, 0.064
  brick, the firebox back | 100% | 519, 533, 547 | 1.88 | by rule | 0.074, 0.072
  boards, the whole floor | 41% | 347, 541, 891 | 1.85 | 1.11, 0.68; 0.56, 0.34 | 0.073, 0.044
  plaster, the right wall | 65% | 410, 476, 606 | 2.10 | by rule | 0.083, 0.065
  plaster, the left wall | none of it
  ceiling | 15% | 325, 414, 593 | 2.41 | by rule | 0.095, 0.066
  drapes, both | 63% | 501, 535, 621 | 1.87 | by rule | 0.074, 0.064
  rug | 21% | 636, 754, 916 | 1.33 | by rule | 0.052, 0.043
  book spines, the right case | 100% | 423, 456, 493 | 2.19 | by rule | 0.086, 0.080
  book spines, the left case | 36% | 602, 649, 743 | 1.54 | by rule | 0.061, 0.053
  mantel greens | 100% | 509, 568, 639 | 1.76 | by rule | 0.069, 0.062
  hearth slab, the top | 100% | 365, 433, 542 | 2.31 | by rule | 0.091, 0.073

closest, level: camera -0.15, 1.03, 0.90 looks at -0.15, 1.03, 0.00, lens 34.5 degrees
  surface | share of it in the frame | real pixels a metre, least, middle, most | a pixel covers mm, middle | texels a pixel at the middle and where nearest: 1024 file; 512 file | baked light, middle and where nearest
  stone, the breast front | none of it
  brick, the firebox back | none of it
  boards, the whole floor | none of it
  plaster, the right wall | 19% | 1068, 1283, 1917 | 0.78 | by rule | 0.031, 0.021
  plaster, the left wall | none of it
  ceiling | none of it
  drapes, both | none of it
  rug | none of it
  book spines, the right case | 40% | 1159, 1334, 1699 | 0.75 | by rule | 0.030, 0.023
  book spines, the left case | none of it
  mantel greens | none of it
  hearth slab, the top | none of it

closest, looking down: camera -0.23, 0.35, 1.30 looks at -0.23, 0.00, 0.00, lens 34.5 degrees
  surface | share of it in the frame | real pixels a metre, least, middle, most | a pixel covers mm, middle | texels a pixel at the middle and where nearest: 1024 file; 512 file | baked light, middle and where nearest
  stone, the breast front | none of it
  brick, the firebox back | none of it
  boards, the whole floor | 9% | 762, 1360, 2445 | 0.74 | 0.44, 0.25; 0.22, 0.12 | 0.029, 0.016
  plaster, the right wall | 17% | 929, 1120, 1601 | 0.89 | by rule | 0.035, 0.025
  plaster, the left wall | none of it
  ceiling | none of it
  drapes, both | none of it
  rug | none of it
  book spines, the right case | 40% | 998, 1171, 1535 | 0.85 | by rule | 0.034, 0.026
  book spines, the left case | none of it
  mantel greens | none of it
  hearth slab, the top | 10% | 1634, 1794, 2113 | 0.56 | by rule | 0.022, 0.019

closest, looking up: camera -0.15, 2.30, 0.89 looks at -0.15, 2.46, 0.00, lens 34.5 degrees
  surface | share of it in the frame | real pixels a metre, least, middle, most | a pixel covers mm, middle | texels a pixel at the middle and where nearest: 1024 file; 512 file | baked light, middle and where nearest
  stone, the breast front | none of it
  brick, the firebox back | none of it
  boards, the whole floor | none of it
  plaster, the right wall | 14% | 1073, 1291, 1773 | 0.77 | by rule | 0.031, 0.022
  plaster, the left wall | none of it
  ceiling | 7% | 866, 1396, 2307 | 0.72 | by rule | 0.028, 0.017
  drapes, both | none of it
  rug | none of it
  book spines, the right case | 25% | 1166, 1343, 1710 | 0.74 | by rule | 0.029, 0.023
  book spines, the left case | none of it
  mantel greens | none of it
  hearth slab, the top | none of it
```

## Read

- Under 1 at every view: the plaster and the ceiling (0.02 to 0.1), whose only drawing is the baked light. No
  shade's edge in the room is sharper than 25 mm.
- Under 1 on High: the boards near the lens at the first view (0.68) and looking down at the closest view (0.25 to
  0.44).
- Under 1 on Medium and Low: the stone (0.55 to 0.61) and all the boards.
- The hearth slab at the closest view looking down: a pixel is 0.56 mm and the rule's finest grain is 4 mm, 7 pixels.
- The ceiling at the closest view looking up: one texel of the baked light lies over 35 to 59 pixels.

Not read: which level a dense screen is given, the page's own smoothing of edges and its finish, closeness between
0 and 1, upright windows.

## What larger files would cost (Decision (362) 4, no work done, Dec 14)

The boards at 2048 for High alone. On the card two files of 2048 with their smaller levels are about 44.7 MB
against 11.2 MB (4 bytes a pixel and a third more for the levels; no file compressed for the card is made), so
about 33.5 MB more. Download: the 1024 pair is 269 KB; a 2048 pair is about 1.0 MB. It gives 1205 texels a metre:
1.35 nearest at the first view, 0.89 at the middle and 0.49 nearest looking down at the closest view, still under 1
there. The grain by rule (boardsMap.fine) already stands in where the file is spread, for no megabytes.

The baked light at 1024. On the card four sheets are about 16.8 MB against 4.2 MB. Download: 236 KB now, about
0.9 MB. The bake is made at 1024 and the pack halves it; the masters kept on the build machine are not the whole
set, so it needs bakes again. One texel would still lie over 17 to 30 pixels at the closest view looking up, and
the unhalved master carries more grain. Two smoother readings of the 512 sheets were named in its place: a smooth
curve between texels on the ceiling, or a harder smoothing of the ceiling's own piece in the pack. Neither is built.

## The ceiling's cloud, read on Dec 14 (Decisions (364) point 4 and (370))

The closest view looking up at 1440 by 900, ratio 1. The ceiling's part of the picture was laid back into the
light sheet's own texels by the app's camera, four samples a texel, and one block of bare ceiling read (32 by 48
texels; a texel lies over 9 to 25 pixels there, 14 in the middle). The picture's unevenness by width, as a share of
the block's mean light, and the width of its blotches at half height. All MEASURED; the block was not opened drawn.

| band | unevenness | blotch width |
|---|---|---|
| under a quarter texel | 1.10% | 0.2 texels (the picture's own grain) |
| a quarter to a half | 0.25% | 0.6 |
| a half to 1 | 0.18% | 1.7 |
| 1 to 2 texels | 0.31% | 4.6 to 4.8 |
| 2 to 4 texels | 0.58% | 7.2 to 7.4 |
| 4 to 8 texels | 0.72% | 8.6 to 11.9 |

At 1 to 2 texels there is next to nothing; what is there at the bake's scale is 5 to 12 texels wide. A smooth
curve between texels would not cure it. The widest bands also hold the light's true fall across the block.

The four sheets themselves, in the ceiling's piece (173 by 212 texels): off a 2 texel smooth the piece stands 0.4
to 0.6 of one step of the file's 255, and 55 to 80% of neighbouring texels hold the same level. The mean level is
37 to 86 of 255, so one step of the stored root is 1.2 to 2.7% of it. The light is the root's square, so one step
is twice that of a layer's light, 2.3 to 5.4% (at the piece's mean, green: lamps 4.9%, tree 2.6%, fire 5.8%,
window 5.9%). An earlier state of this note gave the root's share as the light's; that was wrong by two.

It also said here: the cloud is the files' own steps, REASONED from these numbers. THAT WAS WRONG FOR THE
PICTURE, and is struck. What was measured after it follows.

### The cloud's cause, measured (Dec 14, evening, head f5eecbc; Decisions (370) point 3, (421), (423))

The float masters the shipped sheets were packed from stand on the bake's machine (bake b20; a pack of them equals
the shipped files in 1.0000 of the ceiling's piece, all four). On them, ceiling's piece, green, as a share of the
piece's mean light:

| layer | the 8 bit steps (file against the pack's float) | the bake's grain left after the pack's 2 texel smooth (reasoned from the masters' grain a texel) | steps left by a mean of four reads 1.5 texels out |
| --- | --- | --- | --- |
| lamps | 1.01% | about 0.46% | 0.26% |
| tree | 0.63% | about 0.65% | 0.16% |
| fire | 1.41% | about 1.75% | 0.38% |
| window | 1.35% | about 0.78% | 0.39% |

Four reads at the corners where four texels meet are, by the sheet's own soft read, the level mean of 4 by 4 texels;
sixteen single reads 2 texels apart leave the same (0.26, 0.15, 0.33, 0.37). The mean bends the true fall by 0.5 to
1.1% of the light at the worst place, the bright pool over a lamp (read on a 10 texel smooth, which holds no hard
edge). A guard that lets a read join only within about two steps of the middle read keeps the steepest places
(the mean parts from the one read by 0.6 steps at most, where the plain mean parts by 1.4 to 9.1) and leaves more
of the steps (against the float: lamps 1.13%, tree 0.80%, fire 1.10%, window 1.38%).

The mean of four reads was then built in private (the ceiling's piece alone, a constant of the text, no uniform)
and drawn at the view and block of the table above, with the ceiling's plaster as it is and with its mottle taken
off. Unevenness as a share of the block's mean light:

| | 1 to 2 texels | 2 to 4 texels | 4 to 8 texels |
| --- | --- | --- | --- |
| as it stands: mottle on, one read | 0.328% | 0.621% | 0.845% |
| mottle on, the mean of four reads | 0.327% | 0.619% | 0.850% |
| the ceiling's mottle off, one read | 0.088% | 0.142% | 0.416% |
| the ceiling's mottle off, the mean of four reads | 0.071% | 0.119% | 0.415% |

- The mean of four reads draws (204,519 pixels of the up view moved, each by 1 level of 255; 8,469 in the first
  view at High, 39 of them by 2), and changes a band by 0.04 to 0.07% of the light. It does not cure the cloud.
- The cloud is the plaster's own mottle, drawn by rule: `albedo *= 0.92 + 0.16 * fbm(uv * 6.0)` in living.ts, one
  line for the walls' plaster and the ceiling alike. Its largest blotch is 17 cm (6.6 texels), its finer ones 8 and
  4 cm. Taking it off the ceiling takes the unevenness from 0.33 to 0.09% and from 0.62 to 0.14%; what that
  changed is alike to what stood before at -0.96 and -0.97 (at -1 it would be the cloud itself).
- What is left with the mottle off, 0.09 and 0.14%, is the files' steps with the bake's grain; the widest band's
  0.42% is the light's true fall across the block (reasoned, as above).
- In the lit room the stepped layers are thinned on the ceiling: the lamps' fill by rule lies over them and the
  tree's layer is spread by a power of a quarter. So the files' steps, large against a layer's own light, are small
  in the picture.
- The mean of four reads is not committed (twelve reads more a ceiling's pixel for 0.02% of the light in a band).
  Whether the ceiling should carry less of the plaster's mottle than the walls is the lead's to rule. The cure at
  the next bake (README.md) stays right for the files.
- Not read: the time of the four reads, Low and Medium with them, any other view. No picture of these trials was
  opened; they are numbers only.

### The approved room's ceiling beside ours, by the first view's lens (Decision (424) point 2)

One box of bare ceiling laid by hand on each picture at 1600 by 893 (S1e: columns 720 to 1050, rows 3 to 30,
the JPEG drawn down from 2752 wide; ours on f5eecbc, High, look=all, lamps 62: columns 800 to 1100, rows 2 to
30). A curved plane is taken off each box first, so the light's broad fall is not counted. Unevenness as a share
of the box's mean light, by band, in pixels of the 1600 frame:

| | 1 to 2 px | 2 to 4 px | 4 to 8 px | over 8 px |
| --- | --- | --- | --- | --- |
| S1e | 0.71% | 1.06% | 1.35% | 2.91% |
| ours | 0.44% | 0.43% | 0.49% | 0.99% |

A second, smaller pair of boxes read the same (S1e 0.71, 1.07, 1.36, 2.51; ours 0.41, 0.38, 0.46, 0.67). Read at
its own 2752 with the bands scaled alike, S1e gives the same numbers (0.70, 1.07, 1.38, 2.95), so the drawing
down does not make them.

- S1e's ceiling is not calmer than ours: it is 1.6 to 2.9 times as uneven in every band. A sheet of the two
  strips, opened, shows it too: soft clouds on the approved ceiling, ours nearly even.
- What of S1e's number is the file's: it is a JPEG with blocks of 8 px at its own size, 4.65 px at 1600. In the
  box the mean step across a block's line is 2.09 levels of 255 where it is 1.30 inside a block, so the file's
  blocks are in the bands of 2 to 8 px, and how much of them is not told apart. The band over 8 px lies past a
  block's size, and there S1e stands at 2.9 times ours: that is the made picture's own cloud.
- So by the lead's rule the ceiling's mottle is not lowered and nothing is built: the ceiling ships as it stands.

## The flags' finer grain, read on Dec 14 (Decisions (369) point 5 and (374) point 5)

One step of grain at 800 cells a metre was built on the flags behind its own word, fading by the flags' own rule
(whole where a pixel covers a quarter of a grain by its longer way on the stone, gone at half). MEASURED: at the
closest view looking down at 3200 by 1800, 21 pixels of 5,760,000 moved; the first view was the same picture to
the byte at 1600 by 900 and at 3200 by 1800. It was drawn nowhere a visitor can stand and was not committed.

Why: the slab lies at the far left of that view and is seen low. Three reads with the fade's two shares set as a
step (no picture opened): with the grain gone past 1.25 mm a pixel, 7,124 pixels of the slab's corner moved; past
2.5 mm, 7,374; so nearly all of the slab there has a pixel's longer way under 1.25 mm, and by the first run over
about 0.6 mm. An earlier 0.56 mm was the pixel's short way and did not count the slant.

By the rule a step can be whole there only at about 200 to 400 cells a metre. The flags' grain as it stands ends
at 193 cells a metre.

## The crawl measure and a mirror, read on Dec 14 (Decisions (374) point 3 and (377))

The crawl measure sets a picture at 1600 against the same at 3200 brought down two by two in linear light, and
tells the mean difference as a share of the mean light. Taken through the app's window (`--size 1600x900 --frame
window` and `--size 3200x1800 --frame window`) the two are not one view: the app frames the scene for the window,
and the larger picture fits the smaller only when shifted. Boards, stone and plaster fit at one shift (70 pixels
of the larger before the gifts). A mirror's light does not: it lies where the eye sees it, and the eye is not the
same in the two. MEASURED on the boards' mirror: the boards fit best at 70, the mirror's own light at 68, and at
70 it differs from itself by 14 parts in 100.

So through the window the measure reads a mirror as crawl that is none: 3.89 in 100 as the boards stood, 5.76
with the third drawing of the mirror, 5.55 to 5.71 with three mends of its edges that could not move it.

With one lens for both sizes (`--only hero --scale 1` and `--scale 2`, no `--size`), box 600,826 to 1000,890 on
the boards before the gifts (opened drawn): 2.91 in 100 as the boards stood, 2.93 with the mirror's fourth
drawing, 1.005 times. For anything that gives light back by the line of sight, measure with one lens.

## The flags' finer grain at 300 cells, and the boards' hatch at the closest view, read on Dec 14 (Decisions (377) point 4, (374) point 8 and (387))

The flags' one more step, drawn once at 300 cells a metre (a grain 3.3 mm, strength 0.12), closest view looking
down at 3200 by 1800 (stance 0,15,1): 8,281 of 5,760,000 pixels move over 0.0005, all on the slab's sliver at the
far left, mean change 5 in 100 of the light there, fine contrast 0.1335 to 0.1362. Hearth view: no pixel moves.
First view: byte for byte the same. By eye at its own pixels the two cannot be told apart. It stays out and the
slab is closed for release A.

The fine hatch on the boards at the lower left of that view is not the rule's fine streaks (`boardsMap.fine`):
with their strength at 0 it stands unchanged (fine contrast in box 0,1500 to 300,1800: 0.0594 with, 0.0592
without). It is the material's own grain enlarged. The file is 1024 pixels over 1.7 m, 1.66 mm a pixel along and
across; its grain lines are one to two of its pixels wide; in that corner one of its pixels covers nine to ten of
the picture's (stripes of 18 to 20 picture pixels a period). Where a grain line runs aslant the file's grid (the
arcs of a board's figure) the plain smoothing between two file pixels draws it as steps: the cross pattern.

The rule's streaks at 400 a metre (2.5 mm) are coarser than the file's own pixel, so they add nothing there.
Finer streaks alone (1,600 and 800 a metre, each drawn only where it is over two picture pixels wide) give grain
on the plain boards but leave the stepped bars standing under them.

## One lens for a stance, and a detail only a dense screen draws, read on Dec 14 (Decisions (380) point 1 and (387) point 3)

`npm run room:views -- --size 1600x900 --frame window --ratio 2 --stance 0,15,1` draws twice the pixels each way
while the app frames the view for the window named: one lens at both sizes for a view the visitor stands in, as
`--scale` gives for a view at its own size.

A detail drawn by its own width on the screen (none at two picture pixels or less) is drawn at ratio 2 where
ratio 1 is given none. The crawl measure between the two ratios then reads the detail itself as crawl. MEASURED
on the boards' finer streaks at strength 0.3, corner box 4,680 to 220,894 of the 1600 by 900 window at the closest
view looking down: 6.71 in 100 with them for 2.54 as the boards stood, while at ratio 1 they move 1,055 pixels of
the frame and at ratio 2 177,737. Fine contrast in that box: ratio 1 0.1306 for 0.1304; ratio 2 0.0741 for 0.0668.

## The boards' finer streaks stand at 0.3, and the corner's rows stand under them (Decisions (387), (392) point 3 and (394))

`surfaces.boardsMap.finer`: streaks at 1,600 and 800 a metre across a board, 30 a metre along, strength 0.3, a
constant of the text and no uniform. No streak is drawn narrower than two of the screen's own pixels and each is
whole at four (`tests/room-boards-finer.test.ts` holds both numbers). Low draws none.

MEASURED. The first view at 1600 by 900 and at 3200 by 1800 is byte for byte the fourth's (no streak there is over
two pixels wide). Low's first view is byte for byte Low of 5a64a64. Off by its word, the closest view looking down
is byte for byte as the boards stood.

THE CORNER'S ROWS STAND. In the lower left of the closest view looking down at 3200 by 1800 the stepped bars are
still read under the streaks. They are in the file's own pixels (1024 over 1.7 m; one of its pixels covers nine
to ten of the picture's there) and in its colour, not its form, so a rule laid over them covers and does not
remove them. Fine contrast in box 0,1500 to 300,1800: 0.0594 as the boards stood, 0.0655 with the streaks, 0.0506
with the streaks and the rounder read of the file. The rounder read is out for release A: it made the upper board
softer than it stood and cost 1.2 times in the tool's run. What would cure the rows is a larger file.

Told beside it and on no list (Decision (394)): the two numbers of the section above (crawl between ratio 2
brought down and ratio 1, 6.71 in 100 for 2.54; fine contrast at ratio 2, 0.0741 for 0.0668, 1.111 times) count
the grain a dense screen is given and a plain one is not. That nothing shimmers at one ratio as the lens moves is
REASONED from the rule (a streak fades out by its own width on the screen), not measured: no frames of a slow
drag were taken.

## The boards' colour at 2048 for High, one trial, read on Dec 14 (Decision (392) point 4)

The recipe's own command with 2048 added made `living-boards-colour-2048.webp` (952,850 bytes) and made the four
shipped files again byte for byte. High, and so the film, reads it for the colour alone; the form stays the 1024
file; Medium and Low read the 512 set as before. The mantel's beam takes its grain from the same material and
reads the larger file too. Before is the pool's kept drawing (b2d58d8); after is the same tree with the one file
and its reading added. All by the views tool, look all, lamps 62, this machine's software browser.

- (a) Medium and Low, the app's window 1600 by 900 at the level: each the same picture to the byte before and after.
- (b) what the page holds at High as a card holds it (1920 by 1080 at ratio 2, the page's own report, read once
  it had stopped changing): 165.07 MB before, 181.07 MB after, of the level's 320. The one texture goes from
  5,592,404 to 22,369,620 bytes with its smaller levels: 16.00 MB more.
- (c) the host's check: shipped 3.30 MB before, 4.21 MB after, of 95; first load 1.68 MB both, of 14; the largest
  file 1.52 MB both, of 20.
- (d) the closest view looking down at 3200 by 1800 (the app's window, stance 0,15,1): 353,903 of 5,760,000
  pixels move by more than 2 of 255, all in rows 535 to 1799 (not sorted one by one by what they lie on; the
  boards fill that part). In the lower left corner the stepped rows are gone: the
  rings are drawn as fine lines. Fineness measured as the mean step between neighbouring pixels over the mean
  light, in 100: the upper board (box 100,1260 to 500,1420) 5.86 before and 7.99 after; the lower left corner
  (8,1560 to 300,1788) 5.29 and 7.89; the middle board (250,1450 to 600,1600) 5.42 and 7.65. The means of the
  three boxes stand within 0.001.
- (e) the first view at High, the hero at its own lens: at 1600 by 893, 89,045 of 1,428,800 pixels move at all,
  2,263 by more than 2 of 255, none by more than 8 (the most 6); at 3200 by 1786, 417,041 of 5,715,200 move at
  all, 43,270 by more than 2, 235 by more than 8 (the most 16). They lie on the boards and on the mantel's beam
  (1,617 of the 2,263 on the beam). Crawl on the boards before the gifts with one lens at both sizes: 2.93 in 100 before and
  after.
- (f) the time the tool takes for one view: the closest view at 3200 by 1800 59.2 s before and 58.9 s after; the
  hero at 1600 by 893 21.7 s and 21.6 s. One run each, so no more is read from it than that nothing grew.
