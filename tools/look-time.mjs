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

// npm run look:time -- --strand [--amount 400] [--again 800] [--levels high,medium,low]
// What the strand of lights costs with the words fraser and lights on. In Node: stringing the tall fir again with
// `again` bulbs (the winding, then the shapes and the cells of the bulbs' light), three times, the least kept. On the
// page: one picture of one sample of the tall fir at each quality level, without the strand and with `amount`
// bulbs, the least of three, so the difference is what the strand and its light cost a frame at that level.
// The page draws with the software renderer of this machine: the times compare levels, they are not a visitor's.
if (process.argv.includes('--strand')) {
  const amount = Number(arg('amount', 400));
  const again = Number(arg('again', 800));
  const os = await import('node:os');
  console.log(`machine: ${os.cpus()[0]?.model ?? 'unknown processor'}, ${os.cpus().length} threads, ${Math.round(os.totalmem() / 2 ** 30)} GB, Node ${process.version}; the page draws with SwiftShader (no graphics card)`);
  await withModules(async (load) => {
    const { setLook, lookSettings } = await load('/src/core/lookSettings.ts');
    setLook('fraser', true);
    setLook('lights', true);
    const { growTree } = await load('/src/world/tree/grow.ts');
    const { windStrand, BULB_FLOATS } = await load('/src/world/lights/strand.ts');
    const { buildBulbs } = await load('/src/world/lights/build.ts');
    const { poolCells, farLight } = await load('/src/world/lights/pool.ts');
    const tree = growTree('fraser', 7.5, config.seed);
    const least = (fn) => {
      let best = Infinity;
      for (let i = 0; i < 3; i += 1) {
        const t = performance.now();
        fn();
        best = Math.min(best, performance.now() - t);
      }
      return best;
    };
    const t0 = performance.now();
    windStrand(tree, amount, config.seed);
    const first = performance.now() - t0;
    // Another amount each time, so that nothing kept from the time before is read.
    let n = again;
    let strand;
    const wind = least(() => { strand = windStrand(tree, n, config.seed); n += 1; });
    const build = least(() => buildBulbs(tree, strand, 'micro', []).dispose());
    const P = lookSettings.lights.pool;
    const places = new Float32Array(strand.count * 4);
    for (let i = 0; i < strand.count; i += 1) for (let a = 0; a < 4; a += 1) places[i * 4 + a] = strand.bulbs[i * BULB_FLOATS + a];
    let cells;
    const pool = least(() => { cells = poolCells(places, strand.count, P.reach, P.cell); });
    // The far light is made when the bulbs are first drawn lit, not when the shapes are built: told beside them.
    const white = new Float32Array(strand.count * 3).fill(1);
    let far;
    const farMs = least(() => { far = farLight(places, white, strand.count, P.strength * P.soft * P.soft); });
    console.log(`Node  the first strand on the 7.5 ft fir (${amount} bulbs, the wood sorted and the web made): ${first.toFixed(0)} ms`);
    console.log(`Node  strung again with ${again} bulbs: the winding ${wind.toFixed(0)} ms, the shapes ${build.toFixed(0)} ms (of that the cells of the bulbs' light ${pool.toFixed(0)} ms, ${cells.n.join(' by ')} cells), together ${(wind + build).toFixed(0)} ms; and the far light, made at the first lit frame after, ${farMs.toFixed(0)} ms, ${far.n.join(' by ')} cells, ${(far.data.byteLength / 1024).toFixed(0)} KB on the graphics card`);
    setLook('fraser', false);
    setLook('lights', false);
  });
  const detail = (level) => Math.round(Math.min(1, config.levels[level].maxTriangles / config.levels.high.maxTriangles) * 1000);
  const tier = Object.entries(config.capture?.tiers ?? config.tiers ?? {}).find(([, t]) => t.samples === 1)?.[0] ?? 'preview';
  // --levels high,medium picks the levels of one sitting: each level opens three pages.
  for (const level of String(arg('levels', 'high,medium,low')).split(',')) {
    const row = [];
    for (const words of [`tree.tall.detail${detail(level)}`, `tree.tall.lights.${amount}.night.detail${detail(level)}`, `tree.tall.lights.${amount}.night.nofar.detail${detail(level)}`]) {
      const cap = await openCapture({ query: `format=preview&scene=study&study=${words}&look=fraser,lights` });
      try {
        row.push(await cap.page.evaluate(async ({ tier }) => {
          const api = window.__CTB;
          api.setFormat({ width: 760, height: 1060 });
          const camera = { position: [0, 1.365, 4.03], target: [0, 1.225, 0], fov: 30, aperture: 0 };
          let best = Infinity;
          let got;
          await api.still({ tier, time: 0, camera });
          for (let i = 0; i < 3; i += 1) {
            const t = performance.now();
            got = await api.still({ tier, time: 0, camera });
            best = Math.min(best, performance.now() - t);
          }
          return { ms: best, draws: got.drawCalls, triangles: got.trianglesDrawn, samples: got.samples };
        }, { tier }));
        if (cap.errors.length) console.log('errors on the page:\n' + cap.errors.join('\n'));
      } finally {
        await cap.close();
      }
    }
    const [bare, lit, plain] = row;
    console.log(`page  ${level.padEnd(6)} with ${amount} bulbs and no far light ${plain.ms.toFixed(0)} ms: the far light costs ${(lit.ms - plain.ms).toFixed(0)} ms a frame`);
    console.log(`page  ${level.padEnd(6)} (detail ${detail(level) / 1000}), 760 by 1060, ${lit.samples} sample at the tier ${tier}: the fir alone ${bare.ms.toFixed(0)} ms, ${bare.draws} draws, ${bare.triangles} triangles; with ${amount} bulbs ${lit.ms.toFixed(0)} ms, ${lit.draws} draws, ${lit.triangles} triangles; the strand and its light cost ${(lit.ms - bare.ms).toFixed(0)} ms`);
  }
  process.exit(0);
}

// npm run look:time -- --frame --look fraser,lights,boughs [--levels high,medium] [--film 599]
// What one frame costs with the given words on: the first view of the scene (the hero, the design the page opens
// with) and one frame of the film through its shot's own camera, each at 1600 by 893 with one sample, at each
// quality level asked for (high alone when none is), the less of two after a first that is not counted. Run it once
// with a word off and once with it on: the difference is the word's.
// The page draws with the software renderer of this machine: the times compare, they are not a visitor's.
if (process.argv.includes('--frame')) {
  const os = await import('node:os');
  console.log(`machine: ${os.cpus()[0]?.model ?? 'unknown processor'}, ${os.cpus().length} threads; the page draws with SwiftShader (no graphics card)`);
  const tier = Object.entries(config.capture?.tiers ?? config.tiers ?? {}).find(([, t]) => t.samples === 1)?.[0] ?? 'preview';
  const film = Number(arg('film', 599));
  const levels = String(arg('levels', 'high')).split(',');
  const cap = await openCapture({ query: `format=preview&scene=blockout&look=${look}` });
  try {
    const rows = await cap.page.evaluate(async ({ tier, film, levels }) => {
      const api = window.__CTB;
      api.setFormat({ width: 1600, height: 893 });
      api.setTheme('classic');
      const least = async (draw) => {
        let best = Infinity;
        let got = await draw();
        for (let i = 0; i < 2; i += 1) {
          const t = performance.now();
          got = await draw();
          best = Math.min(best, performance.now() - t);
        }
        return { ms: best, draws: got.drawCalls, triangles: got.trianglesDrawn, samples: got.samples };
      };
      const out = [];
      for (const level of levels) {
        api.setLevel(level);
        api.setDiagnostic('final');
        api.setView({ ...(api.info().view ?? {}), lightsOut: false, turn: 0, tilt: 0, closer: 0 });
        const hero = await least(() => api.still({ tier, time: 0 }));
        const shot = await least(() => api.frame(film, tier));
        out.push({ level, hero, shot });
      }
      return out;
    }, { tier, film, levels });
    if (cap.errors.length) console.log('errors on the page:\n' + cap.errors.join('\n'));
    for (const r of rows) {
      console.log(`page  ${r.level.padEnd(6)} words ${look}, 1600 by 893, ${r.hero.samples} sample at the tier ${tier}: the hero ${r.hero.ms.toFixed(0)} ms (${r.hero.draws} draws, ${r.hero.triangles} triangles); film frame ${film} ${r.shot.ms.toFixed(0)} ms (${r.shot.draws} draws, ${r.shot.triangles} triangles)`);
    }
  } finally {
    await cap.close();
  }
  process.exit(0);
}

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
