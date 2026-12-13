#!/usr/bin/env node
// npm run compare -- --unit <id> [--key S1e,M1] [--pair] [--look all] [--out out/compare/<unit>]
// (kit/REQUESTS.md row 84; kit/07-QUALITY-BAR.md, Judged stills and frames.)
//
// For each key of the unit in config/showcase.json: the unit's own view of that key, drawn at formats.hd at the
// preview tier, beside the approved picture scaled to the same width. The approved picture stands first and ours
// second, each with its name over it and its commit and date under it. One JPEG a key goes to out/compare/<unit>/,
// a folder that is committed.
//
// This tool draws no view itself. It asks the unit's own tool for the picture (UNIT_TOOLS below names the tool of
// each unit) and takes the view the tool's own list names first for the key. Where the tool cannot draw at
// formats.hd, the picture is asked for at the largest size of the view's own shape that fits inside formats.hd, and
// the output names the tool and the size, for the lead to write the row to its owner.
//
// --key S1e,M1   draws and pairs only these keys; the others keep the JPEG they have. On a slow machine one key is
//                one sitting under the browser lock.
// --pair         draws nothing: pairs the pictures already drawn (out/work/compare/<unit>/) and gives the verdict.
// --look all     passes the address words of the real units on to the unit's tool.
// --sitting 150  the seconds the unit's tool may take in this run. A run that is not done by then is ended and its
//                keys are listed as not drawn, so the tool and its browser never outlive a sitting under the lock.
// --out <dir>    writes the JPEGs to another folder.
//
// A key with no view, or whose picture could not be drawn, is listed as missing.
// Exit 0: every key of the unit has its JPEG. 1: one or more are missing. 2: the command could not be read.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/** The format and the tier every judged still is drawn at (kit/07-QUALITY-BAR.md). */
export const FORMAT = 'hd';
export const TIER = 'preview';

/**
 * The tool of each unit that draws its own views. A unit that is not named here has no tool this command can ask,
 * and each of its keys is listed as missing.
 *   views()   the tool's own list of views: { id, key, size: [width, height], note, asked }.
 *   ask()     the arguments that ask the tool for views by id, at a scale of their own size, into a folder.
 *   picture() the file the tool writes for a view.
 *   size      why the tool does not draw at a told size, in words, or null when it does.
 */
export const UNIT_TOOLS = {
  look: {
    command: 'npm run look:views',
    file: 'tools/look-views.mjs',
    views: async () => (await import('./look-views.mjs')).VIEWS,
    ask: ({ ids, tier, scale, dir, look }) => ['--only', ids.join(','), '--tier', tier, '--scale', String(scale), '--out', dir, ...(look ? ['--look', look] : [])],
    picture: (dir, id) => join(dir, `${id}.png`),
    size: 'it draws each view in the shape its own list gives, times --scale, and takes no size',
  },
};

/** The unit's own view of a key: the first its tool's list names for the key, views drawn only when asked for by name left out. */
export function pickView(views, key) {
  return views.find((v) => v.key === key && !v.asked && Array.isArray(v.size)) ?? null;
}

/** The largest size of a shape that fits inside a format, and the scale of the shape that gives it. */
export function fitInside(size, format) {
  const scale = Math.min(format.width / size[0], format.height / size[1]);
  // Six places, so the scale reads the same as a word of the command line and gives the same whole pixels.
  const told = Math.round(scale * 1e6) / 1e6;
  return { scale: told, width: Math.round(size[0] * told), height: Math.round(size[1] * told) };
}

/** Whether a picture was drawn at the format itself. */
export const atFormat = (drawn, format) => drawn.width === format.width && drawn.height === format.height;

/**
 * Where the two pictures stand in the JPEG: two cells of ours's width, the approved picture scaled to that width,
 * both from the same top line; a line of text over each and one under each.
 */
export function pairLayout(ours, approved) {
  const pad = 12;
  const width = ours.width;
  // The words grow with the picture, so they are read when the pair is shown small: 30 and 22 px at 1920 wide.
  const nameSize = Math.max(16, Math.round(width / 64));
  const underSize = Math.max(13, Math.round(width / 87));
  const head = nameSize + 18;
  const foot = underSize + 18;
  const approvedHeight = Math.round((width * approved.height) / approved.width);
  const tall = Math.max(approvedHeight, ours.height);
  return {
    width: width * 2 + pad * 3,
    height: head + tall + foot + pad,
    head,
    foot,
    nameSize,
    underSize,
    approved: { x: pad, y: head, width, height: approvedHeight },
    ours: { x: pad * 2 + width, y: head, width, height: ours.height },
    under: head + tall,
  };
}

/** A date as the kit writes one, in Mountain Time. */
export function whenSaid(date) {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return 'date unknown';
  return `${d.toLocaleString('en-US', { timeZone: 'America/Boise', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })} MT`;
}

/** The four lines of text of one pair: a name over each picture, its commit and date under it. */
export function pairWords({ key, approved, view, tool, drawn }) {
  const changed = drawn.revision?.changedSince ? ', with changes not committed' : '';
  return {
    approvedName: `approved ${key}`,
    approvedUnder: `references/approved/${key}.jpg, commit ${approved.commit ?? 'unknown'}, ${whenSaid(approved.date)}`,
    oursName: `ours: ${view.id}, ${view.note}`,
    oursUnder: `commit ${drawn.revision?.hash ?? 'unknown'}${changed}, drawn ${whenSaid(drawn.at)}, ${drawn.width} by ${drawn.height}, ${drawn.tier} tier${drawn.look ? `, look ${drawn.look}` : ''}, by ${tool.command} --only ${view.id}`,
  };
}

/**
 * The verdict over the keys of a unit. `rows` holds for each key whether its JPEG is there and, if not, why.
 * Exit 0 with every key there, 1 with one missing.
 */
export function compareVerdict(unit, rows) {
  const missing = rows.filter((r) => !r.there);
  const lines = rows.map((r) => (r.there ? `ok       ${r.key.padEnd(10)} ${r.file}${r.said ? `  (${r.said})` : ''}` : `missing  ${r.key.padEnd(10)} ${r.why}`));
  const summary = missing.length
    ? `compare --unit ${unit}: ${missing.length} of ${rows.length} keys missing (${missing.map((r) => r.key).join(', ')}), ${rows.length - missing.length} there.`
    : `compare --unit ${unit}: all ${rows.length} keys there.`;
  return { lines, summary, exit: missing.length ? 1 : 0 };
}

const word = (args, name) => {
  const i = args.indexOf(name);
  return i >= 0 && i + 1 < args.length && !args[i + 1].startsWith('--') ? args[i + 1] : null;
};
const rel = (file) => (file.startsWith(root) ? file.slice(root.length + 1) : file);

/** The commit that last wrote a file, and its date. */
function fileCommit(file) {
  const out = spawnSync('git', ['log', '-1', '--format=%h %cI', '--', file], { cwd: root, encoding: 'utf8' });
  const [commit, date] = out.status === 0 ? out.stdout.trim().split(' ') : [];
  return { commit: commit || null, date: date || null };
}

/** Sets the two pictures side by side on one canvas in a browser, with their words, and hands back the JPEG's bytes. */
async function pairPicture(page, approvedFile, oursFile, layout, words) {
  const data = await page.evaluate(
    async ({ a, b, layout, words }) => {
      const load = (src) => new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => fail(new Error('a picture could not be read')); i.src = src; });
      const [left, right] = await Promise.all([load(a), load(b)]);
      const c = document.createElement('canvas');
      c.width = layout.width;
      c.height = layout.height;
      const g = c.getContext('2d');
      g.fillStyle = '#15161a';
      g.fillRect(0, 0, c.width, c.height);
      g.imageSmoothingQuality = 'high';
      g.drawImage(left, layout.approved.x, layout.approved.y, layout.approved.width, layout.approved.height);
      g.drawImage(right, layout.ours.x, layout.ours.y, layout.ours.width, layout.ours.height);
      g.textBaseline = 'middle';
      // A line too long for its cell is set smaller until it fits, so it is read whole.
      const say = (text, x, y, size, colour, room) => {
        let s = size;
        g.font = `${s}px sans-serif`;
        while (s > 9 && g.measureText(text).width > room) { s -= 1; g.font = `${s}px sans-serif`; }
        g.fillStyle = colour;
        g.fillText(text, x, y);
      };
      for (const [cell, name, under] of [[layout.approved, words.approvedName, words.approvedUnder], [layout.ours, words.oursName, words.oursUnder]]) {
        say(name, cell.x + 2, layout.head / 2, layout.nameSize, '#ececf0', cell.width - 4);
        say(under, cell.x + 2, layout.under + layout.foot / 2, layout.underSize, '#b4b4bc', cell.width - 4);
      }
      return c.toDataURL('image/jpeg', 0.86);
    },
    { a: `data:image/jpeg;base64,${readFileSync(approvedFile).toString('base64')}`, b: `data:image/png;base64,${readFileSync(oursFile).toString('base64')}`, layout, words },
  );
  return Buffer.from(data.slice(data.indexOf(',') + 1), 'base64');
}

/** The width and height a PNG file says it has. */
function pngSize(file) {
  const head = readFileSync(file).subarray(0, 24);
  return { width: head.readUInt32BE(16), height: head.readUInt32BE(20) };
}
/** The width and height a JPEG file says it has. */
function jpegSize(file) {
  const b = readFileSync(file);
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) { i += 1; continue; }
    const mark = b[i + 1];
    if (mark >= 0xc0 && mark <= 0xcf && mark !== 0xc4 && mark !== 0xc8 && mark !== 0xcc) return { width: b.readUInt16BE(i + 7), height: b.readUInt16BE(i + 5) };
    i += 2 + b.readUInt16BE(i + 2);
  }
  throw new Error(`${rel(file)}: no size found`);
}

export async function runCompare(args) {
  const config = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
  const unitId = word(args, '--unit');
  const unit = config.units.find((u) => u.id === unitId);
  if (!unit) {
    console.error(`compare: --unit names one of ${config.units.map((u) => u.id).join(', ')}${unitId ? `; "${unitId}" is none of them` : ''}`);
    return 2;
  }
  const format = config.formats[FORMAT];
  if (!format || !config.tiers[TIER]) {
    console.error(`compare: config/showcase.json has no format ${FORMAT} or no tier ${TIER}`);
    return 2;
  }
  const only = word(args, '--key')?.split(',') ?? null;
  const stray = (only ?? []).filter((k) => !unit.keys.includes(k));
  if (stray.length) {
    console.error(`compare: ${stray.join(', ')} ${stray.length === 1 ? 'is no key' : 'are no keys'} of the unit ${unit.id} (${unit.keys.join(', ')})`);
    return 2;
  }
  const pairOnly = args.includes('--pair');
  const started = Date.now();
  const sittingMs = Number(word(args, '--sitting')) > 0 ? Number(word(args, '--sitting')) * 1000 : 0;
  const look = word(args, '--look');
  const outDir = word(args, '--out') ? join(root, word(args, '--out')) : join(root, 'out', 'compare', unit.id);
  const work = join(root, 'out', 'work', 'compare', unit.id);
  const viewsDir = join(work, 'views');
  const recordFile = join(work, 'record.json');
  mkdirSync(viewsDir, { recursive: true });
  let record = {};
  try { record = JSON.parse(readFileSync(recordFile, 'utf8')); } catch { record = {}; }
  const save = () => writeFileSync(recordFile, JSON.stringify(record, null, 1) + '\n');

  const tool = UNIT_TOOLS[unit.id] ?? null;
  const views = tool ? await tool.views() : [];
  const chosen = unit.keys.filter((k) => !only || only.includes(k));
  const plan = new Map();
  for (const key of unit.keys) {
    const view = tool ? pickView(views, key) : null;
    plan.set(key, { key, view, fit: view ? fitInside(view.size, format) : null });
  }
  console.log(`compare --unit ${unit.id} (${unit.name}): ${unit.keys.length} keys at formats.${FORMAT} ${format.width} by ${format.height}, tier ${TIER}; ${tool ? `the unit's own tool is ${tool.command} (${tool.file})` : 'no tool is named for this unit in tools/compare.mjs'}`);

  // 1. The unit's tool draws the views of the chosen keys, the views of one scale in one run.
  if (!pairOnly && tool) {
    const { distRevision } = await import('./lib/browser.mjs');
    const scales = [...new Set(chosen.map((k) => plan.get(k).fit?.scale).filter((s) => s !== undefined))];
    for (const scale of scales) {
      const group = chosen.map((k) => plan.get(k)).filter((p) => p.fit?.scale === scale);
      const t0 = Date.now();
      const revision = distRevision();
      const run = spawnSync(process.execPath, [join(root, tool.file), ...tool.ask({ ids: group.map((p) => p.view.id), tier: TIER, scale, dir: viewsDir, look })], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...(sittingMs ? { timeout: Math.max(1000, sittingMs - (Date.now() - started)), killSignal: 'SIGTERM' } : {}) });
      const said = `${run.stdout ?? ''}${run.stderr ?? ''}`.trim().split('\n').filter(Boolean);
      for (const line of said.slice(-Math.max(group.length + 4, 8))) console.log(`  ${tool.command}: ${line.slice(0, 400)}`);
      for (const p of group) {
        const file = tool.picture(viewsDir, p.view.id);
        const drawn = run.status === 0 && existsSync(file);
        record[p.key] = drawn
          ? { view: p.view.id, file: rel(file), ...pngSize(file), tier: TIER, look, revision, at: new Date().toISOString(), runMs: Date.now() - t0, viewsInRun: group.length }
          : { view: p.view.id, failed: `${tool.command} --only ${p.view.id} ended with ${run.status === null ? `no exit code (${run.error?.code === 'ETIMEDOUT' ? 'the sitting\'s time was up' : (run.signal ?? run.error?.message ?? 'stopped')})` : `exit ${run.status}`}: ${(said[said.length - 1] ?? 'it said nothing').slice(0, 300)}`, at: new Date().toISOString() };
      }
      save();
    }
  }

  // 2. Each chosen key that has its picture is set beside its approved picture.
  const made = new Set();
  const ready = chosen.filter((k) => record[k]?.file && existsSync(join(root, record[k].file)) && existsSync(join(root, 'references', 'approved', `${k}.jpg`)));
  if (ready.length) {
    mkdirSync(outDir, { recursive: true });
    const { chromium } = await import('playwright');
    const browser = await chromium.launch({ channel: 'chromium' });
    try {
      const page = await browser.newPage();
      for (const key of ready) {
        const drawn = record[key];
        const view = views.find((v) => v.id === drawn.view) ?? { id: drawn.view, note: '' };
        const approvedFile = join(root, 'references', 'approved', `${key}.jpg`);
        const layout = pairLayout(drawn, jpegSize(approvedFile));
        const words = pairWords({ key, approved: fileCommit(approvedFile), view, tool, drawn });
        const file = join(outDir, `${key}.jpg`);
        writeFileSync(file, await pairPicture(page, approvedFile, join(root, drawn.file), layout, words));
        record[key].jpeg = rel(file);
        made.add(key);
      }
    } finally {
      await browser.close();
    }
    save();
  }

  // 3. The verdict over every key of the unit.
  const rows = unit.keys.map((key) => {
    const p = plan.get(key);
    const file = join(outDir, `${key}.jpg`);
    const drawn = record[key];
    if (existsSync(file)) {
      const size = drawn?.width ? `${drawn.width} by ${drawn.height}` : 'size not in this checkout\'s record';
      return { key, there: true, file: rel(file), said: `ours: ${drawn?.view ?? p.view?.id ?? 'unknown'}, ${size}, commit ${drawn?.revision?.hash ?? 'as its label says'}; ${made.has(key) ? 'made now' : 'kept from an earlier run'}` };
    }
    if (!tool) return { key, there: false, why: `no tool is named for the unit ${unit.id} in tools/compare.mjs, so its view cannot be asked for` };
    if (!p.view) return { key, there: false, why: `the unit's tool names no view for this key (${tool.file})` };
    if (!existsSync(join(root, 'references', 'approved', `${key}.jpg`))) return { key, there: false, why: `references/approved/${key}.jpg is not there` };
    if (drawn?.failed) return { key, there: false, why: `the view ${p.view.id} could not be drawn: ${drawn.failed}` };
    return { key, there: false, why: `the view ${p.view.id} is not drawn yet: npm run compare -- --unit ${unit.id} --key ${key}` };
  });
  const verdict = compareVerdict(unit.id, rows);
  for (const line of verdict.lines) console.log(line);
  // The sizes, for the lead: a tool that does not draw at the format itself is named with what it drew.
  const off = [...plan.values()].filter((p) => p.fit && !atFormat(p.fit, format));
  if (tool && off.length) {
    const bySize = new Map();
    for (const p of off) bySize.set(`${p.fit.width} by ${p.fit.height}`, [...(bySize.get(`${p.fit.width} by ${p.fit.height}`) ?? []), p.key]);
    console.log(`not at formats.${FORMAT} (${format.width} by ${format.height}): ${tool.file} cannot draw at that size (${tool.size}). Asked for at the largest size of each view's own shape inside it: ${[...bySize].map(([size, keys]) => `${size} for ${keys.join(', ')}`).join('; ')}.`);
  }
  console.log(verdict.summary);
  return verdict.exit;
}

if (process.argv[1] && process.argv[1].endsWith('compare.mjs')) {
  process.exit(await runCompare(process.argv.slice(2)));
}
