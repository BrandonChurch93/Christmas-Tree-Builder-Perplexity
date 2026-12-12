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
    console.log(`  coursed: joint ${f(c.joint[0])} to ${f(c.joint[1])} m, ${(100 * 0.5 * (c.joint[0] + c.joint[1]) / q(wide, 0.5)).toFixed(1)} percent of the middle stone's width; a meeting point moved by up to ${f(c.move)} m each way`);
    const sides = {};
    for (const s of stones) sides[s.sides] = (sides[s.sides] ?? 0) + 1;
    console.log(`  sides: ${Object.keys(sides).sort().map((k) => `${sides[k]} stones of ${k}`).join(', ')}`);
    // How far an edge turns from the course's line or from upright, in degrees: the edges longer than 0.05 m.
    const turns = [];
    for (const s of stones) {
      const o = s.outline;
      for (let i = 0; i < o.length; i++) {
        const dx = o[(i + 1) % o.length][0] - o[i][0], dy = o[(i + 1) % o.length][1] - o[i][1];
        if (Math.hypot(dx, dy) < 0.05) continue;
        const a = Math.abs(Math.atan2(dy, dx)) * 180 / Math.PI % 90;
        turns.push(Math.min(a, 90 - a));
      }
    }
    turns.sort((a, b) => a - b);
    console.log(`  edges off the square (degrees): middle ${q(turns, 0.5).toFixed(1)}, ninetieth ${q(turns, 0.9).toFixed(1)}`);
  } else {
    console.log(`  joint ${f(rule.joint)} m, ${(100 * rule.joint / q(wide, 0.5)).toFixed(1)} percent of the middle stone's width`);
  }
  console.log(`  share of the face that is joint (at the stones' feet): ${(100 * (1 - covered / (w * h))).toFixed(1)} percent`);
  // How many stones a straight line meets on the chimney's own face as the room lays it (one field from the hearth
  // stone to the ceiling, the firebox cut out), counted on the breast above the mantel: across at five heights and
  // up at five places. The approved picture's breast, counted by eye the same way: 6 to 7 across, 5 to 6 up.
  const { roomPlan } = await load('/src/world/rooms/plan.ts');
  const box = (name) => roomPlan('living').boxes.find((b) => b.name === name);
  const [chimney, firebox, slab, mantel] = ['hearth', 'firebox', 'hearth slab', 'mantel'].map(box);
  if (chimney && firebox && slab && mantel) {
    const e = roomSettings.living.stone.relief;
    const left = chimney.at[0] - chimney.size[0] / 2 - e;
    const foot = slab.at[1] + slab.size[1] / 2;
    const wide = chimney.size[0] + 2 * e;
    const head = firebox.at[1] + firebox.size[1] / 2 - foot;
    const face = layFieldstone(wide, chimney.at[1] + chimney.size[1] / 2 - foot, 13, rule, {
      hole: { from: firebox.at[0] - firebox.size[0] / 2 - left, to: firebox.at[0] + firebox.size[0] / 2 - left, head },
      breaks: [head], firstStretch: 1, courseSeed: 13, corner: { left: true, right: true },
    });
    const from = mantel.at[1] + mantel.size[1] / 2 - foot;
    const to = chimney.at[1] + chimney.size[1] / 2 - foot;
    const inside = (o, x, y) => {
      let hit = false;
      for (let i = 0, j = o.length - 1; i < o.length; j = i++) {
        if ((o[i][1] > y) !== (o[j][1] > y) && x < ((o[j][0] - o[i][0]) * (y - o[i][1])) / (o[j][1] - o[i][1]) + o[i][0]) hit = !hit;
      }
      return hit;
    };
    const met = (along, at) => {
      const seen = new Set();
      for (let t = along ? 0.001 : from + 0.001; t < (along ? wide : to); t += 0.002) {
        const x = along ? t : at, y = along ? at : t;
        face.forEach((stone, i) => { if (!seen.has(i) && inside(stone.outline, x, y)) seen.add(i); });
      }
      return seen.size;
    };
    const shares = [0.15, 0.325, 0.5, 0.675, 0.85];
    const across = shares.map((t) => met(true, from + t * (to - from)));
    const up = shares.map((t) => met(false, t * wide));
    const mean = (a) => (a.reduce((sum, v) => sum + v, 0) / a.length).toFixed(1);
    console.log(`  the chimney's breast above the mantel (${f(wide)} by ${f(to - from)} m): a line meets ${across.join(', ')} stones across at five heights (mean ${mean(across)}) and ${up.join(', ')} up at five places (mean ${mean(up)})`);
  }
});
