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
