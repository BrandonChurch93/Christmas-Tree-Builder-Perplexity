import { expect, test } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import raw from '../config/showcase.json';
import shotsFile from '../cut/shots.json';
import { buildTimeline } from '../src/film/timeline';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { cameraLensPoints } from '../src/film/cameras';
import { filmSamples } from '../src/film/looks';
import { LENS_TAPS, setFilmBlur } from '../src/film/lens';

// THE TABLE OF COUNTS of the walk on the PC (tools/pc/counts.json, decisions (1259) 3 and (1261) 3): how many times
// each frame of the film is drawn at the tier final, at the focus numbers 1, 0.5 and 0. The walk reckons its expected
// finish by it and cannot reckon it itself (it reads no source of the page). This test reckons the counts by the page's
// own rule (src/capture/api.ts: the larger of filmSamples and cameraLensPoints; the bound of a shot times the focus
// number, as tools/pc/film.mjs gives the address its word blur) and holds the table to them. A change of the cut, a
// camera or the lens that moves a count fails here; the table is then written anew by
//   CTB_WRITE_COUNTS=1 npx vitest run tests/film-pc-counts.test.ts
const FILE = path.resolve(__dirname, '..', 'tools', 'pc', 'counts.json');
const FOCUSES = [1, 0.5, 0];

function reckon(): Record<string, number[]> {
  const config = raw as any;
  const timeline = buildTimeline(shotsFile as any, config);
  const shots = (shotsFile as any).shots.map((x: any) => ({ a: Number(x.f0), b: Number(x.f1), blur: x.lens && x.lens.blur !== undefined ? Number(x.lens.blur) : null }));
  const tier = config.tiers.final.samples;
  const out: Record<string, number[]> = {};
  try {
    for (const focus of FOCUSES) {
      const drivers = new Map<string, any>();
      const row: number[] = [];
      for (let grid = 0; grid < config.film.frames; grid += 1) {
        const shot = shots.find((x: any) => grid >= x.a && grid < x.b);
        const bound = focus === 1 || shot.blur === null ? null : Number((shot.blur * focus).toFixed(6));
        setFilmBlur(bound);
        const key = String(bound);
        if (!drivers.has(key)) drivers.set(key, createFilmDriver(config, timeline));
        row.push(Math.max(filmSamples(tier, grid), cameraLensPoints(drivers.get(key)(grid / config.film.fps).camera, LENS_TAPS)));
      }
      out[String(focus)] = row;
    }
  } finally {
    setFilmBlur(null);
  }
  return out;
}

test('the table of counts the walk on the PC reckons its finish by is the page\'s own: every frame of the film at the tier final, at the focus 1, 0.5 and 0', () => {
  const counts = reckon();
  const sums = Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, v.reduce((a, c) => a + c, 0) * 2]));
  if (process.env.CTB_WRITE_COUNTS === '1') {
    const lines = Object.entries(counts).map(([k, v]) => `  "${k}": [\n${Array.from({ length: Math.ceil(v.length / 60) }, (_, i) => '   ' + v.slice(i * 60, i * 60 + 60).join(',')).join(',\n')}\n  ]`);
    fs.writeFileSync(FILE, `{\n "what": "How many times each frame of the film is drawn at the tier final (the larger of the tier's samples and the lens points of its focus blur), by the focus number. One number a frame of the grid of 30 a second (2,040); at 60 a second both frames of a grid frame take its number. Reckoned and held by tests/film-pc-counts.test.ts; read by tools/pc/film.mjs for the expected finish alone. It draws nothing.",\n "grid": ${counts['1'].length},\n "drawingsAt60": ${JSON.stringify(sums)},\n "counts": {\n${lines.join(',\n')}\n }\n}\n`);
  }
  const table = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  expect(table.grid).toBe((raw as any).film.frames);
  expect(Object.keys(table.counts).sort()).toEqual(FOCUSES.map(String).sort());
  for (const k of Object.keys(counts)) expect(table.counts[k], `the counts at the focus ${k}`).toEqual(counts[k]);
  expect(table.drawingsAt60).toEqual(sums);
});
