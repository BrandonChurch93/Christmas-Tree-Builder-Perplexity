// The living room's sharpness, in numbers: how many texels of a file one screen pixel gets on each surface, at the
// app's first view and at its closest views, worked out from the files' sizes, the plan and the lens. It draws nothing.
// npm run room:sharpness -- [--size 1440x900] [--ratio 2] [--feet 7.5]
// A surface under 1 is drawn larger than its file holds: one texel is spread over more than one pixel there.
import { withModules } from './lib/load-ts.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};
const [wide, high] = arg('size', '1440x900').split('x').map(Number);
const ratio = Number(arg('ratio', '2'));
const feet = Number(arg('feet', '7.5'));

await withModules(async (load) => {
  const { viewCamera } = await load('/src/scenes/blockout.ts');
  const { placeInFrame } = await load('/src/scenes/framing.ts');
  const { roomPlan, inWorld } = await load('/src/world/rooms/plan.ts');
  const { lightSheet } = await load('/src/world/rooms/lightSheet.ts');
  const { LIVING_LIGHT_SIZE } = await load('/src/world/rooms/livingLight.ts');
  const { roomSettings } = await load('/src/world/rooms/roomSettings.ts');
  const plan = roomPlan('living');
  const set = roomSettings.living;
  const tree = feet * 0.3048;
  const size = { width: wide, height: high };
  const aspect = wide / high;
  const sheet = lightSheet(plan);
  const baked = LIVING_LIGHT_SIZE / sheet.side;
  const stone = (files) => files / set.stone.map.across;
  const boards = (files) => files / set.surfaces.boardsMap.across;

  // A surface as a flat piece in the plan's own measure: a corner, and its two sides as lengths along two directions.
  // Each is read at a grid of places; only the places that stand in the frame and before the lens count. What the
  // tree or a piece of furniture hides is not taken out: the numbers say what a pixel gets where the surface shows.
  const P = [
    ['stone, the breast front', [2.69, 0, 0.52], [1.39, 0, 0], [0, 2.7, 0], 'stone'],
    ['brick, the firebox back', [3.15, 0.1, 0.13], [0.41, 0, 0], [0, 0.77, 0], 'rule'],
    ['boards, the whole floor', [0, 0, 0.4], [5.5, 0, 0], [0, 0, 4.1], 'boards'],
    ['plaster, the right wall', [5.5, 0, 0], [0, 0, 4.5], [0, 2.7, 0], 'baked'],
    ['plaster, the left wall', [0, 0, 0], [0, 0, 4.5], [0, 2.7, 0], 'baked'],
    ['ceiling', [0, 2.7, 0], [5.5, 0, 0], [0, 0, 4.5], 'baked'],
    ['drapes, both', [5.42, 0.4, 1.86], [0, 0, 1.78], [0, 2.0, 0], 'rule'],
    ['rug', [2.18, 0.012, 2.75], [2.54, 0, 0], [0, 0, 1.6], 'rule'],
    ['book spines, the right case', [4.08, 0.1, 0.3], [1.37, 0, 0], [0, 2.4, 0], 'rule'],
    ['book spines, the left case', [0, 0.1, 0.3], [2.69, 0, 0], [0, 2.5, 0], 'rule'],
    ['mantel greens', [2.57, 1.41, 0.63], [1.61, 0, 0], [0, 0.12, 0], 'rule'],
    ['hearth slab, the top', [2.7, 0.1, 0.52], [1.47, 0, 0], [0, 0, 0.38], 'rule'],
  ];
  const VIEWS = [
    ['first view', { tilt: 0, closer: 0 }],
    ['closest, level', { tilt: 0, closer: 1 }],
    ['closest, looking down', { tilt: 15, closer: 1 }],
    ['closest, looking up', { tilt: -10, closer: 1 }],
  ];
  const dir = (v) => { const a = inWorld(plan, [plan.tree[0], 0, plan.tree[1]]); const b = inWorld(plan, [plan.tree[0] + v[0], v[1], plan.tree[1] + v[2]]); return [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; };
  console.log(`room:sharpness: window ${wide} by ${high}, pixel ratio ${ratio} (${wide * ratio} by ${high * ratio} real pixels), a ${feet} ft tree`);
  console.log(`baked light: ${LIVING_LIGHT_SIZE} texels over a sheet ${sheet.side.toFixed(3)} m a side: ${baked.toFixed(1)} texels a metre (a texel is ${(1000 / baked).toFixed(1)} mm)`);
  console.log(`stone: 1024 over ${set.stone.map.across} m: ${stone(1024).toFixed(0)} a metre; 512: ${stone(512).toFixed(0)}. boards: 1024 over ${set.surfaces.boardsMap.across} m: ${boards(1024).toFixed(0)} a metre; 512: ${boards(512).toFixed(0)}`);
  for (const [name, view] of VIEWS) {
    const cam = viewCamera(tree, view, size);
    console.log(`\n${name}: camera ${cam.position.map((n) => n.toFixed(2)).join(', ')} looks at ${cam.target.map((n) => n.toFixed(2)).join(', ')}, lens ${cam.fov.toFixed(1)} degrees`);
    console.log('  surface | share of it in the frame | real pixels a metre, least, middle, most | a pixel covers mm, middle | texels a pixel at the middle and where nearest: 1024 file; 512 file | baked light, middle and where nearest');
    const ahead = [cam.target[0] - cam.position[0], cam.target[1] - cam.position[1], cam.target[2] - cam.position[2]];
    for (const [label, corner, su, sv, kind] of P) {
      const lu = Math.sqrt(su[0] * su[0] + su[1] * su[1] + su[2] * su[2]);
      const lv = Math.sqrt(sv[0] * sv[0] + sv[1] * sv[1] + sv[2] * sv[2]);
      const [du, dv] = [dir([su[0] / lu, su[1] / lu, su[2] / lu]), dir([sv[0] / lv, sv[1] / lv, sv[2] / lv])];
      const seen = [];
      const N = 40;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const [a, b] = [(i + 0.5) / N, (j + 0.5) / N];
        const w = inWorld(plan, [corner[0] + su[0] * a + sv[0] * b, corner[1] + su[1] * a + sv[1] * b, corner[2] + su[2] * a + sv[2] * b]);
        if ((w[0] - cam.position[0]) * ahead[0] + (w[1] - cam.position[1]) * ahead[1] + (w[2] - cam.position[2]) * ahead[2] <= 0.1) continue;
        const here = placeInFrame(cam, aspect, w);
        if (here.x < 0 || here.x > 1 || here.y < 0 || here.y > 1) continue;
        const step = 0.005;
        const px = [du, dv].map((d) => {
          const there = placeInFrame(cam, aspect, [w[0] + d[0] * step, w[1] + d[1] * step, w[2] + d[2] * step]);
          const dx = (there.x - here.x) * wide * ratio;
          const dy = (there.y - here.y) * high * ratio;
          return Math.sqrt(dx * dx + dy * dy) / step;
        });
        seen.push(Math.max(px[0], px[1]));
      }
      if (seen.length === 0) { console.log(`  ${label} | none of it`); continue; }
      seen.sort((x, y) => x - y);
      const [least, mid, most] = [seen[0], seen[Math.floor(seen.length / 2)], seen[seen.length - 1]];
      const per = kind === 'stone' ? stone : kind === 'boards' ? boards : null;
      const own = per ? `${(per(1024) / mid).toFixed(2)}, ${(per(1024) / most).toFixed(2)}; ${(per(512) / mid).toFixed(2)}, ${(per(512) / most).toFixed(2)}` : 'by rule';
      console.log(`  ${label} | ${((100 * seen.length) / (N * N)).toFixed(0)}% | ${least.toFixed(0)}, ${mid.toFixed(0)}, ${most.toFixed(0)} | ${(1000 / mid).toFixed(2)} | ${own} | ${(baked / mid).toFixed(3)}, ${(baked / most).toFixed(3)}`);
    }
  }
});
