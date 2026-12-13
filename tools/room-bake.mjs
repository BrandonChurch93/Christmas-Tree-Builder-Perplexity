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
  // The bake's fire: a box by shares of the plan's firebox (the settings say which), in the plan's own measure,
  // moved off the mouth's middle with the fire itself.
  const fireBox = (plan, set) => {
    const box = (name) => plan.boxes.find((b) => b.name === name);
    const [hearth, mouth, slab] = [box('hearth'), box('firebox'), box('hearth slab')];
    if (!hearth || !mouth) return null;
    const f = set.baked.fire;
    const front = hearth.at[2] + hearth.size[2] / 2;
    const depth = Math.min(set.firebox.depth, front - 0.08);
    const back = front - depth;
    const from = mouth.at[0] - mouth.size[0] / 2 + set.fireOffMiddle;
    const head = mouth.at[1] + mouth.size[1] / 2;
    const foot = slab ? slab.at[1] + slab.size[1] / 2 : mouth.at[1] - mouth.size[1] / 2;
    const lo = [from + (f.across - f.wide / 2) * mouth.size[0], foot + f.foot * (head - foot), back + f.from * depth];
    const hi = [from + (f.across + f.wide / 2) * mouth.size[0], foot + f.top * (head - foot), back + f.to * depth];
    return { lo, hi };
  };
  // The logs on the grate as the bake's shades: each a box of the log's own section (a square of the round's area),
  // lying along the mouth, in the plan's own measure, by the fire's own middle. A log's turn on the grate is left out.
  const logBoxes = (plan, set) => {
    const box = (name) => plan.boxes.find((b) => b.name === name);
    const [hearth, mouth, slab] = [box('hearth'), box('firebox'), box('hearth slab')];
    if (!hearth || !mouth) return [];
    const front = hearth.at[2] + hearth.size[2] / 2;
    const back = front - Math.min(set.firebox.depth, front - 0.08);
    const foot = slab ? slab.at[1] + slab.size[1] / 2 : mouth.at[1] - mouth.size[1] / 2;
    const mid = mouth.at[0] + set.fireOffMiddle;
    const base = foot + set.grate.up + 0.012;
    return set.grate.logs.map(([across, over, before, r, len]) => {
      const half = r * Math.sqrt(Math.PI) / 2;
      const c = [mid + across, base + over, back + before];
      return { lo: [c[0] - len / 2, c[1] - half, c[2] - half], hi: [c[0] + len / 2, c[1] + half, c[2] + half] };
    });
  };
  const room = {
    key: lightKey(plan),
    size: ROOM_SIZE,
    tree: plan.tree,
    boxes: plan.boxes.filter((b) => !b.flat && b.name !== 'snowfall' && b.name !== 'fire').map((b) => ({ name: b.name, size: b.size, at: b.at })),
    openings: plan.openings.map((o) => ({ name: o.name, wall: o.wall, from: o.from, to: o.to, sill: o.sill, head: o.head })),
    fireboxDepth: set.firebox.depth,
    fireboxSplay: set.firebox.splay,
    fire: fireBox(plan, set),
    logs: logBoxes(plan, set),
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
