# The living room's baked light

The page lights the living room's big surfaces (floor, ceiling, walls, chimney breast, hearth stone) from four light
sheets, one for each layer the app can dim: the fire, the tree, the lamps, the window. The sheets are baked once and
committed in `public/world/rooms/`; the page only reads them.

The recipe, from the repo's root:

1. `npm run room:bake` writes `out/work/rooms/bake/room.json`: the plan, the lights, and the sheet's layout, from the
   app's own source (`src/world/rooms/plan.ts`, `lightSheet.ts`, `roomSettings.ts`).
   The armchair's box bakes at the plan's own height since the trial bake b21 (the bakes up to b20 had it 0.80 m
   high under a chair drawn 0.91 m high, and a stopgap in `lightSheet.ts` held the sheet to that height; it is
   struck). Since bake b23 the file also holds the armchair as the page draws it (`chair`: the feet, the leather
   and the throw, the triangles of the page's own meshes in the plan's measure), and the bake stands that chair on
   the floor where the plan's box stood. The plan keeps the box and the sheet keeps the box's five pieces.
   The ceiling's dark end (Decision (370) point 2): the ceiling's piece lies low in the 8 bit files (mean level 37
   to 86 of 255). The files hold the root of the light, so one step is 2.3 to 5.4% of a layer's light there and
   stands as flat terraces 5 to 12 texels wide in a layer by itself (pipeline/rooms/sharpness.md). Taken at the
   pack since b21: where the pack rounds the ceiling's piece, the root is scattered by up to half a step either
   way, by a rule of the texel's own place (no chance in it, the same bytes every time), so a terrace's edge is
   spread over its neighbours; a quarter of the piece's values move by one step and its light's mean moves by
   under 0.01%. No other piece is scattered. Not taken: writing the piece brighter by a known share and reading it
   back by that share, or a curve on the dark end; either needs the page to read the ceiling another way.
   Measured before (sharpness.md, the cloud's cause): in the lit room's picture these steps are 0.09 to 0.14% of
   the light, and the cloud a visitor sees on the ceiling is the plaster's own mottle drawn by rule, not the files.
   The fire's layer also keeps more of the bake's own grain than of steps (about 1.75% on 1.41%): more samples or
   a wider smooth of the ceiling's piece would take that.
2. Two bakes, one after the other (Blender 4.5.17 LTS, Cycles, CPU, seed 0, 1024 px, no denoiser; 128 samples up to
   b20, 512 in the trial bake b21, where the last word but one of the command reads 512):
   `blender -b --factory-startup --python pipeline/rooms/bake_room.py -- out/work/rooms/bake/room.json out/work/rooms/bake/real 1024 128 tree,fire,window`
   and the same with `lamp0,lamp1,lampx`. A sixth word, `off` or a number, sets the adaptive sampling (bake b22
   below). They write float masters (`master-<layer>.npy`), which are not committed:
   the same command makes them again.
3. `python3 pipeline/rooms/pack_light.py out/work/rooms/bake/room.json out/work/rooms/bake/real public/world/rooms src/world/rooms/livingLight.ts`
   halves each master to 512 px (or keeps it at 1024 px where a fifth word, 1, follows the four: the master's side
   over that whole number), smooths its grain inside each piece, and writes the 8 bit sheets and
   `src/world/rooms/livingLight.ts` (the plan's key and each layer's range). It prints the bytes and the error in stops.
   Where `baked.bounce` of the settings is not 1 for the tree or the window, the pack needs that layer's direct
   light baked apart (`tree-direct`, `window-direct` in the bake's list of layers) and makes the layer as direct
   plus that many times the rest. It stands at 1 and 1, the bake as it is (`drape-light.md`).
   The tree's layer is packed from two masters: the whole (`tree`) and the lights low on the tree that look into
   the room (`tree-room` in the bake's list of layers, about 70 s), by `baked.treeSides` of the settings: walls
   times the whole plus (room less walls) times `tree-room` (`drape-light.md`, the last part).
   The measure layer: the pack also needs the tree's light straight from the tree, baked apart on the same plan
   (`tree-direct`, and `tree-room-direct` where the tree's sides are weighed; one more bake, about two minutes).
   It ships as no sheet. The pack takes the tree's layer as the sheet weighs it less that direct light, which is the
   tree's light come round the room, and writes its mean on each drape's face into `livingLight.ts`
   (`LIVING_TREE_ROUND`, six places). The page gives the second drape's rest light as the first's times the second
   face over the first, so a new bake moves it. Where the pack stops: at its start, before it writes any file, if
   the bake lacks `master-tree-direct.npy` (or `master-tree-room-direct.npy`); no number is carried over from an
   older bake.

A sheet's texel holds the square root of the light over the layer's range: light = texel squared times range.
The sheets are read only when the page's plan has the key they were baked from (`tests/room-light.test.ts`).

The lamps are baked apart, each at its whole light: `lamp0` and `lamp1` are the room's two lamps in the settings'
order, `lampx` is the unseen half's own. The pack adds them into the lamps' sheet by the shares in the room's settings
(`baked.lampShare`, and `baked.unseen.share` for `lampx`, where 0 leaves it out), so a share is weighed by packing
again and never by a new bake. The lamp near the right wall is weakened there so that it does not burn out the plaster
and the drape beside it.

The fire in the bake is a glowing box that stands where the drawn flame's white body stands, by shares of the plan's
firebox (`baked.fire` of the settings; the room file holds its two corners), so the drawn fire and its light agree and
a move of the plan carries both. Its whole light is held: the bakes up to b17 had a fixed box, 0.44 by 0.28 by 0.18 m
(area 0.5056 m2) at strength 120; the bake gives the box by shares that strength times the old area over its own, and
writes both areas and the strength into its notes (`bake-fire-window.json`, under `fire`). In b18, the first bake by
shares (the hearth slab's top at 0.10 m, the mouth 0.77 m high): the box is 0.437 by 0.398 by 0.180 m, area 0.6480 m2,
strength 93.63.

Plan change C moved the grate, the flame and this box 0.13 m forward, so that the front log lies on the mouth's line
(`baked.fire` from 0.575 to 1.025 of the firebox's depth), and plan change D splayed the firebox's cheeks. Bake b19
is the first with both: the box where C put it (same size and strength as b18's), the three logs of the grate as
dark boxes of their own section (the room file's `logs`), and a wedge of firebrick in each back corner of the firebox
(`fireboxSplay`). All seven masters were baked again, since the shades stand in every layer; the sheets are 234483
bytes. Through the corner lens the hearth stone 0.04 m before the mouth went from 0.443 to 0.314 (approved 0.093) and
the place right of the grate from 0.367 to 0.199 (approved 0.065): darker, and not yet as the approved picture.

Plan change E set the fire on the iron 0.14 m toward the left cheek as seen from the room, where the approved picture
has it (`fireOffMiddle`), with the grate 0.05 m the same way and 0.51 m wide, so that the iron and every log stay
0.02 m or more clear of both cheeks at every depth. The box follows the fire and is narrowed so that it clears the
left cheek by 0.02 m where the splay comes nearest (`baked.fire` across 0.4995 and wide 0.421: x 3.023 to 3.406 m,
0.383 by 0.398 by 0.180 m, area 0.5859 m2, strength 103.55). Bake b20 is the first with it and with the four logs of
the grate, each a dark box by its own middle, thickness and length (a log's turn is left out). All seven masters were
baked again; the sheets are 236200 bytes. The firebox's brick takes none of the fire's sheet (it is lit from the drawn
flame's own line), so this bake moved the hearth stone and the room and not the brick: through the corner lens the
hearth stone 0.04 m before the mouth went from 0.238 to 0.175 (approved 0.093) and the place right of the grate from
0.142 to 0.103 (approved 0.065).

Bake b21 is a trial (Decision (648) point 6), on a branch of its own: the plan as b20 had it but for the armchair's
box, which bakes at the plan's 0.91 m (0.80 m before), with a cap of 512 samples in place of 128 on masters of the
same 1024 px, and packed at the masters' own size (the pack's fifth word, 1), so the sheets are 1024 px a side:
909032 bytes (the same masters halved to 512 px pack to 270974 bytes). All nine masters were baked again in 1711 s
of baking, 28 min 35 s by the clock at lowest priority on 4 threads (b20: 755 s). Measured on it: the script's scene
keeps Blender's adaptive sampling on (threshold 0.01, no least count; the script does not set it), so the samples
are a cap and not a count. The grain on the left wall's bare plaster against b20's fell to 0.48 in the fire's layer,
0.38 in the window's and 0.39 to 0.45 in the lamps', but only to 0.77 in the tree's and 0.95 in `tree-room`, whose
bake took the same 71 s as before: those two stop at the threshold, not at the cap. A bake that should have less
grain in the tree's layer needs the threshold lowered or adaptive sampling off, not more samples. The taller box
shades what stands by the chair: on sheets packed alike at 512 px the window's layer fell to 0.95 on the floor and
0.96 on the left wall, the second drape's face to 0.88 in the tree's layer, the chair's side toward the right wall
to 0.69 and 0.65 in the fire's and the lamps', the right wall to 0.98 in the lamps'; the floor, the ceiling, the
left wall, the breast and the slab moved by under 1% in the fire's, the tree's and the lamps' layers. The level past the open front (`beyond.level` of the settings) is the left wall's mean by
its own test and was written anew from these sheets. No surface was refitted to this bake.

Bake b22 is the tree's four layers of b21 baked again (Decision (658) point 5), on a branch of its own: `tree`,
`tree-room`, `tree-direct` and `tree-room-direct` with adaptive sampling off (the bake's sixth word, `off`), so that
every texel takes all 512 samples. The five other masters are b21's own, copied, and their three sheets came out of
the pack byte for byte as before. The four layers took 1993 s of baking (819, 448, 462 and 264 s; in b21 300, 71, 138
and 42 s), 33 min 14 s by the clock at lowest priority on 4 threads. Measured on the masters, on the left wall's bare
plaster (a texel's light less the light about it smoothed by 3 texels, over that light, root mean square): the
tree's layer 4.7 in 100 (b21 8.0, b20 10.3), `tree-room` 6.5 (13.1, 13.8), `tree-direct` 1.3 (5.5, 5.8) and
`tree-room-direct` 0.35 (2.7, 2.7). The pack's smoothing had taken most of that grain already: in the packed tree
sheet the same wall reads 0.67 in 100 where b21's read 1.00 (against the light smoothed by 8 texels). The tree's
sheet is 238736 bytes (263632 before) and the four sheets 884136. At the hero lens with the lamps out, 1600 px wide,
no pixel moved by more than 2 of 255 between the two packs. With a fixed count the grain falls as the root of the
count: half of this again would take 2048 samples and about four times the seconds. The left wall's mean in the
tree's sheet rose by 0.3 to 0.4%, inside its test's 0.5%; `beyond.level` for the tree was written anew from this
sheet all the same (0.07802, 0.07499, 0.06906).

Bake b23 is all nine layers baked again with the armchair as the page draws it (Decision (665) point 4). Until b22
the bake held the chair as the plan's closed box, 1.2 m square and 0.91 m high, standing on the floor: no light
reached the floor under it, and the rug's end and the wall under the sill beside it lay in its shade. In b23
`tools/room-bake.mjs` builds the room as the page does and writes the chair's three drawn meshes into the room's
file (0.84 m square, turned 25 degrees, on feet of 0.085 m; 32, 3812 and 1120 triangles), and `bake_room.py` leaves
the plan's box out and stands those meshes in its place: the leather in the box's own tone (0.15, 0.07, 0.04), the
feet near black, the throw in its settings' colour. Every drawn corner lies inside the plan's box (by test). The
sheet's layout is unchanged: the chair's five pieces are still the box's faces, baked as a surface that takes light
and casts no shade and gives none back, so the page's chair is lit by the light that reaches the box's faces. The
face toward the right wall, 0.1 m from it and all but closed off before, now reads 4.2 (fire), 5.2 and 2.2 (the
lamps) and 3.2 (tree) times its light; the other four faces 1.00 to 1.60. The values are the joined head's: the five others as b21 had them (512 samples as a cap, the
baker's own adaptive sampling), the tree's four as b22 had them (512 samples, adaptive off), so that the chair is the
one thing that moved. The reckoning written before the start was 3153 s of baking and 55 minutes by the clock, the
stop at 110; it took 3260 s (fire 347, window 287, lamp0 202, lamp1 196, lampx 216; tree 839, tree-room 443,
tree-direct 461, tree-room-direct 268) and 54 min 22 s by the clock at lowest priority on 4 threads. Measured on
the masters, b23 over b22, mean light: the floor under the box, 0.0000 in every layer before, reads under the drawn
chair 0.024 (fire), 0.050 (window), 0.286 and 0.158 (the two lamps), 0.054 (tree), and in the rest of the box's
square 0.059, 0.124, 0.979 and 0.998, 0.122. The whole floor rose to 1.02 (fire), 1.44 (window), 1.05 and 1.35 (the
lamps), 1.08 (tree); the right wall to 1.03, 1.06, 1.13 and 1.03, 1.02, and under the sill by the chair 5.8, 1.5,
30 and 8.4, 3.6 times; the left wall to 1.11 in the window's layer and under 1.02 in the others; the second
drape's face to 1.10, 1.13, 1.06 and 1.12, 1.22. The ceiling, the back wall, the breast and the slab moved by
under 1% but in the window's layer (1.045 to 1.066). The four sheets pack to 899642 bytes (884136 before).
`beyond.level` was written anew from these sheets (the window's rose by 11%, the tree's by 1.4%). No surface was
refitted to this bake.

Bake b24 is a second set that lies beside the first (Decision (795) point 6): the room as the page draws it with
the window's word on (`windowNearer` in the settings), the window 0.21 m nearer the tree (1.99 to 3.09 m along the
right wall), the drape between the tree and the window from 1.627 to 2.101 m and the broader drape past it from
2.865 to 3.430 m. `node tools/room-bake.mjs room-b24 near` writes its room file (the plan, the cloth and the broader
drape as drawn; the key, the wall's hole, the drapes' slices and the six drape pieces of the sheet follow), the
bake is b23's own two commands on that file (512 samples; the five adaptive on, the tree's four adaptive off), and
`python3 pipeline/rooms/pack_light.py out/work/rooms/bake/room-b24.json out/work/rooms/bake/b24 public/world/rooms src/world/rooms/livingLightNear.ts 1 near`
packs it as `living-light-near-<layer>.png` and `livingLightNear.ts` (the sixth word names the set). The first set's
four files and `livingLight.ts` are not touched: the pack run again on b23 with no sixth word writes them byte for
byte. The page reads the second set only with the window's word on (`bakedLight` in `living.ts`); off, it reads the
first as before. It took 3273 s of baking (fire 344, window 285, lamp0 207, lamp1 202, lampx 215; tree 833,
tree-room 450, tree-direct 466, tree-room-direct 271) and 54 min 50 s by the clock. The four sheets pack to 933723
bytes. One thing beside the window and the drapes moved: the chair in the bake is the chair as drawn on the day
(leather 4052 triangles, throw 2200; b23 held 3812 and 1120), its outline in the key the same.
Measured on the masters, b24 over b23, each piece's mean light. The window's layer falls through the room, since
the glass left open between the drapes is 0.764 m wide where it was 1.02 m: floor 0.72, ceiling 0.74, left wall
0.72, slab 0.79, breast 0.90, right wall 0.84, the chair's top 0.32 (the window stands farther from it and the
broader drape hangs between), the back wall 1.18; the window's range in the packed sheet is 2.231 (4.934 before).
The fire's and the lamps' layers hold within 0.96 to 1.09 on the room's walls, floor and ceiling. The tree's layer
holds at 1.00 on the floor, the ceiling, the left wall, the breast and the slab, and falls to 0.92 on the right
wall. The drapes: the first's face 1.43 (fire), 1.07 (window), 1.29 (the second lamp), 1.04 (tree); the second's
face 0.97, 0.88, 0.55 (the second lamp), 1.91 (tree). The tree's light come round the room on the second drape's
face is 0.587 of the first's (0.406 before), so the second drape's rest light rises by 1.45 with the word on.
At that head `beyond.level` was not written anew: it stayed the first set's left wall, and with the word on the far
half past the open front was then 1.39 times too bright in the window's layer against the second set's left wall (0.72). No surface
was refitted to this bake.

The words are on since Decision (813), taken on sheet 675: `windowNearer` and `curtain.broad` are the room's own
state and the page reads the second set with no word asked of it. Each can be set off again, and off the room is the
rule's over the first set. The far half past the open front takes its level from the set the room reads: for the
second set `beyond.levelNear` in roomSettings.ts, the mean of each near sheet over the left wall, summed as the first
set's is (tests/room-beyond.test.ts holds both to their sheets). The window's layer there is 0.716 of the first
set's; fire, tree and lamps are within a part in 250.

Each set has a smaller copy for the low level (Decision (826) point 2): the four sheets at 512 px a side in place of
1024, packed from the same masters with twice the shrink and half the smooth, so the smoothing covers the same width
of wall.
`python3 pipeline/rooms/pack_light.py out/work/rooms/bake/room-b23.json out/work/rooms/bake/b23 public/world/rooms src/world/rooms/livingLightSmall.ts 2 small 1`
and
`python3 pipeline/rooms/pack_light.py out/work/rooms/bake/room-b24.json out/work/rooms/bake/b24 public/world/rooms src/world/rooms/livingLightNearSmall.ts 2 nearsmall 1`
write `living-light-small-<layer>.png` (321697 bytes, the four) with `livingLightSmall.ts`, and
`living-light-nearsmall-<layer>.png` (332458 bytes) with `livingLightNearSmall.ts`. Each smaller copy carries its own
ranges, since a sheet smoothed over more of the master peaks a little lower (the near set: fire 10.605675 on
10.647379, tree 1.390777 on 1.390811, lamps 56.260357 on 56.307568, window 2.223673 on 2.231410). The page reads the
smaller copy at the low level only, where `baked.sheetAtLow` in roomSettings.ts is 512; at 0 every level reads the
full sheets. The high and the medium level and the film read the full sheets as before. On a change of level the room
asks the other copy's four files, keeps the copy in hand until all four have come, and then changes over with the
ranges. In the page's memory the four sheets are 4 MB at the low level in place of 16 MB.

The wall under the window's sill departs from the bake by rule (Decision (813) point 6; `underSill` and `skirting` in
roomSettings.ts), with no new bake. The plaster under the sill's board, between the board's ends, keeps 0.71 of the
tree's baked light down to the floor; the board throws a shade on it (0.45 of the light taken at the board's
underside, whole again 0.1 m under it); and one plain skirting board in the window frame's paint, 0.15 m high and
0.02 m proud, runs along the window's wall from the bookcase's front to the open front. The skirting is not in the
bake. MEASURED at the hero lens, the box under the sill, linear: lit 0.223 on the approved 0.222 (0.259 before),
lamps out 0.182 on 0.182 (0.276 before). The keep was solved once on the lamps out read (a first drawing at 0.66 read
0.167, the straight line between gave 0.71); the lit read is told as it landed. Not reached: the wall there stays
warmer in hue than the approved's, and the approved's deeper second board under the sill is not built.

The drape past the window, the right one at the hero lens, departs from the bake by rule (Decision (813) point 7;
`curtain.cloth.second` and the second `tone` in roomSettings.ts), with no new bake and no new mesh. Three things,
each a constant of the surface text and on that drape alone. Its creases: the fold's shade is dark whole up to 0.15
of the way out of the valley and light whole from 0.5, a dark band with a flat bottom between flat faces, where the
first drape keeps the bend that slopes the whole face. The lamps' light on it: 0.5 of the bake's at the end over the
glass and 1.1 at the far end. All its other light: whole at the end over the glass, 0.3 at the far end. The bake lays
both evenly across that cloth; the approved room's drape is lit by its lamps from past its far end and goes dark
there with the lamps out. So this is read off the approved room and not off the bake, and it is named here as a
departure. MEASURED at the hero lens, 1600 wide, linear, the approved first: the drape's box lit 0.115 and 0.115
(0.140 before), lamps out 0.041 and 0.039 (0.055 before); the fold at the glass lit 0.224 and 0.211 (0.295
before), lamps out 0.191 and 0.184 (0.176 before); the third at the far end lit 0.153 and 0.139 (0.152 before),
lamps out 0.019 and 0.013 (0.053 before); the third by the glass lit 0.083 and 0.106 (0.150 before), lamps out
0.052 and 0.053 (0.061 before). Four drawings: the first bent the shade by a power under 1 and lost the creases at
the hero lens, thrown back; the second set the band; the third moved the tone and the shares once by the straight
line; the fourth is the third with the head's share read off the drape's own shade. Not reached: at its own pixels
in a 4K window the cloth is plain, with no thread (the thread stays off), folds two to three times as broad as the
approved's, no half sheer fold at the glass, and a redder hue (red over green 1.61 lit against 1.45).

Three misses stand with plan change E and are named, none of them tuned by itself. The floor in front of the hearth
is out of its band in three states at the waver's mean (lit 0.1162 on 0.131 to 0.161, bare 0.1109 on 0.1395 to
0.1705, lamps out 0.0124 on 0.0162 to 0.0198): the place holds the fire's bright streak on the boards, which is drawn
live under the fire and went 0.02 of the picture's width to the left with it; the bake is not in it (the same
arrangement on b19's sheets reads 0.1239, on b20's 0.1235). The far cheek's middle reads 0.186 on the approved 0.364
(0.295 before), since the fire went 0.14 m away from it and the brick has no other light. The two places on the back
left of the flame now have the flame standing in them, so they are read with the flame not drawn (0.286 and 0.418 on
the approved 0.361 and 0.494) until the flame's own step.

The room the page draws stands open at its front, where the lens is. In the bake it is closed: the unseen half
(`baked.unseen.depth` metres past the open front) stands there as a plain floor, ceiling and three walls in the room's
own colours, so that the light a real room sends back from there is not lost. It is never drawn.

The drapes are cloth with their own places on the sheet: for each a face on the room's side, a finger clear of the
folds, and a flank at each end. The page gives a point of the cloth the light of those three by how far it faces each.

A lamp of the bake's room file may also carry `up` (a cone in degrees and its blend): it then throws its light upward
only. That was tried from 1.3 m up at both lamps' places and is not used: the ceiling over the tree took 0.15 where the
ceiling over the lamp took 6.1, so it could not stand in for the rule-made light of the bare state.

`bake_probe.py` is the first probe (brief 2): one layer on plain boxes, to learn the seconds a layer costs.

The sheets on agent/rooms (the old plan) were baked before the script gave each corner of a turned face its own
place: on four pieces (the floor, the left wall, the breast's right cheek, the hearth slab) their light lies mirrored
across the piece. They are left as they are on that branch and are mended on agent/rooms-plan only.
The boards' mirror reads the window wall's sheets a second time (roomSettings `surfaces.floorMirrorWall`): where the
mirrored line of sight from a board meets the right wall between the skirting's top and the sill's underside, the page
looks up that wall's four layers at that place and gives the board the wall's own light. Nothing new is baked for it
and no sheet changed.

The plaster and the ceiling seen from near (roomSettings `surfaces.plasterNear`) are rules of the page's text and no
bake: the shade in the nooks where a wall meets the ceiling, a side wall the back wall and a corner case its wall is
counted from the place's distance to the meeting line, since a sheet's cell is too coarse to hold a shade two hands
wide; the broad change of tone and the paint's tooth are noise by rule. No sheet changed and none was baked for it.
The tree's pool on the plaster and the ceiling behind it (roomSettings `surfaces.treePool`) is a rule of the page's
text over the tree's own baked layer: nearer the tree's lit body the plaster takes more of what that sheet holds.
No sheet changed and none was baked for it. Beside the lamps the pool leaves the wash's one share
of the tree by its own number (`surfaces.treePool.beside`): at 1 it is as strong as with the lamps out, at 0 it
takes the wash's share.
