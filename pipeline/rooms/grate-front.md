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
