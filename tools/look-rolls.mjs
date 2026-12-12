// How much the real Fraser fir changes from one roll to the next: the hang points, the widest place and the outline
// of the tree grown from the design's seed and from the seeds after it, with the look switch on. No picture is made.
// A change to the growth is worth keeping when it moves a figure by more than the rolls already move it.
// The last line for each height gives the least, the most and the middle of the rolls.
// shelves is how unevenly the outer shoots fill the heights on the first view's side (see below): a figure for the
// tiers that needs no picture, so that it can be read on every roll.
// npm run look:rolls [-- --rolls 8]
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { withModules, root } from './lib/load-ts.mjs';

const at = process.argv.indexOf('--rolls');
const rolls = at > 0 ? Number(process.argv[at + 1]) : 8;
const config = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));

await withModules(async (load) => {
  const { lookSettings, setLook } = await load('/src/core/lookSettings.ts');
  const { growTree, reachAt, TWIG_FLOATS } = await load('/src/world/tree/grow.ts');
  const { drawnTwigs } = await load('/src/world/tree/fraser.ts');
  setLook('fraser', true);
  const needle = lookSettings.fraser.needleLength[0];
  for (const [feet, floor] of [[6, 266], [7.5, 405]]) {
    const rows = [];
    for (let r = 0; r < rolls; r += 1) {
      const tree = growTree('fraser', feet, config.seed + r);
      const twigs = drawnTwigs(tree);
      // Three places along every twig: its height and how far it stands from the trunk, with the needles on it.
      const pts = [];
      for (let o = 0; o < twigs.length; o += TWIG_FLOATS) {
        const len = twigs[o + 6];
        if (!(len > 0)) continue;
        for (const s of [0, 0.5, 1]) pts.push([twigs[o + 1] + twigs[o + 4] * len * s, Math.sqrt((twigs[o] + twigs[o + 3] * len * s) ** 2 + (twigs[o + 2] + twigs[o + 5] * len * s) ** 2) + needle * 0.7]);
      }
      // The width at a height: 97 in 100 of the way to the farthest twig within a hand of it, as the outline test has it.
      const width = (y) => {
        const near = pts.filter((p) => Math.abs(p[0] - y) < tree.height * 0.025).map((p) => p[1]).sort((a, b) => a - b);
        return near.length < 20 ? 0 : 2 * near[Math.floor(near.length * 0.97)];
      };
      let widest = 0;
      let where = 0;
      for (let share = 0.1; share < 0.6; share += 0.02) {
        const w = width(tree.height * share);
        if (w > widest) { widest = w; where = share; }
      }
      // Shelves: on the first view's side, in a band 0.3 m wide about the trunk, how unevenly the outer shoots fill
      // the heights. Two places on every shoot are counted into rows 2 cm high between 0.25 and 0.8 of the height;
      // the slow trend (the mean of the rows within 7.5 percent of that span either way) is taken out, and the root
      // mean square of what is left is given over the mean row. Level gaps between the limbs make it large.
      const rowHigh = 0.02;
      const from = tree.height * 0.25;
      const front = new Array(Math.round((tree.height * 0.55) / rowHigh)).fill(0);
      for (let o = 0; o < twigs.length; o += TWIG_FLOATS) {
        const len = twigs[o + 6];
        if (!(len > 0)) continue;
        for (const s of [0.25, 0.75]) {
          const x = twigs[o] + twigs[o + 3] * len * s;
          const y = twigs[o + 1] + twigs[o + 4] * len * s;
          const z = twigs[o + 2] + twigs[o + 5] * len * s;
          const row = Math.floor((y - from) / rowHigh);
          if (z > 0 && Math.abs(x) <= 0.15 && row >= 0 && row < front.length && Math.sqrt(x * x + z * z) >= 0.6 * reachAt(tree, y)) front[row] += 1;
        }
      }
      const half = Math.floor((0.15 * front.length) / 2);
      let square = 0;
      for (let i = 0; i < front.length; i += 1) {
        let trend = 0;
        let n = 0;
        for (let j = Math.max(0, i - half); j <= Math.min(front.length - 1, i + half); j += 1) { trend += front[j]; n += 1; }
        square += (front[i] - trend / n) * (front[i] - trend / n);
      }
      const shelves = Math.sqrt(square / front.length) / Math.max(1e-6, front.reduce((sum, v) => sum + v, 0) / front.length);
      const bottom = pts.reduce((least, p) => Math.min(least, p[0]), Infinity) - needle * 0.7;
      const far = pts.reduce((most, p) => Math.max(most, p[1]), 0) * 2;
      rows.push({ hang: tree.hangCount, widest, where, far, edge: bottom / tree.height, shelves });
      console.log(`rolls ${feet} ft seed ${config.seed + r}${r === 0 ? ' (the design)' : ''}: hang points ${tree.hangCount}${tree.hangCount < floor ? ' UNDER THE FLOOR' : ''}, widest ${widest.toFixed(3)} m at ${where.toFixed(2)} of the height, farthest twig end ${far.toFixed(3)} m across, lower edge ${(bottom / tree.height).toFixed(3)}, shelves ${shelves.toFixed(3)}`);
    }
    const span = (key, digits) => {
      const v = rows.map((row) => row[key]).sort((a, b) => a - b);
      // The middle of the rolls is the mean of the two middle ones when their count is even.
      const middle = (v[Math.floor((v.length - 1) / 2)] + v[Math.ceil((v.length - 1) / 2)]) / 2;
      return `${v[0].toFixed(digits)} to ${v[v.length - 1].toFixed(digits)}, middle ${middle.toFixed(digits === 0 ? 1 : digits)}`;
    };
    console.log(`rolls ${feet} ft over ${rolls} seeds: hang points ${span('hang', 0)} (floor ${floor}, ${rows.filter((row) => row.hang < floor).length} under it), widest place at ${span('where', 2)} of the height, widest ${span('widest', 3)} m, farthest ${span('far', 3)} m, lower edge ${span('edge', 3)}, shelves ${span('shelves', 3)}`);
  }
  setLook('fraser', false);
});
