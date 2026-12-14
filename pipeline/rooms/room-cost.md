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
