// The rules of the parts register (kit/03-METHOD.md, The parts register; kit/05-ARCHITECTURE.md, Placeholders).
// Pure functions, so tests can run them on made-up registers. tools/parts.mjs feeds them the real files.
import { createHash } from 'node:crypto';

export const STATES = ['stand-in', 'built', 'fallback'];

// How a file flags the parts it stands in for. In TypeScript:
//   export const STAND_IN_FOR = ['part-id', 'part-id'] as const;
// In any other text file, a comment line:
//   STAND-IN-FOR: part-id, part-id
const TS_FLAG = /export const STAND_IN_FOR = \[([\s\S]*?)\] as const;[ \t]*\n?/g;
const LINE_FLAG = /^.*STAND-IN-FOR:([^\n]*)\n?/gm;

/** The part ids a file's text flags, and whether a flag is written in a form the check cannot read. */
export function flagsIn(text) {
  const ids = [];
  for (const m of text.matchAll(TS_FLAG)) for (const q of m[1].matchAll(/'([^']*)'|"([^"]*)"/g)) ids.push(q[1] ?? q[2]);
  for (const m of text.matchAll(LINE_FLAG)) {
    for (const id of m[1].replace(/\*\/|-->/g, '').split(',')) if (id.trim()) ids.push(id.trim());
  }
  const declared = (text.match(/\bconst STAND_IN_FOR\b/g) ?? []).length;
  const read = (text.match(TS_FLAG) ?? []).length;
  return { ids, unreadable: declared !== read };
}

/** A file's text without its flags, so taking a flag away and nothing else leaves the hash as it was. */
export function withoutFlags(text) {
  return text.replace(TS_FLAG, '').replace(LINE_FLAG, '');
}

/** One hash for a list of files: their paths and their text without flags, in path order. */
export function hashFiles(files, read) {
  const h = createHash('sha256');
  for (const f of [...files].sort()) {
    h.update(f);
    h.update('\0');
    h.update(withoutFlags(read(f)));
    h.update('\0');
  }
  return h.digest('hex');
}

/** The rows of the kit's parts table: [{ name, unit, method }]. */
export function kitRows(methodText) {
  const rows = [];
  let inTable = false;
  for (const line of methodText.split('\n')) {
    if (/^\|\s*Part or group\s*\|/.test(line)) { inTable = true; continue; }
    if (!inTable) continue;
    if (!line.startsWith('|')) break;
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    if (cells.length < 3 || /^-+$/.test(cells[0])) continue;
    rows.push({ name: cells[0], unit: cells[1], method: cells[2] });
  }
  return rows;
}

/**
 * Checks a register. Returns { problems, missing, counts }.
 *  problems: what is wrong with the register (each fails the check).
 *  missing:  parts that have no stand-in yet (each fails the check: the register is not complete).
 * `io` gives: exists(path), read(path), flagged: Map(path -> { ids, unreadable }) for every source file,
 * rows (the kit's table), units (ids in the config), earlier (registers committed before, oldest first),
 * and unitsBuilt (unit ids claimed built, or ['all']).
 */
export function checkRegister(register, io) {
  const problems = [];
  const missing = [];
  const say = (text) => problems.push(text);
  const groups = Array.isArray(register?.groups) ? register.groups : [];
  const parts = Array.isArray(register?.parts) ? register.parts : [];
  if (!groups.length) say('the register has no groups');
  if (!parts.length) say('the register has no parts');

  // The groups are the kit's rows, each with its unit, and each has parts.
  const groupById = new Map();
  for (const g of groups) {
    if (groupById.has(g.id)) say(`group ${g.id} is listed twice`);
    groupById.set(g.id, g);
    if (!io.units.includes(g.unit)) say(`group ${g.id} names the unit ${g.unit}, which the config does not have`);
  }
  for (const row of io.rows) {
    const g = groups.find((x) => x.name === row.name);
    if (!g) say(`the kit's row "${row.name}" has no group in the register`);
    else if (g.unit !== row.unit) say(`group ${g.id} is in unit ${g.unit}; the kit puts it in ${row.unit}`);
  }
  for (const g of groups) {
    if (!io.rows.some((r) => r.name === g.name)) say(`group ${g.id} ("${g.name}") is not a row of the kit's table`);
    if (!parts.some((p) => p.group === g.id)) say(`group ${g.id} has no parts`);
  }

  // Every part.
  const seen = new Set();
  const flaggedBy = new Map(); // part id -> files that flag it
  for (const [file, f] of io.flagged) {
    if (f.unreadable) say(`${file} declares STAND_IN_FOR in a form the check cannot read`);
    for (const id of f.ids) {
      if (!flaggedBy.has(id)) flaggedBy.set(id, []);
      flaggedBy.get(id).push(file);
    }
  }
  const counts = { parts: parts.length, groups: groups.length, 'stand-in': 0, built: 0, fallback: 0, missing: 0 };
  for (const p of parts) {
    const at = `part ${p.id}`;
    if (typeof p.id !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.id)) { say(`${at}: the id is not lower case words joined by hyphens`); continue; }
    if (seen.has(p.id)) say(`${at} is listed twice`);
    seen.add(p.id);
    if (typeof p.name !== 'string' || !p.name.trim()) say(`${at} has no name`);
    const g = groupById.get(p.group);
    if (!g) say(`${at} names the group ${p.group}, which the register does not have`);
    else if (p.unit !== g.unit) say(`${at} is in unit ${p.unit}; its group is in ${g.unit}`);
    if (!STATES.includes(p.state)) { say(`${at} has the state ${JSON.stringify(p.state)}; it must be one of ${STATES.join(', ')}`); continue; }
    counts[p.state] += 1;
    const files = Array.isArray(p.files) ? p.files : null;
    if (!files) { say(`${at} has no list of files`); continue; }
    for (const f of files) {
      if (typeof f !== 'string' || f.startsWith('/') || f.split('/').includes('..')) say(`${at}: ${JSON.stringify(f)} is not a path inside the repo`);
      else if (!io.exists(f)) say(`${at}: its file ${f} does not exist`);
    }
    const there = files.filter((f) => typeof f === 'string' && !f.startsWith('/') && !f.split('/').includes('..') && io.exists(f));
    const flags = flaggedBy.get(p.id) ?? [];

    if (p.state === 'stand-in') {
      if (files.length === 0) {
        counts.missing += 1;
        missing.push(`${p.id} (${p.name})${p.note ? `: ${p.note}` : ''}`);
        if (p.standInHash != null) say(`${at} has a hash and no files`);
        if (flags.length) say(`${at} lists no files, yet ${flags.join(', ')} flags it`);
        continue;
      }
      if (there.length !== files.length) continue;
      const now = hashFiles(files, io.read);
      if (p.standInHash !== now) say(`${at}: the hash on record is not the hash of its stand-in files (run npm run parts -- --write)`);
      for (const f of files) if (!flags.includes(f)) say(`${at}: its file ${f} does not flag it (STAND_IN_FOR)`);
      for (const f of flags) if (!files.includes(f)) say(`${at}: ${f} flags it, and the register does not list that file for it`);
    } else {
      if (files.length === 0) say(`${at} is ${p.state} and lists no files`);
      if (typeof p.standInHash !== 'string' || !/^[0-9a-f]{64}$/.test(p.standInHash)) say(`${at} is ${p.state} with no stand-in hash on record: a part is a stand-in first`);
      else if (there.length === files.length && files.length && hashFiles(files, io.read) === p.standInHash) say(`${at} is ${p.state}, yet its files are what they were as a stand-in: a relabel does not pass`);
      if (flags.length) say(`${at} is ${p.state}, yet ${flags.join(', ')} still flags it as a stand-in`);
      if (p.state === 'fallback' && !(typeof p.tried === 'string' && p.tried.trim())) say(`${at} is a fallback and does not say what was tried`);
    }
  }
  for (const [id, files] of flaggedBy) if (!seen.has(id)) say(`${files.join(', ')} flags ${id}, which is not in the register`);

  // Nothing is ever removed, and a stand-in hash is not rewritten while the part is out of that state.
  // A part that is a stand-in again today carries the hash of its files (checked above).
  for (const old of io.earlier ?? []) {
    for (const p of old?.parts ?? []) {
      const now = parts.find((x) => x.id === p.id);
      if (!now) { if (!problems.includes(`part ${p.id} was in the register and has been removed`)) say(`part ${p.id} was in the register and has been removed`); continue; }
      if (p.state !== 'stand-in' && now.state !== 'stand-in' && now.standInHash !== p.standInHash) {
        const text = `part ${p.id}: its stand-in hash was changed after it left the stand-in state`;
        if (!problems.includes(text)) say(text);
      }
    }
  }

  // Units claimed built hold no stand-in.
  const claimed = io.unitsBuilt ?? [];
  for (const u of claimed) if (u !== 'all' && !io.units.includes(u)) say(`--units names ${u}, which the config does not have`);
  for (const p of parts) {
    if (p.state === 'stand-in' && (claimed.includes('all') || claimed.includes(p.unit))) say(`part ${p.id} is still a stand-in, and its unit ${p.unit} is claimed built`);
  }
  return { problems, missing, counts };
}
