# The grate's front: a reading before any drawing (Tuesday Dec 15)

The piece named to the lead in mail 253 after the flame's stop (Decision (570) point 4). Its code waits for the
lead's word. Nothing is drawn or changed here.

## What the eye sees at the first view

Against the bright coals our grate reads as a fence: seven square black posts standing upright on a front rail.
The approved room's grate shows about five round bars under the logs, each sweeping forward and up in a curve at
its front end, on splayed feet, and the iron takes the coals' warm light. On the release line this stands under
point 2 from the lead's own eye: "a row of square upright tips where the approved has low curved bars".

How the two were set side by side for this reading (my own eye only, not sent): the approved S1e cut at its own
2752 wide and enlarged four times; ours from the kept still of c657761 at the hero lens, 1600 by 893, lamps lit,
the moment 0 s, enlarged 6.9 times so the two stand at one scale.

## In numbers (MEASURED on those two stills)

- Ours, at the judging size: seven posts, each 4 dots broad and about 12 dots high, 18 dots apart; dots under
  0.12 of the full level fill 24.0% of the grate's box (405,675 to 533,739).
- The darkest third of the iron's dots, in scene light: the approved's bar ends 0.0158 0.0041 0.0017 (a warm
  dark brown, red nine times its blue); ours 0.0055 0.0048 0.0054 (a neutral black, a third of its red).

## How it is built (READ in src/world/rooms/living.ts and roomSettings.ts at e12a339)

- Seven bars across the grate's width, each a level box 16 mm broad and 12 mm thick, running from `grate.from`
  to `grate.from + grate.deep` before the firebox's back; at each bar's front end a second box 16 mm by 14 mm
  stands `grate.tip` (0.045 m) upright. Two rails under the bars, four feet. All `darkPaint`, gathered into the
  piece's one mesh of that surface, so the grate adds no draw.
- The bake (tools/room-bake.mjs) takes the logs as shades, not the iron: the mend touches no bake, no bound and
  no besidePlaces.
- Tests that hold the grate (tests/room-living.test.ts): the bars end before the mouth's line and on the slab;
  `grate.tip` over 0.02; the iron clears each cheek by 0.02 m at its back rail. tests/room-candles.test.ts holds
  the room's draws at 54, so the mend should add no mesh of its own.

## The mend I would make, on the lead's word

Each bar's front end turns up in a short curve that leans forward, in place of the upright post: three leaning
pieces along a curve laid by a rule without a circle's functions, each a true box with its own true normals,
gathered into the same mesh so the draws stay at 54. One or two settings of the grate (how far forward the end
reaches; the bars' count if five reads nearer than seven). The pin of `grate.tip` holds; the bars' end stays on
the slab; my parts row's hash moves; the rows of the room's surface text stay 250.

NOT IN THIS MEND, said plainly: the iron's warm light from the coals (the approved's iron is a warm dark brown,
ours a neutral black). That asks a line of the room's surface text and is a second piece.

## What was built (Tuesday Dec 15, Decisions (574), (577), (578))

Three renders were opened by the builder: read 1, and two drawings inside read 2.

- READ 1, f186e8d (rides the last cut by (577)). Each of seven bars ends 0.015 m short and turns up in three
  round leaning pieces (radius 0.007) to a tip 0.045 over the bar and 0.04 before the bars' end. MEASURED: the
  grate's mesh 240 to 660 triangles; a frame draws it twice, so a frame's count rose by 840 (439,874 to 440,714
  at the first view); draws unchanged. Nearest to a log 2.9 mm clear, to the coals' heap 13.9 mm. The old post
  stood 17.4 mm inside the front log at one bar and 6.9 mm at the next.
- READ 2, first drawing, the one kept. Five bars (the count is now the setting `grate.bars`), the end's radius
  0.008, four pieces, the tip 0.065 over the bar, the turn beginning 0.02 before the bars' end and the tip 0.06
  before it. MEASURED: the mesh 612 triangles (372 over the posts, 48 under read 1); a frame's count 744 over
  the posts at High, Medium and Low and with the lamps out; draws unchanged (231, 231, 231, 222 at the first
  view; 232 and 223 at the hero lens). Nearest to a log 0.44 mm clear by the test's measure (the log's radius
  swollen by its lumps, plus the rod's own); to the coals' heap 11.7 mm. The tips' middle stands 0.130 m before
  the mouth's plane and their outermost iron 0.138; the slab reaches 0.38 before that plane.
- READ 2, second drawing, not kept: the same with the tips held at read 1's 0.110 m before the plane. Its ends
  stood steeper and read nearer leaning posts than the approved's long sweep.
- The level bars' own ends stood 0.07 m before the mouth's plane before any of this (tests/room-living.test.ts);
  Decision (578) withdrew the bar that asked the tips behind that plane, and the tips stay on the slab by the
  test's pin.
- CORRECTION: no parts row's hash moves. The line above that said it would was wrong.
- The greens' watch, each read: 3,199 green dots counted in both stills, none touching a moved dot, middle
  0.007467 before and after; the three boxes print 0.0075, 0.0067 and 0.0034 before and after.

STILL WEAK, by the builder's eye: the curve is drawn in straight pieces and at 1600 by 893 reads as a slant with
a slight bend, not the approved's round hook; the iron is a neutral black where the approved's is warmed by the
coals (a debt on the release line, by name, by (577) 7); the grate stands to one side of the logs as it did, so
the front log's near end overhangs the grate's end.
