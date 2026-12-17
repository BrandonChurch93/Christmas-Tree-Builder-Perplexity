#!/usr/bin/env node
// node tools/film-ball-read.mjs [format] [tier] [frame,frame]      A PROBE, on no join.
// A reading, not a picture: which ball reads a picture of its own in a film frame, how wide that picture is, and the
// widest balls in sight (index, radius in metres, metres from the lens, width in pixels). S10's ball is the one of
// radius 0.045 that stands 0.310 m from the lens at frame 942. dist/ must be built from this commit.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { openFilm, root } from './lib/browser.mjs';

const format = process.argv[2] || 'uhd';
const tier = process.argv[3] || 'look';
const frames = (process.argv[4] || '942').split(',').map(Number);
const fmt = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8')).formats[format];
const cap = await openFilm({ format, size: fmt, query: 'scene=blockout&look=all' });
let got;
try {
  got = await cap.page.evaluate(async ([list, t]) => {
    const api = window.__CTB;
    const out = [];
    for (const f of list) {
      const t0 = performance.now();
      await api.frame(f, t);
      const o = api.info().ornaments ?? {};
      out.push({ frame: f, seconds: Math.round((performance.now() - t0) / 1000), size: api.info().size, own: o.own, ownFaces: o.ownFaces, sharedFaces: o.sharedFaces, taken: o.taken, levels: o.levels, widest: (o.probeWidest ?? []).map((r) => [r[0], +r[1].toFixed(4), +r[2].toFixed(4), Math.round(r[3])]) });
    }
    return out;
  }, [frames, tier]);
} finally {
  await cap.close();
}
for (const g of got) console.log(`${format} ${tier} ` + JSON.stringify(g));
console.log('page errors ' + cap.errors.length);
