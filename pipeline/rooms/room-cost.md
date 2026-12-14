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

Materials 15 to 27 are not read yet.
