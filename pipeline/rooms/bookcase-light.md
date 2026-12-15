# The left bookcase's light (kit/REQUESTS.md row 138)

The row: the left bookcase (the shelves, and the cupboard under them) takes the room's light as the approved
pictures have it. Lamps out at film frames 1800 and 1830 each box within a quarter of S1-out's in red, green and
blue, the cupboard cool (blue the greatest of its three). Lit: the same two boxes beside S1e at film frame 270
and at the hero lens, with a bar of the rooms builder's own make from its own numbers.

## The measure

The mean of a box of the picture's own bytes, levels of 255, in red, green and blue. A box is given as shares
of the picture: left, top, right, bottom. S1-out's boxes: shelves 0.0 0.03 0.16 0.55, cupboard 0.0 0.62 0.16
0.9. Frame 1800's: shelves 0.0 0.03 0.22 0.55, cupboard 0.0 0.65 0.22 0.85. Frame 1830's: shelves 0.0 0.03 0.24
0.55, cupboard 0.0 0.65 0.24 0.85. The measure gives the film builder's numbers on S1-out to the digit.

## The numbers before any change (MEASURED, 10:02 to 10:12, Dec 14, head a629427, every real unit on)

Film frames by `npm run still -- --scene blockout --frame N --samples 4 --look all --format preview`, 960 by 540.
The hero lens by `npm run room:views -- --only hero,out --look all`, 1600 by 893.

| picture | shelves | cupboard |
| --- | --- | --- |
| S1-out (approved, lamps out) | 14.8 11.8 11.2 | 10.1 10.7 12.8 |
| film frame 1800 | 11.1 7.6 7.6 | 5.0 3.8 4.5 |
| film frame 1830 | 9.1 6.2 6.3 | 3.8 2.9 3.6 |
| the hero lens, lamps out | 6.3 4.3 4.8 | 3.2 2.5 3.2 |
| the hero lens, lamps out, the window's light at 0 | 4.7 2.5 1.5 | 2.6 1.6 1.1 |
| S1e (approved, lit) | 24.1 19.4 15.3 | 16.3 16.9 15.6 |
| film frame 270 (S1-out's boxes) | 25.1 15.7 12.6 | 22.1 15.1 12.8 |
| the hero lens, lit | 30.1 19.9 15.0 | 20.5 14.6 12.6 |

The film builder read 11.1 7.6 7.6 and 5.0 3.8 4.5 at frame 1800 and 9.2 6.2 6.3 and 3.8 2.9 3.6 at 1830 on
its head 1b93eb2: the same but for one tenth.

READ in src/world/rooms/living.ts and lightSheet.ts: the bookcases have no piece on the baked sheets. Their
paint and their books take the room's light by rule alone: the two lamps, the fire through the mouth, the window
and the tree as one point each, and each one's bounce as one colour.

## What the baked sheets hold beside the bookcase (MEASURED 10:13 by a read of the four sheets in the page)

The light of a layer as the shader reads it (texel squared times the layer's range), before a state's weights:

| place | fire | tree | lamps | window |
| --- | --- | --- | --- | --- |
| left wall, 0.6 m from the back wall, 0.45 to 2.6 m up | 0.045 to 0.065 | 0.073 to 0.087 | 0.77 to 0.89 | 0.070 to 0.084 |
| floor 0.15 m before the case, from the left wall to the breast | 0.045 to 0.26 | 0.038 to 0.068 | 0.44 to 1.07 | 0.021 to 0.041 |
| the breast's left cheek, the strip the case leaves free | 0.024 to 0.049 | 0.014 to 0.021 | 0.29 to 0.45 | 0.012 to 0.016 |
| the breast's front at its left edge | 0.057 to 0.42 | 0.147 to 0.217 | 0.92 to 2.1 | 0.020 to 0.092 |
| the back wall behind the case | 0 | 0 | 0 | 0 |

The room at film frames 1800 and 1830 (MEASURED 10:14): lamps 0.0038, fire 0.083, tree 1.35, window 1. At
frame 270: lamps 0.512, fire 0.551, tree 0.54, the tree seen 0.35.

REASONED from these: weighed as the room weighs its sheets, the left wall beside the case holds about 0.16 0.15
0.17 with the lamps out and 0.14 0.14 0.16 lit before the lamps' fill: near neutral, and nearly as much with the
lamps out as lit, which is how the approved bookcase behaves (its boxes with the lamps out are 0.61 to 0.82 of
lit; ours 0.16 to 0.25). The rule's four points give the cupboard's middle about 0.07 0.06 0.06 with the lamps
out, and the fire's light straight from its place, which no line from the fire to the case's front can carry.
The tree's bounce for the unbaked things (0.01) was read on the breast's left cheek, the darkest face there is.

## Drawing 1, first read (MEASURED 10:19, private, nothing committed)

The mend of Decision (254) point 8(c) as built in private: the left bookcase's dark paint and books (kinds 4 and
11, left of the case's right end and behind its front) take the four sheets' light of the left wall 0.2 m before
the case's front at their own height, weighed as the room weighs its sheets, times one share, plus the lamps'
fill; the gleam stays the rule's. One read at share 1, at the hero lens, look=all, S1-out's boxes:

| picture | shelves | cupboard | the approved's |
| --- | --- | --- | --- |
| the hero lens, lit | 40.5 26.3 22.1 | 18.4 13.8 15.1 | S1e 24.1 19.4 15.3 and 16.3 16.9 15.6 |
| the hero lens, lamps out | 11.2 7.0 7.7 | 5.3 4.4 6.1 | S1-out 14.8 11.8 11.2 and 10.1 10.7 12.8 |

At share 1 the lit shelves stand over the bar (30.1 24.3 19.1 at the most) and both boxes with the lamps out stand
under it (shelves from 11.1 8.9 8.4, cupboard from 7.6 8.0 9.6). The film's frames 1800, 1830 and 270 were not
drawn. NOT READ yet: whether the room's corner shade (the rule's, set aside on every baked piece) still lies on
the case in this block, which would darken both states alike; the block does not set it aside. That is the first
thing to read when the drawing is taken up again.

Laid down as a private patch at 10:21 by Decision (254) point 9; line A of the cost read goes first.

## The row's rest for the next bake (Decision (254) point 8(d))

The share is a rule and not the bake's truth. At the next bake the left bookcase's own front goes on the sheet
as a piece of its own, and this rule goes.

## Drawing 1's sheet (Dec 14, 11:04, mail 116): it fails both bars at its one share

The form: the left case's paint and books take the left wall's baked light beside them at their own height, all
four layers, times one share, plus the rule's fill as before. Not committed; kept as a patch.

MEASURED at share 1 (boxes as the row gives them; "before" in brackets):

| picture | shelves | cupboard | against the bar |
| --- | --- | --- | --- |
| frame 1800, lamps out | 17.7 11.4 11.3 (11.1 7.6 7.6) | 8.2 6.5 8.1 (5.0 3.8 4.5) | shelves hold; cupboard green and blue low, not cool |
| frame 1830, lamps out | 17.3 10.6 10.3 (9.1 6.2 6.3) | 8.0 6.4 8.0 (3.8 2.9 3.6) | the same |
| hero lens, lamps out | 11.2 7.0 7.7 (6.3 4.3 4.8) | 5.3 4.4 6.1 (3.2 2.5 3.2) | not in the row's bar |
| hero lens, lit | 40.5 26.3 22.1 (30.1 19.9 15.0) | 18.4 13.8 15.1 (20.5 14.6 12.6) | shelves high in all three; cupboard holds, 1.22 |
| frame 270, lit | 37.2 23.1 20.7 (25.1 15.7 12.6) | 20.9 14.8 15.8 (22.1 15.1 12.8) | shelves high in red and blue; cupboard red over by 0.4, 1.32 |

At share 0, hero lens: lit shelves 26.3 17.0 13.4, cupboard 6.8 4.6 4.2; lamps out shelves 2.2 1.9 2.4, cupboard
0.4 0.3 0.4. Two of the five reads of the share are used.

No one share holds both bars, and none holds the lamps-out bar alone (REASONED): at frame 1800 the shelves' red
stands 17.7 of 18.5 allowed while the cupboard's green stands 6.5 of 8.0 needed. Read in the form: lit, the
wall's lamp layer lies over the rule's fill, which alone brings the shelves to S1e; with lamps out the wall
beside the case holds the tree's warm light and little of the night's, so the cupboard comes warm and at 0.46 of
the shelves where S1-out's is cool and at 0.69.

The right bookcase, one read at the hero lens (dots of 1600x893: shelves 700,130,790,380; cupboard
700,510,770,550): lit ours 32.5 20.4 15.3 and 31.8 25.4 25.5, S1e 37.9 26.8 15.3 and 35.1 28.8 18.5; lamps out
ours 18.7 11.6 10.4 and 26.6 21.8 23.2, S1-out 37.9 24.5 15.1 and 38.6 29.4 20.1. Its shelves stand at half of
S1-out's with the lamps out.

The lead rules what follows; the row waits behind the panes' and the wall's drawings (Decision (265) point 6).

## Drawing 2 (Decision (268)): the four layers by one share, the rule's lamp fill on the case gone. Laid down.

Read at the hero lens by room:views (views hero and out, look=all, 1600x893), the boxes of row 138. Two reads of
the share. The patch is kept outside the repo (row138-d2.patch); nothing of it is committed.

| share | lit shelves | lit cupboard | lamps out shelves | lamps out cupboard |
| --- | --- | --- | --- | --- |
| 1.5 | 33.2 21.5 18.9 | 15.7 11.9 14.2 | 16.6 10.4 11.2 | 9.0 7.5 10.6 |
| 1.33 | 30.8 19.9 17.4 | 13.7 10.2 12.2 | 14.8 9.2 10.0 | 7.7 6.4 8.9 |
| bars | 18.1 to 30.1, 14.6 to 24.3, 11.5 to 19.1 | 12.3 to 20.5, 12.7 to 21.1, 11.7 to 19.5 | 11.1 to 18.5, 8.9 to 14.8, 8.4 to 14.0 | above 3.2 2.5 3.2, blue no less than red |

At 1.33: (a) fails lit in the shelves' red (30.8, 30.1 allowed) and holds with lamps out (green 9.2 on 8.9); (b)
fails in the cupboard's green (10.2, 12.7 needed), its red over blue 1.12 holds; (c) holds. Film frames at 1.33,
told only: 1800 shelves 22.1 14.3 14.1 and cupboard 11.8 9.5 11.9; 1830 shelves 22.0 13.6 13.1 and cupboard 11.7
9.4 11.8; 270 shelves 26.0 15.9 15.4 and cupboard 15.7 10.7 12.6.

REASONED from the two reads: the shelves' room for (a) is a knife's edge near 1.28 to 1.29 (lit red wants at
most about 1.28, lamps out green at least about 1.29), and (b)'s green wants about 1.6. The miss is colour, not
level: the shelves' red over green stands 1.55 lit and 1.61 with lamps out where the approved's stand 1.24 and
1.25 (the head's own, before any drawing, 1.51), and the cupboard comes low in green where the approved's is
near grey (16.4 16.9 15.6). No share mends a colour.

## Drawing 3 (Decision (278) point 4): drawing 2's form with the colour mend, material and not light

The form is drawing 2's (the left wall's four layers on the case and its books by one share, 1.33, the rule's
lamp fill gone there). The mend is two colours and no light: the left case's own paint (`bookcase.paint`,
0.061 0.076 0.077 where the room's dark paint is 0.055 0.0575 0.0675; the window frames and the right case keep
the room's) and the brown its bindings fade toward (`bookcase.wornLeft`, 0.112 0.085 0.046 where the other is
0.152 0.086 0.057; the right case keeps the other until its own row). No bake.

Read at the hero lens by room:views (views hero and out, look=all, 1600x893), the boxes of row 138. One share,
one read of it (a second sitting gave the right case its own brown back and read the same on the left).

| | lit shelves | lit cupboard | lamps out shelves | lamps out cupboard |
| --- | --- | --- | --- | --- |
| drawing 3 | 29.1 21.4 17.6 | 15.5 14.3 14.5 | 13.5 10.3 10.2 | 8.9 9.3 10.8 |
| approved | 24.1 19.4 15.3 | 16.4 16.9 15.6 | 14.8 11.8 11.2 | 10.2 10.7 12.8 |
| bars | 18.1 to 30.1, 14.6 to 24.3, 11.5 to 19.1 | 12.3 to 20.5, 12.7 to 21.1, 11.7 to 19.5 | 11.1 to 18.5, 8.9 to 14.8, 8.4 to 14.0 | above 3.2 2.5 3.2, blue no less than red |

(a), (b) and (c) of Decision (268) hold: the cupboard's red over blue lit is 1.07 (1.3 allowed). The right
case reads as at the head (lit shelves 32.5 20.4 15.3, lamps out 18.7 11.6 10.4).

Kept and committed on those bars. With it, told with no condition:

- Dark (lamps 8), the hero lens: shelves 15.9 11.6 11.0 and cupboard 9.3 9.6 11.0 (before the drawing 9.2 5.6 5.6
  and 4.0 3.0 3.7). The share of the whole frame whose greatest channel stands under 6: 0.054 (0.146 before).
- Film frames (look=all, 960x540, each with its own boxes): 1800 shelves 20.7 15.8 14.4 and cupboard 13.6 13.6
  14.2; 1830 shelves 20.1 14.7 13.1 and cupboard 13.5 13.5 14.1; 270 shelves 23.9 17.2 15.5 and cupboard 17.5
  14.7 14.9.
- The five proof pictures move, as they must, and hash now: the hero lens lit 70577b649d216fad, the tree dark
  9e60564748fce81a, lamps out 58f50bf5af616807, film frame 270 2d3122b45d518685, frame 1800 4a0831a03fef2520.
  What moved lies on the left case (left of column 325 of 1600 at the hero lens) but for a scatter of single
  dots on the fir (143 lit with a greatest step of 6, 262 with lamps out with a greatest step of 16). REASONED,
  not traced: the fir's balls mirror the room.
- No pin of another test moved. One comment in tests/room-living.test.ts is restated: the test that the things
  drawn by rule take the lamps whole now names the left case as the one exception.

Not mended by this drawing, by the lead's eye and mine: the approved's spines are sharp and varied with gilt
bands and its cupboard has framed doors that read; ours are plain blocks of one brown family, and the doors'
rails (12 mm proud, already built) do not read, because the case's light is the wall's by height alone and
carries no shade at an edge.

## The right case (row 149): numbers only, nothing drawn

Read at df1e66a from frames in hand (hero lens, look=all, 1600x893), boxes in dots of that frame: shelves
700,130 to 790,380 and cupboard 700,510 to 770,550, the same boxes on the approved pictures brought to that size.

| | shelves | cupboard | cupboard red over blue |
| --- | --- | --- | --- |
| S1e | 37.9 26.8 15.3 | 35.1 28.8 18.5 | 1.89 |
| ours lit | 32.5 20.4 15.3 | 31.8 25.4 25.5 | 1.25 |
| S1-out | 37.9 24.5 15.1 | 38.6 29.4 20.1 | 1.93 |
| ours lamps out | 18.7 11.6 10.4 | 26.6 21.8 23.2 | 1.14 |
| ours Dark (lamps 8) | 21.7 12.9 11.0 | 31.0 23.6 23.9 | 1.29 |

Lit, the shelves stand inside a quarter of S1e's in all three (green by a hair, 20.4 where 20.1 is the least);
the cupboard inside in red and green and over in blue (25.5 where 23.2 is the most). With lamps out the shelves
stand at a half of S1-out's (0.49 0.47 0.69) and the cupboard under in red and green (0.69 0.74) and inside in
blue. The approved has no picture at Dark. The approved's right case keeps its level with the lamps out (the
tree and the fire light it); ours loses half on the shelves.

## The knobs against the approved picture ((290) point 5 iii), read only, nothing moved

Read in own pixels at the hero lens, both pictures at 1600 by 893, look=all, Evening. MEASURED by a count of
the brass dots and by the light along one row and one column through the door.

| what | ours | S1e |
| --- | --- | --- |
| the two knobs, across | 176 to 185 and 198 to 206 | 102 to 108 and 125 to 131 |
| the meeting line | 191.5 | 116.5 |
| the knobs, down | 617 to 627 | 565 to 571 |
| the case's right end | about 327 | about 278 |
| the post between door and end | about 25 | about 43 |
| the door right of the meeting line | about 110 wide | about 118 wide |
| the door's top and foot | about 515 and 760 | about 550 and 758 |
| the knob under the door's top | 107 of 245 (0.44) | 18 of 208 (0.09) |

Lower by 54 dots: it is the doors. Our rule sets a knob just over the door's middle (0.53 to 0.558 m on a
door that runs from 0.1 to 0.86 m); the approved's stands on the top rail's line. Our door's top stands 35
dots higher in the frame than the approved's, which works the other way, so the rule alone is 89 dots.

Further right by 75 dots: 49 are where the case's right end stands in the frame, which is the plan and the
lens, and neither moves. 26 are the doors' own make: the post at the case's end 18 dots narrower and the door
8 dots narrower than the approved's.

Nothing was moved for it. The mend, if asked: the knob at the top rail's height, about 0.8 m, on the stile it
stands on now.

## The spines, the doors and the right case: one private drawing ((290) point 5, (309)), not committed

Laid by as a patch outside the tree; nothing of it stands here until the lead's word. Reads at the hero
lens, 1600 by 893, look=all, shares of 255. MEASURED.

| box | before | after | bar |
| --- | --- | --- | --- |
| left shelves, lit | 29.1 21.4 17.6 | 29.0 21.2 17.3 | holds |
| left cupboard, lit | 15.5 14.3 14.5 | 15.0 13.8 14.0 | holds |
| left shelves, lamps out | 13.5 10.3 10.2 | 13.7 10.4 10.2 | holds |
| left cupboard, lamps out | 8.9 9.3 10.8 | 8.6 8.9 10.4 | holds |
| right shelves, lit | 32.5 20.4 15.3 | 41.1 24.9 15.7 | holds |
| right cupboard, lit | 31.8 25.4 25.5 | 36.4 27.1 21.9 | holds, blue under 23.2 |
| right shelves, lamps out | 18.7 11.6 10.4 | 23.2 13.8 10.4 | FAILS (least 28.4 18.4 11.3) |
| right cupboard, lamps out | 26.6 21.8 23.2 | 30.6 23.3 19.9 | holds |

What it holds: spines by rule (leather with raised bands and a rounded back, or cloth; a title panel on six in
ten; three hues added; spines 18 to 40 mm; the fade to the brown 0.25; the left brown 0.089 0.085 0.046), the
doors' panel a tone under the frame with a contact shade at the frame's inner edge, and the right case's own
brown (0.41 0.235 0.12) and paint (0.069 0.066 0.061).

Why the one bar fails (REASONED): the right shelves fall to 0.56 of their lit level with the lamps out and the
approved's do not fall. A material lifts both states by one factor, so the lit bar's top is met before the
lamps-out bar's foot. What is left is light, and that is the lead's to rule.

By eye the right case fails too: the tan brown, mixed a quarter into every binding, turns blues and darks to
mauve. The mend named, not built: the right case's level carried by a level of its own, hue kept.

Frame time of the first view (1920 by 1080, one sample, least of four draws): 4431 ms before in one take; 4471,
4466 and 4528 ms after in three. The door panels' level streaks are the paint's grain and not the lift's: row
by row on one panel, the slow fall taken out, ours 0.32 of 255 and S1e's 0.13.

## The right case and the tree's light (row 149): what the shader says, read before the drawing of (311) and (312)

The right case is one of the room's things lit by rule, not by the baked sheets. The tree lights it as one
point by the rule's own line (times `layers.tree.onThings` and the tree's weight beside the lamps), and the
second baked layer reaches it only as the tree's bounce. MEASURED at the hero lens, right shelves, red: a share
of 2 on the baked layer alone moved the lit box by 1.6 and the box with lamps out by 2.1; a share of 3 on the
tree's whole light there moved them by 10.1 and 26.7. So the share stands on the whole light, by the lead's
word (312), and the cupboard's paint goes darker so that the case stays one piece.

Per unit of share, red (REASONED from the two reads, a straight line): lit 25.3 and 5.1 a share; lamps out
3.5 and 13.4 a share. With the lamps out the right shelves are nearly all the tree's.

## The state that holds the bars (rulings 312, 315 and 318), read at the hero lens, look=all

Settings: the share 2 on the tree's whole light at the right case; the bindings' level 1 in both cases; a
spine's gloss by its binding (cloth none, leather 0.02 at power 40); the right brown back at its pinned value;
the left brown 0.076 0.085 0.046; the right case's paint 0.052 0.0495 0.04.

MEASURED, mean R G B of 255:

| box | lit | lamps out | tree dark | Dark |
|---|---|---|---|---|
| left shelves | 25.9 17.6 13.2 | 14.3 10.3 8.9 | 21.6 14.5 11.5 | 20.6 13.2 9.9 |
| left cupboard | 14.8 13.7 14.0 | 8.4 8.8 10.4 | 11.0 10.4 11.7 | 11.7 10.7 11.2 |
| right shelves | 41.3 24.4 13.7 | 35.7 20.5 11.9 | 30.3 17.5 9.9 | 38.4 21.7 12.4 |
| right cupboard | 35.3 25.8 17.6 | 42.8 32.3 22.4 | 19.9 13.9 9.9 | 45.7 33.2 22.4 |

Every bar of rows 138 and 149 holds by number. Two hold by under one level of 255: the blue with lamps out, on
the left shelves by 0.5 (8.9 on a least of 8.4) and on the right by 0.6 (11.9 on 11.3).

THIN BARS, to be read again at any bake or change of light that reaches the cases (the lead's ruling 321):
the left shelves' blue with lamps out, 8.9 on a least of 8.4, and the right shelves' blue with lamps out, 11.9
on a least of 11.3. A bake that takes half a level from either puts it under.

Why the level went to 1 (MEASURED): the books' old gloss, 0.06 at power 20, was a wide veil that carried about
a third of the left shelves' level and read as pink and lilac on the right case's lower shelves. With the
gloss by binding and the old levels the left shelves fell to 20.8 13.9 10.7 lit and 10.9 7.8 7.1 with lamps
out. The level, which is the material's own colour, takes that light back as colour.

### Told reads of that state (hero lens, look=all, mean R G B of 255)

| read | left shelves | left cupboard | right shelves | right cupboard |
|---|---|---|---|---|
| Bright (lamps 100) | 37.4 26.5 19.0 | 23.0 21.3 20.0 | 60.0 37.7 21.3 | 47.3 36.0 24.4 |
| strand of 50 bulbs, lit | 25.9 17.6 13.2 | 14.8 13.7 14.0 | 41.3 24.4 13.7 | 35.3 25.8 17.6 |
| strand of 50 bulbs, lamps out | 14.3 10.3 8.9 | 8.4 8.8 10.4 | 35.7 20.5 11.9 | 42.8 32.3 22.4 |
| strand taken off, lit | 21.6 14.5 11.5 | 11.0 10.4 11.7 | 30.3 17.5 9.9 | 19.9 13.9 9.9 |
| strand taken off, lamps out | 2.5 2.8 4.7 | 1.2 2.1 5.0 | 1.9 1.8 2.4 | 1.4 1.7 3.1 |
| Multicolor, lit | 25.1 17.2 13.3 | 14.1 13.2 14.2 | 39.4 23.5 14.0 | 32.6 24.3 18.3 |
| Multicolor, lamps out | 12.0 9.1 9.3 | 6.7 7.7 10.9 | 30.0 17.9 13.0 | 35.9 28.3 24.1 |

The share does not follow the strand's amount (MEASURED): at the lowest stop of the amount slider, 50 bulbs, the
room's boxes are the whole strand's to the tenth, and with the strand taken off the tree's light and the share
with it are gone whole. The room is handed the tree's glow as the strand's drawn share of its own count
(`treeGlow` in src/scenes/blockout.ts, not the rooms'), so it is all or none whatever the count. This was so
before the share; the share makes twice as much of it at the right case.

The wall by the right case's outer stile (dots 866 to 890 across, 120 to 250 down): ours 144.9 114.2 88.6 lit
and 92.3 68.1 44.5 with lamps out; S1e 145.5 111.8 79.5; S1-out 124.3 93.7 65.9. The drawing does not move it.

Frame time of the first view (1920 by 1080, least of four draws, one take): 4536 ms on 4431 before.

One program draws the room at every level of detail, and the share is one of its uniforms, so it holds at Low
as at High (REASONED from the source; not measured at Low).

`tools/room-views.mjs` takes `--lights N` since this drawing: the strand at that many bulbs.

## S19 and the right case (ruling 321): the sitting

The film's frames 1705 to 1722 hold a close view of the tree with the right case behind it while the lamps go
down; the fire is not in those frames. Stills at 4 samples, preview size, look=all, each its own turn at the
lock, taken on the state of fcc0ad4. Frames 944 and 1705 to 1710 were in hand at 14:51 MT; the reads follow.

The case behind the tree, a fixed box of the frame (dots 0 to 130 across, 0 to 450 down of 960 by 540), mean R G B
of 255, frames 1705 to 1717 (MEASURED; the box is the frame's, so a moving lens moves what it holds):

```
f1705 case 45.0 26.6 14.9  whole 77.0 69.7 42.7
f1706 case 46.4 27.3 15.4  whole 77.9 70.3 43.2 step +1.40 +0.66 +0.53
f1707 case 48.2 28.9 16.6  whole 79.1 71.1 43.9 step +1.80 +1.64 +1.20
f1708 case 50.1 30.6 17.7  whole 80.3 71.9 44.6 step +1.93 +1.71 +1.06
f1709 case 50.6 30.9 18.4  whole 81.4 72.6 45.3 step +0.48 +0.25 +0.73
f1710 case 51.6 32.0 19.1  whole 82.4 73.2 45.8 step +0.97 +1.14 +0.70
f1711 case 51.3 32.1 19.2  whole 82.9 73.5 46.2 step -0.26 +0.06 +0.08
f1712 case 50.2 31.8 19.0  whole 83.1 73.5 46.5 step -1.16 -0.32 -0.14
f1713 case 49.3 31.2 18.5  whole 83.1 73.4 46.7 step -0.81 -0.53 -0.53
f1714 case 52.0 32.4 19.2  whole 83.3 73.4 47.0 step +2.69 +1.17 +0.68
f1715 case 53.5 33.1 19.9  whole 83.3 73.1 47.1 step +1.49 +0.65 +0.73
f1716 case 54.7 33.4 20.5  whole 83.3 72.7 47.1 step +1.19 +0.36 +0.59
f1717 case 56.7 34.8 21.6  whole 83.1 72.2 47.0 step +1.98 +1.34 +1.11
```

A fixed box is no measure there: the lens draws back and to the right, and the mantel and the lit stone come
into the box from 1719 (its mean climbs 7 to 9 a frame from books and stone entering, not from light). The
measure that stands follows one patch of books (90 by 90 dots of the second shelf, found again in each next
frame by its own pattern), frames 1705 to 1722, MEASURED:

```
f1705 patch at 20 195  books 42.0 26.5 19.7
f1706 patch at 30 196 (match 0.997)  books 42.4 26.8 19.8  step +0.40 +0.28 +0.12
f1707 patch at 40 197 (match 0.997)  books 42.8 27.1 19.9  step +0.40 +0.27 +0.11
f1708 patch at 50 198 (match 0.997)  books 43.3 27.4 20.0  step +0.50 +0.30 +0.12
f1709 patch at 60 199 (match 0.996)  books 43.9 27.8 20.2  step +0.61 +0.39 +0.19
f1710 patch at 70 200 (match 0.994)  books 44.5 28.1 20.4  step +0.65 +0.38 +0.18
f1711 patch at 79 201 (match 0.993)  books 45.5 28.8 20.7  step +0.93 +0.71 +0.32
f1712 patch at 88 201 (match 0.993)  books 46.0 29.3 20.9  step +0.50 +0.43 +0.16
f1713 patch at 97 201 (match 0.994)  books 46.4 29.6 21.0  step +0.39 +0.34 +0.15
f1714 patch at 106 201 (match 0.995)  books 46.5 29.8 21.1  step +0.16 +0.20 +0.07
f1715 patch at 115 201 (match 0.995)  books 46.7 30.0 21.2  step +0.14 +0.18 +0.08
f1716 patch at 124 201 (match 0.995)  books 46.8 30.1 21.3  step +0.10 +0.12 +0.08
f1717 patch at 133 201 (match 0.994)  books 46.9 30.2 21.3  step +0.15 +0.13 +0.07
f1718 patch at 142 201 (match 0.991)  books 47.2 30.5 21.5  step +0.30 +0.23 +0.16
f1719 patch at 150 201 (match 0.989)  books 47.4 30.7 21.6  step +0.15 +0.20 +0.07
f1720 patch at 158 201 (match 0.989)  books 47.7 31.0 21.7  step +0.33 +0.29 +0.12
f1721 patch at 166 201 (match 0.987)  books 48.2 31.3 21.8  step +0.48 +0.37 +0.13
f1722 patch at 174 201 (match 0.986)  books 48.8 31.8 22.0  step +0.65 +0.46 +0.16
largest step of one channel from a frame to the next: 0.93
```

## The right case's shelf dressing (decision 338 point 7; the bar taken in decision 340 point 5)

The bar: in each of the three openings of the right case seen clear of the tree in the first view, the share of
the breadth at mid height where no book stands (a column of the band under luma 14 of 255), ours at 1600 by 893
of the hero lens against S1e at its own 2752: S1e 0.61, 0.40, 0.42 from the top. Each of ours within 0.10; a
leaning book and a flat pile on the two upper shelves and a frame on the third, by eye at own size; line 1503 of
tests/room-living.test.ts holding. Before any drawing ours read 0.14, 0.06, 0.19.

Drawing 1 (not committed): the shelves dressed from a table in the settings, laid from the case's left end. Read
0.32, 0.29, 0.02: fails. Two causes, measured. The stone breast hides the left 0.30 of the case's breadth from the
first view (0.40 at the mantel's height; a book's front at share s stands at picture column 618 + 217 s), so the
open part fell partly out of sight and the frame wholly. And the case's back stands at 16.2 11.6 5.9 and 18.3
13.1 6.7 in the two upper openings where S1e's has 6.6 7.3 3.3 and 10.1 11.4 6.4 (S1-out 7.2 6.6 5.6, ours out
8.2 5.2 2.9): the rule knows no shade inside a shelf, so a gap reads as lit paint.

Seen with it and left: the case's front at the shelves' height stands under the approved (our right stile 19.2
13.8 7.1, a board's front 16.1 11.2 6.3; S1e's stile 44.0 36.3 22.3, boards 39.0 27.4 16.3 and 47.0 34.0 20.3).

## The right case's front, the approved room read again (Dec 14, 4:03 PM MT)

MEASURED on references/approved at 2752 wide, each box opened drawn on its picture first.
The numbers of drawing 1's mail for the stile (44.0) and the boards (39.0 to 47.0) were wrong: the stile's box ran
into the tree's bulbs and the boards' boxes lay on the books' feet. They are withdrawn.

| box (2752 wide) | S1e | S1-out | S1-bare |
| --- | --- | --- | --- |
| right stile, columns 1426 to 1442, rows 300 to 560 | 33.5 28.7 19.4 | 32.4 25.4 17.4 | 35.4 28.2 21.0 |
| board 1's front along its slope (centre row 368 + (x - 1300) * 0.19, x 1250 to 1390, 7 rows) | 42.1 34.7 24.9 | 40.4 31.1 23.1 | 43.4 34.1 27.4 |
| cupboard | 35.1 28.8 18.5 | 38.6 29.4 20.1 | 22.7 19.2 15.1 |

The approved's stile and board hold with the lamps out and with the tree dark, so a lift does not lie on the
tree's line: it is the paint's own value on the front faces, by height.

The aim as the lead took it (decision 345): lit, hero lens, the right stile's red within 5 of 33.5, board 1's
front within 5 of 42.1, the cupboard within 5 of where it stands (35.3 on 35.1). A second constant for the boards'
fronts alone is allowed, not over 1.3 times the stiles'. Five reads in all for the front.

Ours before the lift (hero lens, 1600 wide): the right stile at columns 856 to 859, rows 150 to 330, red 21 lit;
board 1's front 21; the cupboard 35.3.

MEASURED too: ours' right side board shows its inner face over about 40 columns (815 to 855) left of its 4 column
front, where the approved shows a 9 column stile and the dark back right up to it. A box for "the back" in ours
must stay left of column 818; the boxes of drawing 1's mail (800 to 840 and 822 to 845) lay partly on that inner
face. Ours' back by the boxes 800,150,818,200 and 800,245,815,290: 15.7 and 17.3 red lit before any shade.

## Drawing 2 as read (Dec 14, 4:21 PM MT): the front, the table in the seen part, the shade inside

All MEASURED at the hero lens, 1600 by 893, look=all, numbers read from the render; each box was opened drawn
on its picture before a number was quoted from it.

The front (the paint's own value on the right case's front faces, by height; two constants; 3 reads of 5):

| gain on the sides and head | on the boards' fronts | right stile's red (aim 33.5) | board 1's front (aim 42.1) |
| --- | --- | --- | --- |
| 1 (before) | 1 | 21 | 21 |
| 1.6 | 1.6 | 34.4 | 34.5 |
| 1.76 | 1.76 | 37.8 | 37.7 |
| 1.6 | 2.0 (1.25 times) | 34.4 | 42.6 |

Ours' boxes: the stile at columns 856 to 859, rows 150 to 330; board 1's front the lightest 5 rows at columns
826 to 834 between rows 215 and 236. The cupboard stands at 35.3 on the approved's 35.1 through all of them.
Told, no bar: lamps out the stile 28.9 on 32.4 and the board 37.6 on 40.4; tree dark 24.4 on 35.4 and 30.4 on 43.4.

The shade inside the shelves (4 reads of 5), by the boxes that stay on the back (800,150,818,200 and
800,245,815,290), red, lit:

| share at the back | top opening (approved 6.6) | second opening (approved 10.1) |
| --- | --- | --- |
| 1 (before) | 15.7 | 17.3 |
| 0.6 | 8.0 | 8.8 |
| 0.38 | 4.4 | 4.7 |
| 0.5 | 6.3 | 6.8 |
| 0.55 (set) | 7.1 | 7.8 |

With the lamps out the top opening's back fell from 7.7 4.9 2.8 to 3.5 2.3 1.3, on the approved's 7.2 6.6 5.6:
under it now.

The bands (the bar's luma line at 14): 0.57, 0.35, 0.48 on the approved's 0.61, 0.40, 0.42. In the third band
about half of ours' share is three books in a blue black cloth and half is open shelf; in the approved's about two
thirds is its own row of blue black books. The line reads dark, not empty, in both.

The right shelves' mean (box 700,130,790,380): lit 36.0 21.9 13.3 (41.3 24.4 13.7 before; approved 37.9 26.8
15.3), lamps out 33.2 19.6 12.2 (35.7 20.5 11.9 before), tree dark 25.8 15.4 9.6 (30.3 17.5 9.9 before). No number
was moved for it.

The bindings' line (the left case's red over green under the right's less 0.2): the table left 103 books of 140
and by chance the less red ones, 1.5564 on the left's 1.3834. The leaning and the lying books now take one of the
warm five of the palette (the approved's piles are tan and brown, its leaning book red brown): 1.6145 by the books
alone, 1.5944 with the frame's slabs, which ride in the same mesh and are counted by the sum.

The frame as a mesh of its own made the room's draw calls 55 on a pin of 54. It rides last in the books' mesh
now, marked by its second measure (-3), and the count stands at 54.

## Drawing 3: the right case's own geometry

Measured on the approved room brought to 1600 by 893, and on ours at the hero lens, `look=all`:

| what | approved | ours before | ours now |
| --- | --- | --- | --- |
| the right stile's breadth, columns | 9 | 4 | 9 (851 to 859) |
| a board's front, rows (board 1, columns 826 to 834) | 9.3 | 6 | about 9.5 |
| the head with its crown, rows (at column 800) | 43 | 13 | 40 |

What was built, all of it spans in the right case's one mesh of paint (nine spans, 324 corners, 108 triangles;
no mesh, draw call or uniform more; the left case's three meshes stand to the byte):

- a face stile at each side, 0.068 m broad and 0.02 m deep, from the cupboard's top to the head. The breadth took
  two reads: 0.08 gave 11 columns, 0.068 gives 9.
- a nosing on each of the three boards over the cupboard, 0.045 m tall on a board of 0.03 m, the board ending
  0.012 m short behind it.
- a crown of three steps, each standing forward of the one under it: 0.012, 0.03 and 0.05 m before the case's
  front, the lowest starting 0.045 m under the head's top, the highest ending 0.06 m over the plan's box (2.66 m
  under a ceiling of 2.7 m). It stands forward only, not sideways, so it stays inside the case's bound in the
  text (the front and 0.06 m) and takes the case's paint and the front's lift. The plan's box is not moved.

Reads after it (red unless three are given):

| what | approved S1e | lit | lamps out | tree dark |
| --- | --- | --- | --- | --- |
| the stile (columns 856 to 859, rows 150 to 330) | 33.5 | 34.3 | 28.9 | 24.3 |
| board 1's front | 42.1 | 42.6 | 37.8 | 30.4 |
| the cupboard | 35.1 | 35.3 | | |
| the shelves' mean (700,130,790,380) | 37.9 | 37.2 22.9 14.1 | 34.3 20.5 12.9 | 26.7 16.2 10.3 |
| the back, top and second opening | 6.6 and 10.1 | 7.1 and 7.8 | 3.5 and 4.5 | |

The bands stand at 0.57, 0.35, 0.48. The right side board's inner face, which showed over about 40 columns
before the stile, shows over about 30 now (about 821 to 850); the approved shows next to none of it.

## The left case dressed (Dec 14, three drawings and one of the tone, as read)

All reads at the hero's own lens, 1600 by 893, look=all, lamps 62, 8 bit means of 255 at true tone. The boxes
are laid by hand on each picture; the approved's and ours are not the same places.

The table is `bookcase.dressLeft`, by the right case's pieces. The first view sees the case from about 0.70 of
its clear breadth on (reckoned 0.74 before the first drawing; a pile laid at 0.72 stands whole in the frame).

| | approved | before (e4e39cf) | first | second | third |
| --- | --- | --- | --- | --- | --- |
| back panel, second shelf | 8.5 9.7 8.2 | no open shelf | 24.9 22.4 22.5 | 12.3 10.7 10.7 | the same |
| back panel, lowest shelf | 12.0 12.6 12.0 | no open shelf | 18.6 17.6 17.7 | 8.3 7.8 7.9 | the same |
| books' fronts, second shelf | 31.1 22.5 13.7 | | 27.0 14.9 9.6 | the same | the same |
| books' fronts, lowest shelf | 40.2 25.7 16.5 | | 11.3 8.1 7.2 | the same | 11.4 8.2 7.3 |
| books' fronts, third shelf | 36.9 25.7 17.8 | 24.7 13.3 9.5 | 19.9 10.8 6.5 | | 19.0 9.9 5.6 |
| books' fronts, top shelf | 28.3 19.2 11.9 | 29.1 17.5 11.5 | 17.0 9.3 5.4 | | 16.9 9.1 5.3 |

- First: the groups, the piles, the bindings at 0.667 of their colours. An open stretch of shelf showed its back
  panel lighter than the books beside it; the approved's opening is the darkest thing in its case.
- Second: the right case's fall of light into a shelf (SHELF_SHADE, the same three numbers) laid on the left
  case too, and one leaning book in the first view's quarter. The picture's value at the back fell by half, not
  by the share 0.55. The bindings' red over green rose to 1.4270 on a bar under 1.3944 (the right's 1.5944 less
  0.2), since a leaning or a lying book took the right's warm five.
- Third: the left's leaning and lying books take a set of their own (the brown, the two tans, the dark grey, a
  green; the approved's left piles hold no red): 1.3636.
- Lamps out, the back beside S1-out: second shelf 4.9 5.3 6.6 on the approved's 3.9 5.2 5.9, lowest 4.2 4.5 5.4
  on 5.3 6.4 7.9.
- First against third, right of column 330: 33 single pixels moved, steps of 1 to 6, all on the tree's
  ornaments, bulbs and the gifts. Reasoned and not proved: they mirror the room.
- What the numbers say of the level: ours' books stood under the approved's before the third came off them, and
  stand at about half of it now. What read loud beside the approved was the hue (red 1.8 to 1.9 times green on
  the approved's 1.4 to 1.5), not the level.

### Kept: the third's table and set, the bindings at their own colours (tone 1)

One render more, the third with `bookcase.dressLeft.tone` at 1, and no other thing changed. The books' fronts,
same boxes (approved, third at 0.667, at 1):

| shelf | approved | at 0.667 | at 1 | mean of three: approved, 0.667, 1 |
| --- | --- | --- | --- | --- |
| top | 28.3 19.2 11.9 | 16.9 9.1 5.3 | 23.9 13.9 8.5 | 19.8, 10.4, 15.4 |
| third | 36.9 25.7 17.8 | 19.0 9.9 5.6 | 26.4 14.3 8.0 | 26.8, 11.5, 16.2 |
| second | 31.1 22.5 13.7 | 27.0 14.9 9.6 | 36.7 21.5 14.7 | 22.4, 17.2, 24.3 |
| lowest | 40.2 25.7 16.5 | 11.4 8.2 7.3 | 16.6 12.1 10.8 | 27.5, 9.0, 13.2 |

- Read channel by channel, the second shelf's red stands 5.6 over the approved's at 1. Read in the mean of
  three channels, as the hues differ, each shelf stands nearer at 1 and the second stands 1.9 over. The lead
  ruled by the mean (decision 420): the tone is 1. The red on the second shelf is the bindings' hue and is not
  mended here.
- The backs do not move with the tone: 12.3 10.7 10.7 on the second shelf, 8.3 7.8 7.9 on the lowest. Fronts
  over back, means of three: second 24.3 over 11.2, lowest 13.2 over 8.0 (at 0.667: 17.2 over 11.2, 9.0 over
  8.0).
- Lamps out, the crop opened beside S1-out at both tones: no book glows.
- First against the third inside columns 0 to 330: 71,163 pixels moved, all in columns 0 to 306 and rows 0 to
  501 (the shelves' own outline); 0 in columns 307 to 330 (the stones' edge); 0 in rows 502 to 892 (the
  cupboard, the boards).
- The mesh as kept: 8928 corners, 248 books, 5 leaning and 19 lying in six piles; red over green
  1.3636382276735817. The right case's books: 3924 corners, the same sum as before.
- Low: the hero drawn once at Low at 0.667 and opened whole: the case reads, nothing in it is black. Not drawn
  again at 1. Medium was not drawn. The closest view was not drawn.
- Left for later, on the lead's list: the bindings' hue, the dark bindings on the lowest shelf, the light on
  the two lower shelves (the lowest still 14.3 under the approved's in the mean).
