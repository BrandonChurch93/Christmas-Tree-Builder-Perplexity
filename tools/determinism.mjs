#!/usr/bin/env node
// npm run determinism. Frame B after frame A must equal frame B on a fresh load (kit/05-ARCHITECTURE.md, Determinism).
// And the page must hang the same tree as Node: the same trees, strands, themes and moves, number for number
// (kit/02-SUBJECT.md, Consistency). The two run different versions of the JavaScript engine, whose own sine, cosine
// and powers differ in the last digit; everything that decides a place uses src/core/exact.ts instead.
// Last, a design handed to the page (as a share link or a saved copy hands one in) must come out settled as Node
// settles it on what stands round its tree: clear of the wire, the trunk, the base, the gifts and the garland.
import { openCapture } from './lib/browser.mjs';
import { withModules } from './lib/load-ts.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const A = Number(arg('a', '120'));
const B = Number(arg('b', '777'));
const tier = arg('tier', 'preview');
const format = arg('format', 'preview');

async function pagePlaces() {
  const cap = await openCapture({ query: `format=${format}` });
  try {
    const places = await cap.page.evaluate(() => window.__CTB.places());
    const engine = await cap.page.evaluate(() => navigator.userAgent.match(/Chrome\/[\d.]+|Firefox\/[\d.]+|Version\/[\d.]+ Safari/)?.[0] ?? navigator.userAgent);
    if (cap.errors.length) throw new Error(cap.errors.join('\n'));
    return { places, engine };
  } finally {
    await cap.close();
  }
}

async function session(frames) {
  const cap = await openCapture({ query: `format=${format}` });
  try {
    const hashes = [];
    for (const f of frames) hashes.push((await cap.page.evaluate(({ f, tier }) => window.__CTB.frame(f, tier), { f, tier })).hash);
    if (cap.errors.length) throw new Error(cap.errors.join('\n'));
    return hashes;
  } finally {
    await cap.close();
  }
}

/** What the blockout shows after it is handed a design: the design as the page repaired and settled it. */
async function pageSettled(design) {
  const cap = await openCapture({ query: `scene=blockout&format=${format}` });
  try {
    const shown = await cap.page.evaluate((d) => {
      window.__CTB.setDesign(d);
      return window.__CTB.info().design;
    }, design);
    if (cap.errors.length) throw new Error(cap.errors.join('\n'));
    return shown;
  } finally {
    await cap.close();
  }
}
const hung = (design) => (design?.ornaments ?? []).map((o) => `${o.at}|${o.design}|${o.finish}|${o.colour}|${o.size}`).sort().join(' ');

const fresh = await session([B]);
const after = await session([A, B, A, B]);
const lines = [
  [`frame ${B} on a fresh load equals frame ${B} after frame ${A}`, fresh[0] === after[1]],
  [`frame ${B} drawn twice in one session is the same`, after[1] === after[3]],
  [`frame ${A} drawn twice in one session is the same`, after[0] === after[2]],
  [`frames ${A} and ${B} differ from each other`, after[0] !== after[1]],
];

const there = await pagePlaces();
const { here, apart } = await withModules(async (load) => {
  const { loadConfig } = await load('/src/core/config.ts');
  const { placeMarks, marksApart } = await load('/src/scenes/fingerprint.ts');
  const config = loadConfig();
  const marks = placeMarks(config.catalogue, config.defaults, config.seed);
  return { here: marks, apart: marksApart(marks, there.places) };
});
// A hard design: a fully dressed tree with a Large ball wished on places the wire, the trunk or the trimmings close.
const hard = await withModules(async (load) => {
  const { loadConfig } = await load('/src/core/config.ts');
  const { firstDesign, repairDesign } = await load('/src/app/design.ts');
  const { inTheWay, settleDesign } = await load('/src/scenes/placing.ts');
  const { aroundFor, hangLookup, treeOf } = await load('/src/scenes/trees.ts');
  const config = loadConfig();
  const cat = config.catalogue;
  const bare = { ...firstDesign(cat, config.defaults), base: 'Wood Crate', gifts: cat.gifts.max, garland: 'Velvet Ribbon', drape: 'Cascade', rows: cat.garlandRows.max, ornaments: [] };
  const tree = treeOf(bare.species, bare.heightFt, config.seed);
  const around = aroundFor(bare, config.seed);
  const kind = { design: 'Mercury', finish: 'Mirror', colour: 'Red', size: 'Large' };
  const closed = [];
  for (let at = 0; at < tree.hangCount; at += 1) if (inTheWay(tree, around, cat, { ...kind, at })) closed.push(at);
  const design = { ...bare, ornaments: closed.slice(0, cat.ornamentMax).map((at) => ({ ...kind, at })) };
  // As the frame interface does it: repaired, then settled on the design's own tree and what stands round it.
  const read = repairDesign(design, cat, config.defaults, hangLookup(config.seed));
  const settle = (round) => settleDesign(read, treeOf(read.species, read.heightFt, config.seed), round, cat);
  const real = aroundFor(read, config.seed);
  const node = settle(real);
  return {
    design,
    wished: design.ornaments.length,
    asNode: hung(node.design),
    hangs: node.design.ornaments.length,
    moved: node.moved,
    shrunk: node.shrunk,
    left: node.left,
    noTrim: hung(settle({ ...real, base: null, gifts: [], garland: null }).design),
    noWire: hung(settle({ ...real, strand: null }).design),
  };
});
const shown = hung(await pageSettled(hard.design));
// The design must tell the bundles apart, or the line below would pass on a page that asks about less.
const tells = hard.wished > 0 && hard.asNode !== hard.noTrim && hard.asNode !== hard.noWire && hard.asNode !== hung(hard.design);
const count = (group) => Object.keys(here[group]).length;
const same = (group) => !apart.some((d) => d.startsWith(`${group}.`));
lines.push(
  [`the page (${there.engine}) and Node ${process.versions.node} give the same number from each of the ${count('maths')} exact functions`, same('maths')],
  [`the page and Node grow the same ${count('trees')} trees, number for number`, same('trees')],
  [`the page and Node wind the same strand on each of the ${count('strands')} trees`, same('strands')],
  [`the page and Node hang the ${count('themes')} themes on the same hang points, with the same garland and gifts`, same('themes')],
  [`the page and Node move the first view to each of the ${count('moves')} other trees alike`, same('moves')],
);
lines.push([
  `the page settles a design handed to it as Node does: of ${hard.wished} ornaments wished on places the wire, the trunk or the trimmings close, the same ${hard.hangs} hang on the same hang points at the same sizes (${hard.moved} moved, ${hard.shrunk} made smaller, ${hard.left} left off)`,
  tells && shown === hard.asNode,
]);
// A mark that only one side carries (a page built from other code) is a difference too.
const groups = ['maths', 'trees', 'strands', 'themes', 'moves'];
const strays = apart.filter((d) => !groups.some((g) => d.startsWith(`${g}.`)));
if (strays.length) lines.push([`the page and Node carry the same kinds of mark (not so: ${strays.join(', ')})`, false]);
if (apart.length) console.log(`differ between the page and Node: ${apart.join(', ')}`);
let ok = true;
for (const [what, pass] of lines) {
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${what}`);
  ok &&= pass;
}
console.log(`determinism (${format}, ${tier} tier): ${ok ? 'green' : 'RED'}  hashes fresh ${fresh[0]}, after ${after.join(' ')}`);
process.exit(ok ? 0 : 1);
