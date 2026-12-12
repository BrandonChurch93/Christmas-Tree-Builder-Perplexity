#!/usr/bin/env node
// npm run determinism. Frame B after frame A must equal frame B on a fresh load (kit/05-ARCHITECTURE.md, Determinism).
// And the page must hang the same tree as Node: the same trees, strands, themes and moves, number for number
// (kit/02-SUBJECT.md, Consistency). The two run different versions of the JavaScript engine, whose own sine, cosine
// and powers differ in the last digit; everything that decides a place uses src/core/exact.ts instead.
// Last, a design handed to the page (as a share link or a saved copy hands one in) must come out settled as Node
// settles it on what stands round its tree: clear of the wire, the trunk, the base, the gifts and the garland.
// And a change that is played must show, frame for frame, the moment the rules give in Node (tools/lib/plays.mjs).
import { installStubInterface, openCapture, openFilm } from './lib/browser.mjs';
import { comparePictures, decodePng } from './lib/pictures.mjs';
import { createHash } from 'node:crypto';
import { withModules } from './lib/load-ts.mjs';
import { deep, nodePlays } from './lib/plays.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './lib/load-ts.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const A = Number(arg('a', '120'));
const B = Number(arg('b', '777'));
const tier = arg('tier', 'preview');
const format = arg('format', 'preview');

async function pagePlaces() {
  const cap = await openCapture({ query: `scene=test&format=${format}` });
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
  const cap = await openCapture({ query: `scene=test&format=${format}` });
  try {
    const hashes = [];
    for (const f of frames) hashes.push((await cap.page.evaluate(({ f, tier }) => window.__CTB.frame(f, tier), { f, tier })).hash);
    if (cap.errors.length) throw new Error(cap.errors.join('\n'));
    return hashes;
  } finally {
    await cap.close();
  }
}

/**
 * The film in the blockout, on three shots: a frame of each drawn in one sitting, and each drawn again on a load of
 * its own with nothing before it. A frame of the film is a function of its number alone, so the two must be equal;
 * and the three shots are three pictures. `frames` are film frames; the page says which shot each one is.
 */
async function filmShots(frames) {
  const sitting = async (list) => {
    const cap = await openCapture({ query: `scene=blockout&format=${format}` });
    try {
      const out = [];
      for (const f of list) {
        const hash = (await cap.page.evaluate(({ f, tier }) => window.__CTB.frame(f, tier), { f, tier })).hash;
        const state = await cap.page.evaluate((f) => { const s = window.__CTB.filmState(f); return { shot: s.shot, standIn: s.camera.standIn }; }, f);
        out.push({ frame: f, hash, ...state });
      }
      if (cap.errors.length) throw new Error(cap.errors.join('\n'));
      return out;
    } finally {
      await cap.close();
    }
  };
  // Forward and back in one sitting, so every frame is drawn after an earlier and after a later one.
  const together = await sitting([...frames, ...[...frames].reverse()]);
  const alone = [];
  for (const f of frames) alone.push((await sitting([f]))[0]);
  const n = frames.length;
  const alike = frames.every((_, i) => together[i].hash === alone[i].hash && together[2 * n - 1 - i].hash === alone[i].hash);
  const apart = new Set(alone.map((a) => a.hash)).size === n && new Set(alone.map((a) => a.shot)).size === n;
  const filmed = alone.every((a) => a.standIn === false);
  return {
    what: `the film draws a frame the same on a fresh load, after an earlier frame and after a later one, on ${n} shots (${alone.map((a) => `${a.shot} frame ${a.frame} ${a.hash}`).join(', ')}), each from the film's own camera and each a picture of its own`,
    pass: alike && apart && filmed,
    alike, apart, filmed, alone,
  };
}
/**
 * The interface shots of the film: a frame with the interface over it is a picture of the page, and it must be the
 * same picture on a fresh load and after other frames; a clean frame holds no pixel of the interface, with one handed
 * in or not. Until the real interface is on the page a plain box stands in for it (tools/lib/browser.mjs). STAND-IN.
 */
async function filmInterface(shown, clean) {
  const fmt = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8')).formats[format];
  let own = false;
  // `ref` is a page picture of the shown frame taken before this sitting, or null: the sitting's own first take then
  // stands for it. A take that is not that picture byte for byte is taken once more straight away (row 41).
  const sitting = async (list, stub, ref = null) => {
    const cap = await openFilm({ format, size: fmt, query: 'scene=blockout' });
    const snap = () => cap.page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide', scale: 'device' });
    try {
      // The page's own interface is used when the page has handed one in; the plain box stands in only until then.
      own = await cap.page.evaluate(() => window.__CTB.info().filmInterface === true);
      if (stub && !own) await installStubInterface(cap.page);
      const out = [];
      for (const f of list) {
        const res = await cap.page.evaluate(({ f, tier }) => window.__CTB.frame(f, tier), { f, tier });
        const shot = await snap();
        // Row 41: the window as the page has it at this take, and the resize events since its load.
        const window = await cap.page.evaluate(() => ({ innerWidth: globalThis.innerWidth, innerHeight: globalThis.innerHeight, devicePixelRatio: globalThis.devicePixelRatio, resizes: globalThis.__CTB_RESIZES ?? null }));
        let again = null;
        if (f === shown) {
          if (ref && !shot.equals(ref)) again = (await snap()).equals(shot) ? 'the odd picture stays' : 'the picture changed again';
          ref ??= shot;
        }
        // Row 40: the page's picture and the canvas of the shown frame are held on this side in every run, so the run
        // in which the takes differ can write them out. The canvas is read after the page's picture is taken.
        const canvas = f === shown ? await cap.page.evaluate(() => document.querySelector('canvas')?.toDataURL('image/png') ?? null) : null;
        out.push({ frame: f, hash: res.hash, interface: res.interface, page: createHash('sha256').update(shot).digest('hex').slice(0, 16), shot, canvas, window, again });
      }
      if (cap.errors.length) throw new Error(cap.errors.join('\n'));
      return out;
    } finally {
      await cap.close();
    }
  };
  const together = await sitting([shown, clean, shown], true);
  const alone = (await sitting([shown], true, together[0].shot))[0];
  const bare = (await sitting([clean], false))[0];
  // Row 41. The canvas under the interface is the same bit for bit over the three takes. The three page pictures
  // are compared pixel by pixel, each pair: the same bytes are "exact"; else they pass only as "within the browser's
  // dither" (tools/lib/pictures.mjs: no channel off by more than 1 level, at most 0.6 percent of the pixels).
  const names = ['with other frames, first', 'with other frames, after the clean frame', 'alone on a fresh load'];
  const three = [together[0], together[2], alone];
  const canvasAlike = together[0].hash === alone.hash && together[2].hash === alone.hash;
  const pairs = [[0, 1], [0, 2], [1, 2]].map(([i, j]) => ({ i, j, ...(three[i].shot.equals(three[j].shot) ? { verdict: 'exact' } : comparePictures(decodePng(three[i].shot), decodePng(three[j].shot))) }));
  const pages = pairs.every((p) => p.verdict === 'exact') ? 'exact' : pairs.some((p) => p.verdict === 'differ') ? 'differ' : 'dither';
  const alike = canvasAlike && pages !== 'differ';
  const apart = pairs.filter((p) => p.verdict !== 'exact').map((p) => `${names[p.i]} against ${names[p.j]}: ${p.pixels === null ? `two sizes, ${p.sizes.join(' and ')}` : `${p.pixels} of ${p.of} pixels differ, the largest difference ${p.largest} ${p.largest === 1 ? 'level' : 'levels'}, in rows ${p.rows[0]} to ${p.rows[1]}`}`);
  const over = together[0].interface === true && alone.interface === true;
  // Row 40: when the three takes are not one picture (or with --takes, to see them), the three page pictures and the
  // three canvas pictures are written under out/ and the folder is printed. The exit code is as it was.
  let kept = null;
  if (!canvasAlike || pages !== 'exact' || process.argv.includes('--takes')) {
    kept = join(root, 'out', 'work', 'determinism-takes', `${new Date().toISOString().replace(/[:.]/g, '-')}-frame-${shown}`);
    mkdirSync(kept, { recursive: true });
    const files = [['1-with-other-frames-first', together[0]], ['2-with-other-frames-after-the-clean-frame', together[2]], ['3-alone-on-a-fresh-load', alone]];
    for (const [name, take] of files) {
      writeFileSync(join(kept, `page-${name}-${take.page}.png`), take.shot);
      if (take.canvas) writeFileSync(join(kept, `canvas-${name}-${take.hash}.png`), Buffer.from(take.canvas.split(',')[1], 'base64'));
    }
  }
  const cleanStays = together[1].interface === false && together[1].page === bare.page && together[1].hash === bare.hash;
  return {
    what: `a film frame with the interface over it (frame ${shown}, page picture ${alone.page}; ${own ? 'the interface the page hands in' : 'a stand-in box until the real interface is on the page'}) is the same picture of the page on a fresh load and after other frames (${pages === 'exact' ? 'exact: the three page pictures are the same bytes' : pages === 'dither' ? `within the browser's dither, NOT exact: ${apart.join('; ')}` : `NOT the same: ${apart.join('; ')}`}; the canvas under it ${canvasAlike ? 'the same bit for bit' : 'NOT the same'}), and a clean frame (frame ${clean}) holds no pixel of it`,
    pass: alike && over && cleanStays,
    alike, over, cleanStays,
    // The takes behind "the same picture", one by one, so a difference can be told apart: the page's picture and the
    // canvas of the shown frame in the sitting with other frames (first, and again after the clean frame) and alone.
    kept,
    // 'exact', 'dither' or 'differ': a pass within the dither is told apart from an exact one wherever it is printed.
    pages, canvasAlike,
    takes: [
      `page picture of frame ${shown}: with other frames, first ${together[0].page}; with other frames, after the clean frame ${together[2].page}; alone on a fresh load ${alone.page}`,
      `canvas of frame ${shown}: with other frames, first ${together[0].hash}; with other frames, after the clean frame ${together[2].hash}; alone on a fresh load ${alone.hash}`,
      ...(pages === 'exact' ? [] : [
        ...apart.map((t) => `page pictures, ${t}`),
        ...three.map((t, k) => `the window at the take ${names[k]}: ${t.window.innerWidth} by ${t.window.innerHeight}, pixel ratio ${t.window.devicePixelRatio}, ${t.window.resizes} resize events since the load${t.again ? `; taken once more straight away: ${t.again}` : ''}`),
      ]),
    ],
  };
}
/** The real parts the look check switches on, as the page's address names them (src/core/lookSettings.ts). */
const LOOK = arg('look', 'fraser');
/**
 * What a real tree hands out beyond its hang points, each compared between the page and Node once it is handed out.
 * A PLACE KEPT: twig, needle and shade numbers come when the look builder says what its tree hands out (row 24 of
 * kit/REQUESTS.md). Give a name here a reader, `{ page: (page) => mark, node: (load) => mark }`, and its line is checked.
 */
// The shade's page side is ready: `(page) => page.evaluate(() => window.__CTB.info().lookSwitch.shade)`, which is null
// until the look builder's digest function from src/world/tree is on main; Node's side calls the same function.
const LOOK_NUMBERS = { 'twig numbers': null, 'needle numbers': null, 'shade numbers': null };
/**
 * The look switch on (?look=fraser): one film frame drawn on two fresh loads is the same picture, and it is not the
 * picture the stand-in gives; and the page grows the trees the switch changes as Node does with the same switch set,
 * hang point for hang point. `frame` is a film frame, `standIn` its hash with the switch off, `off` Node's marks with
 * the switch off. A tree is grown once and kept, so the trees with the switch on are grown by modules loaded anew.
 */
async function lookOn(frame, standIn, off) {
  const began = Date.now();
  const load = async (ask) => {
    const cap = await openCapture({ query: `scene=blockout&format=${format}&look=${encodeURIComponent(LOOK)}` });
    try {
      const hash = (await cap.page.evaluate(({ f, tier }) => window.__CTB.frame(f, tier), { f: frame, tier })).hash;
      const places = ask ? await cap.page.evaluate(() => window.__CTB.places()) : null;
      // What the page itself says of the switch: every part asked for is on.
      const said = await cap.page.evaluate(() => window.__CTB.info().lookSwitch ?? {});
      const isOn = LOOK.split(',').every((part) => said[part.trim()] === true);
      const numbers = {};
      if (ask) for (const [name, reader] of Object.entries(LOOK_NUMBERS)) if (reader) numbers[name] = await reader.page(cap.page);
      if (cap.errors.length) throw new Error(cap.errors.join('\n'));
      return { hash, places, numbers, isOn };
    } finally {
      await cap.close();
    }
  };
  const first = await load(true);
  const second = await load(false);
  const on = await withModules(async (get) => {
    const { loadConfig } = await get('/src/core/config.ts');
    const { setLook } = await get('/src/core/lookSettings.ts');
    for (const part of LOOK.split(',')) setLook(part.trim(), true);
    const { placeMarks, marksApart } = await get('/src/scenes/fingerprint.ts');
    const config = loadConfig();
    const marks = placeMarks(config.catalogue, config.defaults, config.seed);
    const numbers = {};
    for (const [name, reader] of Object.entries(LOOK_NUMBERS)) if (reader) numbers[name] = await reader.node(get);
    return { marks, numbers, apart: marksApart(marks, first.places) };
  });
  // The trees the switch changes: those whose numbers in Node differ with it on.
  const changed = Object.keys(on.marks.trees).filter((name) => on.marks.trees[name].mark !== off.trees[name]?.mark);
  const apart = on.apart;
  const hangs = changed.map((name) => `${name} ${first.places.trees[name]?.hangs} hang points on the page and ${on.marks.trees[name].hangs} in Node`);
  const treesAlike = changed.length > 0 && changed.every((name) => JSON.stringify(first.places.trees[name]) === JSON.stringify(on.marks.trees[name]) && first.places.strands[name] === on.marks.strands[name]);
  const lines = [
    [`with the look switch on (?look=${LOOK}) film frame ${frame} is the same picture on two fresh loads (${first.hash}), and not the stand-in's (${standIn}); the page says the switch is on`, first.hash === second.hash && first.hash !== standIn && first.isOn && second.isOn],
    [`with the look switch on the page and Node grow the ${changed.length} trees it changes alike, hang point for hang point, and wind the same strand on each (${hangs.join('; ') || 'the switch changes no tree in Node'}), and every other mark is the same on both`, treesAlike && apart.length === 0],
  ];
  const waiting = [];
  for (const [name, reader] of Object.entries(LOOK_NUMBERS)) {
    if (reader) lines.push([`with the look switch on the page and Node give the same ${name}`, first.numbers[name] !== undefined && first.numbers[name] === on.numbers[name]]);
    else waiting.push(name);
  }
  return { lines, waiting, apart, hashes: [first.hash, second.hash], seconds: Math.round((Date.now() - began) / 100) / 10 };
}
/** The frames for that check: the middle of the first interface shot after the first bulb, and a frame of the clean shot before it. */
function interfaceFrames() {
  const cfg = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
  const shots = JSON.parse(readFileSync(join(root, cfg.film.shotsFile), 'utf8')).shots ?? [];
  const given = arg('interface-frames', null);
  if (given) return given.split(',').map(Number);
  const i = shots.findIndex((x, n) => n > 0 && !!x.ui && !shots[n - 1].ui && x.f0 >= cfg.film.landmarks.firstBulbFrame);
  if (i < 1) throw new Error('the cut has no interface shot after the first bulb');
  const mid = (x) => Math.floor((x.f0 + x.f1) / 2);
  return [mid(shots[i]), mid(shots[i - 1])];
}
/** Three frames of the film for the check: the middle of the first shot after the first bulb, of the drop's shot and of the end card. */
function filmFrames() {
  const cfg = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
  const given = arg('film-frames', null);
  if (given) return given.split(',').map(Number);
  const { landmarks, frames, fps } = cfg.film;
  return [landmarks.firstBulbFrame + fps, landmarks.dropFrame + fps, Math.round((landmarks.endCardFrame + frames) / 2)];
}
// `--film` runs the film's line alone: the rest of this command is long, and the film is checked often.
if (process.argv.includes('--film')) {
  const film = await filmShots(filmFrames());
  console.log(`${film.pass ? 'PASS' : 'FAIL'}  ${film.what}`);
  if (!film.pass) console.log(`the film: drawn alike ${film.alike}, pictures and shots apart ${film.apart}, from the film's cameras ${film.filmed}`);
  const over = await filmInterface(...interfaceFrames());
  console.log(`${!over.pass ? 'FAIL' : over.pages === 'dither' ? 'DITHER' : 'PASS'}  ${over.what}`);
  if (!over.pass) console.log(`the interface in the film: the same picture ${over.alike}, over the frame ${over.over}, the clean frame clean ${over.cleanStays}`);
  for (const t of over.takes) console.log(`      ${t}`);
  if (over.kept) console.log(`      the three page pictures and the three canvas pictures of that frame are written to ${over.kept}`);
  const green = film.pass && over.pass;
  console.log(`determinism of the film (${format}, ${tier} tier): ${green ? 'green' : 'RED'}${green && over.pages === 'dither' ? ", 1 line within the browser's dither and not exact" : ''}`);
  process.exit(green ? 0 : 1);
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
/** What the blockout shows and draws after it is handed views: each view as the page repaired it, and a hash of each picture. */
async function pageViews(c) {
  const cap = await openCapture({ query: `scene=blockout&format=${format}` });
  try {
    const out = await cap.page.evaluate(async ({ c, tier }) => {
      const ctb = window.__CTB;
      const shot = async (v) => {
        ctb.setView(v);
        return (await ctb.still({ tier })).hash;
      };
      const res = { first: ctb.info().view, repaired: [], hashes: {} };
      res.hashes.opening = (await ctb.still({ tier })).hash;
      for (const raw of c.raws) {
        ctb.setView(raw);
        res.repaired.push(ctb.info().view);
      }
      res.hashes.out = await shot({ lightsOut: true });
      res.hashes.turn = await shot({ turn: 120 });
      res.hashes.round = await shot({ turn: 480 });
      res.hashes.camera = await shot({ tilt: 8, closer: 0.5 });
      res.hashes.back = await shot({});
      // A selection names an ornament on the tree: it is kept while the ornament hangs and goes when the ornament does.
      ctb.setView({ selected: c.hungAt, turn: 30 });
      res.picked = ctb.info().view;
      ctb.setDesign(c.without);
      res.dropped = ctb.info().view;
      return res;
    }, { c, tier });
    if (cap.errors.length) throw new Error(cap.errors.join('\n'));
    return out;
  } finally {
    await cap.close();
  }
}
/** The same view on a fresh load, with nothing shown before it. */
async function pageViewFresh(view) {
  const cap = await openCapture({ query: `scene=blockout&format=${format}` });
  try {
    const hash = await cap.page.evaluate(async ({ view, tier }) => {
      window.__CTB.setView(view);
      return (await window.__CTB.still({ tier })).hash;
    }, { view, tier });
    if (cap.errors.length) throw new Error(cap.errors.join('\n'));
    return hash;
  } finally {
    await cap.close();
  }
}
/** What the blockout reports and draws while changes play: after each still, the moment, the counts and a hash of the picture. */
async function pagePlays(steps) {
  const cap = await openCapture({ query: `scene=blockout&format=${format}` });
  try {
    const out = await cap.page.evaluate(async ({ steps, tier }) => {
      const ctb = window.__CTB;
      const seen = [];
      for (const s of steps) {
        if (s.do === 'design') ctb.setDesign(s.design);
        else if (s.do === 'reduced') ctb.setReduced(s.on);
        else if (s.do === 'play') ctb.play(s.design, s.cause, s.at);
        else if (s.do === 'theme') ctb.playTheme(s.id, s.at);
        else if (s.do === 'edit') ctb.playEdit(s.edit, s.at);
        else if (s.do === 'show') ctb.playView(s.view, s.at);
        else if (s.do === 'still') {
          const hash = (await ctb.still({ tier, time: s.time })).hash;
          const c = ctb.info().counts;
          seen.push({ moment: ctb.moment(), counts: { ornaments: c.ornaments, species: c.species, heightFt: c.heightFt }, hash });
        }
      }
      return seen;
    }, { steps, tier });
    if (cap.errors.length) throw new Error(cap.errors.join('\n'));
    return out;
  } finally {
    await cap.close();
  }
}

const plain = (v) => JSON.stringify(v, v && typeof v === 'object' ? Object.keys(v).sort() : undefined);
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
// The view: what the page makes of views handed to it, held against Node's repair, and what it draws for them.
const looks = await withModules(async (load) => {
  const { loadConfig } = await load('/src/core/config.ts');
  const { openingView, repairView } = await load('/src/app/view.ts');
  const { firstView } = await load('/src/scenes/themes.ts');
  const config = loadConfig();
  const cat = config.catalogue;
  const design = firstView(cat, config.defaults, config.seed);
  const hungAt = design.ornaments[3].at;
  const taken = new Set(design.ornaments.map((o) => o.at));
  let freeAt = 0;
  while (taken.has(freeAt)) freeAt += 1;
  // Each of these is changed by the repair, so a page that only keeps what it is given cannot pass.
  const raws = [
    { turn: 480, tilt: 40, closer: 3, lightsOut: true, step: 'ornaments', selected: hungAt, photoFrame: 'tall' },
    { selected: freeAt, photo: 'yes', step: 'Baubles', turn: 'far' },
    { photo: true, selected: hungAt, turn: -90, tilt: -40 },
    'not a view',
  ];
  const without = { ...design, ornaments: design.ornaments.filter((o) => o.at !== hungAt) };
  return {
    hungAt,
    raws,
    without,
    opening: plain(openingView(cat)),
    asNode: raws.map((r) => plain(repairView(r, cat, design))),
    picked: plain(repairView({ selected: hungAt, turn: 30 }, cat, design)),
    dropped: plain(repairView({ selected: hungAt, turn: 30 }, cat, without)),
    changed: raws.every((r) => plain(r) !== plain(repairView(r, cat, design))) && plain(repairView({ selected: hungAt, turn: 30 }, cat, design)) !== plain(repairView({ selected: hungAt, turn: 30 }, cat, without)),
  };
});
const seen = await pageViews({ raws: looks.raws, hungAt: looks.hungAt, without: looks.without });
const freshTurn = await pageViewFresh({ turn: 120 });
const h = seen.hashes;
const repairedAlike = plain(seen.first) === looks.opening && seen.repaired.length === looks.asNode.length && seen.repaired.every((v, i) => plain(v) === looks.asNode[i]);
const selectionFollows = plain(seen.picked) === looks.picked && plain(seen.dropped) === looks.dropped;
const drawnAlike = h.opening === h.back && h.turn === h.round && h.turn === freshTurn;
const drawnApart = new Set([h.opening, h.out, h.turn, h.camera]).size === 4;
lines.push([
  `the page shows a view handed to it as Node repairs it (${looks.raws.length} views, each one changed by the repair), drops a selection when its ornament goes, draws the same view the same on a fresh load and after other views, and draws lights out, the tree turned and the camera moved each as a picture of its own`,
  looks.changed && repairedAlike && selectionFollows && drawnAlike && drawnApart,
]);
if (!(repairedAlike && selectionFollows && drawnAlike && drawnApart)) console.log(`the view: repaired alike ${repairedAlike}, selection follows ${selectionFollows}, drawn alike ${drawnAlike}, drawn apart ${drawnApart}`);
// A change that is played: the page must report, frame for frame, the moment the rules give in Node for the same
// changes asked for at the same times, and draw a moment the same whatever was drawn before it.
const plays = await nodePlays();
const played = await pagePlays(plays.long);
const again = await pagePlays(plays.short);
const told = Object.values(plays.tells).every(Boolean);
const framesAlike = (got, want) => got.length === want.length && got.every((g, i) => deep(g.moment) === deep(want[i].moment) && deep(g.counts) === deep(want[i].counts));
const playedAlike = framesAlike(played, plays.expect) && framesAlike(again, plays.expectShort);
const mk = plays.marks;
const sameAlone = again.length === 2 && played.length > mk.raced && again[1].hash === played[mk.race].hash;
const ownPicture = played.length > mk.raced && new Set([played[mk.rest].hash, played[mk.race].hash, played[mk.raced].hash, again[0]?.hash]).size === 4;
lines.push([
  `the page reports a change that is played as the rules give it in Node, frame for frame (${plays.expect.length} frames in one sitting: a colour race, a change of tree asked for while a race plays, a change of room, a theme, the lamps switched off and back on half way, and a theme with reduced motion), draws a moment of the race the same on a fresh load after a later moment, and draws that moment as a picture of its own`,
  told && playedAlike && sameAlone && ownPicture,
]);
if (!(told && playedAlike && sameAlone && ownPicture)) {
  const miss = played.findIndex((g, i) => !plays.expect[i] || deep(g.moment) !== deep(plays.expect[i].moment) || deep(g.counts) !== deep(plays.expect[i].counts));
  const brief = (f) => deep({ ...f?.moment, ornaments: f?.moment?.ornaments?.length, counts: f?.counts }).slice(0, 420);
  console.log(`played changes: every kind shows ${told} (not: ${Object.entries(plays.tells).filter(([, v]) => !v).map(([k]) => k).join(', ') || 'none'}), frames alike ${playedAlike}, the same alone ${sameAlone}, a picture of its own ${ownPicture}${miss >= 0 ? `; first frame apart ${miss}: page ${brief(played[miss])} | Node ${brief(plays.expect[miss])}` : ''}`);
}
// A mark that only one side carries (a page built from other code) is a difference too.
const groups = ['maths', 'trees', 'strands', 'themes', 'moves'];
const strays = apart.filter((d) => !groups.some((g) => d.startsWith(`${g}.`)));
if (strays.length) lines.push([`the page and Node carry the same kinds of mark (not so: ${strays.join(', ')})`, false]);
if (apart.length) console.log(`differ between the page and Node: ${apart.join(', ')}`);
// The film's own frames, on three shots.
const film = await filmShots(filmFrames());
lines.push([film.what, film.pass]);
if (!film.pass) console.log(`the film: drawn alike ${film.alike}, pictures and shots apart ${film.apart}, from the film's cameras ${film.filmed}`);
// And one frame of an interface shot, taken as the film takes it.
const over = await filmInterface(...interfaceFrames());
lines.push([over.what, over.pass, over.pass && over.pages === 'dither' ? 'DITHER' : null]);
if (!over.pass) console.log(`the interface in the film: the same picture ${over.alike}, over the frame ${over.over}, the clean frame clean ${over.cleanStays}`);
for (const t of over.takes) console.log(`      ${t}`);
if (over.kept) console.log(`      the three page pictures and the three canvas pictures of that frame are written to ${over.kept}`);
// Last, the same with the look switch on: the film's first checked frame, and the trees the switch changes.
const real = await lookOn(film.alone[0].frame, film.alone[0].hash, here);
lines.push(...real.lines);
console.log(`the look switch lines took ${real.seconds} s`);
if (real.apart.length) console.log(`differ between the page and Node with the look switch on: ${real.apart.join(', ')}`);
if (real.hashes[0] !== real.hashes[1]) console.log(`the look switch on: two fresh loads gave ${real.hashes.join(' and ')}`);
let ok = true;
if (real.waiting.length) console.log(`WAIT  with the look switch on, not compared yet (a place is kept for each in tools/determinism.mjs): ${real.waiting.join(', ')}`);
// A line that passes within the browser's dither (row 41) is printed and counted apart from an exact pass.
let dither = 0;
for (const [what, pass, word] of lines) {
  console.log(`${pass ? word ?? 'PASS' : 'FAIL'}  ${what}`);
  if (pass && word) dither++;
  ok &&= pass;
}
console.log(`determinism (${format}, ${tier} tier): ${ok ? 'green' : 'RED'}${ok && dither ? `, ${dither} line within the browser's dither and not exact` : ''}  hashes fresh ${fresh[0]}, after ${after.join(' ')}`);
process.exit(ok ? 0 : 1);
