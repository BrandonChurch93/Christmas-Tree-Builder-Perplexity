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
