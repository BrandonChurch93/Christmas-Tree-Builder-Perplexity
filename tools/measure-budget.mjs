// npm run measure -- --budget [--look <words>] [--part <names>]   (kit/REQUESTS.md row 83; called by tools/measure.mjs)
//
// Measures the live page, not the film, in a window of 1920 by 1080 CSS pixels, at each of the three levels. A level
// is asked by the page's own word for it, `level=high|medium|low` in the address, and the window is given that
// level's pixel ratio from `levels` of config/showcase.json, so the page draws at the size it would on a screen of
// that ratio. For each level it reads the triangles and the draw calls of one whole frame and the texture memory,
// and sets each of the nine numbers beside its limit in `levels`.
//
// HOW THE FRAME'S COUNTS ARE READ (src/app/budget.ts; the quality team reads its own the same way):
//   A frame is one turn of the page's loop. Its triangles and draw calls are the renderer's own count
//   (three.js `renderer.info.render.triangles` and `.calls`), summed over every pass of that turn: the scene pass with
//   its shadow pass, every picture the scene takes for itself, and the full-window passes of the average, the glow and
//   the grade (one triangle and one call each). The renderer clears its count before each scene pass, so the count is
//   added up at every clearing and nothing is lost. The level is judged on the heaviest of the frames drawn at rest,
//   after the preloader has gone; the heaviest frame since the page was loaded is told beside it and is not judged.
//   The texture memory is every texture and every render buffer the graphics context holds at that moment, each as
//   width times height times the bytes of a pixel of its format, for every level and face, a buffer times its
//   samples; 1 MB is 1,048,576 bytes. The canvas's own picture is the browser's and is not counted.
//
// The heaviest design is found first and named: the six themes, each dressed at the tallest height, and the fullest
// design the catalogue allows. All seven are drawn at the high level and the one with the most triangles in a frame
// is taken. The fullest design has every amount at its most; each choice that is not an amount (species, bulb,
// garland, drape, topper, base, room, the one ornament design hung) is the one that gives the most triangles by the
// scene's own count, tried one at a time from the default theme.
//
// --look fraser|room|all|a comma list   passes the address words of the real units on. The output says which units
//                                       were real and which were stand-ins.
// --part candidates,search,high,medium,low
//                                       runs only these parts and keeps the rest from the record, when the record is
//                                       of the same built page and the same look. With no --part every part runs.
//                                       candidates opens no browser; on a slow machine each of the others is one
//                                       line under the browser lock.
//
// Exit 0: all nine inside. 1: one or more outside. 2: one or more could not be measured.
// Record: out/work/measure-budget.json.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { withModules, root } from './lib/load-ts.mjs';

const WINDOW = { width: 1920, height: 1080 };
const LEVELS = ['high', 'medium', 'low'];
const PARTS = ['candidates', 'search', ...LEVELS];
const RECORD = join(root, 'out', 'work', 'measure-budget.json');
/** Frames left to pass after a change before frames are read, and frames read. */
const SKIP_FRAMES = 1;
const REST_FRAMES = 3;
/** The longest one reading waits for its frames, in milliseconds. */
const WAIT_MS = Number(process.env.CTB_BUDGET_WAIT_MS) || 150000;

const HOW =
  'A frame is one turn of the page\'s loop. Triangles and draw calls are the renderer\'s own count (three.js renderer.info.render), summed over every pass of the turn: ' +
  'the scene pass with its shadow pass, every picture the scene takes for itself, and the full-window passes of the average, the glow and the grade. ' +
  'The level is judged on the heaviest frame drawn at rest. Texture memory is every texture and render buffer the context holds, width times height times the bytes of a pixel of its format, ' +
  'every level and face, a buffer times its samples; 1 MB is 1,048,576 bytes; the canvas\'s own picture is not counted.';

const n0 = (v) => Math.round(v).toLocaleString('en-US');
const last = (list) => list[list.length - 1];

/** The words after a flag, split at commas. */
function words(args, flag) {
  const at = args.indexOf(flag);
  if (at < 0 || at + 1 >= args.length || args[at + 1].startsWith('--')) return [];
  return args[at + 1].split(',').map((w) => w.trim()).filter(Boolean);
}

/** The candidates, built in Node from the same source as the page: the six themes at the tallest height, and the fullest design. */
async function findCandidates(look) {
  return withModules(async (load) => {
    const { loadConfig } = await load('/src/core/config.ts');
    const d = await load('/src/app/design.ts');
    const themes = await load('/src/scenes/themes.ts');
    const trees = await load('/src/scenes/trees.ts');
    const placing = await load('/src/scenes/placing.ts');
    const { createBlockout } = await load('/src/scenes/blockout.ts');
    const { setLook } = await load('/src/core/lookSettings.ts');
    const config = loadConfig();
    const { catalogue: cat, defaults, seed } = config;
    const L = d.listsOf(cat);
    const tallest = Math.max(...cat.heightsFt);
    const hang = trees.hangLookup(seed);
    const notes = [];

    // The scene's own count in Node: with the real tree where the look asks for it and it can be built here.
    let scene = null;
    const realTree = look.includes('all') || look.includes('fraser');
    try {
      if (realTree) setLook('fraser', true);
      scene = createBlockout(config, themes.firstView(cat, defaults, seed));
    } catch (err) {
      setLook('fraser', false);
      scene = createBlockout(config, themes.firstView(cat, defaults, seed));
      notes.push(`the real tree could not be built in Node (${String(err).split('\n')[0]}), so the fullest design was chosen by the stand-in tree's count`);
    }
    if (look.includes('all') || look.includes('room')) notes.push('the real room is not built in Node, so the fullest design\'s room was chosen by the stand-in rooms\' count');
    const count = (design) => {
      scene.setDesign(design);
      return scene.counts.triangles;
    };
    const dress = (plain, kinds, howMany) => {
      const tree = trees.treeOf(plain.species, plain.heightFt, seed);
      const ornaments = placing.fillTree(tree, trees.aroundFor(plain, seed), cat, [], kinds, howMany, seed);
      return d.repairDesign({ ...plain, ornaments }, cat, defaults, hang);
    };
    const entry = (name, design, said) => ({
      name,
      said,
      species: design.species,
      heightFt: design.heightFt,
      room: design.room,
      ornaments: design.ornaments.length,
      lights: design.lights,
      sceneTriangles: count(design),
      hash: d.hashFromCode(d.encodeDesign(design, cat)),
      design,
    });

    const out = [];
    for (const t of cat.themes) {
      const plain = { ...d.designFromTheme(t.id, cat, defaults), heightFt: tallest };
      const design = dress(plain, themes.themeKinds(t.id, defaults), d.themeOrnamentCount(t.id, cat));
      out.push(entry(`theme ${t.id}`, design, `${t.name}${t.heightFt === tallest ? '' : `, dressed again at ${tallest} ft (the theme is ${t.heightFt} ft)`}`));
    }

    // The fullest: every amount at its most, then each choice that is not an amount by the scene's own count.
    const lightsFor = (bulb) => (bulb === 'candle' ? cat.candleAmount.max : cat.lightAmount.max);
    let plain = {
      ...d.designFromTheme(defaults.theme, cat, defaults),
      heightFt: tallest,
      snow: last(L.snow),
      lights: lightsFor(d.designFromTheme(defaults.theme, cat, defaults).bulb),
      rows: cat.garlandRows.max,
      gifts: cat.gifts.max,
      topperSize: last(L.topperSizes),
      topperGlow: true,
      switches: [true, true],
    };
    const first = d.defaultOrnament(cat);
    let kind = { design: first.design, finish: first.finish, colour: first.colour, size: last(L.sizes) };
    const full = (p, k) => dress(p, [k], cat.ornamentMax);
    let best = count(full(plain, kind));
    const choices = [
      ['species', L.species, (v) => [{ ...plain, species: v }, kind]],
      ['snow', L.snow, (v) => [{ ...plain, snow: v }, kind]],
      ['bulb', L.bulbs, (v) => [{ ...plain, bulb: v, lights: lightsFor(v) }, kind]],
      ['garland', L.garlands, (v) => [{ ...plain, garland: v }, kind]],
      ['drape', L.drapes, (v) => [{ ...plain, drape: v }, kind]],
      ['topper', L.toppers, (v) => [{ ...plain, topper: v }, kind]],
      ['topper size', L.topperSizes, (v) => [{ ...plain, topperSize: v }, kind]],
      ['base', L.bases, (v) => [{ ...plain, base: v }, kind]],
      ['room', L.rooms, (v) => [{ ...plain, room: v }, kind]],
      ['ornament', L.designs, (v) => [plain, { ...kind, design: v }]],
      ['ornament size', L.sizes, (v) => [plain, { ...kind, size: v }]],
    ];
    let tries = 0;
    for (let pass = 0; pass < 3; pass += 1) {
      let moved = false;
      for (const [, list, withValue] of choices) {
        for (const v of list) {
          const [p, k] = withValue(v);
          const t = count(full(p, k));
          tries += 1;
          if (t > best) {
            best = t;
            plain = p;
            kind = k;
            moved = true;
          }
        }
      }
      if (!moved) break;
    }
    const fullest = full(plain, kind);
    out.push(
      entry(
        'fullest',
        fullest,
        `every amount at its most (${tallest} ft, snow ${fullest.snow}, ${fullest.lights} lights, ${fullest.ornaments.length} of ${cat.ornamentMax} ornaments hung by the fill rule, garland rows ${fullest.rows}, ${fullest.gifts} gifts, topper ${fullest.topperSize} with its glow); ` +
          `by the scene's own count over ${tries} tries: species ${fullest.species}, bulb ${fullest.bulb}, garland ${fullest.garland} as ${fullest.drape}, topper ${fullest.topper}, base ${fullest.base}, room ${fullest.room}, ornament ${kind.design} ${kind.size}`,
      ),
    );
    return { candidates: out, notes };
  });
}

/** Waits in the page for frames to be closed and hands back the last `take` of them, with the whole report. */
function framesAtRest(page, skip, take) {
  const read = page.evaluate(
    ({ skip, take }) =>
      new Promise((done) => {
        const b = window.__CTB_BUDGET;
        const from = b.report().frameCount;
        const tick = () => {
          const r = b.report();
          if (r.frameCount >= from + skip + take) done({ rest: r.frames.slice(-take), report: r });
          else setTimeout(tick, 50);
        };
        tick();
      }),
    { skip, take },
  );
  let timer;
  const late = new Promise((_, no) => {
    timer = setTimeout(() => no(new Error(`${skip + take} frames were not drawn inside ${WAIT_MS} ms`)), WAIT_MS);
  });
  return Promise.race([read, late]).finally(() => clearTimeout(timer));
}

const heaviest = (frames) => frames.reduce((a, f) => (!a || f.triangles > a.triangles || (f.triangles === a.triangles && f.drawCalls > a.drawCalls) ? f : a), null);

const pageInfo = (page) =>
  page.evaluate(() => {
    const i = window.__CTB.info();
    return {
      level: i.level,
      detail: i.levelAsk?.detail ?? null,
      treeDetail: i.treeDetail ?? null,
      size: i.size,
      graphics: i.graphics,
      software: i.software,
      smoothOne: i.smoothOne,
      maxSamples: i.maxSamples,
      standins: i.standins ?? null,
      counts: i.counts ?? null,
      lookSwitch: i.lookSwitch ?? null,
      pixelRatio: window.devicePixelRatio,
    };
  });

const loaderGone = (page) => page.waitForFunction(() => !document.getElementById('loader'), null, { timeout: WAIT_MS });

/** The search: the candidates drawn one after another on one page at the high level. */
async function search(browser, found, lookWord) {
  const t0 = Date.now();
  const cap = await browser.openCapture({ query: `level=high&budget${lookWord}`, viewport: WINDOW, mode: 'live', ratio: 1 });
  try {
    if (!(await cap.page.evaluate(() => !!window.__CTB_BUDGET))) throw new Error('the built page does not answer the word budget in its address; build it from this tree first');
    await loaderGone(cap.page);
    const rows = [];
    for (const c of found.candidates) {
      await cap.page.evaluate((design) => window.__CTB.setDesign(design), c.design);
      const { rest } = await framesAtRest(cap.page, SKIP_FRAMES, 2);
      const f = heaviest(rest);
      const info = await pageInfo(cap.page);
      rows.push({ name: c.name, said: c.said, hash: c.hash, sceneTriangles: c.sceneTriangles, triangles: f.triangles, drawCalls: f.drawCalls, passes: f.passes, pageCount: info.counts?.triangles ?? null, ornaments: info.counts?.ornaments ?? null });
    }
    const info = await pageInfo(cap.page);
    const heaviestRow = rows.reduce((a, r) => (!a || r.triangles > a.triangles ? r : a), null);
    return {
      at: new Date().toISOString(),
      ms: Date.now() - t0,
      where: `one page at the high level, ${WINDOW.width} by ${WINDOW.height} at a pixel ratio of 1 (the count of triangles does not turn on the size of the picture; the design taken is measured at its level's own ratio after), each design set by the page's own setDesign`,
      level: info.level,
      rows,
      heaviest: heaviestRow.name,
      errors: cap.errors.slice(0, 5),
    };
  } finally {
    await cap.close();
  }
}

/** One level: the page opened by the heaviest design's link, with the level's word and at the level's pixel ratio. */
async function readLevel(browser, level, levels, design, lookWord) {
  const t0 = Date.now();
  const ratio = levels[level].pixelRatioMax;
  const cap = await browser.openCapture({ query: `level=${level}&budget${lookWord}${design.hash}`, viewport: WINDOW, mode: 'live', ratio });
  try {
    if (!(await cap.page.evaluate(() => !!window.__CTB_BUDGET))) throw new Error('the built page does not answer the word budget in its address; build it from this tree first');
    await loaderGone(cap.page);
    const opened = Date.now() - t0;
    const { rest, report } = await framesAtRest(cap.page, SKIP_FRAMES, REST_FRAMES);
    const info = await pageInfo(cap.page);
    const judged = heaviest(rest);
    const whole = heaviest(report.frames);
    const held = report.held;
    // What a card that smooths the scene's picture holds beside this: this renderer may make no smoothed buffers.
    const [w, h] = [report.canvas?.width ?? 0, report.canvas?.height ?? 0];
    const smoothed = (held?.largest ?? []).some((t) => t.kind === 'buffer' && t.levels > 1);
    const reckoned = smoothed ? null : { samples: 4, bytes: w * h * (8 * 4 + 4 * 4 - 4), megabytes: Math.round(((w * h * (8 * 4 + 4 * 4 - 4)) / 1048576) * 100) / 100 };
    return {
      at: new Date().toISOString(),
      ms: Date.now() - t0,
      openedMs: opened,
      asked: level,
      pageLevel: info.level,
      levelHeld: info.level === level,
      pixelRatio: info.pixelRatio,
      picture: report.canvas,
      detail: info.detail,
      treeDetail: info.treeDetail,
      graphics: info.graphics,
      software: info.software,
      smoothOne: info.smoothOne,
      design: design.name,
      designHeld: info.counts?.ornaments === design.ornaments && info.counts?.species === design.species && info.counts?.heightFt === design.heightFt,
      counts: info.counts,
      standins: info.standins,
      lookSwitch: info.lookSwitch,
      rest,
      judged,
      heaviestSinceLoad: whole,
      framesSinceLoad: report.frameCount,
      held,
      notMeasured: reckoned,
      errors: cap.errors.slice(0, 5),
    };
  } finally {
    await cap.close();
  }
}

/** Which units were real and which were stand-ins, from the register and from what the page says is switched on. */
function unitsSaid(look, readings) {
  let register = [];
  try {
    const raw = JSON.parse(readFileSync(join(root, 'parts', 'PARTS.json'), 'utf8'));
    register = Array.isArray(raw) ? raw : (raw.parts ?? []);
  } catch {
    register = [];
  }
  const standIn = register.filter((p) => p.status === 'stand-in' || p.state === 'stand-in').length;
  const sw = readings.map((r) => r?.lookSwitch).find(Boolean) ?? null;
  const real = sw ? Object.entries(sw).filter(([k, v]) => v === true && k !== 'shade').map(([k]) => k) : [];
  const off = sw ? Object.entries(sw).filter(([k, v]) => v === false && k !== 'shade').map(([k]) => k) : [];
  return {
    asked: look,
    real,
    standIn: off,
    register: register.length ? `${standIn} of ${register.length} parts of parts/PARTS.json are marked stand-in` : 'parts/PARTS.json could not be read',
    line: sw
      ? `units: real ${real.length ? real.join(', ') : 'none'}; stand-ins ${off.length ? off.join(', ') : 'none'} of the units the look switch names, and every other part the page draws (${register.length ? `${standIn} of ${register.length} parts of parts/PARTS.json are marked stand-in` : 'the register could not be read'})`
      : 'units: the page did not say what was switched on',
  };
}

export async function runBudget(args) {
  const look = words(args, '--look');
  const lookWord = look.length ? `&look=${look.join(',')}` : '';
  const askedParts = words(args, '--part');
  const bad = askedParts.filter((p) => !PARTS.includes(p));
  if (bad.length) {
    console.error(`measure --budget: no part named ${bad.join(', ')}. The parts are ${PARTS.join(', ')}.`);
    return 2;
  }
  const parts = askedParts.length ? PARTS.filter((p) => askedParts.includes(p)) : PARTS;
  mkdirSync(join(root, 'out', 'work'), { recursive: true });

  const browser = await import('./lib/browser.mjs');
  const index = join(browser.dist, 'index.html');
  if (!existsSync(index)) {
    console.error('measure --budget: no built page to measure (dist/index.html is missing; run npm run build). Nothing was measured.');
    return 2;
  }
  const revision = browser.distRevision();
  const key = `${browser.dist}|${statSync(index).mtimeMs}|${look.join(',')}`;
  let record = null;
  try {
    record = JSON.parse(readFileSync(RECORD, 'utf8'));
  } catch {
    record = null;
  }
  if (!record || record.key !== key) {
    if (record && askedParts.length) console.log('measure --budget: the record is of another built page or another look, so it starts anew.');
    record = { key, levels: {} };
  }
  const { verdictOf, lineText } = await withModules(async (load) => {
    const m = await load('/src/app/budget.ts');
    return { verdictOf: m.budgetVerdict, lineText: m.budgetLineText };
  });
  const levels = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8')).levels;

  record.built = { dist: browser.dist, revision };
  record.window = WINDOW;
  record.look = look;
  record.how = HOW;
  if (parts.includes('candidates') || !record.candidates) {
    const t0 = Date.now();
    const made = await findCandidates(look);
    record.candidates = made.candidates;
    record.notes = made.notes;
    record.candidatesMs = Date.now() - t0;
    writeFileSync(RECORD, `${JSON.stringify(record, null, 1)}\n`);
  }
  const found = { candidates: record.candidates, levels };

  const failed = [];
  for (const part of parts) {
    if (part === 'candidates') continue;
    try {
      if (part === 'search') record.search = await search(browser, found, lookWord);
      else {
        if (!record.search) throw new Error('the heaviest design is not found yet; run the part search first');
        const design = found.candidates.find((c) => c.name === record.search.heaviest);
        record.levels[part] = await readLevel(browser, part, found.levels, design, lookWord);
      }
    } catch (err) {
      failed.push(`${part}: ${String(err?.message ?? err).split('\n')[0]}`);
      if (part !== 'search') delete record.levels[part];
    }
    record.at = new Date().toISOString();
    writeFileSync(RECORD, `${JSON.stringify(record, null, 1)}\n`);
  }

  // What is said, from the record: the parts read now and the parts kept.
  console.log(`measure --budget: the live page at ${WINDOW.width} by ${WINDOW.height}; built page ${revision.hash ?? 'of unknown revision'} (${revision.said})`);
  console.log(`how the counts are read: ${HOW}`);
  if (record.search) {
    console.log(`the heaviest design, by ${record.search.where}:`);
    for (const r of record.search.rows) console.log(`  ${r.name === record.search.heaviest ? 'TAKEN' : '     '} ${r.name.padEnd(14)} ${n0(r.triangles).padStart(11)} triangles, ${String(r.drawCalls).padStart(4)} draw calls in a frame of ${r.passes} passes (the scene's own count ${n0(r.pageCount ?? r.sceneTriangles)}); ${r.said}`);
    if (record.search.level !== 'high') console.log(`  the page of the search says its level is ${record.search.level}, not high`);
  } else console.log('the heaviest design: not found yet (part search)');
  for (const note of record.notes ?? []) console.log(`  note: ${note}`);

  const readings = LEVELS.map((l) => record.levels[l] ?? null);
  for (const l of LEVELS) {
    const r = record.levels[l];
    if (!r) {
      console.log(`${l}: not measured`);
      continue;
    }
    const big = (r.held?.largest ?? []).slice(0, 4).map((t) => `${t.kind} ${t.width} by ${t.height}${t.layers > 1 ? ` by ${t.layers}` : ''} ${t.format}${t.kind === 'buffer' && t.levels > 1 ? ` of ${t.levels} samples` : ''} ${(t.bytes / 1048576).toFixed(2)} MB`);
    console.log(
      `${l}: the page says ${r.pageLevel}${r.levelHeld ? '' : ` WHERE ${l} WAS ASKED`}, pixel ratio ${r.pixelRatio}, picture ${r.picture?.width} by ${r.picture?.height}, the scene's ask of detail ${r.detail === null ? 'not said' : r.detail.toFixed(3)} and the tree told ${r.treeDetail === null ? 'nothing' : r.treeDetail.toFixed(3)}; design ${r.design}${r.designHeld ? '' : ' NOT AS ASKED'}; ` +
        `frame judged ${n0(r.judged.triangles)} triangles, ${r.judged.drawCalls} draw calls, ${r.judged.passes} passes; heaviest frame since load ${n0(r.heaviestSinceLoad.triangles)} triangles, ${r.heaviestSinceLoad.drawCalls} draw calls, ${r.heaviestSinceLoad.passes} passes (of ${r.framesSinceLoad} frames, not judged); ` +
        `held ${r.held ? `${r.held.megabytes.toFixed(2)} MB in ${r.held.textures} textures (${(r.held.textureBytes / 1048576).toFixed(2)} MB) and ${r.held.buffers} render ${r.held.buffers === 1 ? 'buffer' : 'buffers'} (${(r.held.bufferBytes / 1048576).toFixed(2)} MB)` : 'not read'}; the largest: ${big.join('; ') || 'none'}` +
        `${r.held?.unknownFormats?.length ? `; formats not in the list, taken as 4 bytes a pixel: ${r.held.unknownFormats.join(', ')}` : ''}; ${r.graphics}${r.software ? ' (software)' : ''}; read in ${r.ms} ms`,
    );
    if (r.notMeasured) {
      const sum = (r.held?.megabytes ?? 0) + r.notMeasured.megabytes;
      console.log(
        `  NOT MEASURED at ${l}: this renderer makes no smoothed buffers for the scene's picture (smoothOne ${r.smoothOne}). A card that smooths it at ${r.notMeasured.samples} samples would hold ${r.notMeasured.megabytes.toFixed(2)} MB more by reckoning ` +
          `(colour 8 bytes and depth 4 bytes a sample, less the plain depth buffer it then does not make): ${sum.toFixed(2)} MB against the limit of ${found.levels[l].maxTextureMb} MB, ${sum <= found.levels[l].maxTextureMb ? 'inside' : 'OUTSIDE'}. Reckoned, not in the verdict.`,
      );
    }
    if (r.errors?.length) console.log(`  the page raised: ${r.errors.join(' | ')}`);
  }
  const units = unitsSaid(look, readings);
  console.log(units.line);

  // A level whose page did not hold the level or the design asked is not measured as asked.
  const verdict = verdictOf(
    found.levels,
    LEVELS.map((l) => {
      const r = record.levels[l];
      const ok = r && r.levelHeld && r.designHeld && r.held && (r.held.unknownFormats ?? []).length === 0;
      return { level: l, triangles: ok ? r.judged.triangles : null, drawCalls: ok ? r.judged.drawCalls : null, textureMb: ok ? r.held.megabytes : null };
    }),
  );
  for (const line of verdict.lines) console.log(lineText(line));
  for (const f of failed) console.log(`could not run ${f}`);
  record.units = units;
  record.verdict = verdict;
  record.failed = failed;
  writeFileSync(RECORD, `${JSON.stringify(record, null, 1)}\n`);
  (verdict.code === 0 ? console.log : console.error)(`${verdict.summary} Record: out/work/measure-budget.json`);
  return verdict.code;
}
