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
//   added up at every clearing and nothing is lost. The level is judged on every frame of a hold
//   at rest, after the preloader has gone and the design is set. The hold runs from the first frame read at rest
//   until BOTH are so: 16 frames are read, and a round and one frame more have gone by the clock the page steps its
//   scene by. A round is the time from a mirror picture's beginning to its next, a quarter of a second of the scene's
//   clock (the real ornaments take one face of a picture a frame). The reader also holds 3.5 seconds, its own floor
//   and no bound of the rule; the frames read through it are judged with the rest. The output says which bound, how
//   many frames were judged and how long the hold was. The triangles are the heaviest frame's. The draw calls are the
//   most of one frame and, where the page tells its faces, no less than the heaviest main picture and the one
//   heaviest face together; where it does not, the line says "not told" and the frames stand alone. The heaviest
//   frame since the page was loaded is told beside it and is not judged.
//   The page keeps its newest 600 frames (FRAMES_KEPT, src/app/budget.ts) and the hold reads its times from them. A
//   hold of more than 600 frames loses its first ones, so above about 171 frames a second by the scene's clock (600
//   over 3.5 s) the floor is never met: the line then says the hold is not whole and the level is not measured.
//   The texture memory is every texture and every render buffer the graphics context holds at that moment, each as
//   width times height times the bytes of a pixel of its format, for every level and face, a buffer times its
//   samples; 1 MB is 1,048,576 bytes. The canvas's own picture is the browser's and is not counted.
//
// TWO VERDICTS. The levels are limits for machines with a graphics card. Such a machine takes a still while the
// picture rests (src/app/rest.ts): a frame of 2 to 4 samples. Under software drawing the rule never takes one by
// itself. So each level is read twice: with `budget=card` in the address, as a card holds it, and with `budget`, as
// this machine draws it. THE JUDGED VERDICT IS THE CARD'S and sets the exit code; the other is told beside it.
// The word `budget=card` changes nothing the page draws (row 129). On a card's page the tool sets the still's count
// while the page runs, by the page's own entry `window.__CTB_BUDGET.still(count)` (src/app/budget.ts):
//   1 from the page's opening through the hold. A frame of N samples draws the scene N times, so its triangles and
//     draw calls are N fold; the judged ones are those of a frame of ONE sample, which is what the page draws
//     whenever anything moves. A frame of more samples found in the hold is left out and counted in the line.
//   2 after the hold, at High and at Medium. The tool waits for two frames of 2 samples and reads the memory then,
//     so whatever the renderer makes for such a frame alone is in the count. A still frame's own triangles, draw
//     calls and time are told beside the judged numbers and are not judged. That the memory is the same at 2, 3 and
//     4 samples is REASONED from the renderer and not measured here.
//   At Low the rule asks 1 always (row 129), so Low is read with one throughout.
//   Where the entry was not called after the hold, or no frame of more than one sample was closed before the memory
//   was read, the memory's verdict reads "not measured": it is never a pass.
//
// The heaviest design is found first and named: the six themes, each dressed at the tallest height, and the fullest
// design the catalogue allows. All seven are drawn at the high level and the one with the most triangles in a frame
// is taken. The fullest design has every amount at its most; each choice that is not an amount (species, bulb,
// garland, drape, topper, base, room, the one ornament design hung) is the one that gives the most triangles by the
// scene's own count, tried one at a time from the default theme.
//
// --look fraser|room|all|a comma list   passes the address words of the real units on. The output says which units
//                                       were real and which were stand-ins.
// --part candidates,search,high,medium,low,plain-high,plain-medium,plain-low
//                                       runs only these parts and keeps the rest from the record, when the record is
//                                       of the same built page and the same look. With no --part every part runs.
//                                       candidates opens no browser; high, medium and low are the card's pages and
//                                       plain-* the pages as this machine draws them. On a slow machine each is one
//                                       sitting under the browser lock. A search that a sitting cuts short is taken
//                                       up where it stopped.
// --frames 8                            reads so many frames at rest in this sitting, for a level whose sixteen do
//                                       not fit one sitting; the next sitting adds the rest. The level is not judged
//                                       until all sixteen are read.
// --sitting 150                         the seconds one sitting may take from its start. A level that has not read
//                                       its frames by then keeps the frames it has and ends, and the next sitting
//                                       adds the rest, so no sitting is lost to the lock's limit.
//
// --holders [--record <file>] [--no-build]
//                                       opens no browser and measures nothing: names what holds the texture memory
//                                       in the record, thing by thing and summed by the folder of src each belongs
//                                       to (tools/measure-budget-holders.mjs says how). Exit 0 told, 2 nothing to tell.
//
// Exit 0: all nine inside. 1: one or more outside. 2: one or more could not be measured.
// Record: out/work/measure-budget.json.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { withModules, root } from './lib/load-ts.mjs';

const WINDOW = { width: 1920, height: 1080 };
const LEVELS = ['high', 'medium', 'low'];
const PARTS = ['candidates', 'search', ...LEVELS, ...LEVELS.map((l) => `plain-${l}`)];
const RECORD = join(root, 'out', 'work', 'measure-budget.json');
/** Frames left to pass after a change before frames are read. */
const SKIP_FRAMES = 1;
/**
 * The least frames of the hold a level is judged on, and this reader's own floor under the hold in seconds. The rule's
 * two bounds are the frames and one round and a frame more; the floor is not one of them. It is kept because a longer
 * hold is only slower, and every frame read through it is judged.
 */
const REST_FRAMES = 16;
const OWN_FLOOR_SECONDS = 3.5;
/** One round in seconds, read from the ornaments' settings when the tool runs. */
const HOLD = { round: null };
/** The frames read on the page as this machine draws it, which is told and not judged, and for each design of the search. */
const PLAIN_FRAMES = 3;
const SEARCH_FRAMES = 2;
/** The longest one reading waits for its frames, in milliseconds. */
const WAIT_MS = Number(process.env.CTB_BUDGET_WAIT_MS) || 150000;
/** The seconds a sitting may take from its start, when --sitting does not say, and what is left at its end for the page's last words. */
const SITTING_SECONDS = 150;
const CLOSE_MS = 6000;
const STARTED = Date.now();

const HOW =
  'A frame is one turn of the page\'s loop. Triangles and draw calls are the renderer\'s own count (three.js renderer.info.render), summed over every pass of the turn: ' +
  'the scene pass with its shadow pass, every picture the scene takes for itself, and the full-window passes of the average, the glow and the grade. ' +
  'The level is judged on every frame of a hold at rest: until 16 frames are read and a round (the time from a mirror picture\'s beginning to its next) and a frame more have gone by the scene\'s clock, and through this reader\'s own floor of 3.5 seconds. ' +
  'The triangles are the heaviest frame\'s; the draw calls the most of one frame and, where the page tells its faces, no less than the heaviest main picture and the one heaviest face together. Texture memory is every texture and render buffer the context holds, width times height times the bytes of a pixel of its format, ' +
  'every level and face, a buffer times its samples; 1 MB is 1,048,576 bytes; the canvas\'s own picture is not counted. ' +
  'The judged verdict is of the page as a card holds it (budget=card in the address): its triangles and draw calls are those of a frame of one sample, read over the hold with the still held off; ' +
  'its memory is read after the hold, at High and at Medium when frames of 2 samples have been drawn (the page\'s own entry sets the still\'s count), at Low with one; a still frame\'s own count and time are told and not judged. ' +
  'The page as this machine draws it is told beside it.';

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

/**
 * Holds the page at rest and hands back every frame closed after the `skip` first ones, with the whole report. The
 * hold runs until BOTH are so: `take` frames are read, and one frame more is read after the first that stands a round
 * past the first frame. A round is the time from a mirror picture's beginning to its next (`rule.round` seconds), by
 * the clock the page steps its scene by, which each frame carries; a page that does not tell it is timed by when its
 * frames were seen closed. `seconds` is this reader's own floor under the hold and no bound of the rule: the hold
 * also runs that long, and every frame read in it is judged. After `untilMs` the hold ends as it stands, which may
 * be with no frame. `marks` says when each frame was first seen closed, so a slow first frame is told apart.
 */
function framesAtRest(page, skip, take, seconds, untilMs = WAIT_MS, rule = null) {
  let over = false;
  const read = (async () => {
    const until = Math.max(0, untilMs);
    const first = await page.evaluate(() => ({ from: window.__CTB_BUDGET.report().frameCount, now: performance.now() }));
    const marks = [];
    for (;;) {
      const { r, now } = await page.evaluate(() => ({ r: window.__CTB_BUDGET.report(), now: performance.now() }));
      while (marks.length < r.frameCount - first.from) marks.push(Math.round(now - first.now));
      const got = r.frameCount - first.from - skip;
      const rest = got > 0 ? r.frames.slice(-Math.min(got, r.frames.length)) : [];
      const byScene = rest.length > 0 && rest.every((f) => typeof f.time === 'number');
      const times = byScene ? rest.map((f) => f.time) : rest.length ? marks.slice(-rest.length).map((m) => m / 1000) : [];
      const gone = now - first.now;
      const hold = rule
        ? rule.holdOf(times, take, rule.round, seconds)
        : { full: rest.length >= take && gone >= seconds * 1000, bound: null, frames: rest.length, seconds: times.length ? times[times.length - 1] - times[0] : 0 };
      if (hold.full || gone >= until || over) return { rest, seconds: gone / 1000, report: r, cut: !hold.full, marks, hold: { ...hold, byScene } };
      await new Promise((go) => setTimeout(go, 50));
    }
  })();
  read.catch(() => {});
  let timer;
  const late = new Promise((_, no) => {
    timer = setTimeout(() => no(new Error(`${skip + take} frames were not drawn inside ${WAIT_MS} ms`)), WAIT_MS);
  });
  return Promise.race([read, late]).finally(() => {
    over = true;
    clearTimeout(timer);
  });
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
      // The most draws one face of a mirror picture took, of the pictures made whole last: null where the page does not tell it.
      faces: i.ornaments ? { shared: i.ornaments.shared?.mostFace ?? null, own: i.ornaments.ownPicture?.mostFace ?? null } : null,
      pixelRatio: window.devicePixelRatio,
    };
  });

const loaderGone = (page) => page.waitForFunction(() => !document.getElementById('loader'), null, { timeout: WAIT_MS });

const NO_WORD = 'the built page does not answer the word budget in its address; build it from this tree first';
const NO_STILL = 'the built page has no entry that sets the still\'s count (window.__CTB_BUDGET.still); build it from this tree first';
/** The longest the tool waits for the still's frames after the hold, in milliseconds. */
const STILL_WAIT_MS = 30000;
/** The still's own rule, read from src/app/budget.ts when the tool runs. */
const STILL = { ask: 2, frames: 2, neverAt: 'low', oneSample: (frames) => frames, memoryAsHeld: () => false, told: () => null };

/**
 * After the hold on a card's page: sets the still's count by the page's own entry, waits until `frames` frames of
 * more than one sample are closed or `waitMs` has gone, and hands back the report read then with what was done.
 */
async function stillAfterHold(page, ask, frames, waitMs) {
  const from = await page.evaluate((n) => {
    const b = window.__CTB_BUDGET;
    const before = b.report();
    return { asked: b.still(n), frames: before.stillFrames ?? 0, closed: before.frameCount };
  }, ask);
  const t0 = Date.now();
  let r;
  for (;;) {
    r = await page.evaluate(() => window.__CTB_BUDGET.report());
    if ((r.stillFrames ?? 0) - from.frames >= frames || Date.now() - t0 >= waitMs) break;
    await new Promise((go) => setTimeout(go, 50));
  }
  // The frames closed since the call, and the one before them, whose closing a still's time is counted from.
  const since = r.frames.slice(-Math.min(r.frames.length, r.frameCount - from.closed + 1));
  return { asked: from.asked, frames: (r.stillFrames ?? 0) - from.frames, waitedMs: Date.now() - t0, report: r, since };
}

/**
 * Opens the live page with the kit's own opener (tools/lib/browser.mjs), waiting WAIT_MS for the page's load in place
 * of the browser's own 30 s. With the real fir and room the load comes at 18.2 s at low as this machine draws it and
 * at 36.2 s as a card holds it (MEASURED on this machine, Dec 12, 2026), so the 30 s cut a level short. The opener is
 * not this tool's file: for the length of the call each new page is given the longer wait, and nothing else of the
 * opener moves (its flags, its count of resizes, its list of errors).
 */
async function openLive(browser, options) {
  const { chromium } = await import('playwright');
  const launch = chromium.launch;
  chromium.launch = async function patient(...args) {
    const made = await launch.apply(this, args);
    const newPage = made.newPage.bind(made);
    made.newPage = async (...page) => {
      const p = await newPage(...page);
      p.setDefaultNavigationTimeout(WAIT_MS);
      return p;
    };
    return made;
  };
  try {
    return await browser.openCapture(options);
  } finally {
    delete chromium.launch;
  }
}

/**
 * The search: the candidates drawn one after another on one page at the high level. Each row is written to the
 * record as it is read, so a sitting that ends early is taken up by the next where it stopped.
 */
async function search(browser, record, found, lookWord, save) {
  const t0 = Date.now();
  const where = `one page at the high level, ${WINDOW.width} by ${WINDOW.height} at a pixel ratio of 1 (the design taken is measured at each level's own ratio after), each design set by the page's own setDesign, the heaviest of ${SEARCH_FRAMES} frames`;
  if (!record.search || record.search.heaviest) record.search = { where, rows: [], ms: 0, sittings: 0 };
  const s = record.search;
  s.sittings += 1;
  const cap = await openLive(browser, { query: `level=high&budget${lookWord}`, viewport: WINDOW, mode: 'live', ratio: 1 });
  try {
    if (!(await cap.page.evaluate(() => !!window.__CTB_BUDGET))) throw new Error(NO_WORD);
    await loaderGone(cap.page);
    for (const c of found.candidates) {
      if (s.rows.some((r) => r.name === c.name)) continue;
      const t1 = Date.now();
      await cap.page.evaluate((design) => window.__CTB.setDesign(design), c.design);
      const { rest } = await framesAtRest(cap.page, SKIP_FRAMES, SEARCH_FRAMES, 0);
      const f = heaviest(rest);
      const info = await pageInfo(cap.page);
      s.rows.push({ name: c.name, said: c.said, hash: c.hash, sceneTriangles: c.sceneTriangles, triangles: f.triangles, drawCalls: f.drawCalls, passes: f.passes, pageCount: info.counts?.triangles ?? null, ornaments: info.counts?.ornaments ?? null, level: info.level, ms: Date.now() - t1 });
      s.ms += Date.now() - t1;
      save();
    }
    s.level = s.rows.every((r) => r.level === 'high') ? 'high' : s.rows.find((r) => r.level !== 'high').level;
    s.heaviest = s.rows.reduce((a, r) => (!a || r.triangles > a.triangles ? r : a), null).name;
    s.at = new Date().toISOString();
    s.errors = cap.errors.slice(0, 5);
    s.sittingMs = Date.now() - t0;
  } finally {
    await cap.close();
  }
}

/**
 * One level: the page opened with the level's word, at the level's pixel ratio, on the heaviest design by its link
 * (or given it by the page's own setDesign where the link did not take). `card` opens it with budget=card, as a machine with a graphics card holds it. `frames` is
 * how many frames at rest this sitting reads; a level whose frames were begun in an earlier sitting is added to.
 * A sitting whose time runs out keeps the frames it has, which may be none.
 */
async function readLevel(browser, level, levels, design, lookWord, card, frames, before, sittingMs, rule) {
  const t0 = Date.now();
  const ratio = levels[level].pixelRatioMax;
  // The page opens on the heaviest design by its link, so the scene is built once and not twice (with the real fir
  // the second build alone took 47.6 s at low, MEASURED Dec 12, 2026). A page that does not hold the design after its
  // loader is given it by the page's own setDesign.
  const cap = await openLive(browser, { query: `level=${level}&budget${card ? '=card' : ''}${lookWord}${design.hash ?? ''}`, viewport: WINDOW, mode: 'live', ratio });
  try {
    if (!(await cap.page.evaluate(() => !!window.__CTB_BUDGET))) throw new Error(NO_WORD);
    // A card's page: the still is held off from the opening through the hold, so the frames read in it are of one sample.
    if (card && !(await cap.page.evaluate(() => typeof window.__CTB_BUDGET.still === 'function' && window.__CTB_BUDGET.still(1) === 1))) throw new Error(NO_STILL);
    await loaderGone(cap.page);
    const opened = Date.now() - t0;
    const holds = (c) => c?.ornaments === design.ornaments && c?.species === design.species && c?.heightFt === design.heightFt;
    const byLink = holds((await pageInfo(cap.page)).counts);
    if (!byLink) await cap.page.evaluate((d) => window.__CTB.setDesign(d), design.design);
    const dressed = Date.now() - t0 - opened;
    const seconds = card ? OWN_FLOOR_SECONDS : 0;
    // The sitting's own clock: what is left of it, less the time the page's last words take, is all the frames may wait.
    const read = await framesAtRest(cap.page, SKIP_FRAMES, frames, seconds, Math.min(WAIT_MS - 1000, sittingMs - (Date.now() - STARTED) - CLOSE_MS), { holdOf: rule.holdOf, round: card ? rule.round : 0 });
    const { seconds: took, report } = read;
    // Every frame of one sample read in the hold is judged, not the first ones of it. On a card's page a frame of
    // more samples is left out and counted; the page as this machine draws it is told as it draws.
    const rest = card ? STILL.oneSample(read.rest) : read.rest;
    const leftOut = read.rest.length - rest.length;
    // After the hold, at a level that takes stills: frames of more than one sample, and the memory read after them.
    const still = card && level !== STILL.neverAt ? await stillAfterHold(cap.page, STILL.ask, STILL.frames, Math.max(0, Math.min(STILL_WAIT_MS, sittingMs - (Date.now() - STARTED) - CLOSE_MS))) : null;
    const info = await pageInfo(cap.page);
    const said = [info.faces?.shared, info.faces?.own, before?.faceTold].filter((v) => typeof v === 'number');
    const faceTold = said.length ? Math.max(...said) : null;
    const held = (still?.report ?? report).held;
    const all = [...(before?.rest ?? []), ...rest];
    return {
      at: new Date().toISOString(),
      ms: (before?.ms ?? 0) + Date.now() - t0,
      sittings: [...(before?.sittings ?? []), { ms: Date.now() - t0, openedMs: opened, dressedMs: dressed, frames: rest.length, seconds: Math.round(took * 100) / 100, hold: read.hold, byLink, skipped: SKIP_FRAMES, closedAtMs: read.marks ?? [] }],
      card,
      asked: level,
      pageLevel: info.level,
      levelHeld: info.level === level && (before?.levelHeld ?? true),
      pixelRatio: info.pixelRatio,
      picture: report.canvas,
      detail: info.detail,
      treeDetail: info.treeDetail,
      graphics: info.graphics,
      software: info.software,
      smoothOne: info.smoothOne,
      design: design.name,
      designHeld: holds(info.counts) && (before?.designHeld ?? true),
      counts: info.counts,
      standins: info.standins,
      lookSwitch: info.lookSwitch,
      rest: all,
      framesWanted: card ? REST_FRAMES : PLAIN_FRAMES,
      judged: rule.judgedOf(all, faceTold),
      faceTold,
      faces: info.faces,
      // The hold over every sitting: whole when the frames are all read and the last sitting's hold met its bounds.
      hold: { frames: all.length, seconds: (before?.hold?.seconds ?? 0) + read.hold.seconds, bound: read.hold.bound, byScene: read.hold.byScene && (before?.hold?.byScene ?? true), full: read.hold.full && all.length >= (card ? REST_FRAMES : PLAIN_FRAMES) },
      lightest: all.reduce((a, f) => (!a || f.triangles < a.triangles ? f : a), null),
      heaviestSinceLoad: heaviest([...(before?.heaviestSinceLoad ? [before.heaviestSinceLoad] : []), ...report.frames]),
      held,
      // The still of this sitting, the last before the memory was read: what the entry was asked, the frames of more than one sample closed, and the heaviest of them with its time.
      still: still ? { asked: still.asked, frames: still.frames, waitedMs: still.waitedMs, told: STILL.told(still.since) } : null,
      leftOut: (before?.leftOut ?? 0) + leftOut,
      errors: [...(before?.errors ?? []), ...cap.errors].slice(0, 5),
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
  const marked = register.length ? `${standIn} of ${register.length} parts of parts/PARTS.json are marked stand-in` : 'parts/PARTS.json could not be read';
  return {
    asked: look,
    real,
    standIn: off,
    register: marked,
    line: sw
      ? `units: real ${real.length ? real.join(', ') : 'none'}; stand-ins ${off.length ? off.join(', ') : 'none'} of the units the look switch names (fraser, room), and every other part the page draws (${marked})`
      : 'units: the page did not say what was switched on',
  };
}

const mb = (bytes) => (bytes / 1048576).toFixed(2);

/** The hold of a reading in words: which bound bound it, how many frames were judged and how long it was. */
function holdText(r) {
  const h = r.hold;
  const short = r.rest.length < r.framesWanted || h?.full === false;
  if (!h) return `${r.rest.length} of ${r.framesWanted} frames at rest${short ? ' (NOT ALL READ YET)' : ''}, read before the hold was told`;
  const bound =
    h.bound === 'frames'
      ? `the ${r.framesWanted} frames`
      : h.bound === 'round'
        ? `the round (${HOLD.round ?? 'a quarter'} s and a frame more)`
        : h.bound === 'floor'
          ? `this reader's own floor of ${OWN_FLOOR_SECONDS} s, which is no bound of the rule`
          : 'nothing yet';
  return `the hold at rest: ${h.frames} frames judged over ${h.seconds.toFixed(2)} s by ${h.byScene ? "the scene's clock" : "the page's clock, as the frames were seen closed"}, bound by ${bound}${short ? ' (THE HOLD IS NOT WHOLE YET)' : ''}`;
}

/** What a reading is judged on, in words: the heaviest frame, and the draw calls with the heaviest face where the page tells it. */
function judgedText(r) {
  const j = r.judged;
  const draws =
    typeof j.main === 'number'
      ? `${j.drawCalls} draw calls (the heaviest main picture ${j.main} and the one heaviest face ${j.face}${typeof r.faceTold === 'number' ? `, the page telling ${r.faces?.shared ?? 'nothing'} of the shared picture and ${r.faces?.own ?? 'nothing'} of a ball's own` : ', seen in the hold'}; the most of one frame ${j.mostDraws})`
      : `${j.drawCalls} draw calls (the most of one frame; the heaviest face: not told)`;
  return `the heaviest ${n0(j.triangles)} triangles, ${j.passes} passes, ${draws}`;
}

/** What was done of the still on a card's page, and a still frame's own count: told, not judged. */
function stillText(l, r) {
  if (l === STILL.neverAt) return `the still: never taken at ${l}, so the memory is read with one sample`;
  if (!r.still || r.still.asked === null || r.still.asked === undefined) return 'the still: its entry was not called after the hold, so the memory is NOT MEASURED';
  if (!STILL.memoryAsHeld(true, l, r.still)) return `the still: asked with ${r.still.asked} after the hold, and no frame of more than one sample was closed in ${r.still.waitedMs} ms, so the memory is NOT MEASURED`;
  const t = r.still.told;
  return (
    `the still: asked with ${r.still.asked} after the hold, the memory read after ${r.still.frames} ${r.still.frames === 1 ? 'frame' : 'frames'} of it (${r.still.waitedMs} ms)` +
    (t ? `; a still frame's own count, told and not judged: ${t.samples} samples, ${n0(t.triangles)} triangles, ${t.drawCalls} draw calls, ${t.passes} passes, ${t.ms === null ? 'its time not said' : `${Math.round(t.ms)} ms`}` : '')
  );
}

/** One reading as a line of text. */
function levelText(l, r) {
  const big = (r.held?.largest ?? []).slice(0, 4).map((t) => `${t.kind} ${t.width} by ${t.height}${t.layers > 1 ? ` by ${t.layers}` : ''} ${t.format}${t.kind === 'buffer' && t.levels > 1 ? ` of ${t.levels} samples` : ''} ${mb(t.bytes)} MB`);
  const sat = r.sittings.map((s) => `${s.ms} ms (page up in ${s.openedMs}, ${s.byLink ? 'the design by its link' : `design set in ${s.dressedMs}`}, ${s.frames} frames over ${s.seconds} s${s.closedAtMs?.length ? `, the frames closing at ${s.closedAtMs.map((m) => (m / 1000).toFixed(1)).join(', ')} s of that, the first ${s.skipped} not read` : ''})`).join(', then ');
  return (
    `${l}${r.card ? ', as a card holds it' : ', as this machine draws it'}: the page says ${r.pageLevel}${r.levelHeld ? '' : ` WHERE ${l} WAS ASKED`}, pixel ratio ${r.pixelRatio}, picture ${r.picture?.width} by ${r.picture?.height}, ` +
    `the scene's ask of detail ${r.detail === null ? 'not said' : r.detail.toFixed(3)} and the tree told ${r.treeDetail === null ? 'nothing' : r.treeDetail.toFixed(3)}; design ${r.design}${r.designHeld ? '' : ' NOT AS ASKED'}; ` +
    `${holdText(r)}: ${r.judged ? `${judgedText(r)}; the lightest ${n0(r.lightest.triangles)} triangles, ${r.lightest.drawCalls} draw calls, ${r.lightest.passes} passes` : 'no frame read yet'}; ` +
    `the heaviest frame since load ${n0(r.heaviestSinceLoad.triangles)} triangles, ${r.heaviestSinceLoad.drawCalls} draw calls, ${r.heaviestSinceLoad.passes} passes (not judged); ` +
    `held ${r.held ? `${r.held.megabytes.toFixed(2)} MB in ${r.held.textures} textures (${mb(r.held.textureBytes)} MB) and ${r.held.buffers} render ${r.held.buffers === 1 ? 'buffer' : 'buffers'} (${mb(r.held.bufferBytes)} MB), the most samples ${r.held.samplesMost}` : 'not read'}; the largest: ${big.join('; ') || 'none'}` +
    `${r.held?.unknownFormats?.length ? `; formats not in the list, taken as 4 bytes a pixel: ${r.held.unknownFormats.join(', ')}` : ''}; ${r.card ? `${stillText(l, r)}; ${r.leftOut ? `${r.leftOut} ${r.leftOut === 1 ? 'frame' : 'frames'} of more than one sample in the hold left out; ` : ''}` : ''}smoothOne ${r.smoothOne}; ${r.graphics}${r.software ? ' (software)' : ''}; read in ${sat}`
  );
}

/** Whether a reading can be judged: the level and the design held, every frame read, the memory read with every format known, and on a card's page at High and at Medium read after frames of more than one sample (memoryAsHeld, src/app/budget.ts). */
function sound(r) {
  if (!r) return { frames: false, memory: false };
  const asked = r.levelHeld && r.designHeld;
  return {
    frames: asked && r.rest.length >= r.framesWanted && r.hold?.full !== false,
    memory: asked && !!r.held && (r.held.unknownFormats ?? []).length === 0 && STILL.memoryAsHeld(!!r.card, r.asked, r.still),
  };
}

export async function runBudget(args) {
  if (args.includes('--holders')) {
    const { runHolders } = await import('./measure-budget-holders.mjs');
    return runHolders(args, root, RECORD);
  }
  const look = words(args, '--look');
  const lookWord = look.length ? `&look=${look.join(',')}` : '';
  const askedParts = words(args, '--part');
  const bad = askedParts.filter((p) => !PARTS.includes(p));
  if (bad.length) {
    console.error(`measure --budget: no part named ${bad.join(', ')}. The parts are ${PARTS.join(', ')}.`);
    return 2;
  }
  const parts = askedParts.length ? PARTS.filter((p) => askedParts.includes(p)) : PARTS;
  const framesAsked = Number(words(args, '--frames')[0]);
  const sittingMs = (Number(words(args, '--sitting')[0]) || SITTING_SECONDS) * 1000;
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
    record = { key, levels: {}, plain: {} };
  }
  const save = () => {
    record.at = new Date().toISOString();
    writeFileSync(RECORD, `${JSON.stringify(record, null, 1)}\n`);
  };
  const { verdictOf, lineText, rule } = await withModules(async (load) => {
    const m = await load('/src/app/budget.ts');
    // One round: the seconds of the scene's clock the live app keeps a mirror picture before it begins the next.
    const { ornamentSettings } = await load('/src/world/ornaments/ornamentSettings.ts');
    const { STILL_NEVER_AT } = await load('/src/app/rest.ts');
    Object.assign(STILL, { ask: m.STILL_ASK, frames: m.STILL_FRAMES, neverAt: STILL_NEVER_AT, oneSample: m.oneSample, memoryAsHeld: m.memoryAsHeld, told: m.stillTold });
    return { verdictOf: m.budgetVerdict, lineText: m.budgetLineText, rule: { holdOf: m.holdOf, judgedOf: m.judgedOf, round: ornamentSettings.picture.every } };
  });
  HOLD.round = rule.round;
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
    save();
  }
  const found = { candidates: record.candidates, levels };

  const failed = [];
  for (const part of parts) {
    if (part === 'candidates') continue;
    try {
      if (part === 'search') await search(browser, record, found, lookWord, save);
      else {
        if (!record.search?.heaviest) throw new Error('the heaviest design is not found yet; run the part search first');
        const design = found.candidates.find((c) => c.name === record.search.heaviest);
        const card = !part.startsWith('plain-');
        const level = card ? part : part.slice('plain-'.length);
        const book = card ? record.levels : record.plain;
        const wanted = card ? REST_FRAMES : PLAIN_FRAMES;
        // A level whose frames were begun and not ended is added to; one that was read whole is read anew.
        const before = book[level] && (book[level].rest.length < wanted || book[level].hold?.full === false) ? book[level] : null;
        const left = Math.max(1, wanted - (before?.rest.length ?? 0));
        const frames = Number.isFinite(framesAsked) && framesAsked > 0 ? Math.min(left, Math.floor(framesAsked)) : left;
        book[level] = await readLevel(browser, level, levels, design, lookWord, card, frames, before, sittingMs, rule);
      }
    } catch (err) {
      failed.push(`${part}: ${String(err?.message ?? err).split('\n')[0]}`);
    }
    save();
  }

  // What is said, from the record: the parts read now and the parts kept.
  console.log(`measure --budget: the live page at ${WINDOW.width} by ${WINDOW.height}; built page ${revision.hash ?? 'of unknown revision'} (${revision.said})`);
  console.log(`how the counts are read: ${HOW}`);
  if (record.search?.rows?.length) {
    console.log(`the heaviest design${record.search.heaviest ? '' : ` (${record.search.rows.length} of ${found.candidates.length} read so far)`}, by ${record.search.where}; read in ${record.search.ms} ms over ${record.search.sittings} ${record.search.sittings === 1 ? 'sitting' : 'sittings'}:`);
    for (const r of record.search.rows) console.log(`  ${r.name === record.search.heaviest ? 'TAKEN' : '     '} ${r.name.padEnd(14)} ${n0(r.triangles).padStart(11)} triangles, ${String(r.drawCalls).padStart(4)} draw calls in a frame of ${r.passes} passes (the scene's own count ${n0(r.pageCount ?? r.sceneTriangles)}); ${r.said}`);
    if (record.search.heaviest && record.search.level !== 'high') console.log(`  the page of the search says its level is ${record.search.level}, not high`);
  } else console.log('the heaviest design: not found yet (part search)');
  for (const note of record.notes ?? []) console.log(`  note: ${note}`);

  for (const l of LEVELS) {
    const card = record.levels[l];
    const plain = record.plain[l];
    console.log(card ? levelText(l, card) : `${l}, as a card holds it: not measured`);
    console.log(plain ? levelText(l, plain) : `${l}, as this machine draws it: not measured`);
    if (card?.held && plain?.held) console.log(`  ${l}: the card's page holds ${(card.held.megabytes - plain.held.megabytes).toFixed(2)} MB more than this machine's, measured${l === STILL.neverAt ? '' : ': what the frames of more than one sample made beside what a frame of one holds'}`);
    if (card && card.held && !STILL.memoryAsHeld(true, l, card.still)) console.log(`  ${l}: no frame of more than one sample was drawn on the card's page before its memory was read, so the card's memory is not measured`);
    for (const r of [card, plain]) if (r?.errors?.length) console.log(`  the page raised: ${r.errors.join(' | ')}`);
  }
  const units = unitsSaid(look, [...LEVELS.map((l) => record.levels[l] ?? null), ...LEVELS.map((l) => record.plain[l] ?? null)]);
  console.log(units.line);

  // Two verdicts. The judged one is the card's: the levels are limits for machines with a card. The other is told.
  const verdictFor = (book) =>
    verdictOf(
      levels,
      LEVELS.map((l) => {
        const r = book[l];
        const ok = sound(r);
        return { level: l, triangles: ok.frames ? r.judged.triangles : null, drawCalls: ok.frames ? r.judged.drawCalls : null, textureMb: ok.memory ? r.held.megabytes : null };
      }),
    );
  const verdict = verdictFor(record.levels);
  const told = verdictFor(record.plain);
  console.log(`AS A CARD HOLDS IT (budget=card: triangles and draw calls of a frame of one sample, the memory read after frames of ${STILL.ask} samples at high and at medium and with one at low; every frame of a hold at rest of ${REST_FRAMES} frames or more, ${rule.round} s and a frame more, and the reader's own ${OWN_FLOOR_SECONDS} s). THE JUDGED VERDICT:`);
  for (const line of verdict.lines) console.log(lineText(line));
  console.log(`as this machine draws it (budget, ${PLAIN_FRAMES} frames at rest). Told, not judged:`);
  for (const line of told.lines) console.log(lineText(line));
  console.log(`  told, not judged: ${told.inside} inside, ${told.outside} outside, ${told.unmeasured} not measured`);
  for (const f of failed) console.log(`could not run ${f}`);
  record.units = units;
  record.verdict = verdict;
  record.verdictAsDrawnHere = told;
  record.failed = failed;
  save();
  (verdict.code === 0 ? console.log : console.error)(`${verdict.summary} Record: out/work/measure-budget.json`);
  return verdict.code;
}
