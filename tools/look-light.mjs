#!/usr/bin/env node
// The strand's bulbs at the page's first view, by count: no browser and no drawing. For a window it says, by fifths
// of the fir's height in the picture (top to foot), how many bulbs stand on the lens's side of the trunk, how deep
// they sit (a bulb's place over the crown's reach at its height, the glass's own aOut), what the lamp's dimming and
// the deep bulb's size make of them, and how well each is seen from outside (seenFromOutside).
//
// node tools/look-light.mjs [--window 1440x900] [--bulbs 800] [--feet 7.5] [--words light] [--json]
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, withModules } from './lib/load-ts.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? fallback : process.argv[i + 1];
};
const [width, height] = String(arg('window', '1440x900')).split('x').map(Number);
const bulbs = Number(arg('bulbs', 800));
const feet = Number(arg('feet', 7.5));
const extra = String(arg('words', '')).split(',').filter((w) => w.length > 0);
const asJson = process.argv.includes('--json');
const config = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
const seed = config.seed;

const report = await withModules(async (load) => {
  const B = await load('/src/scenes/blockout.ts');
  const T = await load('/src/scenes/trees.ts');
  const G = await load('/src/world/tree/grow.ts');
  const L = await load('/src/core/lookSettings.ts');
  const P = await load('/src/world/rooms/plan.ts');
  const Wh = await load('/src/scenes/whole.ts');
  const Wa = await load('/src/scenes/walls.ts');
  const S = await load('/src/world/lights/strand.ts');
  const Y = await load('/src/world/lights/lay.ts');
  for (const w of ['fraser', 'room', 'lights', ...L.LOOK_WITH_ALL, ...extra]) L.setLook(w, true);
  const tree = T.treeOf('fraser', feet, seed);
  const strand = S.windStrand(tree, bulbs, seed);
  const dressTop = { topper: 'Gold Star', topperSize: 'Medium' };
  const whole = Wh.photoWholeOf(tree, dressTop, { base: 'Linen Skirt', gifts: 4 }, seed);
  const c = Wa.stepInsideLeftWall(P.roomPlan('living'), B.viewFrom(B.firstFrame(tree.height, { width, height }, null, whole, null), tree.height, { tilt: 0, closer: 0 }, Wh.lookTopOf(tree, dressTop)), width / height);
  const LP = L.lookSettings.lights.lampTrial;
  const D = L.lookSettings.lights.sparkTrial.third.deep;
  const smooth = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const top = tree.height;
  const foot = tree.lowest ?? 0;
  const fifths = Array.from({ length: 5 }, () => ({ all: 0, front: 0, deep: 0, mid: 0, out: 0, dim: 0, size: 0, seen: 0, hidden: 0 }));
  for (let i = 0; i < bulbs; i += 1) {
    const o = i * S.BULB_FLOATS;
    const [x, y, z] = [strand.bulbs[o], strand.bulbs[o + 1], strand.bulbs[o + 2]];
    const f = fifths[Math.min(4, Math.max(0, Math.floor(((top - y) / (top - foot)) * 5)))];
    f.all += 1;
    // On the lens's side: the bulb's line from the trunk turns to the lens.
    if (x * (c.position[0] - 0) + z * (c.position[2] - 0) <= 0) continue;
    f.front += 1;
    const out = Math.min(2, Math.sqrt(x * x + z * z) / Math.max(0.08, G.reachAt(tree, y)));
    if (out < LP.dim[1]) f.deep += 1;
    else if (out < LP.dim[2]) f.mid += 1;
    else f.out += 1;
    f.dim += LP.dim[0] + (1 - LP.dim[0]) * smooth(LP.dim[1], LP.dim[2], out);
    f.size += D[0] + (1 - D[0]) * smooth(D[1], D[2], out);
    const seen = Y.seenFromOutside(tree, x, y, z);
    f.seen += seen;
    if (seen < 0.34) f.hidden += 1;
  }
  return { window: [width, height], bulbs, lens: c.position.map((v) => +v.toFixed(3)), fifths: fifths.map((f) => ({ ...f, dim: +(f.dim / Math.max(1, f.front)).toFixed(3), size: +(f.size / Math.max(1, f.front)).toFixed(3), seen: +(f.seen / Math.max(1, f.front)).toFixed(3) })) };
});
if (asJson) console.log(JSON.stringify(report));
else {
  console.log(`look-light: ${report.bulbs} bulbs, window ${report.window.join('x')}, lens ${report.lens.join(' ')}`);
  console.log('fifth (top to foot) | all | lens side | deep | between | out | mean dim | mean size | mean seen | seen under a third');
  report.fifths.forEach((f, i) => console.log(`${i + 1} | ${f.all} | ${f.front} | ${f.deep} | ${f.mid} | ${f.out} | ${f.dim} | ${f.size} | ${f.seen} | ${f.hidden}`));
}
