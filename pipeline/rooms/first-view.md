# The first view at other shapes, the switches, and like boxes beside S1e (Decision (257) point 3)

Reads, told and not judged. Head 5af03e0, look=all, the software browser, Dec 14.

## (i) One sitting: phone shape, tablet shape, the low level's page (MEASURED 10:50 to 10:56)

| picture | drawn as | size | what the tool reports |
| --- | --- | --- | --- |
| 468 | room:views, view hero, the app's window with the sheet's place empty, high | 390x844 | the tree 0.405 of the height, 220 draws, 379,575 triangles |
| 465 | the same | 1230x1770 | the tree 0.583 of the height, 224 draws, 423,395 triangles |
| 466 | room:views, view hero, `--level low`: the visitor's photo on the low level's page | 1600x893 | 231 draws, 356,729 triangles (high, the maker's still: 229 and 401,871) |

A first phone picture (464) was drawn 780 wide. The layout reads a sheet 600 wide or more as a tablet's, so that
picture was a tablet's sheet in a phone's shape and is not used. 468 is drawn at a phone's own 390 by 844.

By eye, each opened once:
- 468, phone: the upper half holds the breast's left edge with the mantel's end and half the fire, the right
  bookcase, the tree, the left drape and the window's left two columns of panes, the chair's arm. The lower half is
  boards and the rug out to the frame's foot; that half lies under the sheet when the sheet is up. No end of the
  floor, no open front and nothing bare is seen.
- 465, upright tablet: the breast's right two thirds with the fire's right half, the right bookcase, the tree, the
  drape, the window's left three columns, the chair's arm; below, boards and the rug with its fringe to the frame's
  foot. No open front, nothing bare.
- 466, the low level at the laptop's shape: the left bookcase and cupboard, the whole breast and fire, the heap,
  the tree, the drape, the window, the chair. I see nothing in it that the high picture does not show; the two
  were not set beside each other by numbers because the photo's frame is not the still's.

READ in src/scenes/framing.ts and src/ui/layout.ts: 390x844 and 1230x1770 are the sheet layout (under 1.2 wide
to high), whose rule Decision (260)'s cure leaves alone, so 468 and 465 do not move by it. 466 is the visitor's
photo, framed by the photo's own share (PHOTO_TREE_SHARE 0.83) and not as the first view beside the panel;
whether the cure moves the photo's frame is NOT READ, since the cure is not on this branch. The first view beside
the panel on the low level's page was not drawn: the tool draws a level only as the photo.

## (ii) The switches (READ, no sitting)

The real room answers both. `setSwitches` in src/world/rooms/living.ts: the first switch sets the fire's layer
to nothing, hides the flame's sheets and takes the coals' and the bed's glow with it (both ride the same
number); the second hides the snowfall. The scene calls it at every change (src/scenes/blockout.ts, light()).
Pinned by tests/room-living.test.ts ("switches the fire and the snowfall, and dims the lamps"). Nothing to
build. NOT SEEN today in a picture: the room with the fire off.

## (iv) Like boxes, ours beside approved S1e (MEASURED 11:00, no new sitting)

Ours: the hero view of 10:25 (room:views, 1600x893, 4 samples, look=all). S1e: references/approved/S1e.jpg
brought from 2752 to 1600 wide. Boxes placed by the things in them, drawn on picture 467. Levels of 255. Spread:
the standard deviation of the luma; coarse is the spread of the means of 20 by 20 dot blocks (thing to thing),
fine the spread inside the blocks (relief, grain, flakes).

| box | | mean red green blue | spread | coarse | fine | top, middle and low third (luma or blue) |
| --- | --- | --- | --- | --- | --- | --- |
| stone over the mantel | ours | 85.8 55.8 37.7 | 22.7 | 13.9 | 17.9 | red 72 86 98 |
| | S1e | 85.8 61.8 45.4 | 21.7 | 12.7 | 15.5 | red 71 80 105 |
| stone under the mantel | ours | 78.6 51.6 36.4 | 17.2 | 11.2 | 13.0 | red 73 76 86 |
| | S1e | 70.2 50.7 34.0 | 20.6 | 12.6 | 15.9 | red 66 76 70 |
| the panes with their bars | ours | 32.0 74.3 115.4 | 32.0 | 12.3 | 29.8 | blue 115 110 121 |
| | S1e | 29.7 75.6 115.5 | 32.7 | 12.6 | 28.7 | blue 125 118 104 |
| the wall by the left drape, over the tree | ours | 183.1 150.0 118.9 | 9.8 | 5.1 | 4.7 | red 177 184 188 |
| | S1e | 179.6 143.8 109.7 | 11.0 | 9.7 | 2.7 | red 167 178 192 |
| the wall under the window | ours | 149.4 120.5 97.0 | 8.7 | 6.4 | 4.4 | red 157 150 142 |
| | S1e | 146.5 123.2 102.3 | 19.0 | 14.7 | 14.5 | red 153 148 140 |

The box under the window in S1e holds something dark that I could not keep out (its tenth hundredth is 92 where
ours is 113), so its spread there is not the plaster's alone.
