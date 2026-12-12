// Which side of its shoots the lens and the key lamp of the tree study stand on, by fifths of the tree's height,
// with the look switch on. A shoot's upper side is the side toward the sky across its own line. No picture is made.
// The lens stands under a shoot when it sees the shoot's under side. The key reaches an under side directly when
// the under side faces the middle of the key's two halves; the crown's own shade is not counted.
// The limbs' rise is told too: the mean rise of the shoots on the lens's side, in degrees.
// npm run look:sides [-- --feet 7.5] [--lens 0,1.04,4.35] [--lift -6,50 --curve 0.5]
// --lift and --curve grow a trial tree in this tool alone (the rise of the lowest and highest whorl in degrees and
// the power between them); the tree of the page does not change.
// --needles tells it at the needle's scale instead: of the flat faces of the needles that are turned to the lens,
// the share that is the banded under face, by the faces' area as the lens sees it; and the same toward the key.
// Every needle of every twig in the view is counted from the twig models themselves; needles hidden behind other
// needles are counted too, and the crown's own shade is not.
// npm run look:sides -- --needles [--spray] [--lens x,y,z --target x,y,z --fov 26 --aspect 1.79]
// --spray reads the spray study's spray and its key; without it the 6 ft tree (or --feet) and the tree study's key.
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
  const spray = process.argv.includes('--spray');
  const lens = arg('lens', '') ? arg('lens', '').split(',').map(Number) : spray ? [...CAMERAS.spray.position] : CAMERAS.tree.position.map((v) => v * far);
  const halves = lookSettings.studyTreeKey.at;
  const key = spray ? [...lookSettings.roomLight.study.lights[0].at] : [0, 1, 2].map((i) => ((halves[0][i] + halves[1][i]) / 2) * far);
  const tree = growTree('fraser', feet, config.seed);
  const twigs = drawnTwigs(tree);
  const unit = (v) => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  if (process.argv.includes('--needles')) {
    const { makeTwig } = await load('/src/world/tree/twig.ts');
    const { mix32 } = await load('/src/core/random.ts');
    const { SPRAY } = await load('/src/world/study/scene.ts');
    const F = lookSettings.fraser;
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const target = arg('target', '') ? arg('target', '').split(',').map(Number) : spray ? [...CAMERAS.spray.target] : CAMERAS.tree.target.map((v) => v * far);
    const fov = Number(arg('fov', String(spray ? CAMERAS.spray.fov : CAMERAS.tree.fov)));
    const aspect = Number(arg('aspect', spray ? String(1600 / 893) : String(896 / 1200)));
    const list = spray ? SPRAY.map((t) => [t[0], t[1], t[2], ...unit([t[3], t[4], t[5]]), t[6]]) : Array.from({ length: twigs.length / TWIG_FLOATS }, (_, i) => Array.from(twigs.subarray(i * TWIG_FLOATS, (i + 1) * TWIG_FLOATS)));
    // The flat faces of each twig model: per needle face triangle its middle, its outward normal, its area, and
    // whether it is the upper face or the banded under face.
    const faces = [];
    for (let v = 0; v < F.variants + F.plainVariants; v += 1) {
      const m = makeTwig(0, v, F.modelSeed);
      const f = [];
      for (let t = 0; t < m.index.length; t += 3) {
        const [a, b, c] = [m.index[t], m.index[t + 1], m.index[t + 2]];
        if (m.kind[a] !== 0 || m.kind[b] !== 0 || m.kind[c] !== 0) continue;
        const side = m.needle[a * 4 + 2] + m.needle[b * 4 + 2] + m.needle[c * 4 + 2];
        if (Math.abs(side) < 2.5) continue;
        const P = (i) => [m.position[i * 3], m.position[i * 3 + 1], m.position[i * 3 + 2]];
        const [pa, pb, pc_] = [P(a), P(b), P(c)];
        let n = cross([pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]], [pc_[0] - pa[0], pc_[1] - pa[1], pc_[2] - pa[2]]);
        const area = Math.hypot(n[0], n[1], n[2]) / 2;
        if (area <= 0) continue;
        n = unit(n);
        const vn = [m.normal[a * 3] + m.normal[b * 3] + m.normal[c * 3], m.normal[a * 3 + 1] + m.normal[b * 3 + 1] + m.normal[c * 3 + 1], m.normal[a * 3 + 2] + m.normal[b * 3 + 2] + m.normal[c * 3 + 2]];
        if (dot(n, vn) < 0) n = [-n[0], -n[1], -n[2]];
        f.push([(pa[0] + pb[0] + pc_[0]) / 3, (pa[1] + pb[1] + pc_[1]) / 3, (pa[2] + pb[2] + pc_[2]) / 3, n[0], n[1], n[2], area, side > 0 ? 1 : 0]);
      }
      faces.push(f);
    }
    const forward = unit([target[0] - lens[0], target[1] - lens[1], target[2] - lens[2]]);
    const right = unit(cross(forward, [0, 1, 0]));
    const upv = cross(right, forward);
    const ty = Math.tan((fov * Math.PI) / 360);
    const tx = ty * aspect;
    const sum = { lensUpper: 0, lensUnder: 0, keyUpper: 0, keyUnder: 0, both: 0, seen: 0, twigs: 0 };
    list.forEach((t, i) => {
      const d = [t[3], t[4], t[5]];
      const len = t[6];
      if (!len) return;
      const mid = [t[0] + (d[0] * len) / 2, t[1] + (d[1] * len) / 2, t[2] + (d[2] * len) / 2];
      const rel = [mid[0] - lens[0], mid[1] - lens[1], mid[2] - lens[2]];
      const z = dot(rel, forward);
      if (z <= 0 || Math.abs(dot(rel, right)) > z * tx || Math.abs(dot(rel, upv)) > z * ty) return;
      // On a tree only the lens's side of the crown is counted.
      if (!spray && mid[0] * -rel[0] + mid[2] * -rel[2] < 0) return;
      // The twig's own directions, as the page turns it: level, along, up.
      const level = Math.abs(d[1]) > 0.999 ? [1, 0, 0] : unit(cross(d, [0, 1, 0]));
      const up = cross(level, d);
      const size = len / F.shootLength;
      const variant = spray ? mix32(i + 1) % F.variants : F.variants + (mix32(i + 1) % F.plainVariants);
      sum.twigs += 1;
      for (const f of faces[variant]) {
        const p = [t[0] + (level[0] * f[0] + d[0] * f[1] + up[0] * f[2]) * size, t[1] + (level[1] * f[0] + d[1] * f[1] + up[1] * f[2]) * size, t[2] + (level[2] * f[0] + d[2] * f[1] + up[2] * f[2]) * size];
        const n = [level[0] * f[3] + d[0] * f[4] + up[0] * f[5], level[1] * f[3] + d[1] * f[4] + up[1] * f[5], level[2] * f[3] + d[2] * f[4] + up[2] * f[5]];
        const toLens = dot(n, unit([lens[0] - p[0], lens[1] - p[1], lens[2] - p[2]]));
        const toKey = dot(n, unit([key[0] - p[0], key[1] - p[1], key[2] - p[2]]));
        if (toLens > 0) {
          if (f[7]) sum.lensUpper += f[6] * toLens;
          else sum.lensUnder += f[6] * toLens;
          // Of what the lens sees of banded faces, what the key lights from the front.
          if (!f[7]) {
            sum.seen += f[6] * toLens;
            if (toKey > 0) sum.both += f[6] * toLens;
          }
        }
        if (toKey > 0) {
          if (f[7]) sum.keyUpper += f[6] * toKey;
          else sum.keyUnder += f[6] * toKey;
        }
      }
    });
    const share = (a, b) => (a / Math.max(1e-12, a + b)).toFixed(2);
    console.log(`needles ${spray ? 'the spray of the spray study' : `${feet} ft tree`}: lens at ${lens.map((v) => v.toFixed(3)).join(' ')} looking at ${target.map((v) => v.toFixed(3)).join(' ')}, ${fov} degrees, ${sum.twigs} twigs in view; key at ${key.map((v) => v.toFixed(2)).join(' ')}`);
    console.log(`needles banded face over all flat faces turned to the lens ${share(sum.lensUnder, sum.lensUpper)}; turned to the key ${share(sum.keyUnder, sum.keyUpper)}; of the banded faces the lens sees, lit by the key from the front ${(sum.both / Math.max(1e-12, sum.seen)).toFixed(2)}`);
    return;
  }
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
