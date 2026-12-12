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
