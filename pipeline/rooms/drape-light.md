# Where the drapes' light comes from

Two parts. The first is what is built now, measured on agent/rooms-plan with bake b12 at the corner lens (1600 by
893). The second is the record before b12, kept because it says why the drapes got places of their own.

## What is built (bake b12)

Each drape has three places of its own on the light sheet: a face turned into the room and a flank at each end
(`drape 1 face`, `drape 1 before`, `drape 1 after`, and the same for drape 2; places 14 to 19 of 20). Drape 1 is the
one beside the tree (z 1.74 to 2.24 along the right wall), drape 2 the one past the window (z 3.26 to 3.64).

How the room's drawing reads them (the drape's block in `src/world/rooms/living.ts`):

- The fire's, the tree's and the lamps' light: from all three places of the drape, each by how far the cloth faces
  that place, squared. Every fold's flank reads the end flank that looks the same way.
- The window's light: from the face alone. Only the one flank at the window's edge sees the glass, and the bake holds
  it about forty times brighter by the window than the face. Read by the cloth's facing it would paint that light on
  every fold. This is a rule of ours, held by a test in `tests/room-light.test.ts`.
- On top, the cloth's own rule from the settings (`curtain.cloth`): a flank turned from the fire or the tree keeps a
  share of their light (`away` 0.45, which now moves no figure by more than 0.005), and the valley of a fold is drawn
  at half its ridge (`valley` 0.5) so the folds read in flat light.
- The weights are the room's one set (fire 1.1, tree 1.6, lamps 0.22, window 1.2), the tree's at 0.35 of its gain
  beside lamps at the evening setting.

What the bake holds on the drapes (mean of each place in the float masters, before the weights):

| layer            | d1 face | d1 before | d1 after | d2 face | d2 before | d2 after |
|------------------|---------|-----------|----------|---------|-----------|----------|
| tree             | 0.773   | 0.409     | 0.048    | 0.079   | 0.162     | 0.008    |
| fire             | 0.146   | 0.185     | 0.019    | 0.037   | 0.015     | 0.015    |
| window           | 0.031   | 0.006     | 1.429    | 0.034   | 1.316     | 0.007    |
| lamp 0 (far)     | 0.761   | 0.141     | 0.643    | 1.212   | 0.095     | 0.406    |
| lamp 1 (near)    | 0.068   | 0.024     | 0.928    | 1.382   | 0.068     | 3.593    |

The lamps' sheet is the far lamp whole and the near lamp at 0.1 (`baked.lampShare`).

The drapes in the picture (light, linear, 0 to 1; approved, ours):

| state      | left drape   | right drape  |
|------------|--------------|--------------|
| lit        | 0.156, 0.180 | 0.107, 0.115 |
| lights out | 0.136, 0.137 | 0.031, 0.008 |
| bare       | 0.106, 0.122 | 0.105, 0.109 |

### The right drape with the lights out

It reads near black: 0.008 against 0.031. Taking one layer out at a time, the 0.008 is the tree's 0.005 to 0.006, the
window's 0.003 and the fire's 0.001. Nothing in the bake reaches it with the lamps off: the tree's light on its face
is a tenth of what it is on drape 1's (0.079 against 0.773), and the fire's and the window's are less than half of
that again. The weights are not the cause: the same weights give the left drape 0.137 against 0.136. The rug tells
the same (0.018 against 0.051). In the approved picture the right drape is also the coolest thing in the frame (red
over blue 1.65, the rest 2.4 to 3.3), so what is missing is a soft cool light far from the tree. No share was
changed for it.

Also seen in the picture and standing: with the lights out the left drape's flank toward the window is a hard dark
stripe (`d1 after`: tree 0.048).

## The record before b12

Measured on agent/rooms-plan at ed68e27 (bake b9, corner lens, 1600 by 893). The drapes then read the bare plaster
beside them. Nothing below is how the room is drawn now.

### In the bake

The drapes stand in the bake as plain boxes. The wall under them is in their shade, so each drape reads the bare
plaster beside it: the left one just before it (z 1.68 along the right wall), the right one past it (z 4.09).

Light on the right wall at 1.5 m up (texel squared times range, mean of the channels):

| layer  | z 1.30 | z 1.68 | z 1.90 (under the left drape) | z 3.45 (under the right drape) | z 3.75 | z 4.09 |
|--------|--------|--------|-------------------------------|--------------------------------|--------|--------|
| tree   | 0.636  | 0.607  | 0.001                         | 0.000                          | 0.011  | 0.046  |
| lamps  | 0.802  | 0.685  | 0.001                         | 0.003                          | 5.788  | 8.346  |
| fire   | 0.215  | 0.373  | 0.000                         | 0.000                          | 0.024  | 0.036  |
| window | 0.023  | 0.023  | 0.000                         | 0.005                          | 0.017  | 0.024  |

The tree's light past the right drape is about one thirteenth of what it is before the left drape. The near lamp
(at x 4.9, y 1.9, z 4.3) stands 0.6 m from that wall and gives nearly all the light there.

### In the mix

Light of each drape in the picture (linear, 0 to 1), each layer drawn alone:

| state      | place                        | all   | lean rule off | tree  | tree, lean rule off | lamps | fire  | window | rule-made light |
|------------|------------------------------|-------|---------------|-------|---------------------|-------|-------|--------|-----------------|
| lit        | left drape, pale part        | 0.267 | 0.379         | 0.228 | 0.334               | 0.007 | 0.001 | 0.001  | 0.000           |
| lit        | left drape, strip by window  | 0.006 | 0.377         | 0.000 | 0.333               | 0.004 | 0.000 | 0.001  | 0.000           |
| lit        | right drape                  | 0.202 | 0.302         | 0.001 | 0.005               | 0.192 | 0.000 | 0.001  | 0.000           |
| lights out | left drape, pale part        | 0.235 | 0.343         | 0.227 | 0.334               | 0.000 | 0.000 | 0.001  | 0.000           |
| lights out | left drape, strip by window  | 0.001 | 0.342         | 0.000 | 0.333               | 0.000 | 0.000 | 0.001  | 0.000           |
| lights out | right drape                  | 0.002 | 0.007         | 0.001 | 0.005               | 0.000 | 0.000 | 0.001  | 0.000           |
| bare       | left drape, pale part        | 0.129 | 0.140         | 0.000 | 0.000               | 0.018 | 0.001 | 0.001  | 0.063           |
| bare       | left drape, strip by window  | 0.102 | 0.135         | 0.000 | 0.000               | 0.010 | 0.000 | 0.001  | 0.061           |
| bare       | right drape                  | 0.449 | 0.544         | 0.000 | 0.000               | 0.371 | 0.000 | 0.001  | 0.046           |

The layers alone do not add up to the whole, since the picture's tone curve is not a straight line.

### What it says

1. The right drape is lit by the near lamp and by nothing else. With the lamps out it has the tree's 0.046 of the
   wall past it and no more: black. That is the bake, not the mix.
2. The lean rule (`baked.rake`, made for the stones) strikes the tree's and the fire's light out of every flank of a
   fold that faces away from the tree. The folds are steep (0.173 m deep over half of 0.085 m), and the flanks the
   lens sees face the front of the room, away from the tree. On the left drape that makes the dark strip by the
   window (0.006 against 0.377 with the rule off) and takes a third off the pale part.
3. The stored value near 48 38 29: the right drape made to read the wall at z 1.68 gives 49 38 29 with the lean
   rule on and 179 146 109 with it off. The tree's light was there in the sheet and the lean rule struck it out on
   the flanks seen from the lens. What was left was the lamps' 0.685 times 0.12 and the window's.
4. In the bare state the right drape (0.449) is twice the wall right of the tree (0.204): the near lamp at the dark
   tree's weight of 0.22.


## The bounce weighed apart (tried, stopped, standing at 1 and 1)

The question: with the lamps out the approved room is soft and readable far from the tree (the right drape 0.031,
the rug 0.051) where ours is black (0.008, 0.018). Could more of the tree's and the window's bounced light, and no
more of their direct light, lift the far side without moving the near side?

How it was weighed. The tree's and the window's layers were baked a second time with the light that comes straight
from the source only (`bake_room.py`, layers `tree-direct` and `window-direct`, the same seed and samples, 147 s
for both). The pack (`pack_light.py`) then makes each layer as direct plus k times (whole less direct), by the
room's settings `baked.bounce`. No new layer, no new channel, no new bytes. Any k but 1 is a named departure from
the bake's physics: more bounce than the plan's colours give.

What the masters say (the share of each place's light that is bounced, at k 1): the tree's layer on the floor 34%,
the ceiling 22%, the right wall 18%, the chimney breast 24%, the left drape's face 11%, the right drape's face 31%.
The window's layer on the right wall and on both drapes' faces 100% (the glass sees none of them), on the floor
38%, on the ceiling 15%.

The room with the lamps out, corner lens, light of each patch (linear, 0 to 1), drawn at each pair:

| patch                         | approved | k 1, 1 | tree 3, window 1 | tree 1, window 2.7 | tree 1, window 5 |
|-------------------------------|----------|--------|------------------|--------------------|------------------|
| plaster right of the tree     | 0.250    | 0.250  | 0.392            | 0.271              | 0.299            |
| plaster beside the window     | 0.171    | 0.185  | 0.257            | 0.223              | 0.272            |
| ceiling                       | 0.194    | 0.207  | 0.265            | 0.209              | 0.212            |
| floor in front of the hearth  | 0.018    | 0.015  | 0.017            | 0.015              | 0.016            |
| stone above the mantel        | 0.044    | 0.045  | 0.082            | 0.051              | 0.058            |
| rug                           | 0.051    | 0.018  | 0.036            | 0.023              | 0.032            |
| left drape                    | 0.136    | 0.137  | 0.184            | 0.150              | 0.169            |
| right drape                   | 0.031    | 0.008  | 0.013            | 0.015              | 0.029            |
| books left of the hearth      | 0.005    | 0.004  | 0.004            | 0.004              | 0.005            |

The bounds: no near patch (the wall right of the tree, the left drape, the hearth's floor) moves by more than a
tenth, so 0.275, 0.151 and 0.017 at most; the far patches come within a quarter of the approved, so the right drape
0.023 at least and the rug 0.038 at least.

What it says.

1. The window alone, at the edge of the near bound (k 2.7: the left drape 0.150, the wall 0.271): the right drape
   0.015 and the rug 0.023. Both miss.
2. The tree's bounce costs more near than it gives far: for each 0.01 it adds to the rug it adds 0.08 to the wall
   right of the tree, where the window adds 0.035. So no share of the tree's k helps a pair inside the bound.
3. Past the bound: at window 5 the right drape arrives (0.029) but turns blue (red over blue 0.77, the approved
   1.65), the rug still misses (0.032), and the wall and the left drape have moved by a fifth and more. At tree 3
   the rug still misses (0.036) and the wall has moved by more than half.
4. So no pair of k brings the far patches within a quarter inside the near bound. By the stop rule the two stand
   at 1 and 1, the sheets are byte for byte the ones before the trial, and no share was changed.

The second masters are not kept in the repository. To weigh again: bake `tree-direct,window-direct` into the
folder of the masters, set `baked.bounce`, run `node tools/room-bake.mjs` and the pack as in the README.

## The tree's lights weighed by where they sit (a named departure, walls 0.9 and room 3.7)

The question (brief 13): with the lamps out seven of the nine patches sit on the approved, and the two that miss,
the rug and the right drape, lie on the room's side of the tree. The 160 lights of the tree are spread evenly round
the cone and their strength was fitted on the wall behind the tree. Could the lights that look into the room weigh
more than the lights that look at the walls?

This is a NAMED DEPARTURE from the bake's physics: the strand weighs more toward the room than toward the walls.

How it is made. The room's part is the lights low on the tree that look into the room (`baked.treeSides` in the
settings): round the bearing -45 degrees (0 looks at the open front, -90 at the left wall; -45 looks between the
two, at the rug and the lens), whole within 22.5 degrees of it and none past 45, whole below 0.63 m and none above
0.9 m. The two fades leave no line on the floor. About ten lights' worth of the 160. It is baked again by itself
(layer `tree-room`, the same seed and samples, 70 s), and the pack makes the layer as walls times the whole plus
(room less walls) times `tree-room`: the lights of the room's part weigh "room", all the others weigh "walls".
No new layer, no new channel, nothing new in the drawing; the tree's sheet is 68,942 bytes (it was 67,009) and the
four together 224,998.

Why low and why that bearing. A reckoning of the lights' direct light on each patch (not kept in the repository)
said that a light anywhere on the front of the tree lights the plaster under the window and the left drape more
than it lights the right drape, and that a light high on the tree lights the ceiling and the stone as much as the
rug. The low lights toward the front left give the rug the most for the least on the seven. A first band by the
bearing alone (toward the open front, any height) put 40% of the left drape's light in the room's part and was
dropped.

What the masters say (the share of each place's light from the tree that the room's part holds): the right wall
behind the tree 1%, the right wall under the window 7%, the ceiling 7%, the floor before the hearth 11%, the
chimney breast 5%, the rug 13 to 17%, the left drape's face 1%, the right drape's face 16%, the armchair's side
toward the room 40%.

The room with the lamps out, corner lens, light of each patch (linear, 0 to 1), drawn at each pair (walls, room):

| patch                         | approved | 1, 1  | 1, 5  | 0.9, 5 | 0.87, 3.7 | 0.9, 3.7 (kept) |
|-------------------------------|----------|-------|-------|--------|-----------|-----------------|
| plaster right of the tree     | 0.250    | 0.250 | 0.260 | 0.231  | 0.219     | 0.228           |
| plaster beside the window     | 0.171    | 0.185 | 0.220 | 0.199  | 0.181     | 0.187           |
| ceiling                       | 0.194    | 0.207 | 0.255 | 0.241  | 0.192     | 0.196           |
| floor in front of the hearth  | 0.018    | 0.015 | 0.018 | 0.017  | 0.016     | 0.016           |
| stone above the mantel        | 0.044    | 0.045 | 0.058 | 0.052  | 0.046     | 0.048           |
| rug                           | 0.051    | 0.018 | 0.041 | 0.038  | 0.029     | 0.030           |
| left drape                    | 0.136    | 0.137 | 0.143 | 0.129  | 0.122     | 0.127           |
| right drape                   | 0.031    | 0.008 | 0.012 | 0.011  | 0.010     | 0.010           |
| books left of the hearth      | 0.005    | 0.004 | 0.004 | 0.004  | 0.004     | 0.004           |

The bounds: each of the seven within a tenth of the approved or no farther from it than it stood (the plaster
right of the tree 0.225 to 0.275, beside the window 0.188 at most, the ceiling 0.213 at most, the stone 0.048 at
most, the left drape 0.122 at least); the rug 0.038 at least; the right drape 0.023 at least with red over blue
between 1.3 and 2.0.

What it says.

1. No pair inside the bounds brings the rug in. The rug reaches 0.038 only at room 5, where the plaster beside the
   window (0.199 to 0.220), the ceiling (0.241 to 0.255) and the stone (0.052 to 0.058) are out. Taking the walls'
   weight down gives room for more, but the plaster right of the tree and the left drape leave their bounds below
   walls 0.9 (0.219 and 0.122 at 0.87).
2. Kept: walls 0.9, room 3.7. All seven inside their bounds, three of them at the edge (beside the window 0.187,
   the stone 0.048, the plaster right of the tree 0.228). The ceiling comes onto the approved (0.196 on 0.194).
   The rug goes from 0.018 to 0.030: it was a third of the approved and is now three fifths.
3. The right drape does not answer: 0.010 at the kept pair, 0.012 at room 5, red over blue 2.2 to 2.4. In the
   masters its face holds 0.41 of the tree's light that falls on the plaster under the window; in the picture it
   shows 0.05 of that plaster, where the approved shows 0.18. A first reading laid that on the lean rule on the
   folds' flanks. Measured afterwards (point 5), the lean rule is the smaller part of it.
4. The ceiling's patch does not move on a straight line between the pairs (0.192 at 0.87 and 3.7, 0.241 at 0.9
   and 5); why was not found. The other patches do.

5. What the right drape still lacks, measured at the kept pair with the lamps out (corner lens, one view each,
   a value held for that one run and nothing changed in the settings). Light of the patch, and red over blue:

   | drawn                                         | right drape   | rug           | left drape    |
   |-----------------------------------------------|---------------|---------------|---------------|
   | approved                                      | 0.031, 1.65   | 0.051, 2.77   | 0.136, 3.32   |
   | ours                                          | 0.010, 2.23   | 0.030, 4.68   | 0.127, 2.97   |
   | ours, the lean rule off, the fold's shade kept| 0.013, 2.49   | 0.030, 4.68   | 0.129, 2.98   |
   | ours, the lean rule and the fold's shade off  | 0.017, 2.39   | 0.030, 4.68   | 0.170, 2.82   |
   | ours without the tree's layer                 | 0.002, 0.54   | 0.001, 0.62   | 0.002, 0.94   |
   | ours without the window's layer               | 0.007, 4.62   | 0.025, 7.35   | 0.120, 3.38   |
   | so the tree's part                            | 0.008, 3.28   | 0.029, 5.39   | 0.125, 3.06   |
   | so the window's part                          | 0.003, 0.81   | 0.005, 1.26   | 0.007, 0.61   |
   | what is missing (approved less ours)          | 0.021, 1.45   | 0.021, 1.29   | 0.009, 8.55   |

   The parts are differences of pictures after the tone curve, so they do not add up exactly (they overshoot the
   whole by 0.002 to 0.005). A run with the fire's layer held at 0 did not take (the fire sets its own value each
   frame), so the fire's part is not in the table; with the lamps out the tree's and the window's parts already
   make the whole.

   What it says. The lean rule takes 0.003 of the right drape's light and the fold's shade 0.004 more; with both
   off the drape stands at 0.017, still under 0.023, and warmer. The light that is missing is near grey (red over
   blue 1.45), where the tree's light on that cloth is warm (3.3) and the window's is blue (0.8). So no weight on
   the tree's layer can meet both bounds there: reckoned from the parts, about 2.6 times the tree's light on it
   reaches 0.023 and the red over blue then stands near 2.7, outside 1.3 to 2.0. The same holds on the rug: what
   is missing there is near grey (1.29) and the tree's light on our rug is red (5.4), so more of the tree's light
   takes the rug's colour farther from the approved (it stands at 4.68 on 2.77). By their colour the two far
   patches lack a cooler light as much as the tree's: the window's, or a grey light off the room. Part of the
   rug's gap is the rug's own colour, which no light mends. The kept pair itself moved both colours the wrong
   way: the rug's red over blue was 4.19 at 1 and 1 and is 4.68, the right drape's was 2.00 and is 2.23.
6. What the kept pair cost. The plaster right of the tree stood on the approved at 1 and 1 (0.250) and stands at
   0.228, at its bound; the left drape went from 0.137 to 0.127 on 0.136. Along the edge where the plaster beside
   the window holds at 0.188, each further 1 of the room's weight (with 0.046 less of the walls') gives the rug
   about 0.005 and takes about 0.011 from the plaster right of the tree, reckoned on straight lines through the
   five drawn pairs. So the kept pair is as far as the rug goes inside the bounds, and the plaster right of the
   tree paid for it. Not tried: any weight on the window's layer (the
   bounce trial above took the window's bounce to 5 and stopped on other patches).

The lit and the bare room at the kept pair are in the report of brief 13; the bare room does not move at all (the
tree is dark there and its layer is off).

## Brief 14: the far side with the lights out (tried, not met, nothing kept) and the lit room at Evening

All numbers MEASURED on the corner lens at 1600 wide, light in linear units, after main 7de6b55 was merged.

### Ruling A: the night window counting for more as the lamps go down (one bounded trial, about 4 of 20 minutes)

Lights out. The bounds are the nine of brief 13. Nothing was committed.

| patch | approved | stands | window x2.5 | window x4.5 |
| --- | --- | --- | --- | --- |
| plaster right of the tree | 0.250 | 0.228 | 0.247 | 0.272 |
| plaster beside the window | 0.171 | 0.187 | 0.221 | 0.264 |
| ceiling | 0.194 | 0.196 | 0.199 | 0.203 |
| floor before the hearth | 0.018 | 0.016 | 0.018 | 0.021 |
| stone above the mantel | 0.044 | 0.048 | 0.062 | 0.083 |
| rug | 0.051 | 0.030 | 0.039 | 0.052 |
| left drape | 0.136 | 0.127 | 0.138 | 0.156 |
| right drape (red over blue) | 0.031 (1.65) | 0.010 (2.23) | 0.017 (1.27) | 0.029 (0.88) |
| books | 0.005 | 0.004 | 0.006 | 0.011 |

What broke: the window lights the plaster beside it, the stone and the books sooner than it lights the far side.
At 2.5 the rug comes in, and the plaster beside the window, the stone and the books go out; the right drape turns
too blue (1.27 under 1.3) before it is bright enough. With a lower first weight on the tree (walls 0.8, room 3.7,
window x1.9): plaster right of the tree 0.210, stone 0.051, left drape 0.119, all three out; rug 0.033; right
drape 0.013 at 1.45.

The second lever, a low neutral fill tied to the tree being lit (a probe, taken out again), at 0.02 and at 0.05:
plaster right of the tree 0.244 and 0.269, plaster beside the window 0.203 and 0.227 (out), stone 0.052 and 0.059
(out), rug 0.034 and 0.040, right drape 0.013 and 0.019, books unmoved. Reckoned on a straight line: the plaster
beside the window (upper bound) against the plaster right of the tree (lower bound) leaves room for a fill of
about 0.013, worth 0.002 on the right drape. The nearest point inside the bounds is where the room stands.

### Ruling B: the lit room at Evening, lit too evenly away from the tree and the fire

Which light put 0.033 on the stone above the mantel when the tree came on: the tree's baked layer on the chimney
breast, about 0.025 (the tree stands 0.88 m right of the hearth's middle and 0.75 m before the slab, so its lights
shine square on the breast), and the tree's gleam on the fieldstone by rule, about 0.008, which was never weighed
beside lamps. The lean rule is not it.

What was built, two changes:

1. `baked.besidePlaces` in roomSettings: beside lamps that are on, the ceiling keeps 0.75, the chimney's stone
   (breast and cheeks, sheet and gleam) 0 and the drapes 0.85 of the tree's share beside lamps. Each runs back to
   1 with the lamps out on the line that share runs on. A NAMED DEPARTURE from the bake, and three numbers set on
   three patches, since each patch was ordered in. A share of 0 means the chimney takes none of the tree's light
   at Evening or above; the slab of the hearth keeps it. The mantel, the garland and the candles on the stone are
   drawn by rule and still take the tree's share (0.35).
2. TAKEN BACK (12efcb6), and the reason given for it here was wrong. The lamps' sheen on the boards went 0.6 to
   1.2 on the word that the patch before the hearth is lit by the lamps. It is not: it is lit by the fire's gleam
   on the boards, drawn by rule (0.121 of the patch at the corner lens with each light held at 0 in turn; the
   lamps' sheet is 0.008). The sheen stands at 0.6 again. See brief 15 below for the patch as it stands.

The table is the room as it stood after both changes, before the sheen was taken back.

| patch, lit at Evening | approved | before | after |
| --- | --- | --- | --- |
| plaster right of the tree | 0.317 | 0.310 | 0.310 |
| plaster beside the window | 0.210 | 0.220 | 0.220 |
| ceiling | 0.270 | 0.304 | 0.283 |
| floor before the hearth | 0.146 | 0.131 | 0.135 |
| stone above the mantel | 0.073 | 0.111 | 0.078 |
| rug | 0.065 | 0.071 | 0.071 |
| left drape | 0.156 | 0.176 | 0.168 |
| right drape | 0.107 | 0.116 | 0.115 |
| books | 0.012 | 0.020 | 0.020 |

Lights out: the same in every pixel as before. Bare at Evening: only the floor before the hearth moves, 0.127 to
0.131 on 0.155.

NOT MET: the books, 0.020 on 0.012 (bare 0.016 on 0.013). Tried and taken out again: a book taking 0.75 of the
lamps and 0.15 of the tree's light by rule gives 0.013 lit and 0.011 bare, with the lights out unmoved. It was
not kept because a standing test holds that the things drawn by rule take the lamps whole and the tree by the one
share, and that test is not loosened without a ruling.

## Brief 15: what was set right, and the gleam's breadth (tried, one number does not do it, nothing kept)

Set right: the lamps' sheen is back at 0.6 (above). The tree's gleam on the chimney's fieldstone, drawn by rule,
takes the one share beside lamps like everything drawn by rule (689f317), whatever the place's number; the baked
sheet on the stone keeps the place's number (0). The departure `baked.besidePlaces` stands as named, on two
terms: no further number is set on one place to bring one patch in, and at the look sample it is weighed again
first against the real lights.

The room as it stands, corner lens, approved then ours. Lit at Evening: plaster right of the tree 0.317, 0.310;
beside the window 0.210, 0.220; ceiling 0.270, 0.283; floor before the hearth 0.146, 0.131; stone 0.073, 0.081;
rug 0.065, 0.071; left drape 0.156, 0.168; right drape 0.107, 0.115; books 0.012, 0.020. Bare: floor before the
hearth 0.155, 0.127. Lights out: 0.018, 0.016.

The floor before the hearth by layer, lit, hero lens then corner lens, each light held at 0 in turn: the fire's
gleam by rule 0.050, 0.121; the fire's sheet 0.010, 0.003; the fire's sheen 0.003, 0.002; the lamps' sheet 0.008,
0.008; the tree's sheet 0.007, 0.003; the window 0.001, 0.002. The streak is narrow and straight under the fire;
the hero lens's box sits right of it, so it reads 0.068 there against 0.131 at the corner lens.

The breadth trial. One number set the gleam's breadth on the boards (the power, 70 as it stands), with the
strength (0.8 as it stands) following so that the streak's middle does not grow. Bounds: lit 0.131 to 0.161,
lights out 0.0162 to 0.0198, bare 0.1395 to 0.1705.

| breadth, strength | hero lit | hero out | hero bare | corner lit | corner out | corner bare |
| --- | --- | --- | --- | --- | --- | --- |
| 70, 0.8 (as it stands) | 0.068 | 0.015 | 0.061 | 0.131 | 0.016 | 0.127 |
| 30, 0.66 | 0.123 | 0.022 | 0.116 | 0.160 | 0.018 | 0.155 |
| 22, 0.55 | 0.139 | 0.024 | 0.129 | 0.157 | 0.018 | 0.150 |
| 16, 0.46 | 0.156 | 0.028 | 0.143 | 0.158 | 0.020 | 0.146 |
| 10, 0.30 | 0.164 | 0.034 | 0.139 | 0.139 | 0.024 | 0.114 |

No one number holds all six. The hero lens lit needs the breadth at 22 or broader; at every breadth from 30
down the hero lens with the lights out is over (0.022 to 0.034 on 0.018), because the same breadth spreads the
tree's and the window's gleam onto the box when the fire is low. At 16 and 0.46 five of the six hold and the
other eight patches at the corner lens do not move (rug 0.071).

RULED AND TAKEN: 16 and 0.46 (`surfaces.floorGleamNarrow` and `surfaces.floorGloss`). A broader and weaker gleam
of the boards, not a stronger light. Measured again from the built settings: the same six numbers as the row
above. THE MISS, named and pinned in tests/room-living.test.ts with the bound not widened: the hero lens with the
lights out, 0.028 on a bound of 0.0198. Beside it: with the lamps on the streak's middle does not grow (the
brightest 1 in 100 of the floor under the hearth, hero 0.568 to 0.543, corner 0.579 to 0.530), but with the
lights out at the corner lens it does, 0.093 to 0.144, for the same reason as the miss.

The stone at Dark sits 0.001 under its lights out value (0.0469 at 16 in 100 of the lamps against 0.0479 with
them out): the stone's share falls faster than the lamps' own light climbs. Named, nothing built.

## Briefs 16 and 17: the stone's faces, the plan study, option A (bake b17), and the fire

Written at 6:45 AM MT on Dec 12, 2026, from the reports sent to the lead. What is not copied here is said so.

### Brief 16: the stone

The chimney's stones were made smaller to the approved picture's count (bf42d3e), the joints deeper and wider and
the shoulders rounder (de1cf97), the faces craggier (abe1d0e). The settings as they stand: shade 0.53 to 1.35,
relief 0.045, rough 0.024, roughGrain 0.085, roughRings 5, roughShade 0.6, roughStep 2, tilt 0.5, joint 0.018 to
0.030 m, jointColour 0.07, 0.058, 0.045, jointDark 0.25. RULED by the lead at 5:32: no further step by tone; the
stone rests until the room's light is taken up. The tables (a) and (b) of the 5:29 report (the layers' shares on
the stone, and the tree to the chimney) are in that report and are not copied here.

### The plan study (by numbers, no browser)

Both lenses were projected by a small model (the hero's lens of the plan, and the lens read off S1e). The model
met our own pictures to 0.005 of the width. Finding: the trunk (0.600 on 0.598), the bookcase's end (0.538 on
0.526) and the window (0.768 on 0.762) already stood where S1e has them on the hero lens; the breast did not
(0.200 to 0.476 on 0.177 to 0.419). The breast was too wide, not the trunk misplaced. The fit of the breast's two
edges: x 2.61 to 3.99 on the hero lens, 2.77 to 4.18 on the corner lens; the middle, 2.69 to 4.08, was proposed as
option A and taken by the lead. The gap between the tree's twigs and the bookcase is the tree's reach (ours 0.102
of the width on 0.129), not the room's.

### Option A as built (8d761e3, da5776e)

| box | before, x edges | after, x edges | how |
| --- | --- | --- | --- |
| hearth | 2.74 to 4.50 | 2.69 to 4.08 | the middle of the two lenses' fits |
| bookshelf left | 0 to 2.74 | 0 to 2.69 | fills the wall to the breast |
| firebox | 3.02 to 4.22 | 2.90 to 3.81 | read off S1e on its own rows |
| mantel | 2.70 to 4.54 | 2.57 to 4.18 | read off S1e on its own rows |
| hearth slab | 2.62 to 4.40 | 2.70 to 4.17 | S1e's front corners; its depth 0.38 kept, not read |
| bookshelf right | 4.50 to 5.45 | 4.08 to 5.45 | its end stays: it already agreed with S1e |
| wood stack | 2.45 to 2.95 | 2.25 to 2.75 | where S1e's logs lie; 2.78 met the tree's outline in the film's test |
| fire tools | at 4.28 | at 4.05 | 0.12 m in from the slab's right end, as before |

The trunk, every lens, the shell, the loop, the armchair, the rug and the gifts did not move. The coursed stones
are 0.09 to 0.41 m wide (0.11 to 0.52 before) so a line meets 7, 6, 6, 9, 7 across and 6, 6, 6, 6, 7 up on the
breast above the mantel. All seven masters were baked again into out/work/rooms/bake/b17 (tree 169 s, tree in the
room 70, fire 93, window 93, the lamps 64, 64, 65) and the four sheets packed from them (ranges: fire 26.46, tree
1.384, lamps 55.10, window 4.71). No line of the film builder's two tests changed.

The five marks after A, shares of the width (S1e, hero lens, corner lens): breast left 0.177, 0.192, 0.163;
breast right 0.419, 0.430, 0.408; bookcase end 0.526, 0.538, 0.520; trunk 0.598, 0.600, 0.578; window 0.762,
0.768, 0.748.

The patches at the corner lens after A (approved, before, after), the three hearth boxes of ours moved with the
breast, no bound moved:

| patch | lit | lights out | bare |
| --- | --- | --- | --- |
| plaster right of the tree | 0.317, 0.310, 0.306 | 0.250, 0.228, 0.224 | 0.222, 0.218, 0.214 |
| plaster beside the window | 0.210, 0.220, 0.220 | 0.171, 0.187, 0.187 | 0.122, 0.141, 0.141 |
| ceiling | 0.270, 0.283, 0.281 | 0.194, 0.196, 0.196 | 0.228, 0.218, 0.216 |
| floor in front of the hearth | 0.146, 0.158, 0.190 | 0.018, 0.020, 0.020 | 0.155, 0.146, 0.183 |
| stone above the mantel | 0.073, 0.079, 0.072 | 0.044, 0.041, 0.032 | 0.077, 0.077, 0.071 |
| rug | 0.065, 0.071, 0.071 | 0.051, 0.030, 0.030 | 0.064, 0.053, 0.053 |
| left drape | 0.156, 0.168, 0.160 | 0.136, 0.127, 0.125 | 0.106, 0.122, 0.114 |
| right drape | 0.107, 0.115, 0.116 | 0.031, 0.010, 0.010 | 0.105, 0.109, 0.110 |
| books left of the hearth | 0.012, 0.020, 0.017 | 0.005, 0.004, 0.003 | 0.013, 0.016, 0.014 |

TWO MISSES NEW WITH A, named, not mended. The stone with the lights out, 0.032 on a bound of 0.0397: the breast's
right edge stands 0.42 m farther from the trunk, and the tree's light with the lamps out falls off too fast with
distance (the open point). Tone cannot mend it (lit over lights out is 2.25 ours on 1.65 approved). RULED: no
step by tone, no bound moved; it is cured when the room's light is taken up for the look sample. The floor in
front of the hearth, lit 0.190 on a bound of 0.161 and bare 0.183 on 0.1705: it is the fire's baked sheet (the
floor's sheen of the fire is 0.009 of it), so nothing drawn in the firebox moves it.

### The fire (64a5317, 28c9f4d, 1857507, and the low flame)

Read off S1e at full size, as shares of the firebox's mouth: the white body of the fire 0.43 wide and 0.52 high,
its top 0.35 under the head, its foot 0.87; tongues to about a sixth under the head; the back bricks at the
flame's height 0.21, the cheek 0.35; the logs a little over half the mouth wide, their top a third of the mouth
over the slab; a bed of coals under the grate and before it. Ours before: white body 0.31 wide and 0.39 high,
bricks 0.03, no bed.

Built, each by the plan's firebox by name so a move of the plan carries it: three flame sheets by shares of the
firebox, each with its own place in the noise, their tops cut into points; the grate a share of the firebox wide
with lower logs; an ember bed; the firebrick's take of the fire 0.3 to 1.2. Ours after: white body 0.50 wide and
0.51 high, top 0.38 under the head, foot 0.89, bricks 0.17, the whole mouth 0.237 on 0.309. With the lamps out
the flame keeps a share of its own brightness (lowGlow 0.22): the mouth reads 0.041 on S1-out's 0.042, where it
read 0.011. The fire's motion is a function of the app's clock: no random call, no timer. No bake.

Not moved by any of it, because they are the baked sheet's: the floor in front of the hearth and the stone.

## Point 8: the folds (three drawings, the third kept, Decision (146))

The lack: the cloth at the hero lens read as even ribs. The level of each drape was right and the range inside the
cloth was not: lit, the left drape's darkest tenth stood at 0.097 on the approved's 0.039 and its columns' least
over most at 0.33 on 0.16. One set of folds for both drapes, no bake, no file, no draw.

Drawing 1 (not kept): folds 0.2 m deep with narrow crests and a weave. Ten of eleven bars met, and it read as a
plaid on both drapes in all three states and as wire thin crests with the weave off. The weave is left out.

Drawing 2 (not kept, the fallback): folds about 0.09 m deep at the most, a plain wave, each fold its own width,
depth and lean, others at the head than at the foot. Nine of ten bars. It read as satin: each light a peak that
climbs and falls at once, six ribs of near one width on the left drape.

Drawing 3 (kept): widths more unlike, most folds deep and a few near flat, the lines leaning less, and the top of
a fold's shade set toward the tree so the flank that looks at the tree holds its light and the flank turned away
loses it slowly. That last was read off the approved's own row of column means: in its lower third the lights are
level bands with a steep rise on the tree's side and a slow fall (0.11, 0.14, then 0.25, 0.33, 0.34, 0.35, 0.33,
0.31, 0.29, 0.24, 0.19, 0.14); its upper third is narrow even waves over deep darks, which is not drawn.

Hero lens, 1600 wide, linear light, the drapes' boxes. Approved, drawing 2, drawing 3, the bar.

| measure | approved | drawing 2 | drawing 3 | bar | drawing 3 |
| --- | --- | --- | --- | --- | --- |
| left lit, mean | 0.182 | 0.169 | 0.186 | 0.165 to 0.200 | met |
| left lit, darkest tenth | 0.039 | 0.046 | 0.043 | under 0.060 | met |
| left lit, lightest tenth | 0.359 | 0.327 | 0.312 | over 0.32 | FAILED, carried to the lamps' light on the cloth |
| left lit, columns least over most | 0.16 | 0.18 | 0.17 | under 0.22 | met |
| left lit, grain (no weave) | 0.189 | 0.175 | 0.115 | over 0.14 | FAILED, carried to the thread and the pleats |
| right lit, mean | 0.115 | 0.124 | 0.121 | 0.100 to 0.125 | met |
| right lit, darkest tenth | 0.016 | 0.033 | 0.027 | under 0.035 | met |
| right lit, lightest tenth | 0.235 | 0.285 | 0.245 | over 0.21 | met |
| right lit, columns least over most | 0.08 | 0.10 | 0.11 | under 0.18 | met |
| left, lamps out, mean | 0.161 | 0.1489 | 0.1624 | 0.1408 to 0.1720 | met |
| left, tree dark, mean | 0.135 | 0.1159 | 0.1267 | 0.1160 to 0.1418 | met |
| left lit, top over foot (carried, not a fold's bar) | 0.47 | 1.04 | 1.22 | under 0.80 | FAILED, carried to the lamps' light on the cloth |

Drawing 3 meets 8 of the 10 fold bars and drawing 2 met 9. The count did not rule: the grain in drawing 2 was
carried by its sharp crests, that is by the fault itself, and the left's lightest tenth is carried in the approved
by the one broad light at the window's side (0.33 to 0.37) and not by the folds' tops (0.22 to 0.29). No bar was
moved and none was fitted. Valleys counted on the left drape: 5 where the approved has 4. R over B lit: left
1.98, 1.99, 2.07; right 1.91, 2.04, 1.97 (it was 2.60 before the folds, with no colour touched: the hero lens
used to see only the flanks turned from the window, and now sees faces that take the window's blue).

Cost: the cloth 1,600 triangles where it was 160; the hero frame 390,379 where it was 380,299 (the room is drawn
seven times a frame); draws unchanged, 227 lit and 218 with the lamps out. The frame is the same run to run: three
states drawn twice, 0 pixels differ.

The bake and the drawn cloth are not one, and it stands named: the bake's slices are 0.2 m deep (curtain.deep)
and shade the wall as by a cloth that deep, where the drawn cloth stands about 0.09 m off the wall at the most.
To be made one at the next bake. The bake's key did not move.

Since the head (below) the rod lies on the wall, its middle 0.015 m off it where it was 0.1 m: the cloth must hide
the rod inside the depth the bake knows, which at the tree's end is 0.0335 m off the wall. The rod's ball ends
sink 0.010 m into the wall. To be made one at the next bake too.

Not reached, in either drawing: no thread, no pleats under the rings, the approved's deeper and darker gathers in
the upper third, the left drape's head too light and warm, the pale stripe at the window's edge, and the left
drape lightest on the tree's side where the approved's is lightest at the window's side.

## The light on the cloth by its parts (read at 1679afe, nothing drawn)

Read for the question that took the folds' carried measures. Five renders with one part off each (the lamps'
sheet, the tree, the fire, the window, and the window's light by the window), in three states. Parts are in scene
light (the finish of the renderer undone); what is set beside the approved is in picture numbers (the picture's
linear light after the finish), because the approved's finish is not known.

Left drape lit, scene light, head band to foot band: all 0.150 to 0.121; the fill 0.046 to 0.035; the lamps' sheet
0.032 to 0.025; the tree 0.030 to 0.038; the fire 0.028 to 0.003 (R over B 8.2); the window 0.014 to 0.019, of
which the light by the window 0.007 to 0.014. The lamps' light is level on the cloth. Of the head's 0.029 over the
foot, 0.025 is the fire's.

Lit over lamps out, left drape, ten bands head to foot, picture numbers. Approved 1.47, 1.39, 1.24, 1.16, 1.13,
1.07, 1.06, 1.08, 1.07, 1.04 (clear of the tree's boughs, which stand in the box's lower left in the approved:
1.54 to 1.06). Ours 1.56, 1.44, 1.35, 1.26, 1.17, 1.09, 1.03, 0.97, 0.92, 0.87. The approved's foot is lighter
lit than with the lamps out and ours is not. The share the cloth keeps of the tree beside lamps is not what moves
it: at 0.50 for 0.34 the foot comes to 1.04, the left's lit mean to 0.213 and the head to 1.74. What differs is
where the tree's light lies: lit less tree dark, the approved's rises from 0.008 at the head to 0.083 at the
foot, ours stands level at 0.048 to 0.057. The bake's direct tree light does rise (0.071 to 0.243 with the lamps
out); the cloth takes 0.15 of it and an even rest light.

In all three states alike the approved's top fifth is dark (first two bands against the middle: 0.36 and 0.56
lit, 0.27 and 0.44 lamps out, 0.37 and 0.57 tree dark) and its window's third is light and pale (0.283, 0.245,
0.270 at R over B 1.12, 1.09, 1.00; ours 0.223, 0.193, 0.171). Top quarter over foot quarter: approved 0.47,
0.36, 0.65; ours 1.22, 0.76, 1.52. No one light does either.

The light by the window on the left drape, ten columns from the tree's side: 0, 0, 0, 0, 0, 0.003, 0.006, 0.035,
0.048, 0.051, R over B 0.36, the same in every state. Without it the left drape's picture R over B is 2.95 and
its mean 0.160; with it 2.07 and 0.186. The pale stripe belongs; the approved's is the lighter.

A face that looks into the room cannot see the glass (the glass stands behind the wall's face, the cloth before
it). By the rule it takes half of what a flank looking straight at the glass takes. The right drape with the
lamps out, picture numbers, approved 0.039 and R over B 1.42: none of that light 0.021 and 2.44; half 0.027 and
1.56; as now 0.034 and 1.15. The tree's rest light there scaled: 1.25 of it 0.042 and 1.32; 1.5 of it 0.051 and
1.47. Neither part alone gives both numbers. Named, not fitted.

## The head and the thread (three drawings, the third kept, Decisions (152), (156), (162))

The question: the thread and the pleats. Drawing 1 drew deeper gathers under the rings and was thrown back.
Drawing 2 read the approved again: its cloth hangs from no ring. It sits on the rod and hides it, its top edge
level, a flat band along the head, soft narrow pleats under the band, and at the window's end of the left drape a
flat panel. Drawing 2 drew that head and a first thread. Drawing 3 added the panel and drew the thread finer and
fainter. Kept: the head and the panel. The thread is in the code behind its switch, off.

What the head is, each number read off the approved or named as by hand (roomSettings.ts, curtain.folds.head):
no rings; the cloth's top edge 0.042 m over the rod's middle and level; the cloth's own top and foot where they
were (the rod came down 0.072 m); a band 0.09 m high that keeps 0.2 of its fold's standing and depth (0.2 is by
hand: the band reads flat with small pinches and no picture gives the depth); pleats from 0.7 of the height up,
one a fold, the folds' own depth, the crease narrower by a power of 2 (read: under the approved's band the dark
takes 0.41 of the width; the standing shade gives 0.41 at 2 and 0.56 at 1); on the left drape two folds die
upward into a flat panel, 0.26 of the width, bounded inside by the last pleat's crease, five creases left. No
number of the shade moved and no light was touched. The cloth is 2,000 triangles (1,600), the room's draws 54.
With the head's switch off the cloth and the iron are those of 1679afe to the last corner; the test holds their
hashes.

At the hero lens, 1600 wide, picture numbers (after the finish). D1 is drawing 1 at the window's share 0.32, D2
the head alone, D2t the head with the first thread (4 mm, 0.19), D3 what is kept (head and panel, no thread).

| measure | approved | 1679afe | D1 | D2 | D2t | D3 kept | bar | stands |
|---|---|---|---|---|---|---|---|---|
| left lit, mean | 0.1817 | 0.1856 | 0.1593 | 0.2000 | 0.1989 | 0.2066 | 0.165 to 0.200 | FAILED, over: the head's light, to the tree's light by height |
| left lit, darkest tenth | 0.039 | 0.043 | 0.024 | 0.048 | 0.047 | 0.048 | under 0.060 | met |
| left lit, lightest tenth | 0.359 | 0.312 | 0.285 | 0.336 | 0.336 | 0.351 | over 0.32 | over the bar by the too light head: not met in sense, to the tree's light by height |
| left lit, columns least over most | 0.16 | 0.166 | 0.135 | 0.217 | 0.218 | 0.216 | under 0.22 | met by 0.004 |
| left lit, first band (the head) | 0.079 | 0.200 | 0.085 | 0.282 | 0.280 | 0.301 | carried | FAILED, to the tree's light by height |
| left lit, top over foot | 0.46 | 1.22 | 0.67 | 1.53 | 1.52 | 1.65 | under 0.80 | FAILED, to the tree's light by height |
| left lit, the window's third, level | 0.283 | 0.223 | 0.203 | 0.230 | 0.230 | 0.251 | carried | nearer by the panel, carried |
| left lit, R over B | 1.98 | 2.07 | 2.05 | 2.09 | 2.09 | 2.08 | none | |
| left, lamps out, mean | 0.1614 | 0.1624 | 0.1435 | 0.1733 | 0.1725 | 0.1792 | 0.1408 to 0.1720 | FAILED, over: the head's light |
| left, lamps out, top over foot | 0.36 | 0.76 | 0.40 | 0.96 | 0.95 | 1.06 | carried | FAILED, to the tree's light by height |
| left, tree dark, mean | 0.1352 | 0.1267 | 0.1063 | 0.1382 | 0.1375 | 0.1436 | 0.1160 to 0.1418 | FAILED, over: the head's light |
| left, tree dark, top over foot | 0.65 | 1.52 | 0.81 | 1.92 | 1.90 | 2.09 | carried | FAILED, to the tree's light by height |
| right lit, mean | 0.1153 | 0.1214 | 0.1042 | 0.1446 | 0.1449 | 0.1446 | 0.100 to 0.125 | FAILED, over: the head's light |
| right lit, darkest tenth | 0.016 | 0.027 | 0.014 | 0.027 | 0.026 | 0.027 | under 0.035 | met |
| right lit, lightest tenth | 0.235 | 0.245 | 0.235 | 0.288 | 0.295 | 0.288 | over 0.21 | met, past the approved by the head |
| right lit, columns | 0.08 | 0.111 | 0.078 | 0.157 | 0.152 | 0.157 | under 0.18 | met |
| right lit, first band (the head) | 0.085 | 0.123 | 0.040 | 0.257 | 0.257 | 0.257 | carried | FAILED, to the tree's light by height |
| right lit, top over foot | 0.88 | 1.20 | 0.58 | 1.93 | 1.93 | 1.93 | carried | FAILED, to the tree's light by height |
| right, lamps out, mean and R over B | 0.0387, 1.42 | 0.0341, 1.15 | 0.0303, 1.10 | 0.0397, 1.19 | 0.0401, 1.19 | 0.0397, 1.19 | carried | carried |
| right, tree dark, mean | 0.1121 | 0.1072 | 0.0919 | 0.1289 | 0.1292 | 0.1289 | none | |
| left, lit over lamps out at the foot | 1.04 | 0.87 | | 0.87 | 0.87 | 0.87 | carried | carried, to the tree's light by height |
| grain, left's clear cloth, lit | 0.046 | 0.022 | | 0.021 | 0.077 | 0.020 | 0.034 to 0.058 | FAILED: no thread is on |

Faults of the kept drawing by the lead's eye (Decision (171) point 5), named for the quality hours and not drawn
now. On the heads close: the approved's head is a stitched tape with tall narrow pinch pleats gathered under it;
ours is a blank pale sheet about twice as tall as that tape, with no stitch line and no pleat reaching into it,
and the shadows under it are soft smudges where the approved's are narrow and sharp. On the body at one pixel: our
folds are broader than the approved's and smooth as paint without the thread. So three faults of form stand: the
stitch line, the band's height, the sharpness of the pleats. The grain's band (0.034 to 0.058, ours 0.020) stands
failed and goes to the quality hours with the thread; when the film's final size is named, the frames whose lens
sees a drape are read once with the thread on at that size (a reading, not a fourth drawing). The head's light is
the next question's.

Beside those faults, by the lead's eye and these numbers (Decision (176) point 5), nothing drawn: the columns with
rings read nearer the approved at the head than the kept head does (lit top over foot 1.22 against 1.65). The
head stays on: the approved has a tape and pleats, not rings, and the form's question is closed at three. It says
where the rest of the gap lies: a flat band lit as a ridge, the 1.4 of the head over the body by the fold's shade
alone. For the quality hours. The armchair's own places on the sheets take no reach of the fire either: named,
closed, a fault of the chair's and not of the cloth's.

And by the lead's eye on picture 427 (Decision (180) point 6), nothing drawn: with the lamps out the right drape
reads blue grey where the approved is brown (R over B 1.15 against 1.42). Drawing 2 reached 1.41 there only by
more of the tree's warm light, at the cost of the mean. For the quality hours. The bar on the left's lit lightest
tenth (over 0.32) is withdrawn by the same decision: the kept head met it by the head (0.69 of its dots in the top
fifth, none of the approved's). From there its level and its share in the top fifth are told beside, no condition.

The form is the approved's and its light is not. The approved's head is its darkest part and ours is the
lightest. Read on the approved, nothing drawn: the faces between its creases read 0.128 under the band, 0.270 a
fifth down, 0.328 in the body, and the creases take the same share of the width at all three, so its dark head is
not in its form. The wall beside its cloth falls with it (wall 0.439 to 0.203 toward the ceiling, the cloth 0.31
to 0.44 of the wall); our wall falls from 0.378 to 0.287 and our cloth stands level (0.192, 0.198). A true form
under a level light can only come out lighter at the head. Every bar marked so above went to the next question,
the tree's light by height. No number of the shade was moved to darken the head.

The grain's read. The cloth's light blurred 5 pixels along its height, and what is left, root mean square, as a
share of the mean: a crest cannot carry it. Read on the whole left box the approved gave 0.080; that was the
tree's boughs in the box's lower left (pieces there 0.094 and 0.239, clear pieces 0.039 to 0.057). On clear cloth
(the right 63 in 100 of the box) the approved reads 0.046 lit, 0.044 lamps out, 0.051 tree dark; the right
drape's box holds no boughs, 0.061 lit. A bar is taken from a box only after the box is read by pieces.

The thread. The cloth's own tone, under every light alike: marks across the cloth 3 mm high and 14 mm long,
marks down it 3 mm wide and 50 mm long, each by the cloth's place along the wall and up it, fading out where a
mark is under half a pixel. Strength by rule, the lower of two: 0.14, at which the thread's own measure (0.4287
of the strength, a sum) is level with the approved's at its own size, 0.060; and 0.225, at which the left's clear
cloth, lit, at 1600 wide would read the approved's 0.046. At 0.14 that cloth reads 0.033 (lamps out 0.035, tree
dark 0.037; right 0.048, 0.068, 0.050): under the band by 0.001, and the strength did not rise. At 3840 wide a
3 mm mark is 2 pixels, the fade is gone, and the thread's own measure is 0.060 (a sum, not drawn). Drawing 2's
thread (4 mm, 0.19, set from the wrong 0.080) read 0.077 and looked like sacking.

The moving lens read, why the thread is off. The hero's place and angle as a fixed lens at 1600 by 893 (its
picture is the hero's, 17 pixels higher in the frame), turned so that the cloth slides a quarter pixel a frame to
the right and down, 9 frames, drawn with the thread and without; the slide was measured, one whole pixel each way
in 4 frames. The thread alone is the one picture over the other, less 1. The number, named before the run:
frames k and k+4 lie a whole pixel apart and frame k+2 half way; a mark that slides with the cloth makes the
thread of frame k+2 the mean of its two neighbours, a mark that comes and goes in place does not. q is that
correlation, the least of five; the bar q at least 0.866 (three quarters of the half way frame is its
neighbours' marks). At 4 samples (the stills' tier, the film's least): left 0.884, right 0.909, a slide. At 1
sample (what the live page draws while a view moves): left 0.804, right 0.863, a boil by the bar. The cloth
without thread reads 0.995 to 0.999. The thread's strength does not pump (most over least 1.02). By the rule
named before the run the thread is on only if it slides at both, so it is off: drawn, not kept on.

## The head's light: what lights the cloth by height and what the wall beside it (reads at bd7ebe4, Decision (162) point 7)

Read for the question that took the head's failed bars. Nothing here is a drawing: renders with one part off
each, one with the fold's shade off, and the baked sheets read by height straight from their files. Parts are in
scene light (the renderer's finish undone); what is set beside the approved is in picture numbers.

The left drape lit, ten bands from the head to the foot of the box (the box ends about 1 m over the floor, the
tree hides the rest), scene light: all 0.212 to 0.121; the fill 0.064 to 0.035; the lamps' sheet 0.045 to 0.025;
the tree 0.044 to 0.038; the fire 0.040 to 0.003; the window 0.018 to 0.019. The wall beside it, the same picture
rows, from the cloth's top down 0.6 m: all 0.188 to 0.238; the fill 0.078 to 0.104; the lamps' sheet 0.053 to
0.051; the tree 0.043 to 0.069; the fire 0.008 to 0.009; the window 0.006 to 0.008. Lamps out the wall is the
tree's alone, 0.124 to 0.198, and the cloth 0.136 to 0.101 over those rows.

By the code's names. The wall (a baked piece of plaster): the tree's sheet whole (tT), which falls toward the
ceiling; the fill by the plaster's rule (uFillPlaster, with the corner's shade of uCorner under the ceiling); the
lamps' sheet, level; the fire's sheet times reach (uFireReach: 0.12 of it past 2.4 m from the fire). The cloth
(the drapes' own places on the sheets): the fire's sheet with no reach; the fill by the rule for things out of
the bake (fillUpright, 0.6 at the floor to 1 at the ceiling, no corner's shade); the lamps' sheet, level; of the
tree's sheet 0.15 (uClothRest.x) and a rest light level by rule (uClothRest.y); and over all of it the fold's
shade (cloth), which gives a corner that says no depth the ridge's light.

The fold's shade apart (one render with it off): it keeps 0.76 of the light in the left's body and 1.07 at the
head's band, 0.69 and 1.08 on the right. So the flat head stands 1.4 times the body by the form alone, 1.57 on
the right. Without the shade the cloth's light, head quarter over foot quarter of the box: lit 1.23, lamps out
0.84, tree dark 1.40.

The sheets by height (texel squared times range times gain; from 0.15 m to 2.4 m by 0.25 m). The tree on the
left drape's face: 0.71 1.80 1.85 1.64 1.41 1.18 0.97 0.78 0.61 0.50; on the wall beside it: 0.80 1.57 1.63 1.47
1.27 1.07 0.88 0.71 0.57 0.46. The bake lays the same fall on both, 0.28 and 0.29 from 0.4 m to 2.4 m; the wall
takes all of it and the cloth 0.15 of it. The fire on that face: 0.13 0.02 0.02 0.04 0.04 0.05 0.08 0.14 0.22
0.28; on the wall beside: 0.12 0.02 0.02 0.05 0.17 0.37 0.48 0.48 0.45 0.41. The fire does reach the head over
the tree's top, on the wall more than on the cloth; the wall keeps 0.12 of it by its reach and the cloth all.
The lamps: level on both from 0.9 m up (0.15 to 0.21).

Set beside the approved, picture numbers, wall and cloth by picture rows from the cloth's top down about 0.6 m.
The approved, lit: wall 0.212 to 0.414, cloth 0.072 to 0.191, the cloth 0.34 to 0.46 of its wall. Ours: wall
0.282 to 0.371, cloth 0.327 to 0.205. The approved's wall falls to 0.51 over that span and ours to 0.76; the
approved's cloth falls with its wall and a little more, ours rises. So the wall's own fall, taken whole by the
cloth, is half the approved's; and the form's 1.4 stands on top of it.

### The head's light, drawing 1 (mailed in 87, kept by the lead's decision 176, built in)

The fire's sheet on the cloth times the wall's own reach (uFireReach), the one term the wall has and the cloth
lacks. No bake, no new number, no switch: the reach is always on. The built page's three stills are the mailed
drawing's bit for bit. Read on the kept head (bd7ebe4) and on the head with its switch off (rings).
Picture numbers, hero lens at 1600: approved / kept / drawing 1 | rings / rings with drawing 1.

| read | approved | kept | drawing 1 | rings | rings, drawing 1 |
| --- | --- | --- | --- | --- | --- |
| left lit, top over foot | 0.46 | 1.65 | 1.41 | 1.22 | 1.03 |
| left lit, first band | 0.079 | 0.301 | 0.244 | 0.200 | 0.159 |
| left lit, mean (bar 0.165 to 0.200) | 0.1817 | 0.2067 | 0.1861 | 0.1857 | 0.1678 |
| left lit, lightest tenth (bar over 0.32) | 0.359 | 0.351 | 0.306 | 0.312 | 0.276 |
| left lamps out, mean (bar to 0.1720) | 0.1614 | 0.1793 | 0.1761 | 0.1625 | 0.1599 |
| left lamps out, top over foot | 0.36 | 1.06 | 1.02 | 0.76 | 0.73 |
| left tree dark, mean (bar 0.1160 to 0.1418) | 0.1352 | 0.1436 | 0.1221 | 0.1267 | 0.1086 |
| left tree dark, top over foot | 0.65 | 2.09 | 1.68 | 1.52 | 1.20 |
| right lit, mean (bar 0.100 to 0.125) | 0.1153 | 0.1446 | 0.1362 | 0.1214 | 0.1152 |
| right lit, top over foot | 0.88 | 1.93 | 1.84 | 1.20 | 1.16 |
| right lamps out, top over foot | 0.68 | 1.32 | 1.28 | | |
| right tree dark, top over foot | 0.94 | 2.02 | 1.92 | | |

It moves every head number toward the approved and reaches none. It meets two bars the kept head failed (left
lit mean, left tree dark mean) and breaks one the kept head met (left lit lightest tenth, from below). Top over
foot stays over 1 on the kept head in all three states.

Its cost, named and carried, not bent: the left's lit lightest tenth under its bar (0.306 against over 0.32);
the left's tree dark lightest tenth 0.226 against the approved's 0.275; the pale stripe 0.240 against 0.283; the
left's tree dark mean inside its bar yet further from the approved (0.1221 against 0.1352, before 0.1436).

The tree's own fall on the cloth, read with the rest light off (a read, no picture opened): left, lamps out,
bands head to foot 0.025 0.036 0.035 0.034 0.035 0.037 0.041 0.045 0.049 0.052, top over foot 0.64; the approved
0.054 to 0.222, 0.36. The level rest light covers this fall. A rest light that takes this profile and keeps its
mean is named to the lead as a way, by sum only, not built.

### The head's light, drawing 2 (mailed in 88, failed the lead's rule of decision 176, not built in)

The rest light by height: the row of the face's own baked tree sheet at this height (ten rows up the face, three
places across each) over the mean of the ten, so the rest light keeps its mean on the face. No new setting. The
patch is kept beside the others. Picture numbers, hero lens at 1600: approved / kept / drawing 1 / drawing 2.

| read | approved | kept | drawing 1 | drawing 2 |
| --- | --- | --- | --- | --- |
| left lit, top over foot | 0.46 | 1.65 | 1.41 | 1.12 |
| left lit, first band | 0.079 | 0.301 | 0.244 | 0.209 |
| left lit, mean | 0.1817 | 0.2067 | 0.1861 | 0.1798 |
| left lit, lightest tenth | 0.359 | 0.351 | 0.306 | 0.295 |
| left lamps out, top over foot | 0.36 | 1.06 | 1.02 | 0.45 |
| left lamps out, first band | 0.054 | 0.203 | 0.194 | 0.093 |
| left lamps out, mean | 0.1614 | 0.1793 | 0.1761 | 0.1574 |
| right lit, top over foot | 0.88 | 1.93 | 1.84 | 1.78 |
| right lit, first band | 0.085 | 0.257 | 0.231 | 0.237 |
| right lit, mean | 0.1153 | 0.1446 | 0.1362 | 0.1429 |
| right lamps out, top over foot | 0.68 | 1.32 | 1.28 | 1.15 |
| right lamps out, first band | 0.022 | 0.052 | 0.049 | 0.061 |
| right lamps out, mean | 0.0387 | 0.0397 | 0.0386 | 0.0537 |

Tree dark it is drawing 1 dot for dot, since the rest light is times the tree's light. It failed on the right
drape alone: the first band further in both lit states, the lit mean further by 0.0067 and the lamps out mean by
0.0149, where the rule allowed 0.003. The cause: the right face's baked tree sheet is nothing over its lowest
0.9 m, behind the chair, so keeping the mean on the whole face lifts the part the lens sees about 1.4 times. On
the left it does what was meant (lamps out, top over foot 1.02 to 0.45 against the approved's 0.36).

Where the lightest tenth lies, left, lit, as the share of its dots in the top fifth of the cloth: approved 0.00,
kept 0.69, drawing 1 0.44, drawing 2 0.31, rings 0.35. The approved's lies low and by the window (0.73 of it in
the third there). So the kept head met the bar of over 0.32 by its head.

Two sums on drawing 1, nothing built (the finish undone on each drape's box, the light times a factor by picture
row, the finish laid on again). A: the wall's corner shade on all the cloth's light, 0.65 at the cloth's top and
1 from 0.35 m down. B: every row's mean of the fold's shade set to the body's (0.76 left, 0.69 right; the head
reads 1.19 and 1.18). Approved / drawing 1 / A / B.

| read | approved | drawing 1 | A | B |
| --- | --- | --- | --- | --- |
| left lit, top over foot | 0.46 | 1.41 | 1.25 | 1.03 |
| left lit, first band | 0.079 | 0.244 | 0.187 | 0.158 |
| left lit, mean (bar 0.165 to 0.200) | 0.1817 | 0.1861 | 0.1795 | 0.1678 |
| left lit, lightest tenth (bar over 0.32) | 0.359 | 0.306 | 0.296 | 0.276 |
| left lamps out, top over foot | 0.36 | 1.02 | 0.90 | 0.73 |
| left lamps out, mean (bar to 0.1720) | 0.1614 | 0.1761 | 0.1705 | 0.1603 |
| left tree dark, top over foot | 0.65 | 1.68 | 1.47 | 1.18 |
| left tree dark, mean (bar 0.1160 to 0.1418) | 0.1352 | 0.1221 | 0.1170 | 0.1082 |
| right lit, top over foot | 0.88 | 1.84 | 1.59 | 1.22 |
| right lit, first band | 0.085 | 0.231 | 0.173 | 0.125 |
| right lit, mean (bar 0.100 to 0.125) | 0.1153 | 0.1362 | 0.1298 | 0.1165 |
| right lamps out, top over foot | 0.68 | 1.28 | 1.08 | 0.79 |
| right lamps out, mean | 0.0387 | 0.0386 | 0.0370 | 0.0332 |
| right tree dark, top over foot | 0.94 | 1.92 | 1.64 | 1.25 |
| right tree dark, mean | 0.1121 | 0.1204 | 0.1144 | 0.1023 |

Sum B lands on the render of the rings' head with drawing 1 within 0.004 in every mean and 0.04 in every top over
foot: it is the light the rings' head had, on the kept form.

### The head's light, drawing 3, the last (decision 180, kept by its rule, built in)

One build on drawing 1, three parts. (i) The head: each row above the body (over folds.head.from) keeps the share
that brings its mean of the fold's shade to the body's mean. The share is read off the cloth's own form when the
room is built (each row's mean of the shade over the cloth's length; the body's mean over the rows up to
head.from) and rides with the mesh; no setting. (ii) The first drape's rest light takes the bake's fall by height:
ten rows up that drape's face on the tree's sheet, three places a row, the row at the dot's height over the mean
of the ten. The second drape's stays level. The sheet is a picture loaded after the room is built, so the ten
numbers are not in hand there and the 30 reads stay, on the first drape's dots alone. (iii) One tone a drape on
all its light, the same in the three states (curtain.cloth.tone): first 1.07, second 0.94. With tone 1 the first
drape's lit mean read 0.1667 and the second's 0.1256 (0.0006 over its bar, so it took one by the rule).

Hero lens, 1600 wide. Approved / drawing 1 / drawing 3.

| read | approved | drawing 1 | drawing 3 |
| --- | --- | --- | --- |
| left lit, top over foot | 0.46 | 1.41 | 0.87 |
| left lit, first band | 0.079 | 0.244 | 0.159 |
| left lit, mean (0.165 to 0.200; within 0.003 of 0.1817) | 0.1817 | 0.1861 | 0.1819 |
| left lamps out, top over foot | 0.36 | 1.02 | 0.35 |
| left lamps out, first band | 0.054 | 0.194 | 0.068 |
| left lamps out, mean (0.150 to 0.172) | 0.1614 | 0.1761 | 0.1634 |
| left tree dark, top over foot | 0.65 | 1.68 | 1.28 |
| left tree dark, first band | 0.070 | 0.170 | 0.128 |
| left tree dark, mean (0.1160 to 0.1418) | 0.1352 | 0.1221 | 0.1224 |
| right lit, top over foot | 0.88 | 1.84 | 1.46 |
| right lit, first band | 0.085 | 0.231 | 0.137 |
| right lit, mean (0.100 to 0.125) | 0.1153 | 0.1362 | 0.1153 |
| right lamps out, top over foot | 0.68 | 1.28 | 0.98 |
| right lamps out, first band | 0.022 | 0.049 | 0.026 |
| right lamps out, mean (within 0.008 of 0.0387) | 0.0387 | 0.0386 | 0.0325 |
| right tree dark, top over foot | 0.94 | 1.92 | 1.50 |
| right tree dark, first band | 0.088 | 0.208 | 0.122 |
| right tree dark, mean (within 0.012 of 0.1121) | 0.1121 | 0.1204 | 0.1012 |

Told beside, no bar. The lightest tenth and its share in the top fifth of the cloth: left lit 0.359 0.00 / 0.306
0.44 / 0.301 0.11; left lamps out 0.338 0.00 / 0.293 0.25 / 0.321 0.00; left tree dark 0.275 0.01 / 0.226 0.42 /
0.227 0.27; right lit 0.235 0.09 / 0.268 0.54 / 0.228 0.21; right lamps out 0.095 0.05 / 0.099 0.09 / 0.087 0.07;
right tree dark 0.242 0.10 / 0.240 0.56 / 0.202 0.23. R over B: left 1.98 / 1.86 / 1.83 lit, 2.06 / 2.01 / 1.91
lamps out, 1.45 / 1.60 / 1.58 tree dark; right 1.91 / 1.84 / 1.85, 1.42 / 1.15 / 1.12, 1.74 / 1.77 / 1.77. The
pale stripe (the left's third by the window, upper part): 0.283 / 0.240 / 0.235 lit, 0.245 / 0.216 / 0.184 lamps
out, 0.270 / 0.181 / 0.188 tree dark.

Faults that stand, for the quality hours:

- Top over foot is still over the approved's in five of six places (left 0.87 and 1.28 against 0.46 and 0.65;
  right 1.46, 0.98, 1.50 against 0.88, 0.68, 0.94). The right's foot is dark by the chair and its light by height
  was left as drawing 1 has it.
- The head's share is weaker than the sum's (sum B): tree dark the head keeps about 0.68 left and 0.65 right of
  drawing 1's, the sum took 0.64 and 0.58. The share is the cloth's form by its own length; the sum was read
  through the lens. The right's head still reads about a fifth over the band under it (rows 40 to 140 over rows
  140 to 240: 1.19 lit, 1.21 tree dark), as a slow rise, no stripe.
- Left, lamps out: the foot now stands lighter than the approved's (last band 0.263 against 0.222) and the third
  by the window darker (0.184 against 0.245). The rest light by height took light from the top and the tone gave
  it back everywhere.
- The right's means fell under the approved's with lamps out (0.0325 against 0.0387) and tree dark (0.1012
  against 0.1121), both inside their bars; its tone is fitted on the lit state alone.
- The 30 reads a dot of the first drape: the views' own seconds do not show them (hero 32.1, 32.4, 32.6 s over
  three runs, the last two the same build; software drawing). On a real card: not measured.
- The tree's glass balls mirror the room, so the cloth's change shows in them: outside the drapes, against
  drawing 1, 91 dots differ by more than 2 of 255 lit (worst 15) and 132 with lamps out (worst 28), all inside
  the tree; tree dark, none.

### The light by height is closed at three (decision 181)

Drawing 3 stands at bbea514. No fourth. Faults by name for the quality hours, beside those above: the pale stripe
moved away with lamps out (0.184 against 0.245); the right drape blue grey with lamps out (R over B 1.12 against
1.42); the head is still a blank flat band where the approved's is gathered cloth.

Carried:

- The right's tree dark mean stands 0.0011 inside its bar (0.1012; the bar is within 0.012 of 0.1121). Whatever
  later moves the right cloth's light reads that mean again.
- The new test holds the tone's two numbers (tests/room-light.test.ts). A later tune moves that line by the
  order that tunes it, and the gate's own line names the pin moved.
- A step of the speed pass, not now: read the ten numbers of the fall once when the tree's sheet arrives and hand
  the cloth ten numbers, in place of the 30 reads a dot.
- The thirds' own test is the one that opens at line 59 of tests/room-light.test.ts (its pins of near, direct
  and rest stand at lines 103 to 133). Drawing 3 moved its rest light line (line 129): one factor more, fall.

The left's thirds on drawing 3, light then blue share, from the far edge to the window, hero lens, the head's
measuring boxes (not the box the fit was first read on, which is not written down). Approved / drawing 1 /
drawing 3.

| state | far | middle | by the window |
| --- | --- | --- | --- |
| lit | 0.136 0.153 / 0.171 0.188 / 0.166 0.188 | 0.159 0.178 / 0.150 0.201 / 0.144 0.201 | 0.252 0.307 / 0.239 0.308 / 0.237 0.312 |
| lamps out | 0.123 0.139 / 0.167 0.170 / 0.155 0.173 | 0.141 0.169 / 0.142 0.183 / 0.127 0.185 | 0.221 0.317 / 0.221 0.303 / 0.210 0.313 |
| tree dark | 0.075 0.195 / 0.101 0.194 / 0.100 0.194 | 0.106 0.228 / 0.092 0.212 / 0.091 0.212 | 0.227 0.344 / 0.176 0.344 / 0.179 0.346 |

The owed lenses and levels, read once at bbea514, lit. Corner lens and loop lens: both drapes whole in frame, no
stripe under the head, no step (largest step from one picture row to the next 0.021 and 0.018 left, 0.013 right).
The app's own view at high, medium and low: the left drape alone is in frame, and a box of 43,200 dots on it is
the same to the last bit at the three levels (mean 0.1722, top over foot 0.83). The right drape at the levels:
not in that frame, not read.
