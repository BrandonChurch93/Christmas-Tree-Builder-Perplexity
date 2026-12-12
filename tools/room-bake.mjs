// The room's light bake, the page's side of the recipe: writes what the bake needs to know (the plan, the light
// sheet's layout, the lights) from the app's own source, so the bake and the page cannot drift apart.
//   node tools/room-bake.mjs [name]     writes out/work/rooms/bake/<name>.json (room.json when no name is given)
// The bake itself and the packing are in pipeline/rooms/ (bake_room.py, pack_light.py); the commands are in
// pipeline/rooms/README.md.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, withModules } from './lib/load-ts.mjs';

const out = join(root, 'out', 'work', 'rooms', 'bake');
mkdirSync(out, { recursive: true });
await withModules(async (load) => {
  const { ROOM_PLANS, ROOM_SIZE } = await load('/src/world/rooms/plan.ts');
  const { lightSheet, lightKey } = await load('/src/world/rooms/lightSheet.ts');
  const { roomSettings } = await load('/src/world/rooms/roomSettings.ts');
  const { drapeBoxes } = await load('/src/world/rooms/drapes.ts');
  const plan = ROOM_PLANS.living;
  const set = roomSettings.living;
  const room = {
    key: lightKey(plan),
    size: ROOM_SIZE,
    tree: plan.tree,
    boxes: plan.boxes.filter((b) => !b.flat && b.name !== 'snowfall' && b.name !== 'fire').map((b) => ({ name: b.name, size: b.size, at: b.at })),
    openings: plan.openings.map((o) => ({ name: o.name, wall: o.wall, from: o.from, to: o.to, sill: o.sill, head: o.head })),
    fireboxDepth: set.firebox.depth,
    lamps: set.layers.lamps.lights,
    lampShare: set.layers.lamps.lights.map((_, i) => set.baked.lampShare[i] ?? 1),
    unseen: set.baked.unseen,
    bounce: set.baked.bounce,
    treeSides: set.baked.treeSides,
    ...(set.baked.treeLights ? { treeLights: set.baked.treeLights } : {}),
    drapes: drapeBoxes(plan, set.curtain),
    sheet: lightSheet(plan),
  };
  const file = `${process.argv[2] ?? 'room'}.json`;
  writeFileSync(join(out, file), JSON.stringify(room, null, 1));
  console.log(`room:bake wrote out/work/rooms/bake/${file}: sheet side ${room.sheet.side.toFixed(2)} m, ${room.sheet.regions.length} pieces, key of ${room.key.length} characters`);
});
