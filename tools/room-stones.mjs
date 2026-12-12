// Measures the fieldstone the room lays, from the rule itself (src/world/rooms/fieldstone.ts) on a face the size of
// the chimney breast above the mantel: the spread of stone sizes, the joint against a stone, the share that is joint.
//   node tools/room-stones.mjs [width m] [height m]
import { withModules } from './lib/load-ts.mjs';

await withModules(async (load) => {
  const { layFieldstone } = await load('/src/world/rooms/fieldstone.ts');
  const { roomSettings } = await load('/src/world/rooms/roomSettings.ts');
  const rule = roomSettings.living.stone.wall;
  const w = Number(process.argv[2] ?? 1.76);
  const h = Number(process.argv[3] ?? 1.29);
  const stones = layFieldstone(w, h, 13, rule);
  const size = stones.map((s) => Math.sqrt(s.area)).sort((a, b) => a - b);
  const wide = stones.map((s) => Math.max(...s.outline.map((p) => p[0])) - Math.min(...s.outline.map((p) => p[0]))).sort((a, b) => a - b);
  const q = (a, t) => a[Math.min(a.length - 1, Math.floor(t * a.length))];
  const covered = stones.reduce((sum, s) => sum + s.area, 0);
  const f = (v) => v.toFixed(3);
  console.log(`room:stones on ${w} by ${h} m: ${stones.length} stones`);
  console.log(`  size (root of area, m): smallest ${f(size[0])}, tenth ${f(q(size, 0.1))}, middle ${f(q(size, 0.5))}, ninetieth ${f(q(size, 0.9))}, largest ${f(size[size.length - 1])}; ninetieth over tenth ${(q(size, 0.9) / q(size, 0.1)).toFixed(2)}`);
  const high = stones.map((s) => Math.max(...s.outline.map((p) => p[1])) - Math.min(...s.outline.map((p) => p[1]))).sort((a, b) => a - b);
  console.log(`  width (m): smallest ${f(wide[0])}, tenth ${f(q(wide, 0.1))}, middle ${f(q(wide, 0.5))}, ninetieth ${f(q(wide, 0.9))}, largest ${f(wide[wide.length - 1])}; ninetieth over tenth ${(q(wide, 0.9) / q(wide, 0.1)).toFixed(2)}, largest over smallest ${(wide[wide.length - 1] / wide[0]).toFixed(2)}`);
  console.log(`  height (m): tenth ${f(q(high, 0.1))}, middle ${f(q(high, 0.5))}, ninetieth ${f(q(high, 0.9))}; middle width over middle height ${(q(wide, 0.5) / q(high, 0.5)).toFixed(2)}`);
  if (rule.coursed) {
    const c = rule.coursed;
    console.log(`  coursed: joint ${f(c.joint[0])} to ${f(c.joint[1] + 2 * c.rough)} m (${f(c.joint[0])} to ${f(c.joint[1])} at its narrowest, the edges wander in by up to ${f(c.rough)} each), ${(100 * 0.5 * (c.joint[0] + c.joint[1] + 2 * c.rough) / q(wide, 0.5)).toFixed(1)} percent of the middle stone's width`);
  } else {
    console.log(`  joint ${f(rule.joint)} m, ${(100 * rule.joint / q(wide, 0.5)).toFixed(1)} percent of the middle stone's width`);
  }
  console.log(`  share of the face that is joint (at the stones' feet): ${(100 * (1 - covered / (w * h))).toFixed(1)} percent`);
});
