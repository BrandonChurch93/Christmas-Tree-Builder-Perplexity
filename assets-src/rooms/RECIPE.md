# The rooms' loaded assets: how each is made

The recipe the kit asks for (kit/06-ASSETS.md, Recipes), one section a material. The loaded files lie in
public/assets/rooms/. Each has its row in ASSETS.md. The script that makes them is pipeline/rooms/pack_material.py.

Sizes for every material: the 1024 set is the full set (the film and High), the 512 set the lighter one (Medium
and Low). A 2048 set is not shipped; the same command with `--sizes 2048` makes it. One file of 2048 is shipped:
the boards' colour, read at High alone in the place of its 1024 file (the boards' section says why).

The rug is no fetched material: its one file is drawn by rule in this repo, by a script of its own, in three sizes
(its own section). The books' spines are a sheet drawn by rule in this repo too, by a script of its own, in two
sizes (the last section).

## The chimney breast's stone

### Files

| File | Pixels | Bytes | What it holds |
| --- | --- | --- | --- |
| public/assets/rooms/living-stone-colour-1024.webp | 1024 by 1024 | 353,222 | the colour, sRGB |
| public/assets/rooms/living-stone-form-1024.webp | 1024 by 1024 | 367,680 | red and green the normal's two ways across the face, blue the roughness; linear |
| public/assets/rooms/living-stone-colour-512.webp | 512 by 512 | 86,256 | the colour, sRGB |
| public/assets/rooms/living-stone-form-512.webp | 512 by 512 | 90,104 | as the form above |

### Tool and version

pipeline/rooms/pack_material.py, run by Python 3.14.8 with Pillow 13.0.0 and NumPy 2.5.5. The inputs were fetched
by curl with the user agent ctb-rooms-builder/1.0.

### Inputs

- Collection: Poly Haven, https://polyhaven.com (licence page https://polyhaven.com/license, read 2026-12-12:
  "Our assets are all licensed as CC0").
- Asset: Rock 08, https://polyhaven.com/a/rock_08, by Rob Tuytel, published 2018-09-13. One face of weathered tan
  and grey rock with no joints of its own, measured as 1.5 m by 1.5 m, tileable. List of its files:
  https://api.polyhaven.com/files/rock_08

The lossless files the set is made from (fetched 2026-12-12):

| Map | URL | Bytes | sha256 |
| --- | --- | --- | --- |
| colour, 2k PNG | https://dl.polyhaven.org/file/ph-assets/Textures/png/2k/rock_08/rock_08_diff_2k.png | 8,494,190 | d6d790f123f3c7bc16198391cca6fceea1c0473fbddc273c111aec36f116c7f6 |
| normal (GL), 2k PNG | https://dl.polyhaven.org/file/ph-assets/Textures/png/2k/rock_08/rock_08_nor_gl_2k.png | 7,831,504 | d7f01008d159f013311dfa2b062a6c51bafd181355214c4af6cfeedd50704ed4 |
| shade, roughness, metal, 2k PNG | https://dl.polyhaven.org/file/ph-assets/Textures/png/2k/rock_08/rock_08_arm_2k.png | 5,767,401 | 9719e4c32761e03221350f7cba830be0dead7599aac0919599dcb62daa09bd29 |

The sources are not kept in the repo.

### Command

    python3 -B pipeline/rooms/pack_material.py --colour rock_08_diff_2k.png --normal rock_08_nor_gl_2k.png \
      --arm rock_08_arm_2k.png --name stone --sizes 1024,512 --out public/assets/rooms

It printed: the lean taken out of the normal 0.1484 0.1464; the colour's mean in linear light 0.2788 0.2105
0.1353; the roughness's mean 0.5166. The last two are the settings' stone.map.mean and stone.map.rough
(src/world/rooms/roomSettings.ts). Run again on 2026-12-12 it made the same four files, byte for byte.

The colour is WebP at quality 88 (at 2048 pixels it leaves the source by 2.4 of 255 a channel in the mean). The
form file is WebP at quality 90: at 2048 pixels the normal read back leaves the source by 3.5 degrees in the mean,
where the source's own mean lean is 15.5 degrees. The shade map is not used. No file compressed for the graphics
card is made yet; that waits for its own proof.

### Takes

One take of the kept material. Two other materials were fetched and tried in the room and not kept; they stay
outside the repo: Rock 05 (https://polyhaven.com/a/rock_05, browner, with pale pits) and Rock Boulder Dry
(https://polyhaven.com/a/rock_boulder_dry, pale grey with large round marks).

### Why kept

The approved lit picture's breast stones are warm grey and tan rough faces in deep dark joints. The stones' form,
count and joints are the room's own (src/world/rooms/fieldstone.ts); the material gives only the surface, so it
must be one rock face and not a wall with joints. Rock 08 is that, and its tone sits nearest the approved stones'.
The 1024 set is the full set because at the hero lens it leaves the 2048 set by 0.58 of 255 in the mean on the
breast (measured), for a quarter of the bytes and of the memory.

### Date

Fetched and packed Dec 12, 2026.

## The floor's boards

### Files

| File | Pixels | Bytes | What it holds |
| --- | --- | --- | --- |
| public/assets/rooms/living-boards-colour-1024.webp | 1024 by 1024 | 219,708 | the colour with the shade map taken in, sRGB |
| public/assets/rooms/living-boards-form-1024.webp | 1024 by 1024 | 48,812 | red and green the normal's two ways across the face, blue the roughness; linear |
| public/assets/rooms/living-boards-colour-512.webp | 512 by 512 | 41,630 | as the colour above |
| public/assets/rooms/living-boards-form-512.webp | 512 by 512 | 5,826 | as the form above |
| public/assets/rooms/living-boards-colour-2048.webp | 2048 by 2048 | 952,850 | as the colour above; read at High alone, and so in the film (sha256 adb1a77eaa647f658a52a0f739a46eaf8692da7468228753b0522c06c78dcec4) |

### Tool and version

As for the stone: pipeline/rooms/pack_material.py, run by Python 3.14.8 with Pillow 13.0.0 and NumPy 2.5.5. The
inputs were fetched by curl with the user agent ctb-rooms-builder/1.0.

### Inputs

- Collection: Poly Haven, https://polyhaven.com (licence page https://polyhaven.com/license: CC0).
- Asset: Wood Floor, https://polyhaven.com/a/wood_floor, by Dimitrios Savva, published 2023-10-24. A clean indoor
  floor of 9 planks of 0.189 m, measured as 1.7 m by 1.7 m, tileable, its roughness 0.47 in the mean. List of its
  files: https://api.polyhaven.com/files/wood_floor

The lossless files the set is made from (fetched 2026-12-12):

| Map | URL | Bytes | sha256 |
| --- | --- | --- | --- |
| colour, 2k PNG | https://dl.polyhaven.org/file/ph-assets/Textures/png/2k/wood_floor/wood_floor_diff_2k.png | 21,423,099 | 33040146e3ea6fa47d7bbf4ccdecdf3443cdb831e72e1f33dede6ad6542b2b7c |
| normal (GL), 2k PNG | https://dl.polyhaven.org/file/ph-assets/Textures/png/2k/wood_floor/wood_floor_nor_gl_2k.png | 19,399,802 | 2364421a19aba9392bcd0ba14617e7e91ac2869ca3fab16d83563b5250d71bc8 |
| shade, roughness, metal, 2k PNG | https://dl.polyhaven.org/file/ph-assets/Textures/png/2k/wood_floor/wood_floor_arm_2k.png | 16,651,290 | 8e586020caf49073e3a3e7e6af3ab298dcd468db9ffa6dc4c62dd37728d38b45 |

The sources are not kept in the repo.

### Command

    python3 -B pipeline/rooms/pack_material.py --name boards --shade 1 --sizes 1024,512 \
      --colour wood_floor_diff_2k.png --normal wood_floor_nor_gl_2k.png --arm wood_floor_arm_2k.png \
      --planks 9 --first 0.9993 --middle 0.688 --out public/assets/rooms

It printed: the shade map taken into the colour, 1.00 of it (its mean 0.9132); the lean taken out of the normal
-0.0019 -0.0018; the colour's mean in linear light 0.2025 0.1085 0.0504; the roughness's mean 0.4714; over the
middle 0.688 of each of 9 planks the colour's mean 0.2065 0.1105 0.0512 and the roughness's mean 0.4693. The last
two are the settings' surfaces.boardsMap.mean and rough (src/world/rooms/roomSettings.ts); planks, first and the
middle share are its planks, first and cut. Run again on 2026-12-12 it made the same four files, byte for byte.

### The colour at 2048, added Dec 14, 2026

The three inputs were fetched again on 2026-12-14, each with the sha256 the table above names, and the command
was run with one size more:

    python3 -B pipeline/rooms/pack_material.py --name boards --shade 1 --sizes 2048,1024,512 \
      --colour wood_floor_diff_2k.png --normal wood_floor_nor_gl_2k.png --arm wood_floor_arm_2k.png \
      --planks 9 --first 0.9993 --middle 0.688 --out public/assets/rooms

It printed the same five lines as above and made the four shipped files again byte for byte. Of the 2048 pair
only the colour is kept (952,850 bytes); the form's 2048 file (377,220 bytes) is not shipped, and High reads the
1024 form with the 2048 colour. Why: at the closest view looking down a pixel of the 1024 colour lay over two of
the picture's and the wood's ring lines were drawn as stepped rows; with the 2048 colour they are fine lines
(pipeline/rooms/sharpness.md, the trial of Dec 14, has the numbers). On the card it holds 22.4 MB with its smaller
levels where the 1024 file held 5.6 MB. Medium and Low read the 512 set as before.

The colour is WebP at quality 88 and the form file WebP at quality 90, as for the stone. How far each leaves its
source was not measured for this material. No file compressed for the graphics card is made yet.

### Takes

One take of the kept material. Three others were fetched and tried in the room and not kept; they stay outside the
repo: Wood Floor Deck (https://polyhaven.com/a/wood_floor_deck, weathered outdoor boards, not a room's floor),
Laminate Floor 02 (https://polyhaven.com/a/laminate_floor_02, very plain) and Walnut Veneer
(https://polyhaven.com/a/walnut_veneer, no boards of its own and a strong streaked figure).

### Why kept

The approved lit picture's floor is long, smooth, varnished boards of deep warm brown. The room keeps its own
board width (0.13 m, read off the approved picture), its own brown and its own seam; the material gives the wood:
each board is cut from the middle 0.688 of one of the material's own planks at the material's own scale, so its
grain is not stretched and no seam of the material shows. Its own board ends are kept. Beside the approved picture
at the corner lens the boards read as sawn wood in a laid floor, where the rule's read as drawn stripes.

## The armchair's leather

### Files

| File | Pixels | Bytes | What it holds |
| --- | --- | --- | --- |
| public/assets/rooms/living-leather-colour-1024.webp | 1024 by 1024 | 220,266 | the colour, sRGB (sha256 d73d8b547538c96495f818bcefa249623a77dd0a490f005539559b0e4ec55e38) |
| public/assets/rooms/living-leather-form-1024.webp | 1024 by 1024 | 416,714 | red and green the normal's two ways across the face, blue the roughness; linear (sha256 9103f4caa526c124dc7b91f80e495dd3a2f23885378041f30f7b246b6c5024f4) |
| public/assets/rooms/living-leather-colour-512.webp | 512 by 512 | 47,108 | the colour, sRGB (sha256 d5f775fa643c4197029cc2bfc6c7a35d687c14cb5dbe7f08e2bd3c81c2654aec) |
| public/assets/rooms/living-leather-form-512.webp | 512 by 512 | 97,314 | as the form above (sha256 3257b05eff4e7c473f41588eaa4da96a5d471e1f9cf59ced3271b878fb87358d) |

### Tool and version

pipeline/rooms/pack_material.py, run by Python 3.14.8 with Pillow 13.0.0 and NumPy 2.5.5. The inputs were fetched
by curl with the user agent ctb-rooms-builder/1.0.

### Inputs

- Collection: Poly Haven, https://polyhaven.com (licence page https://polyhaven.com/license, read 2026-12-16:
  "Our assets are all licensed as CC0").
- Asset: Brown Leather, https://polyhaven.com/a/brown_leather, by Rob Tuytel, published 2020-05-25. One face of
  brown hide with its pores and fine creases and no seam of its own, measured as 0.4 m by 0.4 m, tileable. List
  of its files: https://api.polyhaven.com/files/brown_leather

The lossless files the set is made from (fetched 2026-12-16):

| Map | URL | Bytes | sha256 |
| --- | --- | --- | --- |
| colour, 2k PNG | https://dl.polyhaven.org/file/ph-assets/Textures/png/2k/brown_leather/brown_leather_albedo_2k.png | 7,372,676 | e3d2b4be0c73560e7ca061743a803531bff565a50ba6eee3ad77c6001d775feb |
| normal (GL), 2k PNG | https://dl.polyhaven.org/file/ph-assets/Textures/png/2k/brown_leather/brown_leather_nor_gl_2k.png | 7,284,076 | a9a3f2bf3d04c0ffefc97fbe6aa7b9ed56992359a9a97e37571faa6a15aeefd3 |
| shade, roughness, metal, 2k PNG | https://dl.polyhaven.org/file/ph-assets/Textures/png/2k/brown_leather/brown_leather_arm_2k.png | 7,486,171 | b7db6dc4fa33fc4869ca626fa65a266e79330da5620743852fa7cc3a16630fc4 |

The sources are not kept in the repo.

### Command

    python3 -B pipeline/rooms/pack_material.py --colour brown_leather_albedo_2k.png \
      --normal brown_leather_nor_gl_2k.png --arm brown_leather_arm_2k.png --name leather --sizes 1024,512 \
      --out public/assets/rooms

It printed: the lean taken out of the normal -0.0117 -0.0189; the colour's mean in linear light 0.0839 0.0276
0.0058; the roughness's mean 0.6622. The last two are the settings' armchair.hide.map.mean and rough
(src/world/rooms/roomSettings.ts). The colour is WebP at quality 88 and the form at quality 90, as the stone's.
The shade map is not used. Not done: a second run to see the same bytes; how far the packed files leave the
sources was not measured. No file compressed for the graphics card is made yet.

### How it is read

The chair keeps its own fitted colour (armchair.leather) and its folds by rule. The material gives the surface
alone: its light and dark and its hue about its own mean tone the fitted colour, its normal tips the face, and a
smoother place gleams more. It is read on three planes of the chair's own frame (top, side, front), one repeat to
0.4 m as measured. It takes the place of the rule's fine grain only: the soft patches and the long folds stay the
rule's, for they are the chair's wear and form and the material is 0.4 m of even hide. Where a file does not come
the hide is drawn by rule as before.

### Takes

One take of the kept material, and three drawings of it in the room on Dec 16, 2026. The first drew the material
in the place of the rule's patches and its grain, with the chair's colour and gleam as they stood: the levels
stayed within 3 in 100 of the rule's and the hide read flatter than the rule's. The second kept the patches and
fitted the colour and the gleam again by two rules named before it; the far arm's gleam met the approved's but
the lit cushion front rose 34 in 100 over it and the eye read the chair brighter and more orange. The third, the
one kept, has the patches and the old colour and gleam. Two other leathers of the same collection were looked at
by the collection's own pictures and tags and not fetched: Fabric Leather 01
(https://polyhaven.com/a/fabric_leather_01) and Fabric Leather 02 (https://polyhaven.com/a/fabric_leather_02).
Both are aged and wrinkled and the second is stitched: creases and seams of their own, which would repeat across
the chair and cross its own folds.

### Why kept

The approved lit picture's chair is deep brown hide, smooth and worn, with a fine grain that shows only near. The
chair's form, folds, patches and colour are the room's own; the material gives the surface alone, so it must be
one even face with no seam and no crease of its own. Brown Leather is that. At the 4K window it gives a fine
pebble where the rule's grain read smooth; at the visitor's first view it does not show, and the levels stay the
rule's (seat top 0.0459 beside 0.0460, cushion front 0.0313 beside 0.0314, measured). Not reached by it: the
approved's worn sheen on the seat and its broad creases, which are wear and form and not this material.

### Date

Fetched and packed Dec 16, 2026.

## The rug

### Files

| File | Pixels | Bytes | What it holds |
| --- | --- | --- | --- |
| public/assets/rooms/living-rug-colour-2048.webp | 2048 by 1290 | 834,200 | the rug's colour, knot by knot, sRGB; the rug's length along the picture's width; read at High, and so in the film (sha256 779def2137ddc475d068fef82362ef8476e00c6f47f6656d79ea0482eea0c7c8) |
| public/assets/rooms/living-rug-colour-1024.webp | 1024 by 645 | 245,498 | as above; read at Medium, and until the scene tells a level (sha256 e5bdc2d8d7fb23e3543de393e7033a4adf8996ef9bfb763d0c8c50f952c6e38e) |
| public/assets/rooms/living-rug-colour-512.webp | 512 by 323 | 69,478 | as above; read at Low (sha256 16b79cdb6939082481dc2926a981b6b0bfac3d85b7950187ccd6975939654144) |

The rug has no form file: its pile's light and dark, the locks and the tufts, are drawn into the colour. Which
size is read at which level is roomSettings.living.rug.file (src/world/rooms/roomSettings.ts). Where a file does
not come the room draws the rug by rule, as it did before the file.

### Tool and version

pipeline/rooms/rug_chart.py, run by Python 3.14.8 with Pillow 13.0.0 and NumPy 2.5.5.

### Inputs

None. No picture, scan or outside file goes in. Every figure is a rule in the script and every chance number
comes from one seed (1216; the band's dark blue takes its wool lots from 1218). The approved view S1e was looked
at for the rug's kind, colours and scale; none of its dots is in the files.

### Command

    python3 -B pipeline/rooms/rug_chart.py --out public/assets/rooms

It printed the three files with their sizes and bytes as in the table; the mean in linear light, whole 0.1976
0.1302 0.1052, the field 0.187 0.1077 0.0679, the bands 0.208 0.152 0.1413; and the share of each of the 15
yarns. Run again on 2026-12-16 on the same machine it made the same three files, byte for byte. Not tried: another
machine, another version of Pillow or NumPy. `--flat some/folder` writes the three sizes as PNG beside, for
looking at; those are not kept.

The files are WebP at quality 88, as the other colours. How far each leaves the drawn picture was not measured.
No file compressed for the graphics card is made yet.

### What is drawn

The rug is 2.54 by 1.60 m (the plan's box). A knot is 4 mm a side, so the chart is 635 knots by 400; the 2048
file holds about 3.2 pixels a knot. From the edge inward: an edge line, a narrow pale guard with a chain of small
lozenges, the broad band (a pale plum ground with a dark blue vine, rosettes, buds, leaves and dashes), an inner
guard of two pale toothed stripes about a rust stripe, and the field (brick red with darker red brown in stepped
patches, a lattice of small figures, a gold corner piece in each corner, a stepped medallion with two pendants).
The pile: each knot its own depth of dye, the wool's lots in bands across the rug, tufts and locks of two or
three knots with a lit crown and a dark gap, yarns meeting in a ragged soft edge, wear toward the foundation. The
head of the script says each rule.

### Takes

Four drawings of the form were made on Dec 15, 2026; the fourth is kept (Decision (651) 4 (d): the chart, the two
yarns of the band and the eased locks). Then the levels: the band's ground was fitted under the room's baked
light at the hero lens, with the approved's mottle smoothed by two dots, from 0.24 0.19 0.225 to 0.26 0.19 0.178
in linear light (Decision (662) 3 (a)). The band's figure was drawn once lifted 1.8 times, read as blue lines and
was thrown out; it stays 0.038 0.036 0.072.

Not fitted: the field's grounds and the guards. On Dec 16, 2026 the field was read and left: its place at the
hero lens stands where the bake's armchair shades the window's light (the bake held the chair as a closed box
1.2 m square until the bake b23), and two ways of reading it asked for opposite changes (the numbers are in the rooms builder's mail
of that night).

### Why kept

The approved lit picture has a worn hand-knotted rug with a pale band and a red field, seen at a low slant. The
rug drawn by rule in the room's own shader read speckled knot by knot there, with no soft edge between two yarns.
The file holds the knots, the locks and the soft edges once, and the graphics card thins it with the distance.

## The books' spines

### Files

| File | Pixels | Bytes | What it holds |
| --- | --- | --- | --- |
| public/assets/rooms/living-spines-form-1024.webp | 1024 by 1024 | 252,324 | 32 spines, 16 across and 2 up: red a spine's tone, green its gilt, blue its label; linear; read at High, and so in the film, and until the scene tells a level (sha256 449fe79ac47910d3e9368968c0547c8f78a71b0e1499cafb581bfb6119bae4b0) |
| public/assets/rooms/living-spines-form-512.webp | 512 by 512 | 107,356 | as above, each two by two points of the large file taken as one; read at Medium and Low (sha256 26629dfe54c7a347001dd8084da298d3dc3cc5ad8fc62166ae1a59fb6ddb3c09) |

Which size is read at which level is roomSettings.living.materialSets, as the stone's, the boards' and the
leather's (src/world/rooms/roomSettings.ts). Where the file does not come the spines are drawn by rule, as they
were before the sheet. In the graphics card's memory, with its smaller sizes: about 5.6 MB at High and about
1.4 MB at Medium and Low (four bytes a point and a third more; REASONED from the sizes, not measured on a card).

### Tool and version

pipeline/rooms/spines_sheet.py, run by Python 3.14.8 with Pillow 13.0.0 and NumPy 2.5.5.

### Inputs

None. No picture, scan, font or outside file goes in. Every figure is a rule in the script and every chance number
comes from one seed (1217). The approved view S1e was looked at for what its spines carry: raised bands, thin
gilt rules, a few lines of small lettering, a label on some, pale rubbed joints and heads. None of its dots is in
the files.

### Command

    python3 -B pipeline/rooms/spines_sheet.py --out public/assets/rooms

It printed the two files with their sizes, bytes and sums as in the table; the sum of the drawn points before
packing, 6eafdf18aaa567dab28b0bacac271a748611409f925c9000fdd3cb6f73513cf3; the tone's mean before it was set to
1, 1.0333; for the leather row, gilt on 0.0184 of a spine, a label on 0.1033 and 6 spines of 16 with a label; for
the cloth row, gilt on 0.0081, a label on 0.0247 and 3 of 16 with a label. Run again on 2026-12-16 on the same
machine it made the same two files, byte for byte. Not tried: another machine, another version of Pillow or
NumPy. `--flat some/folder` writes the two sizes as PNG beside, for looking at; those are not kept.

The files are WebP without loss: the three channels are masks with thin lines, and a lossy file would carry one
channel's edge into the next. No file compressed for the graphics card is made yet.

### What is drawn

A cell is 64 by 512 points of the large file; the spine is drawn on the inner 56 by 496 and its edge is carried on
into the margin, so a smaller size of the sheet does not take the next spine's tone. The lower row is 16 leather
bindings, the upper 16 cloth ones, a spine's head toward the picture's top.

A leather spine has five or six compartments parted by raised bands, each band lit above and shaded below; on
some a thin gilt fillet either side of every band; in the second compartment from the head two or three lines of
lettering between two gilt rules, on six in ten on a label; on some a second small label, or a gilt tool (a
lozenge, a flower of four petals, a cross of dots) in the other compartments; double rules at head and tail on
some; the head rubbed pale and ragged, the tail a little darker, the joints scuffed in runs, the bands' crowns
rubbed, a slow mottle, and on a few a thin crack or two down the back.

A cloth spine is flat and sunned, paler to the head, with a slow blotch and thin lines along its threads, and one
of five dresses: gilt lettering between two gilt rules with a short line below and one near the tail; the same in
ink; a paper label with ink lines; lettering that runs up the spine; rules and a row of dots at head and tail
with a small tool between. Its ends are frayed pale and its joints rubbed.

THE LETTERING SPELLS NOTHING. Each mark is two to four strokes chosen by the seed in a small box: a stem, a half
stem, a bar. Marks stand in groups with gaps as words do. No title, no name and no maker's mark is written or
copied, and the script holds no font and no word.

### How it is read

Each book takes the leather row or the cloth row by the rule that chose its binding before, and one spine of the
row by its own colour (src/world/rooms/living.ts, the book's kind). The label lies over the binding in the
label's colour as far as the rule's panel covered it; the tone lies over both; the gilt lies over all, in a gold
of the sheet's own (bookcase.spine.sheet.gold, cover gilt). The sheet stands in the place of the rule's bands,
panel, lettering and gilt bands. Each book's own colour, the rounded back's shade and the gleam stay the rule's.
A lying book reads the sheet turned, its head to one end. Triangles are as they stood: the books' mesh is not
touched.

### Takes

Three drawings in the room on Dec 16, 2026, at the hero lens, lit and lamps out. The first: the sheet in the
place of the rule, lettering of one point's stroke, gilt in the rule's own gold. The second: a large first line of
lettering with a stroke of two points, and the joints and heads rubbed further. The third, the one kept: a gold of
the sheet's own, paler and lighter, and the rules holding 0.55 of the lettering's gold. On S1e the lettering on a
dark blue spine stands 13 to 18 times over its binding, read in linear light over the brightest fiftieth of two
small boxes; ours stood 2.6 times over before the third.

### Why kept

The rule drew each spine as two or three broad dark bars with one pale stripe, which at the 4K window read as
dotted rows on flat slabs. The approved's spines read as old bound books: lettering in lines, thin rules, a label
here and there, rubbed edges. A drawn sheet gives that at the size the approved shows it, at no triangle more and
one file. The cases' fitted light: the mean of four shelves at the hero lens moved by -1.6 to +6.3 in 100, lit
and lamps out (MEASURED on the third drawing; the mail of that night has the four).

### Date

Drawn Dec 16, 2026.
