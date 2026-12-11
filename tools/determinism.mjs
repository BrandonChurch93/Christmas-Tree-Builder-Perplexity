#!/usr/bin/env node
// npm run determinism. Frame B after frame A must equal frame B on a fresh load (kit/05-ARCHITECTURE.md, Determinism).
// And the page must hang the same tree as Node: the same trees, strands, themes and moves, number for number
// (kit/02-SUBJECT.md, Consistency). The two run different versions of the JavaScript engine, whose own sine, cosine
// and powers differ in the last digit; everything that decides a place uses src/core/exact.ts instead.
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
const count = (group) => Object.keys(here[group]).length;
const same = (group) => !apart.some((d) => d.startsWith(`${group}.`));
lines.push(
  [`the page (${there.engine}) and Node ${process.versions.node} give the same number from each of the ${count('maths')} exact functions`, same('maths')],
  [`the page and Node grow the same ${count('trees')} trees, number for number`, same('trees')],
  [`the page and Node wind the same strand on each of the ${count('strands')} trees`, same('strands')],
  [`the page and Node hang the ${count('themes')} themes on the same hang points, with the same garland and gifts`, same('themes')],
  [`the page and Node move the first view to each of the ${count('moves')} other trees alike`, same('moves')],
);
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
