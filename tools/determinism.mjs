#!/usr/bin/env node
// npm run determinism. Frame B after frame A must equal frame B on a fresh load (kit/05-ARCHITECTURE.md, Determinism).
import { openCapture } from './lib/browser.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const A = Number(arg('a', '120'));
const B = Number(arg('b', '777'));
const tier = arg('tier', 'preview');
const format = arg('format', 'preview');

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
let ok = true;
for (const [what, pass] of lines) {
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${what}`);
  ok &&= pass;
}
console.log(`determinism (${format}, ${tier} tier): ${ok ? 'green' : 'RED'}  hashes fresh ${fresh[0]}, after ${after.join(' ')}`);
process.exit(ok ? 0 : 1);
