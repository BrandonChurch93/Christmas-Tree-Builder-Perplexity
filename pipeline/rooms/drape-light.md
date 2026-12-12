# Where the drapes' light comes from

Measured on agent/rooms-plan at ed68e27 (bake b9, corner lens, 1600 by 893). Nothing here is a mend.

This note is the state before bake b12. Since b12 the drapes have their own places on the sheet (a face and two end
flanks each, see README.md) and no longer read the plaster beside them; the figures below are kept as the record of
why.

## In the bake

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

## In the mix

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

## What it says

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
