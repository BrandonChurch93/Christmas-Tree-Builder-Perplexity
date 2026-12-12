# The living room's baked light

The page lights the living room's big surfaces (floor, ceiling, walls, chimney breast, hearth stone) from four light
sheets, one for each layer the app can dim: the fire, the tree, the lamps, the window. The sheets are baked once and
committed in `public/world/rooms/`; the page only reads them.

The recipe, from the repo's root:

1. `npm run room:bake` writes `out/work/rooms/bake/room.json`: the plan, the lights, and the sheet's layout, from the
   app's own source (`src/world/rooms/plan.ts`, `lightSheet.ts`, `roomSettings.ts`).
2. Two bakes, one after the other (Blender 4.5.17 LTS, Cycles, CPU, seed 0, 1024 px, 128 samples, no denoiser):
   `blender -b --factory-startup --python pipeline/rooms/bake_room.py -- out/work/rooms/bake/room.json out/work/rooms/bake/real 1024 128 fire,tree`
   and the same with `lamps,window`. They write float masters (`master-<layer>.npy`), which are not committed: the
   same command makes them again.
3. `python3 pipeline/rooms/pack_light.py out/work/rooms/bake/room.json out/work/rooms/bake/real public/world/rooms src/world/rooms/livingLight.ts`
   halves each master to 512 px, smooths its grain inside each piece, and writes the 8 bit sheets and
   `src/world/rooms/livingLight.ts` (the plan's key and each layer's range). It prints the bytes and the error in stops.

A sheet's texel holds the square root of the light over the layer's range: light = texel squared times range.
The sheets are read only when the page's plan has the key they were baked from (`tests/room-light.test.ts`).

The lamps' layer was baked again by itself after the other three (the same command with `lamps` alone, 70 to 80
seconds on this machine): the room's settings give each lamp a share of its light for the bake only
(`baked.lampShare`), and the lamp near the right wall is weakened there so that it does not burn out the plaster the
right drape reads. A lamp of the bake's room file may also carry `up` (a cone in degrees and its blend): it then throws
its light upward only. That was tried from 1.3 m up at both lamps' places and is not used: the ceiling over the tree
took 0.15 where the ceiling over the lamp took 6.1, so it could not stand in for the rule-made light of the bare state.

`bake_probe.py` is the first probe (brief 2): one layer on plain boxes, to learn the seconds a layer costs.

The sheets on agent/rooms (the old plan) were baked before the script gave each corner of a turned face its own
place: on four pieces (the floor, the left wall, the breast's right cheek, the hearth slab) their light lies mirrored
across the piece. They are left as they are on that branch and are mended on agent/rooms-plan only.
