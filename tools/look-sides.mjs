// Which side of its shoots the lens and the key lamp of the tree study stand on, by fifths of the tree's height,
// with the look switch on. A shoot's upper side is the side toward the sky across its own line. No picture is made.
// The lens stands under a shoot when it sees the shoot's under side. The key reaches an under side directly when
// the under side faces the middle of the key's two halves; the crown's own shade is not counted.
// The limbs' rise is told too: the mean rise of the shoots on the lens's side, in degrees.
// npm run look:sides [-- --feet 7.5] [--lens 0,1.04,4.35] [--lift -6,50 --curve 0.5]
// --lift and --curve grow a trial tree in this tool alone (the rise of the lowest and highest whorl in degrees and
// the power between them); the tree of the page does not change.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { withModules, root } from './lib/load-ts.mjs';

const arg = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`);
  return at > 0 ? process.argv[at + 1] : fallback;
};
const config = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
const feet = Number(arg('feet', '6'));
const far = feet / 6;

await withModules(async (load) => {
  const { lookSettings, setLook } = await load('/src/core/lookSettings.ts');
  const { growTree, TWIG_FLOATS } = await load('/src/world/tree/grow.ts');
  const { drawnTwigs } = await load('/src/world/tree/fraser.ts');
  const { CAMERAS } = await load('/src/world/study/scene.ts');
  setLook('fraser', true);
  const lift = arg('lift', '');
  const curve = arg('curve', '');
  if (lift) lookSettings.fraser.limbForks.over.lift = lift.split(',').map(Number);
  if (curve) lookSettings.fraser.limbForks.over.liftCurve = Number(curve);
  const lens = arg('lens', '') ? arg('lens', '').split(',').map(Number) : CAMERAS.tree.position.map((v) => v * far);
  const halves = lookSettings.studyTreeKey.at;
  const key = [0, 1, 2].map((i) => ((halves[0][i] + halves[1][i]) / 2) * far);
  const tree = growTree('fraser', feet, config.seed);
  const twigs = drawnTwigs(tree);
  const unit = (v) => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  const bands = Array.from({ length: 5 }, () => ({ lens: 0, under: 0, rise: 0, lamp: 0, reached: 0, underDark: 0 }));
  for (let o = 0; o < twigs.length; o += TWIG_FLOATS) {
    const len = twigs[o + 6];
    if (!len) continue;
    const d = [twigs[o + 3], twigs[o + 4], twigs[o + 5]];
    const p = [twigs[o] + (d[0] * len) / 2, twigs[o + 1] + (d[1] * len) / 2, twigs[o + 2] + (d[2] * len) / 2];
    // The upper side's own direction: square to the shoot, toward the sky.
    const up = unit([-d[0] * d[1], d[0] * d[0] + d[2] * d[2], -d[2] * d[1]]);
    const v = unit([lens[0] - p[0], lens[1] - p[1], lens[2] - p[2]]);
    const l = unit([key[0] - p[0], key[1] - p[1], key[2] - p[2]]);
    const b = bands[Math.min(4, Math.max(0, Math.floor((p[1] / tree.height) * 5)))];
    const lensUnder = up[0] * v[0] + up[1] * v[1] + up[2] * v[2] < 0;
    const keyUnder = up[0] * l[0] + up[1] * l[1] + up[2] * l[2] < 0;
    if (p[0] * v[0] + p[2] * v[2] >= 0) {
      b.lens += 1;
      b.under += lensUnder ? 1 : 0;
      b.rise += (Math.asin(Math.max(-1, Math.min(1, d[1]))) * 180) / Math.PI;
      b.underDark += lensUnder && !keyUnder ? 1 : 0;
    }
    if (p[0] * l[0] + p[2] * l[2] >= 0) {
      b.lamp += 1;
      b.reached += keyUnder ? 1 : 0;
    }
  }
  const pc = (a, n) => ((a / Math.max(1, n)) * 100).toFixed(0);
  console.log(`sides ${feet} ft${lift || curve ? ` TRIAL growth lift ${lift || 'as it stands'} curve ${curve || 'as it stands'}` : ''}: lens at ${lens.map((v) => v.toFixed(2)).join(' ')} (${(lens[1] * 100).toFixed(0)} cm over the floor, ${(Math.hypot(lens[0], lens[2])).toFixed(2)} m from the trunk); key's middle at ${key.map((v) => v.toFixed(2)).join(' ')}`);
  bands.forEach((b, i) => console.log(`sides ${feet} ft height ${(i * 0.2).toFixed(1)} to ${((i + 1) * 0.2).toFixed(1)}: shoots on the lens's side ${b.lens}, the lens under ${pc(b.under, b.lens)} percent, under and not reached by the key ${pc(b.underDark, b.lens)} percent, mean rise ${(b.rise / Math.max(1, b.lens)).toFixed(0)} deg; shoots on the lamp's side ${b.lamp}, the key reaches the under side of ${pc(b.reached, b.lamp)} percent`));
  const all = bands.reduce((a, b) => ({ lens: a.lens + b.lens, under: a.under + b.under, lamp: a.lamp + b.lamp, reached: a.reached + b.reached, underDark: a.underDark + b.underDark }), { lens: 0, under: 0, lamp: 0, reached: 0, underDark: 0 });
  console.log(`sides ${feet} ft whole crown: the lens under ${pc(all.under, all.lens)} percent, under and not reached by the key ${pc(all.underDark, all.lens)} percent; the key reaches the under side of ${pc(all.reached, all.lamp)} percent on the lamp's side`);
});
