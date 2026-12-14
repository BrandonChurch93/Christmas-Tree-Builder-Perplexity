# The room's cost in a draw

A read, told and not judged, by Decisions (241) point 7 and (244) point 2. Nothing here is built.

## The measure

The look builder's, so the numbers stand side by side: the first view, the page's own first design (600 bulbs),
the high level, 1920 by 1080 at ratio 1, one sample, each draw timed from its call to the end of the finish, the
least of 4 draws, the software browser, this machine. The page is opened with `format=preview&scene=blockout`
and the look word. One material is left out by hiding its meshes; what is behind it is then drawn in its place,
so the parts do not add up to the whole.

## Read 1, each material left out (MEASURED, 09:11 to 09:20, head 2cc93bf)

| what | ms |
| --- | --- |
| stand-ins alone, no look word | 442 (33 draws, 60,306 triangles) |
| the real room, `look=room` | 6103, again 6057, again 6305 (64 draws, 103,258 triangles) |

The real room holds 28 materials; 22 of them run the one room shader (88,708 letters), told apart by a number.

| material | ms freed when left out |
| --- | --- |
| dark paint (rod, rings, window frame, bookcases, firebox frame; 8 meshes) | 1441 |
| plaster (7 meshes) | 1376 |
| books and cupboard knobs | 793 |
| floor | 726 |
| fieldstones | 592 |
| linen (the drapes) | 489 |
| mortar | 406 |
| the window's view | 325 |
| ceiling | 180 |
| far wall dressing | 138 |
| tree lights in the glass | 126 |
| brick and cheeks | 95 |
| snowfall | 41 |
| logs, ember | 1, 2 |

| joint of the slab | 154 |
| leather | 137 |
| candle flames | 112 |
| the three fire sheets | 69, 109, 24 |
| wax | 46 |
| candle glass | 24 |
| beam, garland, knit, rug, split logs | -16, -48, -10, -23, -186 |

The whole drew 6103, 6057, 6305 and 6363 ms through the read, so a line under about 200 ms is within the
measure's own play; the last five lines show it.

## Read 2, the kind written as a constant (MEASURED, 09:27 to 09:35, in the page alone, no source touched)

The 20 materials of the room's shader share one program and tell their kind by a number set at the draw. Read 2
writes each material's own kind into its text as a constant in the page, so each of the 20 has a program of its
own with the other kinds' lines struck by the compiler.

| what | ms |
| --- | --- |
| as shipped | 6209, 6163 |
| the kind as a constant | 1759, 1802, 1742 |
| the first draw after the change (20 programs made, then one draw) | 4502, 4210 |
| the first draw after a change to the one shared program | 8817, 9004 |

The picture's small print (64 by 36, every byte) is the same before and after. So about 4.4 s of the room's
5.7 s over the stand-ins are every dot of every piece paying for all the kinds' lines in the software browser,
and not any one material's own shading. What a card does with the same program is UNKNOWN here.

With the kind as a constant, each material left out in turn (ms under 1802; the play is about 60):
fieldstones 318, floor 283, plaster 247, dark paint 208, linen 186, leather 121, wax 93, books 87, ember 81,
ceiling 63, rug 61, slab joint 54, beam 53, garland 48, far wall dressing 44, knit 35, mortar 33, split logs 31,
brick 27, logs 5.

With the shared program, the drape's own block of baked light left out frees 361 ms and its thirty reads of the
tree's sheet alone 104 ms: every piece's every dot pays them, not the drape's alone.

## Read 3, one term left out, the kind as a constant (MEASURED, 09:36 to 09:44, in the page alone)

Under 1734 ms (again 1787; the play is about 50): the stone's own lines 166, the boards' own lines 159, the five
rule lights 153, the baked sheets 127, the candles 92. Within the play: the drape's block -35, its thirty reads 4,
its thread -10, the chair's block 8, the plaster's lines -17, the dark paint's -10, the linen's -34, the hide's
-49, the turned normal -14, the far half's rule 13.

The six materials that do not run the room's shader, left out in turn under 1815 ms (again 1763): the view in
the window 69, the lights in the glass -30, the snowfall 25, the three fire sheets 5, the candle flames 49, the
candle glass 96; all six together 153.

## Read 4, one kind's own lines left out of the shared program as shipped (MEASURED, 09:44 to 09:49)

Under 6268 ms (again 6453; the play is about 200): the split logs' lines 532, the brick's 524, the stone's 423,
the boards' 364, the rug's 314, the knit's 212. Each is paid by every dot of every piece.

## Read 5, one term left out of the shared program as shipped (MEASURED, 09:50 to 09:56)

This sitting ran slower than the others: as shipped drew 6681, 7073, 6954 and 6698 ms in it, so each line is a
range, under the least and under the most of those. The baked sheets out 5835 (850 to 1240 under); the five rule
lights out 6140 (540 to 930); the hide's own lines out 6220 (460 to 850); the candles out 6314 (370 to 760); the
chair's block out 6393 (290 to 680); the beam's own lines out 6586 (95 to 490). Every kind's own lines out: 2394
(the picture is then wrong; it shows what the shared light alone costs with no kind's lines beside it).

## What the reads say (REASONED from them)

1. The room's seconds are not any one material's. The dearest materials are the ones that cover the most dots,
   and each dot pays for the lines of all twenty kinds. With the kind a constant the same picture draws in 1.76 s
   where it drew 6.2 s.
2. Of the 1.3 s then left over the stand-ins, no one term holds more than about 0.17 s.
3. The drape's thirty reads of the tree's sheet cost 0.10 s as shipped, paid by every dot, and nothing that can
   be measured once the kind is a constant (Decision (206) point 3).

Not read: what a card pays for the shared program; the middle and the low level's pages; `npm run measure --
--budget --look room`.

## Line A built (Decision (254) point 2; MEASURED 10:23 to 10:34)

Each of the room's twenty surface kinds holds its kind in the shader's text as a constant and so draws by a
program of its own. Which kinds do is one constant, `roomSettings.living.programs`: all (the default), six
(plaster, dark paint, floor, books, fieldstones, linen; the rest share one program), none (as shipped before).
The other two are reached by a word with no new build: `?roomPrograms=six` or `?roomPrograms=none` in the page's
address, `--programs six` in `npm run room:views`, `setRoomPrograms` in Node.

The proof, before the commit: five pictures drawn before and after by the tool that draws each today, look=all,
and the raw pixels hashed (sha256 of the decoded picture, first 16 letters):

| picture | tool | size | before | after | pixels that differ |
| --- | --- | --- | --- | --- | --- |
| the hero lens, lit | room:views, view hero | 1600x893 | 81c7f7f62854e842 | 81c7f7f62854e842 | 0 |
| the hero lens, the tree dark | room:views, view bare | 1600x893 | a2be28cfb1fa79f7 | a2be28cfb1fa79f7 | 0 |
| the hero lens, lamps out | room:views, view out | 1600x893 | 331382e648663b50 | 331382e648663b50 | 0 |
| film frame 270 | still, preview, 4 samples | 960x540 | a6eb45b55e245214 | a6eb45b55e245214 | 0 |
| film frame 1800 | still, preview, 4 samples | 960x540 | b8ac3e8a35f79d95 | b8ac3e8a35f79d95 | 0 |

The before pictures of the lit and the lamps out hero and of the two frames were drawn at 10:03 to 10:08 on head
a629427 for row 138; the source of the room did not change between that head and the before of this proof.

The cost by the measure at the top of this file (look=room, one sitting, 10:28 to 10:29):

| value | least of 4 draws | the first still the page is asked for |
| --- | --- | --- |
| none, as shipped before | 6386 ms | 10165 ms |
| six | 2695 ms | 7029 ms |
| all, the default | 1781 ms | 5515 ms |

The tools drew faster by it in the same sittings: the hero's three views 23.0, 10.0 and 12.3 s (37.6 and 27.0 s
before for the lit and the lamps out), film frame 270 in 43 s and 1800 in 62 s, the whole command timed (about
90 to 110 s before).

NOT KNOWN: what a graphics card pays to make twenty programs, and what it gains. That is why the three values
stay.

## The drape's thirty reads: closed (Decision (254) point 5)

With the kind a constant the thirty reads of the tree's sheet on a drape cost 4 ms of a draw, within the play
of the measure (read 3). No speed pass is made.

## The low level's two thinnings, not built (Decision (254) point 4)

B, the stones flatter at the low level, and C, an even gleam at the low level. Each gives up picture for about
0.08 s of a draw in the software browser, as mail 109 put it and the Decision repeats it; the terms they thin
cost 166 ms (the stone's own lines) and 153 ms (the five rule lights) in all with the kind a constant (read 3).
What a phone's card gains is not known. They are decided when the low level's frame time is first read on a real
phone.

## Lines D and E built (Decision (254) point 3, (257) point 2; MEASURED 10:38 to 10:49)

D: the plaster and the ceiling lie whole on the baked sheets and have no gloss, so once the sheets have come
what the five rule lights give them is thrown away; they no longer run the five. Until the sheets come they run
them as before.

E: a candle lights only what stands above the mantel's top. A place under it took exactly nothing of the four
candles and now does not run them. Built by the place and not by a list of kinds, so it holds for the floor, the
rug, the chair, the split logs and the hearth stone that mail 109 named and for the foot of every wall as well,
and no list has to be kept true.

The proof, each on the same five pictures as line A's, drawn the same way: after D alone, and after D and E, all
five hashes are line A's (81c7f7f62854e842, a2be28cfb1fa79f7, 331382e648663b50, a6eb45b55e245214,
b8ac3e8a35f79d95); pixels that differ 0 in each.

The cost by the same measure, value all: 1757 ms and 1736 ms in two sittings (first still 5322 and 5367 ms),
where line A alone drew 1781 ms. That is 24 to 45 ms under, inside the play of the measure (about 50 ms), so
the gain is not shown; mail 109 put the two at about 90 ms together. Value none drew 6847 ms in the same sitting
(6386 ms before), slower, which is the sitting and not the lines: the machine was under other builders' load.
