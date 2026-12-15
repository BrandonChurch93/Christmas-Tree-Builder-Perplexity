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

## The panes' fall (Decision (265) point 3, one drawing, kept)

`roomSettings.living.outside.nightFall: { head: 1.68, sill: 0.19 }`: the night's light at the head of the view
and at its foot, as shares of what the rest gives, even between; the last thing done to the night's sheet. The
flakes, the mirrored lights and the room's share of the window's light are not touched.

Four reads set the two numbers (head, sill: blue by thirds from the head down, hero lens, lit): 1.5 and 0.5 gave
127.0 113.8 115.7; 1.65 and 0.18 gave 127.6 110.5 106.7; 1.72 and 0.2 gave 130.5 113.3 109.7; 1.68 and 0.19
gave 128.9 111.8 108.1 and stand.

MEASURED against the conditions, hero lens, lit, the box on the panes with their bars:

| line | bar | now | before | approved |
| --- | --- | --- | --- | --- |
| top third less low third, blue | 14 to 28 | 20.8 | -6.4 | 20.1 |
| top third | within 8 of 124.6 | 128.9 | 114.9 | 124.6 |
| middle third | within 8 of 117.5 | 111.8 | 110.1 | 117.5 |
| low third | within 8 of 104.5 | 108.1 | 121.3 | 104.5 |
| the box's mean | each within 3 of before | 32.3 74.9 116.2 | 32.0 74.3 115.4 | 29.7 75.6 115.5 |
| spread, coarse, fine | within 4 of the approved's | 32.6 13.1 30.0 | 32.0 12.3 29.8 | 32.7 12.6 28.7 |

Told, no condition: the tree dark, ours 128.6 110.9 106.8, approved S1-bare 127.6 118.1 104.3; lamps out, ours
127.8 110.2 107.3, approved S1-out 119.2 117.8 106.7.

The like boxes that are not the panes' (stone over and under the mantel, the wall by the drape, the wall under
the window): each mean, spread and third stands where it stood, to the tenth.

The five proof pictures of room-cost.md, drawn the same way, now hash: the hero lens lit 1d548ea9ddaf34c6, the
tree dark 6b36fc6080a3f203, lamps out c80f71e9d9323cd9, film frame 270 bc9adf979e4d5281, film frame 1800
000d4b661e5f4003. No test pins a picture of the room's real look; none was restated.

The fire off and the snow off, one picture at the hero lens (still, scene blockout, switches both off, look=all,
960x540, opened): the firebox dark with no flame and no glow on the hearth, the candles lit, no flake at the
window, the night and the mirrored lights there. Nothing wrong seen.

## The wall's fall toward the ceiling (Decision (265) point 4, one drawing, kept)

`roomSettings.living.baked.wallFall: { ceiling: 0.79, reach: 0.6 }`: the plaster walls' whole light, in every
state, falls evenly from its own level 0.6 m under the ceiling to 0.79 of it at the ceiling. One line in the
room's text, on the plaster's kind and on upright faces only, after the baked layers and the fill are summed.
Two reads set the pair: 0.8 and 1.0 m gave 165.1 175.6 182.5 with the mean down 8.6 (thrown out); 0.79 and
0.6 m stand.

MEASURED against the conditions, hero lens, lit, the box on the wall by the left drape (red by thirds from the
top):

| line | bar | now | before | approved |
| --- | --- | --- | --- | --- |
| low third less top third | 18 to 32 | 19.5 | 11.4 | 24.8 |
| coarse | 7 to 12 | 8.0 | 5.1 | 9.7 |
| the box's mean | each within 5 of before | 179.1 146.1 115.4 | 183.1 150.0 118.9 | 179.6 143.8 109.7 |
| thirds | told | 168.5 180.7 188.0 | 176.8 184.2 188.2 | 167.5 178.6 192.3 |

Told, no condition. The same box, the tree dark: now 147.2 159.3 160.1, before 155.7 163.0 160.3, approved
S1-bare 143.7 154.2 162.1. Lamps out: now 137.5 151.7 167.6, before 146.1 155.4 167.8, approved S1-out 148.6
161.6 179.7; the box's mean with lamps out stood 156.5 124.2 88.6 and stands 152.4 120.5 85.6 where the
approved's is 163.4 126.4 93.7, so it lies further under there. The wall under the window, red by thirds: lit
156.8 149.5 141.8 (approved 152.5 148.0 139.3), the tree dark 128.5 122.1 115.4 (113.1 113.9 108.2), lamps out
148.4 138.5 128.6 (146.0 140.1 129.8); it lies under the reach and did not move in any state.

The like boxes that are not the wall's (stone over and under the mantel, the panes): each stands where it stood,
to the tenth.

It lies over the corner shade the fill takes (fillOnPlaster.corner, corner.dark and corner.reach). The older
read in that test's note (the plaster right under the ceiling over the plaster 110 to 140 px under it, 0.636
lit against the approved's 0.60) was NOT taken again; by the fall it must now stand lower (REASONED).

The five proof pictures now hash: the hero lens lit 5dd633cbb1727a2b, the tree dark 904d6f43eb9e1442, lamps out
070c7c29aa17827a, film frame 270 a5dd7223de034e2e, film frame 1800 2b28856154c44bd5.

The title of the haze's test in tests/room-window.test.ts says now that the rule's clamp holds the haze at none
(Decision (272) point 2); no line of the test changed.

## Two reads owed after the wall's fall (Decision (274) points 2 and 3), Dec 14

The corner shade's own read, taken again as its test's note takes it (right of the tree's top, the plaster 5 to
25 px under the ceiling's line over the plaster 110 to 140 px under it, in display light, hero lens, from the
pictures held; no new drawing): lit 0.494 (before the fall 0.635, approved 0.599), the tree dark 0.460 (0.605,
approved 0.635), lamps out 0.425 (0.562, approved 0.529). The fall lies over the shade and the pair now reads
under the approved's in all three. The number is written into the test's note; the pair was not moved.

The step on the side walls where the baked room ends and the far half's one level begins, lamps out (new view
far-out of room:views: from beside the tree straight at the far wall; before is the same view with
uWallFall=1,0.6). Read 10 to 18 px under each wall's top and at mid height, the red of the far side over the
red of the baked side. A first read of the left wall's far side lay on the ceiling's far edge and not on the
wall (it gave 1.31 before and 1.52 now) and is struck; these stand:

| place | before the fall | the fall on the room alone (9ddc565) |
| --- | --- | --- |
| left wall under the ceiling, display levels | 1.44 (49.9 34.6 22.9 against 72.0 61.6 64.0) | 1.72 (41.8 28.5 18.3 against 72.0 61.6 64.0) |
| right wall under the ceiling, display levels | 1.27 (53.1 46.7 51.8 against 67.4 57.6 59.8) | 1.51 (44.8 39.1 43.5 against 67.4 57.5 59.8) |
| left wall under the ceiling, scene light | 1.52 | 1.85 |
| right wall under the ceiling, scene light | 1.26 | 1.52 |
| left wall at mid height, display levels | 1.40 | 1.40 |
| right wall at mid height, display levels | 1.14 | 1.14 |

So the step stands as it stood at mid height and grew in the 0.6 m under the ceiling: the fall is laid on the
baked room and the far half's level takes none of it.

## The hero lens at Dark and at Bright (Decision (274) point 4), Dec 14

room:views, view hero, look=all, 1600x893, --lamps 8 and --lamps 100, at head 7258818; Evening is the hero
picture of the wall's fall. Display levels.

| place | Dark (8) | Evening (62) | Bright (100) |
| --- | --- | --- | --- |
| whole picture's mean | 61.2 48.3 38.5 | 81.9 63.5 49.5 | 102.5 80.7 62.9 |
| share at 250 or over in any colour | 0.010 | 0.019 | 0.021 |
| share under 6 in all three | 0.146 | 0.017 | 0.011 |
| wall by the left drape | 154.6 122.4 87.7 | 179.1 146.1 115.4 | 214.4 182.7 151.9 |
| left case's shelves (row 138's box) | 9.2 5.6 5.6 | 30.1 19.9 15.0 | 49.8 34.3 25.0 |
| left case's cupboard | 4.0 3.0 3.7 | 20.5 14.6 12.6 | 34.0 26.7 23.1 |
| right case's shelves | 21.2 12.7 10.9 | 32.5 20.4 15.3 | 50.3 32.8 23.2 |

By the builder's eye: at Dark the left bookcase falls to near black (row 138's lamps-out fault met at Dark, the
rule's lamp fill falling with the lamps); at Bright nothing fails. At Dark the flame stands small and narrow
(505 dots of white body against 6052 and 6155): its breadth, height and licks go by the lamps from the
lamps-out form to Evening's (setFire in living.ts). No approved picture stands at either setting.

## The step's mend and the corner's drawing (Decisions (278) and (281)), in private on Dec 14, not committed here

The step's mend: the walls' fall is taken once as a share (wallFall) and given alike to the baked room, where
its line stood, and to the far half's one level. The line itself is not moved after the far half's mix, since
candle light is added between the two. With the pair as it stands (0.79 over 0.6 m), view far-out, read on the
wall: left 1.48 in display levels (1.44 before the fall) and 1.54 in scene light (1.53); right 1.28 (1.27) and
1.26 (1.26); mid height 1.40 and 1.14, the same. At the hero lens the tree dark is the same to the byte; lit
219 dots differ (greatest step 9) and lamps out 107 (greatest 5), in 23 small places on the tree (REASONED: the
balls mirror the far half's upper walls).

The corner's drawing, hero lens lit, look=all, 1600x893. The bars: the corner's read 0.55 to 0.65, the box by
the left drape low less top 18 to 32, coarse 7 to 12, its means within 5 of 179.1 146.1 115.4.

| read | corner share | fall | corner's read | low less top | coarse | means |
| --- | --- | --- | --- | --- | --- | --- |
| head | 1 | 0.79 over 0.6 m | 0.494 | 19.5 | 8.0 | 179.1 146.1 115.4 |
| 1 | 0.4 | 0.79 over 0.6 m | 0.643 | 14.3 | 5.6 | 181.1 148.0 117.2 |
| 2 | 0.4 | 0.70 over 0.75 m | 0.597 | 17.7 | 6.5 | 175.9 142.9 112.5 |
| 3 | 0.4 | 0.66 over 0.75 m | 0.564 | 19.5 | 7.1 | 174.5 141.6 111.3 |

Read 3 holds all four, each thinly. With it: the tree dark reads 0.578 (approved 0.635), lamps out 0.364
(approved 0.529; with lamps out there is no fill to ease and the deeper fall works alone); the box with lamps
out stands at 145.6 114.3 80.6 (head 152.4 120.5 85.6, approved 163.4 126.4 93.7). The upright corner of the
left wall by the case (view leftwall) stands 151.3 124.7 110.0 against 181.9 154.7 138.4 further off, as at
head. The step with read 3's pair: left 1.51 in display levels on 1.44 before the fall (0.07 greater, 0.05
allowed) and 1.55 on 1.53 in scene light; right 1.29 on 1.27 and 1.26 on 1.26. The lead rules which stands.

## The pair follows the lamps (Decision (283)): committed with the step's mend and the corner

The lead's order: the corner's pair (0.66 over 0.75 m) whole at the evening setting and above, the older pair
(0.79 over 0.6 m) with the lamps out, each number on the straight line between by the lamps' level (wallFallAt
in living.ts, the same line the fire and the tree's share run on). The share is still taken once, so the baked
room and the far half take the same. The step's bar stays in display levels at 0.05 and holds, since with the
lamps out the pair is the older one.

By hash, all four as the lead named them: the hero lens lit is read 3's picture (d0d87531752ee7e6); the tree
dark is read 3's (44eea674d0270f06); lamps out is the step's mend alone (8931f4cba35084d1); the view far-out
with lamps out is the step's mend alone (8873dd8648d9fe6a), so the step stands 1.48 on 1.44 left and 1.28 on
1.27 right, and with lamps out the corner's read stays 0.425 and the box 152.4 120.5 85.6.

Told, no condition. At Dark (lamps 8), hero lens: the corner's read 0.438 (0.430 before), the box by the left
drape 154.5 122.3 87.7, thirds 140.1 153.7 168.2. At Dark in the new view far (the far wall straight on, lit,
--lamps 8): left wall under the ceiling 54.3 38.2 26.1 against 71.1 59.4 59.5, red 1.31, mid height 1.22;
right wall 56.9 48.1 49.8 against 66.1 55.1 55.1, red 1.16, mid height 1.07.

The five proof pictures now hash: the hero lens lit d0d87531752ee7e6, the tree dark 44eea674d0270f06, lamps out
8931f4cba35084d1, film frame 270 2c702aaed4aed3f6 (47813 dots moved, greatest step 12), film frame 1800
e48f62aed5bf9ef7 (2759 dots, greatest step 3).

Open, not chased (the held point of Decision (274) point 5, after row 138): with the lamps out the wall stands
under the approved, the box's mean 152.4 120.5 85.6 against 163.4 126.4 93.7 and the corner's read 0.425
against 0.529.

After the merge of main at d9c0d88 (ea6bb82), read at 1:00 PM MT, Dec 14: the hero lens lit hashes
f62f8390a4cc21d8 and lamps out 742432050e814c03 (look=all). Against e32922a's pictures 79,451 and 78,793 dots
differ: main's fir, not the room. No proof is restated on these before the 41st batch stands on main.

## The fire at Dark (Decisions (278) point 5 and (296))

A room at Dark (lamps 8) keeps Evening's fire. The law stands in one place, `fireBurns` in living.ts: whole from
the Dark stop upward (`layers.fire.wholeFromLamps`, 0.08); up to the level the film holds the lamps at for its
lights out (`layers.fire.lowUpToLamps`, 0.0186: 0.03 of evening's 62) the line the fire ran on before, to the
digit; straight between the two in the lamps' own light. The tree's share and the candles stay on their own lines.

Read on ea6bb82 (hero lens, look=all; film frames at 4 samples), before against after:

- Evening the same to the byte (f62f8390a4cc21d8), lamps out the same to the byte (742432050e814c03), film
  frames 1800 and 1830 the same to the byte (ee89093572947597, 1039a815f4b38808).
- Dark: the flame's white body 5976 dots (505 before; Evening 6052). The picture hashes 84a65be2d2d034f8 (was
  a7b466d1b0cb40bb). The left case 19.0 13.0 11.4 and 12.4 11.2 11.6 (15.9 11.6 11.0 and 9.3 9.6 11.0 before);
  the share of the frame under 6: 0.039 (0.054).
- What moves in the film: S19's going down (frames 1681 to about 1720: the fire holds whole until the lamps pass
  slider 8 near frame 1711, then sinks to its low line by about 1717) and frame 944 of S10 (lamps at half: the
  fire whole where it stood 0.379 of the way).

A first form, a straight line from 0 to the Dark stop, was thrown back: the film's lights out holds slider 1.86
and not 0, and its low fire would have stood 0.130 of the way to Evening's (0.007 before).

## The read at 50, 600 and 800 bulbs (row 154's plain share; decision 338 point 6)

Taken on a private join of 4ccbba9 with origin/agent/film-plan at 70b4dd8, nothing pushed from it. Hero lens,
look=all, 1600 by 893, time 0, one take each. Mean red green blue of 255; in brackets the share of dots with any
of the three at 250 or over. The join draws the first view's lens a little tighter and about 30 dots higher than
this branch does (the film builder's frame by what the tree carries), so the boxes, which were left where they
stand on this branch, lie about 30 dots lower on their things; each was looked at drawn and lies inside its thing,
but for the wall by the left drape, which caught a branch tip and was moved to 1045,70 to 1120,170.

| box | lit 50 | lit 600 | lit 800 | out 50 | out 600 | out 800 |
| --- | --- | --- | --- | --- | --- | --- |
| whole frame | 68.3 52.5 42.3 (1.64%) | 82.2 64.4 49.9 (2.25%) | 86.0 67.8 52.3 (2.59%) | 19.0 18.2 20.6 (0.11%) | 58.9 47.7 38.8 (0.67%) | 68.7 55.5 44.0 (0.97%) |
| stone over the mantel | 96.2 62.2 40.8 | 97.3 63.2 41.6 | 97.7 63.6 41.9 | 12.6 9.9 11.7 | 69.6 45.7 30.2 | 84.6 56.2 36.0 |
| stone under the mantel | 74.2 47.3 32.3 | 79.8 52.5 36.5 | 81.8 54.3 38.0 | 16.6 11.3 11.8 | 100.7 70.8 47.3 | 119.0 85.7 57.2 |
| window panes with bars | 29.7 67.3 104.3 | 32.0 69.1 105.6 (0.20%) | 32.9 69.7 106.1 (0.25%) | 25.6 64.4 102.1 | 29.3 67.0 104.1 (0.20%) | 30.7 68.1 104.9 (0.25%) |
| wall by the left drape (moved) | 145.9 115.2 91.4 | 164.2 131.9 103.4 | 169.9 137.2 107.4 | 24.5 18.4 15.6 | 140.0 109.2 76.9 | 162.1 129.3 92.4 |
| wall under the window | 104.4 81.9 66.5 | 124.5 97.9 77.5 | 130.8 103.2 81.2 | 17.9 15.1 15.9 | 104.9 79.5 58.3 | 125.2 96.1 70.2 |
| wall by the right case's stile | 136.2 106.8 83.8 | 153.4 122.5 94.3 (0.67%) | 159.3 128.4 98.3 (0.90%) | 13.9 9.6 6.9 | 107.1 81.2 53.5 (0.58%) | 129.4 100.6 67.1 (0.87%) |
| right shelves | 31.8 18.6 10.3 | 42.8 25.5 14.1 | 46.4 27.9 15.5 | 4.7 3.0 2.8 | 39.0 22.6 12.9 | 49.3 29.4 16.8 |
| right cupboard | 22.6 16.0 10.6 | 36.9 27.3 17.7 (0.07%) | 41.5 30.8 20.2 (0.11%) | 5.5 4.5 4.3 | 43.4 32.8 21.8 | 54.8 41.7 27.7 (0.07%) |
| left shelves | 24.0 15.8 12.3 | 27.9 18.6 13.9 | 29.3 19.6 14.5 | 3.3 3.3 5.1 | 14.2 10.1 9.0 | 18.3 12.9 10.5 |

Where no share is written it is 0.00%. The dots at 250 or over in the stile's strip, the panes and the cupboard
are bulbs and their glints in the glass, not the surface. Counted over the frame (1,428,800 dots): the fire's
mouth 13,524 to 13,559 lit and 895 out at every count; the candles 6,697 to 6,836 lit; the tree's own box 1,047,
9,327 and 13,173 lit; the skirt and gifts' box 0, 0 and 956 lit and 0, 0 and 591 out; nowhere else does a count
move with the bulbs. The 956 lie on the skirt's near left part and stand at 251.5 217.8 178.9: red alone at the
top, no dot white, the folds still read. On the moved wall box the brightest single dot is 163, 183 and 190 lit.

By eye, at 800: nothing of the room burns; the plaster right of the tree is the lightest surface and holds its
grade; the skirt's left part is the one thing near the top. With lamps out at 800 the right half reads nearly as
with lamps lit and the right case stands above its lit level (49.3 against 46.4), the ruled thing.
By eye, at 50: lamps lit the room is whole. Lamps out the right two thirds still read as a room (window, drapes'
edges, chair, the firebox, the gifts, faint spines in the right case); the left case and its cupboard are a
black field (3.3 3.3 5.1) and the stone over the mantel is near it (12.6 9.9 11.7).

Not run on the join: the tests, determinism, any other view. tests/room-living.test.ts holds no strength for a count.

## The firebox's brick against the approved, in my boxes (told in decision 338 point 9)

Hero lens of this branch, look=all, lit. The far cheek (the bright brick right of the flames; approved 520,492 to
587,655, ours 548,515 to 608,650): approved 213.2 128.0 42.6; ours 230.8 151.8 54.9 at time 0, 220.5 137.8 47.2
at 1.7 s, 227.6 147.1 52.2 at 3.3 s, 227.4 146.4 51.7 at 5.9 s. The back under the head (approved 400,490 to
503,513, ours 408,517 to 495,542): approved 72.4 32.5 8.2; ours 73.8 30.2 4.6. The level is one number
(fire.onBrick, 2, the share of the fire's light the firebrick gives back). It is not at an end, but in these
boxes the cheek already stands at or over the approved, so it has nothing left to give there.

## The plaster with the lamps out, read again after the right case's shelves (decision 338, held point)

Asked: is the plaster's level with the lamps out one number. Read in numbers only, hero lens, look=all, 1600 by
893, on the renders of the right case's third drawing (38f8432); no drawing was made for it.

| place | ours | approved S1-out | scene light wanted (display levels to 2.2, reasoned) |
| --- | --- | --- | --- |
| the wall under the window, red by thirds (as read before, not again) | 148.4 138.5 128.6 | 146.0 140.1 129.8 | about 1.0 |
| the box by the left drape (as read before, not again) | 152.4 120.5 85.6 | 163.4 126.4 93.7 | about 1.17 |
| right of the right case under the ceiling (columns 880 to 905, rows 110 to 170) | 87.7 63.6 40.5 | 122.5 92.9 66.3 | about 2.1 |

The same strip right of the case reads 135.2 on 150.2 lit and 121.7 on 141.4 with the tree dark.

It is not one number: three places want three lifts, and the shortfall grows toward the ceiling and toward the
corner by the case, which is the shape of the wall's fall and the corner's shade with the lamps out. Both are
closed. The level itself rides the tree's bulbs (the box by the drape read 24.5, 140.0 and 162.1 red at 50, 600
and 800 bulbs on the join above). Nothing was built. It waits for after release A, to be read again once the
release's bulbs stand on main.

Two boxes drawn first for this read lay on the approved's drape and on its branches and were thrown out.

## The fire's pool on the boards, read at abb7ef5 on Dec 14 before its first drawing (Decisions (374) point 6 and (402))

Hero at its own lens, 1600 by 893, look all, lamps 62, beside the approved S1e brought to 1600 by 893 (LANCZOS),
the same boxes on both, light as the picture stores it brought to linear. Ours / the approved:

- before the hearth, box 380,810 to 560,890: mean 0.2575 / 0.2033; 95th 0.5147 / 0.6334.
- the dark boards between the hearth and the gifts, box 600,810 to 780,890: mean 0.0414 / 0.0224. With the tree's
  share of the mirror at nothing the box reads 0.0269: the tree's glints and wash are 0.0145 of it.
- the streak across rows 835 to 865, smoothed over 9 columns: width at half its peak 142 columns / 47; its peak
  0.333 at column 457 / 0.666 at column 477.
- lamps out (the view `out` beside S1-out): mean 0.0249 / 0.0197; 95th 0.0652 / 0.0811; dark boards 0.0193 /
  0.0123; width 132 / 18; peak 0.030 / 0.121.

The layers, read by drawing each alone: the fire's one point in the boards' broad gleam is 0.227 of the 0.2575
before the hearth; the mirror's fire body at 0.3 is 0.020 of it, 120 columns wide at half its peak 0.035.

The corner lens (the views `corner`, `corner-out`, `corner-bare`, look all, 1600 by 893), the box of
`pipeline/rooms/patches.py` named floor in front of the hearth, ours / the approved: lit 0.123 / 0.146, lamps out
0.014 / 0.018, the tree bare and dark 0.111 / 0.155. The streak's middle stands at column 489 in the approved and
at 427 in ours, so the approved's box begins 41 columns left of its streak and ours on the streak's middle: where
a box is laid on the streak sets its number.

390 by 844 (the app's window, one lens at ratio 1 and 2), box 34,390 to 182,446 before the gifts: crawl 3.70 in
100 with the mirror for 3.55 without, 1.043 times.

## The fire's pool on the boards, its two drawings read on Dec 14 (Decisions (402), (403) and (404))

The mend: the fire's gleam on the boards has a share of its own, a constant of the floor's text (`FLOOR_POOL`, no
uniform, no row added), and the mirror's fire body, drawn tall, carries the streak. floorGloss and
floorGleamNarrow stay. No bake. The first drawing: the broad share 0.2, the body 6, wide 0.075, tall 0.6. The
second, which is the kept one: the broad share 0.28, the rest the same. The pool is closed for release A.

The same lens and boxes as the section above. abb7ef5 / the first / the second / the approved:

- lit, before the hearth: mean 0.2575 / 0.1911 / 0.2051 / 0.2033; 95th 0.5147 / 0.5988 / 0.6081 / 0.6334.
- lit, the dark boards: 0.0414 / 0.0390 / 0.0392 / 0.0224.
- lit, the streak: width at half its peak 142 / 49 / 49 / 47 columns; peak 0.333 / 0.538 / 0.548 / 0.666 at
  column 457 / 474 / 474 / 477.
- lamps out: mean 0.0249 / 0.0249 / 0.0267 / 0.0197; 95th 0.0652 / 0.0951 / 0.1005 / 0.0811; dark boards 0.0193 /
  0.0191 / 0.0191 / 0.0123; width 132 / 39 / 39 / 18; peak 0.030 / 0.073 / 0.076 / 0.121. The second's cost
  against the first: the mean 0.0018 and the 95th 0.0054 further over the approved. Weighed by the lead against
  the lit gain and taken.
- the tree's half on both drawings: crawl in box 600,826 to 1000,890 with one lens at both sizes 2.93 in 100 for
  2.91 as the boards stood before the mirror, 1.005 times; red over blue of the brightest twentieth by the gifts 3.81.
- Low's first view is byte for byte Low of 5a64a64 on both drawings.

The corner lens, the box of `pipeline/rooms/patches.py` named floor in front of the hearth, abb7ef5 / the first /
the second / the approved: lit 0.123 / 0.102 / 0.107 / 0.146; lamps out 0.014 / 0.015 / 0.016 / 0.018; bare 0.111 /
0.091 / 0.097 / 0.155. That box sat on the old pool's place and lies beside the streak now.

The corner lens with a box laid alike on both pictures (rows 795 to 857 of 1600 by 893, from 9 columns left of the
streak's middle to 215 right of it; the approved's middle at column 489): the approved 0.128 lit and 0.139 bare
(the 0.135 told for the bare on the day before this read was not reproduced). Ours laid at middle 432: the first
0.115 lit and 0.105 bare, the second 0.121 and 0.111. Ours laid at middle 427: the first 0.126 and 0.116, the
second 0.132 and 0.122 (abb7ef5 at 427: 0.139 and 0.127). The box moves by 0.011 in five columns, more than the
0.006 between the two drawings: it is no firm measure between two near drawings. The bare ends nearer with the
second at both layings.

THE GAP THAT STAYS, named and not opened: the streak's sides run straight and even where the approved's are broken
at the joints; the boards beside the streak are still under the approved's glow; lamps out the streak is about
twice as broad as the approved's and fainter at its peak, on boards lighter than those of S1-out.

## The panes at the first view against S1e (Decision (430) point 6a, the read, nothing built)

READ, no drawing. The pictures: ours at the page's first view (1600 by 893, the app window's frame with the
sheet's place empty, look all, lamps 62, High, head f5eecbc, the room's code the same as on this head), ours at the
hero lens (same size and look), ours Low at the first view, ours lamps out at the hero lens, and the approved S1e
and S1-out at their own 2752 by 1536. Ours are brought to 2752 wide before measuring, so a pane is as broad in
each: 96 px in S1e, 95 at the hero lens, 99 at the first view. The boxes are the glass alone, 7 px inside each
pane's edge, no bar in any; 12 panes of S1e, 16 of ours at the hero lens, the 12 that show at the first view.
The tool is scratch (`/tmp/bx/panes.py` and beside it), not in the tree.

MEASURED, S1e / ours first view / ours hero lens:

- the glass's colour, mean of 255: 28.4 81.3 127.4 / 28.7 74.2 119.7 / 31.1 78.0 124.2.
- level (mean of the three), middle: 74.0 / 69.0 / 72.3; its tenth 53.3 / 50.3 / 52.7; its ninth 106.3 / 100.3 /
  106.0.
- the blue alone, middle: 124 / 116 / 121. Blue over red: 4.49 / 4.16 / 3.99. How pure the colour (greatest less
  least over greatest), middle: 0.816 / 0.822 / 0.815.
- the night without its flakes, scene light, middle: 0.0651 / 0.0543 / 0.0600; darkest tenth 0.0374 / 0.0299 /
  0.0334; brightest tenth 0.1073 / 0.1009 / 0.1087. The approved's own three (S1e, S1-bare, S1-out) run 0.0651 to
  0.0678 in the middle.
- pane by pane, the night's middle: S1e 0.051 to 0.098; ours first view 0.031 to 0.120, the lightest the upper
  right pane, 1.22 times the approved's lightest, the darkest at the sill.
- flakes in 10,000 px: 28.3 / 31.3 / 30.2 (the approved's three 26.5 to 28.3). Middle size 18 / 18 / 19 px. Cover
  8.48 / 8.96 / 8.94 per cent.
- a flake's peak over the night around it, middle: 8.4 / 10.6 / 9.4; ninth 15.3 / 21.1 / 19.0.
- a flake's edge (steepest step in one px over its rise): 0.51 / 0.49 / 0.47. Long over broad 1.36 / 1.26 / 1.25.
- the night's grain off the flakes: 0.233 / 0.138 / 0.134. Faint flakes in 10,000 px: 30.9 / 16.7 / 18.7.
- the pale line at a pane's left side, read across each upright bar between two panes (the middle light of the
  panes' middle three fifths by height, 8 bars in each, 12 at the hero lens): its peak over that pane's inside,
  middle 9.18 / 7.77 / 5.82 (S1-out 8.73); its colour 139 200 238 / 109 188 234 / 100 171 215; its breadth 4 / 4 / 3
  px; the bar's breadth 6 / 8 / 8 px. The pane's right side over its inside: 0.92 / 1.47 / 1.14 (S1-out 1.05).
  A first read of the rim by a mask of the blue (the glass's outer 5 px over its inside, 0.96 / 1.45 / 1.26) was
  wrong and is withdrawn: the mask lost the approved's pale line and found 5 of its 12 panes.

Lamps out, hero lens, S1-out / ours: level middle 75.7 / 72.3; blue 122 / 121; blue over red 3.68 / 4.01; night
0.0678 / 0.0600; peak 8.8 / 9.4; grain 0.192 / 0.133. Low at the first view: level 69.3, blue 115, night 0.0555,
peak 10.6, grain 0.209.

WHAT THE NUMBERS SAY: the glass is not lighter and not bluer than S1e's. It stands a little under it in level
(0.83 times in scene light at the first view) and in blue. The flakes are no larger and no sharper at the edge.
The pale line at a pane's left side is no brighter than the approved's. What does differ: the flakes stand a
quarter higher over the night and there is a tenth more of them; the night between them is smoother, with 0.59 of
the grain and 0.54 of the faint flakes; the upper right pane is lighter than any of the approved's; a pane's right
side stands at 1.47 times its inside where the approved's stands at 0.92. By the rule named before the read nothing is built.
CORRECTED after a read across the bars, each side of a pane by itself (mail 192): there is no line at a pane's right
side, in the approved or in ours; the 1.47 above was the bar's own soft edge in the box. The pale line stands at a
pane's left, head and foot. The peak next to the bar over the pane's inside, S1e / ours: left 8.23 / 7.77, head 1.65
/ 8.31, foot 2.70 / 4.90. The approved's line is strong at the left alone; ours is as bright at the head and foot.

## The left third with the lamps out against S1-out (Decision (430) point 6b, the read, nothing built)

READ, no drawing. Ours: the tool's view `out` (the page's own first frame, 1600 by 893, look all, the lamps out,
the tree lit, High) on 277834c, and the view `hero` the same way for the lit side. The approved S1-out and S1e
brought to 1600 wide. Since 57d4d8f (the first view stands nearer, in main) that frame lies close to the
approved's; the pictures taken before it (the "hero lens" of the panes' read above) stand a little farther off.
Boxes laid by the things in them, drawn on picture 552. Scene light, the box's mean.

| box | S1-out | ours out | ours over S1-out | out over lit, approved | out over lit, ours | ours over S1e, lit |
| --- | --- | --- | --- | --- | --- | --- |
| books, the upper shelves | 0.0056 | 0.0027 | 0.49 | 0.54 | 0.43 | 0.61 |
| books, the lower shelves | 0.0055 | 0.0028 | 0.52 | 0.47 | 0.42 | 0.58 |
| cupboard doors | 0.0033 | 0.0028 | 0.83 | 0.61 | 0.61 | 0.83 |
| stone over the mantel | 0.0349 | 0.0337 | 0.97 | 0.42 | 0.35 | 1.16 |
| the mantel's face | 0.0522 | 0.0285 | 0.55 | 0.68 | 0.46 | 0.80 |
| stone under the mantel | 0.0313 | 0.0570 | 1.82 | 0.77 | 1.24 | 1.13 |
| stone, the left jamb | 0.0279 | 0.0356 | 1.28 | 0.53 | 0.65 | 1.05 |
| brick at the back | 0.0203 | 0.0137 | 0.68 | 0.06 | 0.06 | 0.75 |
| boards before the hearth | 0.0158 | 0.0213 | 1.34 | 0.10 | 0.13 | 1.04 |
| boards under the case | 0.0030 | 0.0007 | 0.23 | 0.73 | 0.11 | 1.57 |

Colours of 255 with the lamps out, S1-out / ours: the mantel's face 85 52 38 / 55 37 27; stone under the mantel
60 41 28 / 81 55 36; stone over it 63 45 36 / 63 41 27; boards under the case 13 9 7 / 5 2 1.

Whose light it is, ours with the lamps out, two reads in numbers (the same view with the window's light at none,
and with the strand taken off the tree): the share of a box's light each takes away. Stone over the mantel: the
window 0.22, the strand 0.94. The mantel's face 0.30 and 0.89. Stone under the mantel 0.10 and 0.98. The books
0.44 and 0.76. Boards under the case 0.16 and 0.70. The two shares sum to more than one in every box off the fire
(by 0.07 to 0.20), so they are not on one line; REASONED, not measured: the grade's foot takes more from a darker
picture. The fire's own share was not read: the tool's setting of the fire's and the tree's layers to none changed
no pixel.

WHAT THE NUMBERS SAY. The left third is not under the approved as one. With the lamps out the breast is lit by
the tree's strand nearly alone, and that light lies otherwise than in S1-out: the stone under the mantel and the
jamb stand over it (1.82 and 1.28 times), the mantel's face under it (0.55), the stone over the mantel with it
(0.97). The approved's breast falls to 0.42 to 0.77 of its lit self when the lamps go out; ours under the mantel
rises to 1.24. The books stand at half (the left case, closed, and as far under when lit). The boards under the
case are next to black, 0.23 of the approved's.

## The flakes and the grain: five reads in numbers for the window's mend (Decision (435) point 2)

Dec 14, about 10:36 to 10:43 PM MT. All MEASURED by the same boxes and the same tool as the panes' read above, at
the first view, lit, look all, 1600 by 893, the page's own frame, each a picture the tool wrote and no eye opened.
A read sets the surface's settings for one picture and builds nothing. None of these is a drawing and none is kept.

The bars: flakes in 10,000 px 26.5 to 28.3; a flake's peak over the night 7.56 to 9.24 in the middle, the ninth
nearer 15.3 than 21.1; grain 0.18 to 0.25; level, blue and purity within a twentieth of 69.0, 116, 0.822; the night
without flakes at or under 0.0678.

| read | flake | shares of the three sizes | light of the largest | fine snow (share, light) | streaks | flakes | peak | ninth | grain | faint | level | night |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S1e | | | | | | 28.3 | 8.4 | 15.3 | 0.233 | 30.9 | 74.0 | 0.0651 |
| head | 0.9 | 0.3, 0.45, 0.8 | 1 | 0.55, 0.15 | 60, 9, 0.5 | 31.3 | 10.6 | 21.1 | 0.138 | 16.7 | 69.0 | 0.0543 |
| 1 | 0.72 | 0.27, 0.405, 0.72 | 1 | 0.8, 0.19 | 60, 9, 0.5 | 30.1 | 9.2 | 20.1 | 0.164 | 24.4 | 69.0 | 0.0547 |
| 2 | 0.65 | 0.27, 0.405, 0.72 | 1 | 0.9, 0.16 | 60, 9, 0.8 | 25.0 | 9.3 | 19.0 | 0.174 | 28.6 | 68.7 | 0.0537 |
| 3 | 0.62 | 0.285, 0.43, 0.76 | 0.9 | 0.9, 0.19 | 60, 9, 0.9 | 27.0 | 8.8 | 17.2 | 0.177 | 29.2 | 68.7 | 0.0533 |
| 4 | 0.62 | 0.29, 0.44, 0.78 | 0.9 | 0.59, 0.22 | 90, 12, 0.9 | 27.8 | 8.1 | 17.2 | 0.154 | 21.5 | 70.0 | 0.0556 |
| 5 | 0.62 | 0.275, 0.415, 0.735 | 0.9 | 0.59, 0.32 | 60, 9, 0.5 | 33.3 | 7.4 | 15.7 | 0.141 | 17.5 | 69.0 | 0.0541 |

What the reads say. The flakes' bars are held together at read 4: the light down to 0.62 (three tenths, not the
fifth offered: at a fifth, read 1, the peak stood at the bar's edge only because fine snow was counted among the
flakes), the shares down by a thirtieth (the dimmer flakes drop out of the count by themselves), the largest size's
light at 0.9. The grain's bar is held by none of the five. The grain in this measure is the spread of the light off
the flakes, and it follows the count of the fine snow: at 0.9 of its cells filled it reads 0.174 to 0.177, at 0.59
it reads 0.154. Reads 1 to 3 laid 1620 to 1822 fine flakes in a square metre, and tests/room-window.test.ts holds
that count under 1200 (0.592 of the cells at 45 a metre): they could not have stood without that test moved, which
was seen only after read 3. Brighter fine snow does not serve (read 5): it is counted among the flakes (33.3) and
leaves the grain (0.141). The haze's streaks, deeper and finer, did not move the grain that the reads can tell
(read 4 against the count's own share). NOT reached: grain 0.18 inside the fine snow's count as the test holds it.
NOT run: any read at Low, Medium or lamps out with these settings; any read with more than 45 cells a metre.

## A known fault of the views tool (Decision (438) point 5)

Setting the fire's or the tree's layer to none through the tool's set word (`uFire=0`, `uTree=0`) changed no pixel
of the picture. The cause is not looked for. Nobody may trust that setting as a proof that a layer is off. The
window's layer (`uWindow=0`) and the strand (`--lights 0`) do answer.

## The window's mend as built (Decisions (435) point 2, (440) and (442))

Dec 14, about 10:47 PM MT. The drawing is read 3 of the table above with the haze's streaks left as kept (60, 9,
0.5). Read 3 set their depth to 0.9, and that breaks two bounds of the form in tests/room-window.test.ts: the
streaks no deeper than the drifts (0.85), and the haze at its most never over the whole night (the depth at or
under 0.589). The bounds were not moved. In the settings: flake 0.9 to 0.62; the three sizes' shares 0.3, 0.45, 0.8
to 0.285, 0.43, 0.76; the largest size's own light 1 to 0.9; the fine snow from 0.55 of its cells at a light of
0.15 to 0.9 at 0.19, 1822 in a square metre where 1114 lay. The test's pin of that count is restated from under
1200 to under 1900 on the lead's word. No text of a surface moved, no bake, the cells stay at 45 a metre.

MEASURED on the drawing as built, same boxes and tool, each ours a 1600 by 893 picture at look all:

| state | boxes | flakes in 10,000 px | peak, middle | peak, ninth | grain | faint flakes | level | blue | night without flakes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S1e | 12 | 28.3 | 8.4 | 15.3 | 0.233 | 30.9 | 74.0 | 124 | 0.0651 |
| first view, lit, before | 12 | 31.3 | 10.6 | 21.1 | 0.138 | 16.7 | 69.0 | 116 | 0.0543 |
| first view, lit, now | 12 | 27.6 | 8.5 | 17.5 | 0.173 | 29.5 | 69.3 | 116 | 0.0548 |
| first view, lamps out, now | 12 | 27.6 | 8.4 | 17.5 | 0.173 | 29.6 | 69.3 | 116 | 0.0548 |
| Low, lit, before | 16 | 29.1 | 10.7 | 21.3 | 0.125 | 13.9 | 69.7 | 116 | 0.0560 |
| Low, lit, now | 16 | 26.9 | 8.5 | 17.3 | 0.161 | 25.2 | 70.0 | 116 | 0.0562 |
| Medium, lit, now | 16 | 26.9 | 8.5 | 17.3 | 0.161 | 25.2 | 70.0 | 116 | 0.0562 |

Every bar is held but the grain's: 0.173 against 0.18, MISSED by 0.007 and taken there by the lead's word; not
rounded up. Low and Medium are the live page's own picture at that level, whose frame shows sixteen whole panes;
their numbers are by those sixteen boxes and are not the first view's twelve. Low and Medium read alike to the
last figure on the panes. NOT run: Medium before; lamps out before at this frame; the frame's time.
CORRECTED: the Low grain of 0.209 told in mail 190 was read by the first view's twelve boxes laid on the Low
picture, where they fall across bars. By the Low picture's own boxes it was 0.125.

THE WAY BACK, if the fine snow reads as static to the lead's eye (Decision (440) point 5), is read 4 of the table:
flake 0.62; shares 0.29, 0.44, 0.78; the largest size's light 0.9; fine snow 0.59 of its cells at a light of
0.22 (1195 in a square metre, inside the old pin). Read 4 also set the streaks to 90, 12, 0.9, which the same
bounds forbid; with the streaks as kept it is not read. As read: flakes 27.8, peak 8.1, ninth 17.2, grain 0.154,
faint flakes 21.5.

A rule taken from this night: a trial's numbers go through the room's own test file before the first read.

## The sash's pale line at a pane's head and foot (Decision (438) point 1)

Dec 14, about 10:45 to 11:06 PM MT. The line at a pane's left, foot and head was one colour. The approved's is
strong down the left side alone. Now the head's strip and the foot's keep a share of the left line's light
(`sash.edge.keeps`, head 0.3, foot 0.45). A strip's mark in the paint's mesh is 3 less its share and the paint's
text reads the share as 3 less the mark: one changed line of the text, no new uniform, rows 250.

MEASURED by the read across bars (the peak in the 5 px next to a bar over the pane's inside, the middle of the
bars), each ours a 1600 by 893 picture at look all, which the tool enlarges to 2752 wide before it measures:

| state | boxes | head | foot | left |
| --- | --- | --- | --- | --- |
| the approved: S1e, S1-out, S1-bare | 12 | 1.65, 1.84, 2.00 | 2.70, 1.77, 2.89 | 8.23, 8.40, 8.74 |
| the bars | | 1.4 to 2.4 | 1.7 to 3.1 | within a tenth of 7.77 |
| first view, lit, before the flakes' mend | 12 | 8.31 | 4.90 | 7.77 |
| first view, lit, now | 12 | 1.98 | 2.64 | 7.84 |
| first view, lamps out, before (aefd4b9) | 12 | 8.13 | 6.24 | 7.89 |
| first view, lamps out, now | 12 | 2.00 | 2.64 | 7.89 |
| first view, tree dark, now | 12 | 2.00 | 2.64 | 7.89 |
| Low, lit, before (aefd4b9) | 16 | 6.43 | 7.90 | 6.89 |
| Low, lit, now | 16 | 1.85 | 3.23 | 6.89 |
| Medium, lit, before (aefd4b9) | 16 | 6.43 | 7.90 | 6.89 |
| Medium, lit, now | 16 | 1.85 | 3.23 | 6.89 |

The three bars are held at the first view. The left side moved from 7.77 to 7.84 with the flakes' mend, not with
this one (read at the head's share of 0.27 on the new flakes: 7.84). At Low and Medium, the live page's own frame
with sixteen whole panes, the foot reads 3.23, over the first view's bar of 3.1; the bar was named at the first
view and no share was set by the Low picture. The head's share took four reads: 0.22 gave 1.45, 0.27 gave 1.51,
0.32 gave 2.19, 0.3 gave 1.98. The line's peak does not follow its share evenly: the page's tone makes a faint
line fainter than its share (REASONED from the reads, about the share to the power 1.2).
THE PROOF: with both shares at 1 the first view's picture is the same file to the byte as the head before
(aefd4b9), MEASURED by a compare of the two files.
NOT run: tree dark before at this frame; the closest view; the frame's time (no draw, no triangle, no read added).

The views tool's stop under `--level` stood at 15 s and bit three times this night on a busy machine (the tree
at rest only after six frames of the page, a frame near 4 s at a load of 3.8 on 2 processors). It stands at 60 s
now, the rest's own rule unchanged (Decision (400) point 4).

## The mantel's face: its own share of the tree's light (Decision (438) point 3)

Dec 14, about 11:14 to 11:22 PM MT. The beam takes the tree's light, the rule's point and its bounce together, by
a share of its own: `layers.tree.onMantel`, 1.94, a constant of the beam's text (TREE_ON_MANTEL) in the factor the
right case's share stands in. One number, one factor, no uniform, rows 250, no bake.

MEASURED in the ten boxes of the left third's read above, each picture at the view's own lens, 1600 by 893, look
all, the boxes laid as shares of each picture at its own size (nothing enlarged), scene light, ours over the
approved's:

| box | lit, before | lit, now | lamps out, before | lamps out, now |
| --- | --- | --- | --- | --- |
| mantel, its face | 0.80 | 0.91 | 0.55 | 0.94 |
| books, the upper shelves | 0.61 | 0.61 | 0.49 | 0.49 |
| books, the lower shelves | 0.58 | 0.58 | 0.52 | 0.52 |
| cupboard doors | 0.83 | 0.83 | 0.83 | 0.83 |
| stone over the mantel | 1.16 | 1.16 | 0.97 | 0.97 |
| stone under the mantel | 1.13 | 1.13 | 1.82 | 1.82 |
| stone, the left jamb | 1.05 | 1.05 | 1.28 | 1.28 |
| brick at the back | 0.75 | 0.75 | 0.68 | 0.68 |
| boards before the hearth | 1.04 | 1.04 | 1.34 | 1.34 |
| boards under the case | 1.57 | 1.57 | 0.23 | 0.23 |

The mantel's face in scene light: lit 0.0619 to 0.0704 beside S1e's 0.0771 (0.913); lamps out 0.0285 to 0.0493
beside S1-out's 0.0522 (0.944). The bars, 0.9 to 1.05 lit and 0.7 to 0.95 with the lamps out, are both held,
each by little: 0.013 over the lit bar's foot and 0.006 under the other's head. Two reads set the share: at 1.5
the lit read 0.86 and the lamps out 0.75; the lit one ruled. The nine other boxes stand to the last figure.
THE PROOF: with the share at 1 the first view's picture, lit, is the same file to the byte as fd826b4's. With
the lamps out that compare was NOT made (the picture for it failed to draw and was not taken again).
NOT run: Low and Medium; the closest view; the frame's time. A first pair of reads laid the boxes on pictures of
another frame (the visitor's photo, where the view's own lens was meant) and is thrown away.

Left and named for the quality hours (Decision (438) point 4): the stone under the mantel with the lamps out
(1.82), the left jamb (1.28), the boards under the case (0.23), the books at about a half (the left case, closed).
With them (Decision (445) point 4): the sash's line at a pane's foot at Low and Medium, 3.23 by the page's own
frame of sixteen panes, told and not met against the first view's 3.1.

## The worst fault of the room at the first view, lit: a read, no build (Decision (449) point 6)

Dec 14, about 11:31 to 11:40 PM MT, head 77eaa02. No drawing was made and no picture taken for it: the read is of
the pictures in hand, ours at the view's own lens, 1600 by 893, look all (the mantel's read, share 1.94), beside
S1e brought down from 2752 wide to 1600, the boxes laid by hand on each. Scene light unless a line says of 255.

By my eye, worst first, of what is the room's:

1. THE FIRE. The logs are a flat black shape with a thin lit top, under a flame that is one white body; the
   coals are an even bright orange sprinkle. S1e's logs show bark on their faces, lit dull orange from the coals,
   and its flame parts into tongues.
2. THE STONE. Squarer blocks, flatter faces, darker and wider joints; the jambs are coursed blocks.
3. THE GLASS'S WARM DOTS. The tree's lights mirrored in the panes are few round discs where S1e has many fine
   points in the shape of a tree.
4. The wall by the tree, the candles in tall glasses, the fir on the mantel: smaller, each named before.

MEASURED:

| what | S1e | ours |
| --- | --- | --- |
| logs' box (125 by 55 px and 150 by 55 px, by hand; it holds the flame's foot and the grate too): share under 0.005 | 2% | 29% |
| the same: middle light | 0.183 | 0.050 |
| the same: its dark part (under 0.05), share and mean colour of 255 | 31%, 69 31 12 | 50%, 31 15 8 |
| the same with the lamps out (S1-out): share under 0.005; middle light | 27%; 0.0121 | 60%; 0.0026 |
| fire's opening: white (all three of 255 at 235 or over) | 6.8% | 11.0% |
| the flame (light over 0.6): share of it with purity under 0.1 | 43% | 61% |
| stone over the mantel: joints (0.6 e-folds under the near mean), share of the box | 12.8% | 19.0% |
| the same: a joint's breadth along a row, middle and ninth tenth | 2 and 6 px | 2 and 10 px |
| the same: strong edges lying level or upright within 12 degrees (27% is no leaning) | 36% | 45% |
| the glass (both at 2752 wide, ours enlarged by the tool): warm spots, their middle breadth | 19, 4.1 px | 26, 6.4 px |
| the same: warm area as a share of the glass read (S1e 12 panes, ours 16) | 0.25% | 1.14% |
| the panes' night by rows from the head down | 0.077 0.079 0.055 0.074 | 0.094 0.069 0.054 0.049 |
| wall beside the star; under it; left of the star; under the window | 0.245 0.385 0.186 0.227 | 0.234 0.331 0.190 0.208 |

The panes do fall from head to foot by number (1.9 times); S1e's do not fall evenly, its third row is its
darkest. The wall by the tree is 0.86 to 1.02 of S1e's in these four boxes.

THE CAUSE of the logs' black faces, READ in living.ts: a log (kind 10) has the colour 0.05 0.035 0.025; it takes
the fire's light from the fire's one place, which stands 0.26 m over the slab and 0.08 m behind the hearth's
front, so a face that looks out at the room looks away from it; the top's tone begins only where a face leans up
by 0.3; the glow is on faces that lean down by 0.3 or more. A face that looks level out of the mouth has none of
the three. The coals that lie before and under the front log give it no light.

WHAT ONE DRAWING WOULD CHANGE (not built): a log's face that looks out of the mouth takes the coals' light as lit
bark, by one number (a share of the coals' level) and one factor in the log's own lines, a constant of the text,
rows 250, no bake. It would move the logs alone: at the first view lit, with the lamps out (by the coals' own
level) and at Low and Medium alike if the log's text is one at the three levels, which was NOT read.

COUNTS: the flame's last drawing is made (firebox-flame.md); its white body would be a further drawing by name.
The logs' look has three commits (11dfd5d, 1e68984, b5e379f); whether each was a counted drawing was NOT checked.
The stone is closed; that its blocks are built relief that stands in the baked sheets is carried from the notes
and commit lines and was NOT read again, and if so a new shape of stone needs a bake and is not for the release.

## The logs' bark, drawing 1 (Decision (451) points 3 to 6): its reads, NOT committed

Dec 14, about 11:39 to 11:46 PM MT, on head 77eaa02's code. The drawing as granted: in the log's own lines one
added line, the coals' light on a face by how squarely it looks out of the mouth and down at the bed, as bark
with its cracks, by one number (`grate.barkLit`, a constant of the text, LOG_BARK), no uniform, rows 250, no
bake. The numbers went through the room's test file before the first read.

THE ROOM'S BRANCH FOR LOW, READ through (setQuality in living.ts): it sets the stones' make, the fir's shoots,
the size of the sheets asked for and the floor's own words, and says "No other material moves". The log's text
and its numbers are one at Low, Medium and High.

MEASURED in the box of mail 199 (150 by 55 px of ours, 125 by 55 of the approved's), the view's own lens, 1600
by 893, look all, scene light:

| | near black | middle | dark part, colour of 255 | 5th, 10th, 25th of a hundred |
| --- | --- | --- | --- | --- |
| S1e | 2.1% | 0.1827 | 69.3 31.0 12.3 | 0.0102 0.0182 0.0393 |
| before, lit | 29% | 0.0497 | 31 15 8 | 0.0015 0.0020 0.0041 |
| share 0.07, lit | 8.5% | 0.0525 | 49.7 19.8 8.0 | 0.0041 0.0054 0.0113 |
| share 0.12, lit | 5.4% | 0.0566 | 60.0 23.1 8.2 | 0.0049 0.0069 0.0169 |
| share 0.16, lit | 4.4% | 0.0615 | 64.0 24.6 8.4 | 0.0053 0.0089 0.0208 |
| S1-out | 27.2% | 0.0121 | 38.2 16.0 10.2 | 0.0018 0.0023 0.0046 |
| before, lamps out | 60% | 0.0026 | 27 11 4 | 0.0000 0.0003 0.0013 |
| share 0.07, lamps out | 40.9% | 0.0078 | 39.8 14.2 4.1 | 0.0010 0.0017 0.0026 |
| share 0.12, lamps out | 34.1% | 0.0137 | 47.2 16.5 4.2 | 0.0013 0.0020 0.0033 |
| share 0.16, lamps out | 29.5% | 0.0187 | 51.6 18.0 4.3 | 0.0014 0.0020 0.0038 |

THE BARS: near black lit under 10%: held at each share. The middle lit between 0.11 and 0.20: MISSED at each
share. It rises about 0.001 for each 0.01 of share, so it would want a share near 0.65. Why: half of our box is
dark and the middle stands at the edge of the dark half, among the flame's foot and the coals; S1e's box is
dark over 31% only, so its middle stands in the bright part. The middle of the box measures how much of the box
is bright, not how light the faces are; the box's low parts (the 5th to the 25th of a hundred) are the faces.
The guard with the lamps out (near black not under 22%, the middle not over 0.0145): held at 0.07 and at 0.12,
broken at 0.16 (0.0187). The dark part's colour: red nears S1e's (31 to 60 of 69 at 0.12), blue hardly moves
(8.2 of 12.3), so red over blue goes from 3.9 past S1e's 5.6 to 7.3.
Outside the box at 0.12, lit: 536 px moved, 0.038% of the picture, the largest 108 of 255: 470 of them within
40 px of the box, where the logs reach past its foot and its left edge; the rest single dots on the tree, its
balls mirroring the fire, the largest 10. Lamps out: 561 px, the largest 104.
THE PROOF: with the share at 0 the first view at the own lens is the same file to the byte as before, lit and
with the lamps out.
By (451) point 6 the drawing is not pushed while a lit bar is missed. Three reads of five were used.

### Taken at share 0.12 (Decision (452)); what is left for the quality hours

The lead withdrew the bar on the box's middle as the wrong measure: with our 25th of a hundred at 0.0169 and
the middle at 0.0566, the middle could reach 0.11 only by faces far lighter than the approved's or by more
bright area in the box, which the bark's light does not move. The drawing is taken at 0.12 on the bar set
before it (near black lit 29% to 5.4%, under 10%), the guard with the lamps out (34.1%, and 0.0137 for 0.0145)
and the lead's eye. It is not called a bar met on the low parts, since that measure was named after its numbers.

THE MEASURE FROM NOW ON for the logs' faces, set before any number of a later drawing: the box's 5th, 10th and
25th of a hundred, lit and with the lamps out, as shares of S1e's and S1-out's, beside near black. A later
drawing's bar: each of the three lit at 0.6 to 1.1 of S1e's, near black lit under 10%, and with the lamps out
near black not under 22% and the middle not over 0.0145.

LEFT, for the quality hours, not closed:
- Lit, the faces stand at about four tenths of S1e's (0.48, 0.38, 0.43 of its 5th, 10th and 25th), and they are
  smoother and plainer than its rough grey bark and ash.
- With the lamps out the faces are too even and too red: an even red brown where S1-out has black bark with
  glowing edges; the dark part reads 47.2 on 4.2 (red on blue of 255) where S1-out reads 38.2 on 10.2.
- Lit, the dark part's red over blue goes past S1e's: 7.3 for 5.6 (from 3.9).
- The box's middle, 0.0566 for S1e's 0.1827: under the flame's form, not the bark: how much of the box the
  flame before the logs and the lit ends fill.
- The drawing the lead would grant next if its turn comes, NOT built: the faces take a share of the room's
  lamps too, in the lamps' colour, so that the lit state rises and the state with the lamps out does not move.
  Whether the lamps' level reads zero in the log's lines with the lamps out: yes by the code, READ and not
  logged from a running page: the log takes the lamps by uLamps (the line "lit += ... * uLamps * inRoom", with
  inRoom 1 for a log), and setLevel sets that to 0 at the lamps out level; so a share of uLamps adds nothing
  with the lamps out.

## The warm dots in the glass, one drawing by name (Decision (451) point 7): its reads, NOT committed

Dec 14, 11:53 to 11:59 PM MT, on head 1440ba2. The numbers of glassLights alone, no new line of text, no bake,
rows 250. Each trial's numbers went through the room's test files before its read. Three reads: count 300 and
disc 0.005; count 400, disc 0.005 and top 2.3; count 300, disc 0.005 and top 2.3 (the drawing). Before: count
150, disc 0.011, top 2.0.

A FAULT OF MY OWN MEASURE, found at the first read: the measure of mail 199 (warm: red over blue and lighter
than 0.08 of scene light, in the panes found on our picture) took the armchair for a warm spot, where it stands
before the pane at the window's lower right: one piece of 1508 px and ten crumbs, 1558 px of the 2560 told as
the dots' warm area, and eleven of the 26 spots. The dots themselves stood at 15 spots, a middle breadth of
9.8 px (not 6.4) and 0.48% of the glass of the fifteen other panes (not 1.14%). The approved's read has no
armchair in it and stands: 19 spots, 4.1 px, 0.25%.

MEASURED at the first view, the view's own lens, 1600 by 893, look all, High, lit; the window tool enlarges
ours to 2752 wide:

| | spots | middle breadth | ninth of ten | warm area | highest warm row |
| --- | --- | --- | --- | --- | --- |
| S1e, 12 panes | 19 | 4.1 px | 7.7 px | 0.25% | 445 |
| as named in mail 199, 16 panes: before | 26 | 6.4 px | 11.4 px | 1.14% | 600 |
| as named: 300, 0.005 | 44 | 4.1 px | 4.7 px | 0.88% | 600 |
| as named: 400, 0.005, top 2.3 | 57 | 4.4 px | 4.9 px | 0.98% | 495 |
| as named: 300, 0.005, top 2.3 | 48 | 4.3 px | 4.9 px | 0.92% | 521 |
| without the armchair's pane, 15 panes: before | 15 | 9.8 px | 11.6 px | 0.48% | 600 |
| 15 panes: 300, 0.005 | 33 | 4.2 px | 4.8 px | 0.20% | 600 |
| 15 panes: 400, 0.005, top 2.3 | 46 | 4.4 px | 4.9 px | 0.31% | 495 |
| 15 panes: 300, 0.005, top 2.3 | 37 | 4.4 px | 4.9 px | 0.25% | 521 |

The rows of our panes at 2752 wide: 204 to 379, 392 to 561, 593 to 756, 780 to 942. With the top at 2.0 no
point stood over the meeting rail; with it at 2.3 (the 7.5 ft tree's own height, 2.29 m) the points reach into
the second row of panes.

THE BARS of (451) 7: the middle breadth under 5 px: held on either measure (4.3 and 4.4). The warm area under
0.6% as named: MISSED at 0.92%, and it cannot be met by the dots, since the armchair alone is 0.69% of that
read. On the fifteen panes the dots fall from 0.48% to 0.25%, the approved's own share. The panes' night and
the snow: outside the box of cols 1255 to 1366 and rows 283 to 551 (the left two columns of panes, where the
dots stand) no pixel of the picture moved; inside it, farther than 9 px from any warm pixel of either picture,
96 px moved, each by 1 of 255 (the old discs' soft rims).

### Taken as built (Decision (454)), 7a74646; the reads at the other states

The lead restated the warm area's bar after its numbers: as named (under 0.6% of sixteen panes) it is missed at
0.92% and no drawing of the dots could meet it; its meaning, the dots' own share falling by about half toward
S1e's 0.25%, is held on the fifteen panes without the armchair's pane (0.48% to 0.25%). FROM NOW THE DOTS' WARM
AREA IS READ ON THOSE FIFTEEN PANES. The tree's shape, half a tree cut by the window's left edge, is the
mirror's rule and the plan and is not asked of glassLights. Left for the quality hours, in the lead's hand: the
warm dots' strength (the approved has a few larger, brighter points with a glow among the small ones, its ninth
of ten 7.7 px for our 4.9; that wants sizes that differ, a new line of text).

MEASURED on Dec 15, 12:16 to 12:24 AM MT, one sitting of 8 minutes under the lock, each state drawn with the
numbers before (150, 0.011, 2.0) and now (300, 0.005, 2.3); the window tool enlarges ours to 2752 wide:

| state | spots | middle breadth | warm area | highest warm row | moved outside the glass |
| --- | --- | --- | --- | --- | --- |
| lamps out, High, own lens, 16 panes: before | 15 | 9.8 px | 0.43% | 600 | |
| lamps out: now | 37 | 4.4 px | 0.22% | 521 | 2 px by 1 of 255 |
| Low, the app's window 1600 by 893, lit, 15 panes: before | 18 | 10.3 px | 0.57% | 566 | |
| Low: now | 37 | 4.8 px | 0.25% | 441 | 76 px by 1 of 255 |
| Medium, the same: before | 18 | 10.3 px | 0.57% | 566 | |
| Medium: now | 37 | 4.8 px | 0.25% | 441 | 76 px by 1 of 255 |

With the lamps out the armchair is not warm, so all sixteen panes are read. At Low and Medium the glass's box is
the same to the pixel (0 px moved between the two levels), and the armchair's pane there holds 49 dim crumbs of
the armchair, alike before and now, left out. The app's window stands a little nearer than the view's own lens,
so the same points read 4.8 px there. The pixels moved outside the glass lie on the left stile's wood beside
the old discs, each by 1 of 255. Farther than 9 px from any warm pixel of either picture: lamps out 104 px by
1; Low and Medium 294 px by 1. The specks stand at each state; nothing else in the glass moved.
THE CLOSEST VIEW (the app's window 1600 by 893, High, lit, turn 0, tilt 0, closest): the window is not in the
frame, and the picture is the same file to the byte before and now. NOT read: the closest view turned or
tilted, tree dark, a frame time.

## The phone's pale boards: the cause (Decision (459) point 4, a read, nothing built)

Head 7a74646, High, lit, the app's window 390 by 844 with the sheet up (its place left empty). All MEASURED on
pictures of this tool with the page's own lens read back from the page (a probe copy of the views tool, not
committed), unless marked.

THE PAGE'S LENS ON THE PHONE IS WIDER THAN THE ONE I REASONED FROM. The page frames the dressed tree (topper,
gifts): 65.70 degrees up and down, shifted 0.254 of the height, from plan x 0.62, z 5.20, 1.25 m up. My reasoning
of the far half (release-a.md) laid the room into a lens of 60.45 degrees, the bare tree's. On the tablet the
two agree (53.72 degrees). What the release line says of the phone's far half is therefore to be read again with
the page's lens; it is not yet.

WHERE THE PALE BOARDS LIE. At the frame's foot the phone shows the boards from 0.45 m inside the open front
(left corner: 1.31 m from the left wall, 4.05 m from the back wall) to 0.12 m past it (right corner: 1.83 m,
4.62 m); the open front stands 4.5 m from the back wall. They are the bare boards left of the rug and before
it, 0.5 to 1.0 m left of the rug's left edge. None of it is the far half's floor by rule, which begins 8.1 m
from the back wall. By distance from the back wall, the bare boards' mean in scene light:

| from the back wall | 3.0 m | 3.25 | 3.5 | 3.75 | 4.0 | 4.25 | 4.5 |
|---|---|---|---|---|---|---|---|
| phone, lit | 0.044 | 0.050 | 0.065 | 0.105 | 0.158 | 0.191 | 0.218 |
| tablet, lit | 0.050 | 0.043 | 0.058 | 0.116 | 0.143 | not in frame | not in frame |

The floor's middle (the boards left of the rug 2.9 to 3.3 m from the back wall): phone 0.042, tablet 0.050.
With the lamps out the same boards on the phone stand at 0.004 to 0.008.

WHICH TERM LIGHTS THEM, by three pictures of the phone with one term off each (the uniforms set for the run
only), the bare boards 3.6 m and more from the back wall and left of the rug:

| | as the page draws it | the rule's two lamp points off | the baked lamps' layer off | the lamps' share of the sheen off |
|---|---|---|---|---|
| mean, scene light | 0.150 | 0.025 | 0.120 | 0.149 |

So five sixths of it is the lamps' own light by rule: the two lamp points of layers.lamps.lights, which on the
boards are a plain light and a gleam (shine in living.ts). The first stands 2.35 m from the left wall, 3.8 m
from the back wall, 2.2 m up, straight over these boards; mirrored in the boards it lies, for the phone's and
the tablet's eye, 1.25 m from the left wall and 4.69 m from the back wall (REASONED from the two places): just
under the phone's frame, 0.19 m past the open front. The baked sheets give a fifth, the sheen nothing, and the
far half nothing. The colour says gleam more than plain light (0.27 0.18 0.10 where the dark boards stand at
0.10 0.03 0.01); the two were NOT told apart by a picture.

AT THE WIDE WINDOW these boards are not in the frame: its floor ends 3.3 m from the back wall at the most, and
from its eye (plan x 0.28, z 4.29, 1.03 m up) the same lamp's mirrored place lies 0.94 m from the left wall and
4.14 m from the back wall, under the frame (REASONED; the wide window's own lens was not read back from the
page).

THE TABLET SHOWS IT TOO, less: 28742 px, 2.9% of its frame, at its foot left of the rug pass 1.5 times its
floor's middle, up to 0.143. Mail 207 said no pale part shows there; that was wrong, read on the left quarter
alone.

### How much a visitor sees of them (Decision (459) point 4 b), MEASURED

The sheet has two heights and no other, READ in src/ui/layout.ts, src/ui/ui.css and src/ui/mount.ts: up, as
the page opens (25.5 rem on a phone, its top at row 436 of 844; 28 rem on an upright tablet, its top at row
702 of 1194), and down to its handle (2.75 rem, the panel's top at row 800 on the phone), where the scene
frames the tree again in the larger free area with a narrower lens.

| window | sheet | lens, degrees | bare boards over 1.5 times the floor's middle | where |
|---|---|---|---|---|
| phone 390 by 844 | up | 65.70 | 63165 px, 19.2% of the frame, rows 607 to 843 | every one under the sheet's top row 436 |
| phone | down | 47.19 | none: the frame's foot lies 2.86 to 3.71 m from the back wall, on the rug and the boards before the skirt | not in the frame |
| upright tablet 834 by 1194 | up | 53.72 | 28742 px, 2.9% of the frame, rows 900 to 1193 | every one under the sheet's top row 702 |
| upright tablet | down | 33.30 | none: the frame's foot lies 2.00 to 3.19 m from the back wall | not in the frame |

These four are the tool's pictures of the scene alone, the sheet not drawn. THE REAL PAGE at 390 by 844 was
then opened once (one sitting of 75 s, the live page, High, look all, a picture of the whole page with its
sheet): with the sheet up its glass stands at 0.0106 to 0.0136 of scene light with a spread of 0.001 where
no word is written, whatever lies behind it (boards of 0.07 to 0.14 by the tool's picture), so the pale
boards do not print through. With the sheet down, at tilt 0 and at tilt -10, the boards at the frame's foot
are the dark boards with the tree's streaks; no pale board shows.

So by rule (c) of the Decision: HIDDEN AT EVERY HEIGHT OF THE SHEET. A note for the quality list, nothing
built. It would show only where a picture of the upright window is taken without the sheet: the tool's own
"app window, the sheet's place empty" frame, as in picture 568, and nowhere a visitor stands. NOT read: the
visitor's saved photo at an upright size (its frame is its own, row 92), and the real page on the tablet.

No mend by numbers alone would have left the wide window unmoved: with the two lamp points off the boards
3.0 to 3.5 m from the back wall moved too (0.044, 0.050, 0.065 to 0.037, 0.033, 0.030 on the phone).

THE PAGE'S LENS ON THE PHONE is 65.70 degrees, shift 0.2539 of the height, read back from the page; the
release line's reasoning took 60.45. With the page's lens, at tilt 0: 4274 px (1.3% of the frame, rows 739
to 843, under the sheet) of floor past the open front, none of the far half by rule, no ceiling past the
open front.

## The white band on the ceiling at tilt 15, the phone with its sheet down: the cause (Decision (466), a read, nothing built)

Dec 15, 1:16 AM MT. SEEN on the real page at 390 by 844, High, lit, look all, the sheet down, tilt 15 (the
tilt's upper end): a cream band right across the frame, rows 80 to 119 of 844 at 0.751 mean, 0.90 at its
brightest row. MEASURED through the tool's same frame (lens 47.19 degrees, read back from the page; the eye
0.79 m from the left wall, 5.05 m from the back wall, 2.60 m up, 0.10 m under the ceiling):

| the same frame | rows 90 to 110, the band | the ceiling's dots over 0.60 | the ceiling's dots over 0.40 |
|---|---|---|---|
| as drawn, lit | 0.821, 0.947, 0.942 | 16834, 5.1% of the frame, rows 74 to 120 | 27837, 8.5%, rows 42 to 124 |
| the rule's two lamp points off | 0.821, 0.947, 0.942: not a figure moved | the same | the same |
| the baked lamps' layer off | 0.051, 0.051, 0.058 | none | none |
| the room's lights out (S1-out's state) | 0.119, 0.121, 0.140 | none | none |

THE CAUSE: the baked lamps' layer on the ceiling, the pool of the first lamp's light right over it. The dots
over 0.60 lie 1.61 to 3.09 m from the left wall and 3.02 to 4.37 m from the back wall; the lamp stands at
2.35, 3.8, 2.2 m up, 0.5 m under the ceiling. The layer's term there is 0.44 in the mean and 0.945 at its
most, and the picture stands at 0.997 at its most: at the top of what a picture holds. It falls with the
lamps and leaves no colour behind. It is the room's light. It is seen as a band because the eye stands
0.10 m under it and sees the pool nearly edge on.

WHO SEES IT. The phone, sheet down, tilt 15: 5.1% of the frame. The phone, sheet up, tilt 15: 2031 dots,
0.6% of the frame, the top rows, under the top buttons. The wide window 1440 by 900 at tilt 15 through the
tool's frame (lens 34.51 degrees, the eye 2.29 m up): NO CEILING IN THE FRAME at all, so no band. The real
page at 1440 by 900 with its interface was asked for a picture and gave none in 30 s on this machine; NOT
seen. At tilt 0 no first view holds a dot of ceiling over 0.40: phone up (ceiling 6.2% of the frame, at
most 0.357), phone down (23.2%, 0.362), tablet up (3.8%, 0.347), tablet down (7.3%, 0.347); the ceiling in
those frames lies 2.64 m and more from the left wall and no nearer the open front than 3.43 m from the back
wall, and the lamps' term on it is 0.062 at its most (phone, sheet up).

## The band's mend: the lamps' baked light on the ceiling pressed over a knee (Decision (468)); its reads

Dec 15, from 1:34 AM MT, on head 9c7b09f's code. THE MEND, as granted: on the ceiling only, the lamps' baked
light (the sheet as stored and squared) is left to the last bit up to a knee, by its strongest colour; over
the knee it climbs toward a top and never passes it: knee + over * past / (over + past), where past is the
level less the knee. The slope at the knee is 1, the one under it. The three colours are scaled by one
factor, so the lamps' term keeps its hue. Two numbers in roomSettings.ts (baked.ceilingLamps: knee 0.03,
over 0.08, so the top is 0.11) and two lines in the ceiling's own block of living.ts. The two numbers go into
the text as a constant (a define, as LOG_BARK does), not as a uniform, since they never change while the page
runs: the rows stay 250 and no pin of the rows is restated. tests/room-ceiling-lamps.test.ts says the rule
again in numbers.

MEASURED before the build, the ceiling's level on the sheet in the first views (the strongest colour, the
plan laid over each frame by its own lens): wide window 1440 by 900 0.0121 at the most; phone 390 by 844,
sheet up, 0.0188; tablet 834 by 1194, sheet up, 0.0157. All under the knee.

MEASURED, the phone 390 by 844, its sheet down, High, lit, look all, the tool's window frame (lens 47.19):

| tilt | rows 90, 100, 110 before | after | the ceiling's most before | after | dots over 0.60 before | after | over 0.40 after |
|---|---|---|---|---|---|---|---|
| 15 | 0.821 0.947 0.942 | 0.381 0.388 0.405 | 0.997 | 0.438 | 5.11% | 0 | 1.12% |
| 13 | 0.677 0.474 0.307 | 0.362 0.329 0.275 | 0.998 | 0.432 | 11.15% | 0 | 1.81% |
| 11 | 0.315 0.258 0.227 | 0.277 0.250 0.227 | 0.997 | 0.427 | 7.68% | 0 | 1.57% |

Medium at tilt 15 (the level tool, the visitor's photo of the live page, which stands a little nearer): the
most 0.438, none over 0.45, 1.04% over 0.40.
Low at tilt 15 (the same tool): the most 0.438, none over 0.45, 1.04% over 0.40.

THE BARS of Decision (468) point 3, as restated by (478):

- (a) the first views before against after (the wide window 1440 by 900, the phone, the tablet 834 by 1194,
  the tool's window frame, stills): with the lamps out 0 dots differ at all three. Lit: wide 5779 dots (0.45%
  of the frame), phone 1100 (0.33%), tablet 3418 (0.34%), every one inside the tree's box, in small blobs at
  the balls' places; of 255 the mean change on them is -4.7 -3.6 -3.2, 364 dots at the wide window moved by
  more than 20, the most 117. THE CAUSE: the balls mirror the room through a cube picture of the scene round
  them (src/world/ornaments/balls.ts, the sampler tRoom), and that picture holds the ceiling's pool over the
  lamp. PROVED by one pair at the wide window, the first view lit with no ornament hung (the design's list
  empty; 67 draws for 231): 0 dots differ. So the star, the beads and the room itself do not move. The bar
  as the lead restated it: lamps out 0 dots; lit, no dot but on a thing that mirrors the room. THE MEND MOVES
  EVERY LIT PICTURE WITH A BALL IN IT, by the balls' mirror, the film's too.
- (b) the pool's most on the phone, sheet down: 0.438 at tilt 15, 0.427 at tilt 11. Under 0.45.
- (c) by the lead's eye on pictures 573 and 575: cleared at the first value; the second was not tried. On
  the quality list, not chased: faint level streaks on the ceiling (the sheet's grain seen edge on) and a
  lilac line where the ceiling meets the back wall by the window.
- (d) the hue. At the pool's heart (sheet 0.9 and over): before 1 1 0.942, clipped at the picture's top;
  after 1 0.713 0.503. Where the before is not clipped (sheet 0.09 to 0.11): before light 0.376, shares
  1 0.690 0.467; after light 0.275, 1 0.654 0.426. At like light the shares are like: after at light 0.374
  (sheet 0.3 to 0.4) 1 0.699 0.483. Under the knee (sheet under 0.02): 0.258 and 1 0.627 0.435 both.
- (e) Medium and Low on the phone at tilt 15: as above, the same most as High.

The ceiling of the phone with its sheet down at tilt 0 (no first view) holds sheet levels up to 0.08 and so
dims a little by the knee; told to the lead before the build (0.36 toward 0.30, REASONED, not read after).
NOT READ: the tablet at tilt 15; the wide window holds no ceiling at tilt 15.

## The reads not run before the release (Decision (459) point 5), on head 341d300

Dec 15, 2:04 to 2:15 AM MT. All by the level tool where a level is named: the visitor's photo of the live
page, which stands nearer than the maker's still, so the boxes were laid again by hand on its frame and one
box set serves the three levels.

(c) Medium and Low at the wide window (1600 by 893, the app's window), mean scene light in each box, High
first, then Medium and Low as shares of High. MEASURED:

| box | lamps out: High | Medium | Low | lit: High | Medium | Low |
|---|---|---|---|---|---|---|
| books, the upper shelves | 0.0034 | 1.000 | 1.000 | 0.0087 | 1.000 | 1.000 |
| books, the lower shelves | 0.0029 | 1.000 | 1.000 | 0.0071 | 1.000 | 1.000 |
| cupboard doors | 0.0029 | 1.000 | 1.000 | 0.0047 | 1.000 | 1.000 |
| stone over the mantel | 0.0406 | 0.994 | 0.986 | 0.0956 | 0.997 | 0.981 |
| mantel, its face | 0.0864 | 0.985 | 0.985 | 0.0933 | 0.985 | 0.985 |
| stone under the mantel | 0.0826 | 0.999 | 0.996 | 0.0528 | 0.994 | 0.971 |
| stone, the left jamb | 0.0281 | 0.986 | 0.976 | 0.0487 | 0.961 | 0.945 |
| brick at the back | 0.0278 | 1.000 | 1.000 | 0.3370 | 1.000 | 1.000 |
| boards before the hearth | 0.0106 | 0.982 | 0.913 | 0.0473 | 0.980 | 1.430 |
| boards under the case | 0.0007 | 0.986 | 0.991 | 0.0070 | 0.981 | 0.991 |
| the fire's box (the logs, the flame's foot) | 0.0575 | 1.000 | 1.000 | 0.3523 | 1.000 | 1.000 |

One box stands out: the boards before the hearth at Low, lit, 1.43 of High in the mean; its middle is the
same (0.0404 for 0.0407). SEEN: at Low the boards have no mirror, so the tree's streaks are gone and the
fire's warm pool lies wider and softer there. That is the Low level's boards as release-a.md tells them, not
a new fault. Every other box is 0.945 to 1.000 of High.

(d) The tree dark at the first view, High (a still, 1600 by 893, the app's window, the strand at 0 bulbs):
opened; the room stands lit by its lamps and its fire, the tree unlit with its beads and balls; nothing of
the room's breaks.

The wide window 1440 by 900 at tilt -10 (a still; the eye 0.34 m up): opened. SEEN: the fire's reflection
is a broad warm column on the boards; at the frame's foot the rug's fringe reads as a row of white tabs
before a dark edge with pale blocks in it.

(a) The phone (390 by 844) and the upright tablet (834 by 1194) at Medium and Low, lit, 2:20 to 2:31 AM MT.
Taken by the level tool: the visitor's photo of the live page at that shape (lens read back 47.19 degrees on
the phone and 32.26 on the tablet, so it stands as the page with its sheet down, not as the first view under
the interface; the hearth is out of both frames). MEASURED against High taken the same way:

| frame | Medium: whole frame's light over High's | dots moved by over 8 of 255 | Low: light over High's | dots moved by over 8 |
|---|---|---|---|---|
| phone | 0.1609 over 0.1616 | ceiling rows 0.0%, wall and case 0.5%, the tree 1.4%, boards 1.5% | 0.1656 over 0.1616 | ceiling 0.0%, wall and case 4.5%, the tree 28.4%, boards 34.7% |
| tablet | 0.1539 over 0.1549 | top eighth 0.0%, to the half 1.9%, third quarter 3.8%, last 1.7% | 0.1553 over 0.1549 | 0.3%, 11.6%, 29.6%, 19.3% |

SEEN on both at Low: the tree's bulbs stand larger (not the room's), the boards are plain with no mirror
(the Low level's boards, known). The ceiling, the wall, the case and the drape read as at High. At Medium
nothing reads by eye. No new fault of the room's.

The tilts folded in (stills by the views tool, High, lit, 2:35 to 2:37 AM MT). MEASURED:
- the tablet at tilt 15, its sheet down (lens 33.30, the eye 2.60 m up) and its sheet up (lens 53.72): NO
  CEILING IN THE FRAME at either, so no band can stand there.
- the tablet at tilt -10, its sheet down: the ceiling is 14.3% of the frame, its sheet level 0.015 at the
  most, under the knee.
- the wide window 1440 by 900 at tilt -10 (the eye 0.18 m up): the ceiling's sheet level 0.016 at the most.
- the phone, its sheet down, tilt 0, after the band's mend against before: 6.7% of the dots differ, the
  ceiling's top rows; the largest fall 0.344 to 0.281 at the top row; the ceiling's most in the frame stays
  0.362, which lies where the lamps' pool is not.

## The fir on the mantel (Decision (501)): what was counted before the first build

Asked by (501) 3: numbers alone in `greens` of roomSettings.ts; more body on the beam's top between and
beside the candles, a fuller and wider tail at each end, the right tail longer; three reads at most.

The triangles, MEASURED by the room's own count (greensTriangles and the room's triangles, the fir on), at
3:22 to 3:24 AM MT, Dec 15, on head 4d816c0:
- before, 630 shoots (rope 170, body 250, fringe 30, tails 130 and 50): the greens draw 191,520 at High,
  46,687 at Medium, 2,520 at Low; the room in all 236,685, 91,852 and 41,815.
- the room's bound, a tenth of the level's most (tests/room-greens.test.ts): 260,000, 120,000, 45,000.
- High is the tight one: 706 shoots is the most that stays under it (259,789); 707 breaks it (260,093). So
  no read may lay more than 706 shoots, 76 more than before. More body beyond that comes from the top
  line's height, the shoots' length and where they lie, which cost no triangle.

A bound READ before the build: line 90 of tests/room-greens.test.ts holds the right tail's drop at or under
the stand-in's own right tail, `garland.tail[1]`, 0.22 m, and the fir's drop is 0.22 m already. By numbers in
`greens` alone the right tail cannot hang lower. Told to the lead in mail 221 before any build; read 1 is
drawn with the bound held.

NOT RUN at this point: the measure's budget line on the live page.

Read 1 of the fir (not committed; one sitting 3:28:05 to 3:29:00 AM MT, the first view 1440 by 900 and the
hero's own lens, High, lit, stills by the views tool). MEASURED:
- 702 shoots (rope 150, body 300, fringe 36, tails 140 and 76); the room counts 258,573, 92,140 and 42,103.
- moved, all in `greens`: the five counts; long 0.08..0.13 to 0.09..0.17; the top line higher between the
  pairs, at both ends and in the tufts, still exactly `low` at each candle; the fringe's drop to 0.04..0.09;
  tailWide to 0.08, 0.09; tailOpen to 80, 80.
- tests/room-greens.test.ts 13 of 13 with no line moved, run before the build.
- the greens' light at the hero lens, one box over the beam between the pairs, green dots alone, median:
  before 0.0064, read 1 0.0066 (the same box both times; not the box of the first fit).
- By my eye: the body reads as greens lying on the beam, the left tail hangs; the right tail is a tuft of
  0.22 m, which is the bound of line 90. Decision (503) grants the stand-in's right tail 0.22 to 0.30 for
  read 2, a commit of its own.

What reads `garland.tail[1]`, READ and MEASURED by the whole suite with the number at 0.30: living.ts alone,
in the stand-in garland; its right tail lays 6 sprigs in place of 4, so the stand-in garland has 2496
triangles in place of 2448. Two lines of tests/room-greens.test.ts hold that count (66 and 247) and move
with it, exact as before. No other test moved (2162 of 2164, those two the only red).

A flaw READ in living.ts and not cured here: a tail's shoot is tried for the beam at a shorter length than
it is laid at, because its way is not of unit length when tried. The test catches a shoot that ends in the
beam, so the numbers were chosen to pass; no text was changed.

Reads 2 and 3 of the fir (sittings 3:35:12 to 3:36:07 and 3:41:39 to 3:42:34 AM MT; the first view 1440
by 900 and the hero's own lens, High, lit, stills by the views tool). MEASURED:
- read 2: 700 shoots (rope 140, body 300, fringe 30, tails 130 and 100); the right tail's drop 0.30 m by
  Decision (503); `tall` 0.12; the fringe's drop 0.04..0.08. By my eye the right tail hangs; sprays cross
  the wax of the first and the third candle. Not kept.
- read 3, TAKEN by Decision (508): as read 2 with `inset.endTo` 0.05 and `endMore` 3 (every shoot left of
  the first candle leans out past the beam's end), the tufts between each pair's candles back at 0.07 and
  0.075, the body's right slope long and ended at 0.64 of the beam. The room counts 257,965, 92,132 and
  42,095 triangles at High, Medium and Low, under 260,000, 120,000 and 45,000.
- the greens' light, the same box, median: before 0.0064, read 2 0.0067, read 3 0.0068.
- the wax, by a count of my own and no test: shoots that pass before each candle's wax higher than 0.05 m
  over the beam along the hero's line of sight, candles 1 to 4: head 1, 1, 8, 4; read 2 7, 7, 7, 6; read 3
  0, 2, 0, 3, none higher than 0.061 m.
- the whole suite on read 3: 2164 of 2164 in 224 files.
- Medium and Low at the wide window (3:47:35 to 3:49:44 AM MT): the greens draw at both, the four waxes
  clear. The level run frames the room closer than the still at High, so the two are not like for like.

The weak place the lead keeps in the Open items: from the first candle to the body the greens are the rope
and one low tuft, thinner than S1e, which has its largest mass there. It is the price of the clear wax.

FOR THE QUALITY HOURS (Decision (505) 4, no cure before Wednesday): in layGreens a tail's shoot is tried
for the beam with a way that is not of unit length (the fan is flattened by `tailDeep`), and is then laid at
unit length, so it is tried shorter than it lies. The cure is to bring the way to unit length before the
trial. Until then the test's own line guards the beam and the tail's numbers are chosen to pass it.

The gate of read 3, as far as it is run (MEASURED, Dec 15):
- the phone at Low, 390 by 844 (3:54:46 to 3:55:33 AM MT, the tool's level run, the page's own lens): the
  mantel is cut by the left edge there; the beam's right end and the right tail show, nothing else of the
  greens. 209 draw calls.
- lamps out at the first view, 1440 by 900, High (4:00:37 to 4:01:04 AM MT): the greens go down with the
  room. Green dots in one box over the body (430,290 to 620,372 of that picture), median: lit 0.0069 (before
  this drawing 0.0065), lamps out 0.0033 (before 0.0032). By my eye they stand as one dark mass before the
  dim stone, outline and tails legible, nothing glows.
- the level run of the views tool does not frame as its still at High does: it lets the page come to rest
  and takes the page's own lens (29.42 degrees at 1440 by 900 where the hero's still has 34.51), so the
  beam is a fifth wider in a Medium or Low picture. No fault of the room's; a sheet must say it.

The six numbers of Decision (508) 4, read from pictures in hand, no drawing (MEASURED). The first fit's box
and rule are those of the scratch reader that gave the 0.0083: S1e shrunk to 1600 by 893, the dots with
green no less than red and more than blue inside x 330 to 640, y 205 to 300. Ours at the hero lens, read
3, the same rule over the beam's top edge between x 333 and 632 (the same shares of the beam; the hero's
frame has moved since the first fit, so the box is laid anew and is not the first fit's own pixels).
| | dots | median | upper quarter | upper tenth |
| --- | --- | --- | --- | --- |
| S1e, the rule as it was | 1735 | 0.0083 | 0.0143 | 0.0435 |
| read 3, the rule as it was | 3250 | 0.0068 | 0.0093 | 0.0122 |
| S1e, dots over 0.2 left out | 1598 | 0.0077 | 0.0122 | 0.0192 |
| read 3, dots over 0.2 left out | 3175 | 0.0067 | 0.0090 | 0.0115 |
What bends the rule as it was: the candles' flames and the wax's rims pass it (green no less than red), 137
of S1e's 1735 dots and 75 of ours, each brighter than 0.2; in S1e they are 8 in 100, so its upper tenth by
that rule is mostly flame. With them left out the gap stands: our upper tenth is 0.60 of S1e's and our upper
quarter 0.74. The rule also passes over S1e's warmest shoots, where red stands over green; with green no
less than 0.87 of red and over 1.2 of blue, under 0.2: S1e 2666 dots, 0.0095, 0.0173, 0.0360; read 3 4189
dots, 0.0072, 0.0097, 0.0124.
- determinism on read 3 (4:06:08 to 4:07:34 AM MT): exit 0.
- the budget's measure, `npm run measure -- --budget --look all`, by parts, each one sitting under the lock
  with `--sitting 150`: the candidates in Node (6 s, no browser); the search over seven designs at High
  (4:12:38 to 4:14:47 AM MT, 96 s of reading, one sitting): the fullest design is taken, 360,596 triangles and
  110 draw calls in a frame at a pixel ratio of 1. The three levels as a card holds them and as this machine
  draws them follow, one sitting each.

What the greens' own light can and cannot do (READ in the code, not drawn; asked of the lead in mail 227):
its numbers are `fire`, `reach.lit` and `reach.out`, and each moves every shoot alike. The fir's door takes
one share of light a shoot (`lightOf`, 0 to 1, kit/REQUESTS.md row 122); the room hands none today. A share
by the shoot's distance from the nearest flame would light the shoots by the candles more than the rest
with no shader text. It is laid when the room is made, so it does not follow the lamps, and it gives more
of the same light, not the candle's colour.
- the lock (Decision (513) 3): the folder /tmp/ctb-check-c45b does not exist on this machine (read 4:19:54
  AM MT), so the lead's check and this builder's browser do not share a lock; the five minutes between
  sittings are not owed to it, and the budget's sittings run one after another, each under 4 minutes.
- High as a card holds it, pixel ratio 2, a picture of 3840 by 2160 under software drawing: a sitting reads
  about 3 frames at rest (the page rests and draws few), so the sixteen take six sittings. After four
  sittings (4:19:49 to 4:29:56 AM MT): 11 frames, the heaviest 669,529 triangles and 131 draw calls.
- the budget as a card holds it, the fullest design, read 3 in the working tree: High 669,529 triangles of
  2,600,000, 131 draw calls of 260, 245.06 MB of 320 (sixteen frames at rest over five sittings, 4:19:49 to
  4:35:22 AM MT); Medium 595,813 of 1,200,000, 129 of 200, 136.93 MB of 180 (sixteen frames over three
  sittings, 4:35:30 to 4:44:06 AM MT). The fifth sitting at High held the lock 5 minutes 14 seconds, over the
  4 minutes a sitting is given: it was asked long so the still of two samples could close, and it should have
  been asked shorter and once more.

### The greens' share of light by how open a shoot stands (Decision (513) 5, (524))

Read 3 of the fir is pushed as 9037ce5 over 151bcc2 (the stand-in's right tail 0.22 to 0.30, lines 66 and 247 of
tests/room-greens.test.ts 2448 to 2496). On top of it, not committed while this is written:

- the rule: a shoot is covered by the shoots whose middles lie over it or before it within 0.08 m, counted
  softly by distance and by how squarely they lie over or before; its own way adds, most where it points up and
  out. share = rest + (1 - rest) x (1 - way + way x facing) / (1 + cover / cover's number). Had from the shoots'
  records alone (greensOpen in living.ts, 17 lines), handed through the look builder's door as it stands
  (the fourth argument of buildFirShoots). No shader text, no bake, no triangle more, rows 250.
- a share only dims, so reach rises to hold the middle; line 282 of tests/room-greens.test.ts moves with it.
- the bounds, named before the first read: lit, the middle by the first fit's rule 0.0063 to 0.0073 in the
  first-view box (430,290,620,372) and in the hero lens box; lamps out 0.0030 to 0.0037 in the first-view box.
- the reads (hero lens 1600 by 893, dots over 0.2 left out: middle, upper tenth, upper tenth over middle; then
  the first-view box lit and lamps out). S1e 0.0077, 0.0192, 2.51. Read 3 as pushed 0.0067, 0.0115, 1.73; box
  0.0069, 0.0033.
  1. rest 0.15, within 0.08, cover 1.5, way 0.6, reach 0.542 and 0.247: 0.0085, 0.0205, 2.41; box 0.0074,
     0.0035. Not kept: over the lit bound in both boxes.
  2. rest 0.22, reach 0.442 and 0.219: 0.0068, 0.0157, 2.30; box 0.0062, 0.0032. Not kept: under the lit
     bound in the first-view box by 0.0001.
  3. rest 0.22, reach 0.462 and 0.226: 0.0073 (unrounded 0.007342), 0.0170, 2.31; box 0.0066, 0.0034. The
     hero lens box lies on the bound's upper edge: it holds as printed at four places and is over by 0.00004
     unrounded. Told to the lead (mail 230); kept or not by the lead's word.
- the light does not rise quite straight with reach: from read 2 to read 3 reach rose by 4.5 in a hundred and
  the hero lens middle by 7.3. A straight proportion from one read is good to about 0.0002 and no better.
- not reached, and the rule's own doing: the tails sink. Seen dots at the hero lens, the middle: left tail
  0.0078 as pushed, 0.0049 at read 3 of the share (S1e 0.0040); right tail 0.0059, then 0.0032 (S1e 0.0079).
  A tail is a dense hanging column, its shoots lie under one another and point down. The lead takes the loss
  ((524) 5) and the right tail goes to the lead's open items. The one number that would lift them for all
  shoots alike is `rest`, and it costs spread.
- tried in numbers only and left: counting what lies over and what lies before as two covers and taking the
  mean of the two. It lifts the tails by nothing (their middles 0.31 against 0.30), so the simpler sum stands.
- read 3 of the share is KEPT by the lead's word (Decision (526)): the edge holds by the bar as written at four
  places, the unrounded 0.007342 is in the lead's records, and both tails read as needles by the lead's eye.
  No fourth read; the mantel's greens are closed for the release with that push.
- Medium and Low once at the read kept (5:08:08 to 5:10:10 AM MT, the views tool's level run, the page's own
  lens 29.42 degrees, window 1440 by 900; green dots under 0.2 in the box (230,250,470,345)): Medium the middle
  0.0065, the upper tenth 0.0153, 2.36; Low 0.0065, 0.0153, 2.36. As pushed before the share: 0.0066, 0.0113,
  1.72 at both. The two pictures are not one: 23,284 dots of the crop differ. No speckle at either.
- the gate at the read kept: tsc 0, suite 2165 of 2165 in 224 files (one test more, the share's own), build 0,
  parts green with the register as it stood, sizes 0, determinism green (5:13:54 to 5:15:18 AM MT). The
  budget's measure was not run again: the share rides in the shoot's own record, and the views tool tells the
  same 231 draw calls and 439,874 triangles at the first view before and after it.

### The stone above the beam under the candles' light (Decision (527) 6)

Named before the first read. The boxes, on the stone behind each pair at the first view, lit: ours in the still
of the views tool at the window 1440 by 900, the approved S1e shrunk from 2752 to 1598 wide (the size at which
the mantel stands as long as ours).

- left pair, over the glasses: ours (300,195,440,243), S1e (310,180,440,228)
- left pair, beside the tall candle at the flame's height: ours (302,250,322,290), S1e (312,205,340,240)
- right pair, over the glasses: ours (545,230,670,275), S1e (585,205,690,250)
- right pair, beside it at the flame's height: ours (540,255,585,283), S1e (560,235,610,262)

Measured in each: the level (the middle of the dots' light); the joints and the faces (the 10th and the 90th of
the dots' light, and the 90th over the 10th); how warm (the middle red over the middle blue, in light, and the
middle colour of 255); how near white (the share of dots lighter than 0.6). With the lamps out the same boxes
are read before and after, and nothing may move.

Before, at e153b9a (level; 10th, 90th, their ratio; red over blue; middle colour; share over 0.6), S1e first:

- left over: S1e 0.171; 0.070, 0.377, 5.4; 7.2; 159 101 62; 0. Ours 0.291; 0.158, 0.487, 3.1; 8.7; 200 132 73; 1.
- right over: S1e 0.155; 0.017, 0.435, 25.7; 6.2; 149 98 62; 0. Ours 0.268; 0.059, 0.507, 8.6; 7.7; 190 127 73; 6.
- right beside: S1e 0.366; 0.108, 0.543, 5.0; 6.7; 215 148 90; 3. Ours 0.370; 0.226, 0.619, 2.7; 7.6; 219 149 86; 12.

And by bands of 20 rows up from the beam's top over each pair (the middle of the light): over the left pair
ours stands 1.5 to 1.8 times S1e's from 20 to 140 rows up (0.602 on 0.327, 0.485 on 0.311, 0.358 on 0.222,
0.261 on 0.170, 0.156 on 0.100, 0.102 on 0.073); over the right pair 1.4 to 1.9 times from 20 to 100 rows up
(0.306 on 0.220, 0.202 on 0.141, 0.182 on 0.096, 0.118 on 0.085). The 10th of each band, the joints, stands at
0.2 to 0.4 in ours over the left pair where S1e's is 0.045 to 0.083. So at the first view the pool has the
approved's shape and about one and a half times its level, and the joints keep too much of it. The fit at the
corner lens (the settings' note on the candles) read the second strip as level with the approved's; the two
lenses do not agree, and the first view is the one a visitor meets.
- left beside (not written above before the read, measured before it): S1e 0.367; 0.217, 0.519, 2.4; 6.95; 217 148 89; 0. Ours 0.576; 0.426, 0.653, 1.5; 5.85; 249 189 112; 38.

Read 1, NOT KEPT (mail 232, picture 593; Decision (530) 1). The means, all in the candles' rule of the room's
text: a wall stone's face turned from a candle keeps 0.1 of its light where it kept 0.3; the mortar keeps 0.2
of a candle's light where it kept 0.7; the candles' strength 19.5 to 9.75 and reach 0.19 to 0.21, for every
kind. The boxes after (level; ratio; red over blue; middle colour; share over 0.6):

- left over 0.159; 4.8; 8.4; 156 97 56; 0. Left beside 0.377; 4.5; 8.3; 220 150 83; 0.
- right over 0.136; 9.7; 7.3; 144 90 55; 1. Right beside 0.212; 7.8; 9.3; 177 111 62; 4 (under S1e's 0.366).
- bands of 20 rows up over the left pair: S1e 0.222, 0.170, 0.100, 0.073, 0.061; before 0.370, 0.275, 0.176,
  0.104, 0.076; read 1 0.191, 0.160, 0.105, 0.069, 0.053.
- lamps out, the four boxes: 0.027, 0.014, 0.062, 0.039 before and after.
- the line that failed: the greens at the hero lens, lit, 0.007342 to 0.007494 against the bound 0.0063 to 0.0073.

Read 2, the mend (Decision (530) 2), NOT KEPT ON MY OWN (mail 233): the candles' strength 19.5 and reach 0.19
stand for every kind that is not the wall's stone or its mortar; those two take the candles by a share (0.5),
a reach (0.21), a turned face (0.1) and a mortar's share (0.2) of their own, constants of the text
(CANDLE_STONE), no uniform. The stone stands as in read 1 to the box (0.159, 0.377, 0.137, 0.212). The greens
at the hero lens print 0.007491 all the same, so my reason of mail 232 (the fir's own candle light) was wrong.

The cause, measured on the two hero lens stills (e153b9a against read 2): 487 of the 3194 green dots counted in
both rose, by about 1.5, 1.4 and 0.6 of 255, and every one of them touches a dot of stone that fell; none
fell. Over the whole still 2423 dots rose and 120,210 fell, and 2402 of the 2423 touch a dot that fell. The
green dots that touch no fallen dot (2657) have the same middle before and after, 0.007641; two dots off
(2369) 0.007542 and 0.007542; three off (2133) 0.007364 and 0.007364. Read, not run apart: the finish pass
sharpens the scene's light (the look word keen, src/core/renderer.ts). Reasoned from that: a dark needle beside
pale stone is pressed down by the sharpening, and less so when the stone behind it is less pale. The fir did
not move; its edge dots in the picture did. The greens' number at the hero lens holds a share of the stone's
light behind them, and any read that darkens that stone raises it. Not run: a read with the sharpening off.

Read 2 is KEPT (Decision (531)), commit 8f78141. How the greens' bound is read from now, by that decision, which
says itself that it changes the reading of the bound of (524) 3 after a read was taken:

- A read that moves a line of the greens' own (their settings, records or text, or the candles' own strength
  and reach as the greens read them) is held to the bound as written: 0.0063 to 0.0073 lit, 0.0030 to 0.0037
  with the lamps out. The greens stay closed for the release and are not tuned to bring a print back.
- A read that moves no line of the greens' own is held to a watch. (a) By the code: no such line moved, and
  tests/room-greens.test.ts runs green with no line of it moved. (b) By the picture, at the hero lens: the still
  of the head before the piece and the still of the read; the middle of the green dots counted in both that
  touch no dot that moved between the two stands within 0.0001 in the one and the other, and the count of
  those dots is told. (c) The whole box's print is told beside its print before, in all three boxes, and is no
  bar while (a) and (b) hold; a print over S1e's own 0.0077 at the hero lens is flagged in the mail.
- The code's places of the sharpening, read by the lead: src/core/smoothOne.ts from line 127, called at
  src/core/renderer.ts line 308, on the kept list at src/core/lookSettings.ts line 57. It reads a dot and its
  four neighbours one dot off and nothing farther.

The watch on read 2, e153b9a against 8f78141 at the hero lens: whole box 3209 dots, middle 0.007342, to 3197
dots, 0.007491 (S1e 0.0077). Green dots counted in both 3194; 487 rose, none fell. Those that touch no moved
dot, the eight round each: 2244, middle 0.007433 in the one and 0.007433 in the other. First view lit 0.0066 to
0.0067; lamps out 0.0034 to 0.0034. The counting tool stays on the builder's machine beside the views tool, not
committed (/tmp/bx/watch.py BEFORE AFTER).

Across the breast at the first view, by 14 columns from the breast's left edge, the middle of the stone's light
(greens and the dots over 0.75 left out), low band at the flames' height:
S1e 0.22 0.46 0.43 0.22 0.10 0.07 0.07 0.09 0.11 0.14 0.28 0.27 0.21 0.13;
before 0.61 0.52 0.43 0.53 0.31 0.19 0.13 0.18 0.32 0.39 0.29 0.16 (the last two columns lie off our breast);
read 2 0.42 0.35 0.23 0.35 0.18 0.13 0.09 0.12 0.19 0.24 0.14 0.08. The two lenses differ, so a column of ours
is not the same stone's width as S1e's.

Read 3 of the stone, NOT KEPT (mail 235): the turned face at 0 and the share at 0.55. Boxes, read 2 then read
3, S1e last: left over 0.159, 0.150, 0.171; left beside 0.377, 0.400, 0.367; right over 0.137, 0.129, 0.155;
right beside 0.212, 0.207, 0.366. By eye no face modelled deeper. Three reads used; read 2 is the read kept.
Medium and Low once at 8f78141 (picture 595; the page's own lens 29.42): against e153b9a, Medium 100,659 dots
fell by over 6 of 765 and 232 rose, Low 101,194 and 227; by eye the same gain as on High. The one sheet is
picture 594. Left as they stand, of the lead's three points of (530) 5: the right pair (no means that is not a
patch), the faces modelled deeper (it lies in the stone's own form, closed), the pool by each pair (peak over
valley 4.7 and 2.7 beside S1e's 6.6 and 4.0; a smaller reach would whiten the stone by the flame).

### The beam's wood (Decision (527) 8): the read in numbers before any drawing

The boxes, named before the first read. At the first view, window 1440 by 900, High: the beam's face in 8
columns from its left end to its right, the lower half of the face, green dots left out. Ours: x 320 to 680 in
steps of 45, rows 2 to 13 under the face's middle line y = 341 + 0.0667 (x - 310). S1e shrunk to 1598 wide: x
340 to 700 in steps of 45, rows 338 to 357. Measures: the level (the middle of the light), red over green and
red over blue of the middles in light, the 90th over the 10th (the grain), the share of dots under half the
level (checks and knots).

| | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S1e lit, level | 0.092 | 0.101 | 0.091 | 0.095 | 0.115 | 0.101 | 0.099 | 0.094 |
| ours lit, level | 0.065 | 0.076 | 0.084 | 0.107 | 0.121 | 0.149 | 0.176 | 0.179 |
| S1-out, level | 0.045 | 0.053 | 0.053 | 0.066 | 0.088 | 0.089 | 0.090 | 0.090 |
| ours lamps out, level | 0.026 | 0.038 | 0.051 | 0.078 | 0.101 | 0.146 | 0.200 | 0.229 |
| S1e lit, red over green | 2.18 | 2.34 | 2.57 | 2.58 | 2.56 | 2.65 | 2.76 | 3.39 |
| ours lit, red over green | 2.67 | 2.52 | 2.43 | 2.33 | 2.33 | 2.13 | 2.10 | 2.17 |
| S1e lit, 90th over 10th | 1.99 | 1.81 | 1.77 | 1.55 | 1.66 | 3.55 | 2.14 | 2.31 |
| ours lit, 90th over 10th | 1.85 | 1.39 | 1.46 | 1.51 | 1.50 | 1.50 | 1.79 | 1.55 |

S1e's beam is level from end to end and reddens to the right. Ours rises 2.8 times from left to right lit and
8.8 times with the lamps out, and pales as it rises: the light tan is its right two thirds.

Which light, by two probes in numbers (no picture opened, nothing kept), the tree's share on the beam
(layers.tree.onMantel) at 0, at 1 and at 1.94 as it stands, columns 1 and 8: lit 0.052 and 0.109 (the seventh
0.121), 0.059 and 0.145, 0.065 and 0.179; lamps out 0.005 and 0.040 (the seventh 0.049), 0.014 and 0.133, 0.026
and 0.229. The tree's one point gives the left end about 0.02 and the right end about 0.18 with the lamps out,
a ninefold fall along the beam, where S1-out's falls by a half. The lamps' two points give the rest of the
slope lit. The bar of Decision (438) point 3 was one box over the whole face at the hero lens, and the middle
of a box holds a slope.

The layer and the mend, sent to the lead in one line before any build (mail 235): the beam's own text and the
constant TREE_ON_MANTEL: the beam takes the tree's point and the lamps' two points as from near its own middle
and not place by place along its length, the share set anew so the box of (438) 3 holds its two bars; the
colour deeper and redder; the grain stronger, with checks and knots by rule. No uniform, no part, no draw call,
no bake. Nothing of it is built before the lead's word.

### The beam's wood: the build (Decision (537))

The lead's word came at 5:59 AM MT, Dec 15: yes to the middle for the lamps' two points and the tree's one, yes
to the colour and to the grain, three reads at most.

THE PROOF asked in (537) 4(a), MEASURED at 6:01 AM MT: with the new number at 0 (place by place, as before) and
the share at 1.94, before the colour and the grain went in, the first view, lit, 1440 by 900, High, is the same
file to the byte as 8f78141's (cmp exit 0; both sha256 bc13538e034f97fec1c2...). With the lamps out that compare
was not made. This run is not one of the three reads.

Where the number lives: a constant of the beam's text of its own (BEAM_EVEN: how far toward the middle, and
where the middle stands along the room), set where the material is made from `mantel.even` in roomSettings.ts
and the plan's own box of the mantel. The line of TREE_ON_MANTEL is pinned word for word by the room's test and
stands unmoved.

A first probe in numbers (no picture opened, nothing kept), the number at 1 and the share still 1.94, the 8
columns: lit 0.097 0.106 0.112 0.125 0.124 0.138 0.143 0.141 (the highest over the lowest 1.47, before 2.8);
lamps out 0.080 0.091 0.099 0.109 0.108 0.124 0.130 0.129 (1.63, before 8.8). The share is too high at the
middle and is set anew next.

Probes in numbers that followed (no picture opened, nothing kept; the 8 columns at the first view, High), all
with the number at 1:

| what stood | lit, columns 1 to 8 | lamps out, columns 1 to 8 |
| --- | --- | --- |
| lamps and tree from the middle, share 0 | 0.066 0.075 0.081 0.090 0.089 0.102 0.106 0.105 | 0.013 0.017 0.023 0.024 0.023 0.031 0.037 0.034 |
| the same, share 1 | 0.082 0.091 0.097 0.107 0.107 0.120 0.125 0.124 | 0.042 0.051 0.058 0.063 0.063 0.075 0.083 0.079 |
| the window's point from the middle too, share 1 | 0.090 0.097 0.102 0.110 0.108 0.118 0.120 0.116 | 0.049 0.056 0.062 0.066 0.063 0.073 0.078 0.072 |

With the lamps out and the share at 0 a rise of 2.8 times stayed along the beam, and its red over green stood
at 1.3 where the wood's own is over 2: light that is not the wood's colour, so the window's point and the far
lights' gleam. Both are far lights, so by (537) 4(b) the same number evens them in the beam's text alone: the
window's point is read from the middle, and the gleam of the lamps, the window and the tree is read with the
eye's line taken from the middle. The fire and the candles stay place by place. What rise is left after that
(1.2 times lit with the wood drawn in one flat tone) is the picture's own dark corners (the finish darkens the
left columns by 6 to 9 in 100) and, with the grain on, the plank's own tone along its length.

### The beam's three reads (Decisions (537) and (543))

Each read: the first view at the window 1440 by 900, High, lit and lamps out, and the hero lens 1600 by 893 for
the box of (438) 3; the 8 columns as shares of S1e's and S1-out's own. MEASURED.

| read | what stood | lit over S1e, columns 1 to 8 | highest over lowest | lamps out over S1-out, columns 1 to 8 | highest over lowest | the box lit | the box lamps out |
| --- | --- | --- | --- | --- | --- | --- | --- |
| before (8f78141) | place by place, share 1.94 | 0.71 0.75 0.92 1.13 1.05 1.48 1.78 1.90 | 2.8 | 0.58 0.72 0.96 1.18 1.15 1.64 2.22 2.54 | 8.8 | 0.870 | not taken |
| 1 | number 1, share 1.0, colour 0.26 0.129 0.044, plank's grain 1.6, checks, knots, facets | 0.92 0.90 1.01 1.17 0.90 1.09 1.18 1.24 | 1.38 | 1.11 1.02 1.09 1.02 0.68 0.75 0.81 0.79 | 1.46 | 0.896 | 0.794 |
| 2 | share 1.08, colour 0.275 0.125 0.04, plank's grain 1.3, the larger knot in the clear face, checks broader and longer | 0.95 0.96 1.07 1.15 0.83 1.10 1.18 1.16 | 1.34 | 1.18 1.15 1.21 1.05 0.67 0.81 0.86 0.77 | 1.45 | 0.913 | 0.843 |
| 3, kept | share 1.15, plank's grain 0.5, fine lines by rule, the knot darker and in column 4 | 1.00 1.01 1.03 0.98 0.83 1.08 1.19 1.22 | 1.28 | 1.24 1.25 1.21 0.97 0.67 0.81 0.90 0.82 | 1.45 | 0.911 | 0.872 |

The bars ((537) 4 d): lit, the highest over the lowest at most 1.5 and each column 0.75 to 1.25 of S1e's: held
at all three reads. Lamps out, at most 2.5 and each column 0.75 to 1.25 of S1-out's: column 5 FAILS at all three
(0.68, 0.67, 0.67); the lit rules and no cure by the share is made ((543) 2). The box ((438) 3), 0.9 to 1.05
lit and 0.7 to 0.95 lamps out: lit 0.896 failed at read 1, held at reads 2 and 3. That box read 0.870 at
8f78141 before this piece; why it fell from the 0.913 of (438) is not searched ((543) 3). It holds more than
the face: 9.5 in 100 of its dots are green and its lower rows are the stone under the beam.

Read 3 followed the lead's eye on read 1 ((543) 7): the plank's picture, whose loops read as a sawn board, is
weakened to a half, and dark lines along the length are drawn by rule in the beam's text (BEAM_LINES). Two
probes in numbers set it (not opened): the larger knot, darker, stood in column 5's band and took 7 in 100 off
that column, which had no room; it stands in column 4 now, which had. NOT REACHED at read 3, by my eye: the
lines are soft and broader than S1e's fine dark lines. The three reads are used.

Dots moved outside the beam, first view against 8f78141 (read 1): lit 640, lamps out 879, all on the tree's
glass balls and drops, which mirror the room and the beam in it. No fault ((543) 4).

Retaken at read 3 against 8f78141, the first view: outside the beam's own patch lit 636 dots moved (613 on the
tree's glass balls and drops, 23 at the beam's left end and in small openings of the greens where the beam shows
between shoots, the shoots' blended edge dots there moving by 1); lamps out 845 (828 on the tree, 17 in those
openings). MEASURED. The beam's own patch holds 17821 moved dots lit and 17846 with the lamps out.

### The beam at the read kept: Medium, Low, the byte proofs, the gate (head 896b23f)

Medium and Low, the page's own first frame at 1440 by 900 with the sheet's place empty, lit, 8 columns across
the beam's face: Medium 0.053 0.094 0.092 0.083 0.099 0.115 0.108 0.115, where 8f78141 stood at 0.045 to 0.185;
the highest over the lowest goes from 4.09 to 2.18, and column 1 there holds the greens' tail, not bare wood.
Low is the same to the third figure. The lines, the knot and the checks show on both. No plainer grain is made
for Low. The frame's time is NOT MEASURED.

The byte proofs ((537) 4 a, (543) 6), the first view at 1440 by 900, High, against 8f78141's own stills. First,
the lamps and the tree alone evened, the number at 0, the share at 1.94: lit, the same file. Second, all the
evened lights in (the lamps, the window's point, the tree, the gleam of each), the number at 0, the share at
1.94, on 8f78141's wood: lit the same file (sha256 bc13538e034f97fec1c2...) and lamps out the same file
(ecd112a01536ea0819f5...). MEASURED, compared byte for byte.

The greens' watch ((531) 3) at the read kept. By the code: the diff moves no line of the greens' settings,
records or text, nor the candles' own strength and reach; tests/room-greens.test.ts ran green, 14 of 14, no line
moved. At the hero lens: 3197 green dots in both, 1 moved, 3192 touching no moved dot, their middle 0.007491
before and now. The whole box: hero lens 0.007491 before and now (S1e 0.0077), first view 0.0067 and 0.0067,
lamps out 0.0034 and 0.0034.

The gate on the source as committed: tsc 0; the tests 2171 of 2171 in 225 files (2166 in 224 before; the 5 new
are tests/room-beam.test.ts); build 0; parts 0, 122 parts, no hash written; sizes 0; determinism 0 at the
first run. The rows stand at 250. No committed test line moved.

Why the box of (438) 3 read 0.870 at 8f78141 where it read 0.913 at (438): not searched before the release
((543) 3).
