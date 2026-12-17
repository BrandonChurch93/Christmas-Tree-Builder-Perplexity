// The room's light bake, the page's side of the recipe: writes what the bake needs to know (the plan, the light
// sheet's layout, the lights) from the app's own source, so the bake and the page cannot drift apart.
//   node tools/room-bake.mjs [name]     writes out/work/rooms/bake/<name>.json (room.json when no name is given)
//   node tools/room-bake.mjs name near  the same of the room as drawn with the window nearer the tree (the settings'
//                                       windowNearer, taken as on): the window moved, both drapes as drawn. The
//                                       second bake, which lies beside the first (livingLightNear.ts).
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
  const { buildLivingRoom } = await load('/src/world/rooms/living.ts');
  const { planDrawn, clothDrawn, broadDrawn } = await load('/src/world/rooms/windowDrawn.ts');
  const set = roomSettings.living;
  // The second bake: the plan, the cloth and the broader drape as the page draws them with the window's word on.
  const near = process.argv[3] === 'near' ? { ...set.windowNearer, on: true } : null;
  if (process.argv[3] && !near) throw new Error(`room:bake: the second word is "near" or nothing, not "${process.argv[3]}"`);
  const plan = near ? planDrawn(ROOM_PLANS.living, near) : ROOM_PLANS.living;
  const cloth = near ? clothDrawn(set.curtain, near) : set.curtain;
  const broad = near ? broadDrawn(set.curtain.broad, near) : undefined;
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
  // The armchair as the page draws it (bake b23): its feet, its leather and its throw, each the drawn mesh's own
  // corners, three to a triangle, in the plan's own measure and rounded to a tenth of a millimetre. The bake then
  // holds the chair itself where the bakes up to b22 held the plan's whole box, so the floor under it and beside
  // it takes light. The plan's box stays: the chair's five pieces of the sheet lie on it as before.
  const chairAsDrawn = (plan) => {
    const built = buildLivingRoom(plan);
    const parts = {};
    built.group.traverse((o) => {
      const part = { 'armchair feet': 'feet', 'armchair leather': 'leather', 'armchair throw (stand-in)': 'throw' }[o.name];
      if (!part || !o.geometry) return;
      if (o.geometry.index) throw new Error(`room:bake: ${o.name} is drawn by an index, which this does not read`);
      const p = o.geometry.getAttribute('position');
      const list = [];
      for (let i = 0; i < p.count; i++) list.push(Math.round((p.getX(i) + plan.tree[0]) * 1e4) / 1e4, Math.round(p.getY(i) * 1e4) / 1e4, Math.round((p.getZ(i) + plan.tree[1]) * 1e4) / 1e4);
      parts[part] = list;
    });
    built.dispose();
    for (const part of ['feet', 'leather', 'throw']) if (!parts[part] || parts[part].length % 9 !== 0) throw new Error(`room:bake: the armchair's ${part} did not come whole`);
    return { ...parts, throwColour: set.surfaces.knit };
  };
  const room = {
    key: lightKey(plan, cloth, broad),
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
    drapes: drapeBoxes(plan, cloth, broad),
    ...(plan.boxes.some((b) => b.name === 'armchair') ? { chair: chairAsDrawn(plan) } : {}),
    sheet: lightSheet(plan, cloth, broad),
  };
  const file = `${process.argv[2] ?? 'room'}.json`;
  writeFileSync(join(out, file), JSON.stringify(room, null, 1));
  console.log(`room:bake wrote out/work/rooms/bake/${file}: sheet side ${room.sheet.side.toFixed(2)} m, ${room.sheet.regions.length} pieces, key of ${room.key.length} characters`);
});
