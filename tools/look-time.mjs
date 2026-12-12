#!/usr/bin/env node
// npm run look:time -- [--look fraser]
// Times what a change of tree costs a visitor with the look switched on: the first picture after the height or the
// species changes, beside the next picture of the same tree, which has nothing left to build. The difference is the
// build. In Node it times the growing, the sprays and the crown's own shade apart, so the shade's share is known,
// and the far shoot's pictures with the counts of its faces, which are made once for a seed.
// One browser. Prints milliseconds; writes nothing.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { openCapture, root } from './lib/browser.mjs';
import { withModules } from './lib/load-ts.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const look = arg('look', 'fraser');
const config = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));

// Node: each part three times, the least kept.
await withModules(async (load) => {
  const { lookSettings, setLook } = await load('/src/core/lookSettings.ts');
  setLook('fraser', look === 'fraser');
  const { growTree } = await load('/src/world/tree/grow.ts');
  const { drawnTwigs } = await load('/src/world/tree/fraser.ts');
  const { crownShade } = await load('/src/world/tree/shade.ts');
  const lights = lookSettings.roomLight.living.lights.map((l) => l.at);
  const least = (fn) => {
    let best = Infinity;
    let got;
    for (let i = 0; i < 3; i += 1) {
      const t = performance.now();
      got = fn();
      best = Math.min(best, performance.now() - t);
    }
    return [best, got];
  };
  // The far shoot's pictures and the counts of its faces are made once for a seed and kept: three other seeds, the
  // least kept, and the bytes of every array that stays held.
  const { shootPicture, shootLean, shootSideFacings } = await load('/src/world/tree/twig.ts');
  const bytesOf = (v) => (ArrayBuffer.isView(v) ? v.byteLength : Array.isArray(v) ? v.reduce((n, q) => n + bytesOf(q), 0) : v && typeof v === 'object' ? Object.values(v).reduce((n, q) => n + bytesOf(q), 0) : typeof v === 'number' ? 8 : 0);
  let pictures = Infinity;
  let held = 0;
  for (let i = 1; i <= 3; i += 1) {
    const t = performance.now();
    const made = [shootPicture(config.seed + i), shootLean(config.seed + i), shootSideFacings(config.seed + i)];
    pictures = Math.min(pictures, performance.now() - t);
    held = bytesOf(made);
  }
  console.log(`Node  far shoot's pictures and counts, once for a seed: ${pictures.toFixed(1)} ms, ${held} bytes held`);
  for (const feet of [6, 7.5]) {
    const [grow, tree] = least(() => growTree('fraser', feet, config.seed));
    const [sprays, twigs] = least(() => drawnTwigs(tree));
    const [shade] = least(() => crownShade(twigs, lights));
    const all = grow + sprays + shade;
    console.log(`Node  fraser ${feet} ft: grow ${grow.toFixed(1)} ms, sprays ${sprays.toFixed(1)} ms, shade ${shade.toFixed(1)} ms, together ${all.toFixed(1)} ms (shade ${Math.round((shade / all) * 100)} percent)`);
  }
  setLook('fraser', false);
});

// The page: a picture at the live tier after each change, then the same picture again.
const cap = await openCapture({ query: `format=preview&scene=blockout&look=${look}` });
try {
  const rows = await cap.page.evaluate(async () => {
    const api = window.__CTB;
    api.setTheme('classic');
    const still = async () => {
      const t = performance.now();
      await api.still({ tier: 'look', time: 0 });
      return performance.now() - t;
    };
    const base = api.info().design;
    const out = [];
    await still();
    out.push(['the same tree again', await still(), await still()]);
    for (const [name, change] of [['height to 6 ft', { heightFt: 6 }], ['height to 7.5 ft', { heightFt: 7.5 }], ['species to noble', { species: 'noble' }], ['species to fraser', { species: 'fraser' }]]) {
      api.setDesign({ ...api.info().design, ...change });
      out.push([name, await still(), await still()]);
    }
    api.setDesign(base);
    return out;
  });
  for (const [name, first, next] of rows) {
    console.log(`page  ${name.padEnd(20)} first picture ${first.toFixed(0)} ms, the next ${next.toFixed(0)} ms, so the change cost about ${Math.max(0, first - next).toFixed(0)} ms`);
  }
  if (cap.errors.length) console.log('errors on the page:\n' + cap.errors.join('\n'));
} finally {
  await cap.close();
}
