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
