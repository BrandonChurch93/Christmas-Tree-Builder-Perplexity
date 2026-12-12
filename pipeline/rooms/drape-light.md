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

