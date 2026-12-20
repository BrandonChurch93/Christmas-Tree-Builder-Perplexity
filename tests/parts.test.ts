import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import registerFile from '../parts/PARTS.json';
import methodText from '../kit/03-METHOD.md?raw';
import type { FullConfig } from '../src/core/config';
import { checkRegister, flagsIn, hashFiles, kitRows, withoutFlags, type CheckIo, type Flags, type Register, type RegisterPart } from '../tools/lib/parts.mjs';

const config = raw as unknown as FullConfig;
const live = registerFile as unknown as Register;
const sources = import.meta.glob('../src/**/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const sourceText = new Map(Object.entries(sources).map(([path, text]) => [path.replace(/^\.\.\//, ''), text]));

// A small made-up project: two rows in the kit's table, three files, three parts.
const FLAG = (ids: string[]): string => `export const STAND_IN_FOR = [${ids.map((x) => `'${x}'`).join(', ')}] as const;\n`;
const METHOD = ['| Part or group | Unit | Method section |', '| --- | --- | --- |', '| Tree, needles | look | The tree |', '| Panel | interface | The interface |', '', 'after', '', '| Another | Table | Here |', '| --- | --- | --- |', '| Fire, smoke | rooms | The rooms |', ''].join('\n');
function world(): { files: Map<string, string>; register: Register } {
  const files = new Map<string, string>([
    ['src/tree.ts', `// the tree\n${FLAG(['tree', 'needles'])}export const tree = 1;\n`],
    ['src/panel.ts', `// the panel\n${FLAG(['panel'])}export const panel = 1;\n`],
  ]);
  const read = (f: string): string => files.get(f)!;
  const part = (id: string, group: string, unit: string, list: string[]): RegisterPart => ({ id, name: id, group, unit, state: 'stand-in', files: list, standInHash: hashFiles(list, read) });
  const register: Register = {
    groups: [
      { id: 'tree', name: 'Tree, needles', unit: 'look' },
      { id: 'ui', name: 'Panel', unit: 'interface' },
    ],
    parts: [part('tree', 'tree', 'look', ['src/tree.ts']), part('needles', 'tree', 'look', ['src/tree.ts']), part('panel', 'ui', 'interface', ['src/panel.ts'])],
  };
  return { files, register };
}
function ioOf(files: Map<string, string>, more: Partial<CheckIo> = {}): CheckIo {
  const flagged = new Map<string, Flags>();
  for (const [f, text] of files) {
    const found = flagsIn(text);
    if (found.ids.length || found.unreadable) flagged.set(f, found);
  }
  return { exists: (f) => files.has(f), read: (f) => files.get(f)!, flagged, rows: kitRows(METHOD), units: ['look', 'interface'], ...more };
}
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

describe('the parts check', () => {
  it('reads the rows of the kit table', () => {
    expect(kitRows(METHOD)).toEqual([
      { name: 'Tree, needles', unit: 'look', method: 'The tree' },
      { name: 'Panel', unit: 'interface', method: 'The interface' },
    ]);
    expect(kitRows(methodText)).toHaveLength(13);
  });

  it('reads a flag in both forms and says when one cannot be read', () => {
    expect(flagsIn(FLAG(['a', 'b-c'])).ids).toEqual(['a', 'b-c']);
    expect(flagsIn("export const STAND_IN_FOR = [\n  'a', 'b',\n  'c',\n] as const;\n").ids).toEqual(['a', 'b', 'c']);
    expect(flagsIn('/* STAND-IN-FOR: ui-panel, ui-sheet */\n.panel { }\n').ids).toEqual(['ui-panel', 'ui-sheet']);
    expect(flagsIn('<!-- STAND-IN-FOR: ui-preloader -->\n').ids).toEqual(['ui-preloader']);
    expect(flagsIn('export const x = 1;\n')).toEqual({ ids: [], unreadable: false });
    expect(flagsIn("export const STAND_IN_FOR = ['a'];\n").unreadable).toBe(true);
    expect(flagsIn("const STAND_IN_FOR = ['a'] as const;\n").unreadable).toBe(true);
  });

  it('hashes files without their flags, so taking a flag away changes nothing', () => {
    const body = '// a\nexport const a = 1;\n';
    const read = (text: string) => () => text;
    expect(withoutFlags(`// a\n${FLAG(['x'])}export const a = 1;\n`)).toBe(body);
    expect(hashFiles(['f'], read(`// a\n${FLAG(['x'])}export const a = 1;\n`))).toBe(hashFiles(['f'], read(body)));
    expect(hashFiles(['f'], read(`// a\n${FLAG(['x', 'y'])}export const a = 1;\n`))).toBe(hashFiles(['f'], read(body)));
    expect(hashFiles(['f'], read('// a\nexport const a = 2;\n'))).not.toBe(hashFiles(['f'], read(body)));
    // The path is part of the hash, and the order of the list is not.
    expect(hashFiles(['g'], read(body))).not.toBe(hashFiles(['f'], read(body)));
    const two = (f: string): string => (f === 'f' ? 'one' : 'two');
    expect(hashFiles(['f', 'g'], two)).toBe(hashFiles(['g', 'f'], two));
    expect(hashFiles(['f', 'g'], two)).not.toBe(hashFiles(['f', 'g'], (f) => (f === 'f' ? 'two' : 'one')));
  });

  it('passes a register that is complete and true', () => {
    const { files, register } = world();
    const result = checkRegister(register, ioOf(files));
    expect(result.problems).toEqual([]);
    expect(result.missing).toEqual([]);
    expect(result.counts).toEqual({ parts: 3, groups: 2, 'stand-in': 3, built: 0, fallback: 0, missing: 0 });
  });

  it('reports a part with no stand-in yet, which is not a pass', () => {
    const { files, register } = world();
    register.parts[2] = { ...register.parts[2]!, files: [], standInHash: null, note: 'Not written yet.' };
    files.set('src/panel.ts', 'export const panel = 1;\n');
    const result = checkRegister(register, ioOf(files));
    expect(result.problems).toEqual([]);
    expect(result.missing).toEqual(['panel (panel): Not written yet.']);
    expect(result.counts.missing).toBe(1);
    // With no files it can carry neither a hash nor a flag.
    register.parts[2]!.standInHash = 'a'.repeat(64);
    expect(checkRegister(register, ioOf(files)).problems.join('\n')).toMatch(/panel has a hash and no files/);
    register.parts[2]!.standInHash = null;
    files.set('src/panel.ts', `${FLAG(['panel'])}export const panel = 1;\n`);
    expect(checkRegister(register, ioOf(files)).problems.join('\n')).toMatch(/panel lists no files, yet src\/panel\.ts flags it/);
  });

  it('fails each way a register can be wrong', () => {
    const cases: [string, (w: { files: Map<string, string>; register: Register }) => Partial<CheckIo> | void, RegExp][] = [
      ['a kit row with no group', (w) => { w.register.groups[1]!.name = 'Sheet'; }, /the kit's row "Panel" has no group/],
      ['a group the kit does not have', (w) => { w.register.groups[1]!.name = 'Sheet'; }, /group ui \("Sheet"\) is not a row of the kit's table/],
      ['a group in another unit than the kit says', (w) => { w.register.groups[1]!.unit = 'look'; }, /group ui is in unit look; the kit puts it in interface/],
      ['a unit the config does not have', (w) => { w.register.groups[1]!.unit = 'sound'; w.register.parts[2]!.unit = 'sound'; }, /group ui names the unit sound/],
      ['a group with no parts', (w) => { w.register.parts.pop(); }, /group ui has no parts/],
      ['a part in another unit than its group', (w) => { w.register.parts[2]!.unit = 'look'; }, /part panel is in unit look; its group is in interface/],
      ['a part in a group that does not exist', (w) => { w.register.parts[2]!.group = 'film'; }, /part panel names the group film/],
      ['a part listed twice', (w) => { w.register.parts.push(clone(w.register.parts[0]!)); }, /part tree is listed twice/],
      ['an id that is not plain words', (w) => { w.register.parts[2]!.id = 'The Panel'; }, /part The Panel: the id is not lower case words joined by hyphens/],
      ['a state that is not one of the three', (w) => { w.register.parts[2]!.state = 'done'; }, /part panel has the state "done"/],
      ['a file that does not exist', (w) => { w.register.parts[2]!.files = ['src/sheet.ts']; }, /part panel: its file src\/sheet\.ts does not exist/],
      ['a path outside the repo', (w) => { w.register.parts[2]!.files = ['../panel.ts']; }, /part panel: "\.\.\/panel\.ts" is not a path inside the repo/],
      ['a stand-in file changed after its hash was written', (w) => { w.files.set('src/panel.ts', `${FLAG(['panel'])}export const panel = 2;\n`); }, /part panel: the hash on record is not the hash of its stand-in files/],
      ['a stand-in its own file does not flag', (w) => { w.files.set('src/tree.ts', `// the tree\n${FLAG(['tree'])}export const tree = 1;\n`); }, /part needles: its file src\/tree\.ts does not flag it/],
      ['a flag in a file the register does not list', (w) => { w.files.set('src/panel.ts', `// the panel\n${FLAG(['panel', 'tree'])}export const panel = 1;\n`); }, /part tree: src\/panel\.ts flags it, and the register does not list that file for it/],
      ['a flag for a part the register does not have', (w) => { w.files.set('src/panel.ts', `// the panel\n${FLAG(['panel', 'sheet'])}export const panel = 1;\n`); }, /src\/panel\.ts flags sheet, which is not in the register/],
      ['a flag the check cannot read', (w) => { w.files.set('src/extra.ts', "const STAND_IN_FOR = ['panel'];\n"); }, /src\/extra\.ts declares STAND_IN_FOR in a form the check cannot read/],
      ['a part removed from the register', (w) => { const before = clone(w.register); w.register.parts.splice(1, 1); w.files.set('src/tree.ts', `// the tree\n${FLAG(['tree'])}export const tree = 1;\n`); return { earlier: [before] }; }, /part needles was in the register and has been removed/],
      ['a unit claimed built that still holds a stand-in', () => ({ unitsBuilt: ['interface'] }), /part panel is still a stand-in, and its unit interface is claimed built/],
      ['every unit claimed built', () => ({ unitsBuilt: ['all'] }), /part tree is still a stand-in, and its unit look is claimed built/],
      ['a claimed unit the config does not have', () => ({ unitsBuilt: ['sound'] }), /--units names sound/],
    ];
    for (const [what, change, says] of cases) {
      const w = world();
      const more = change(w) ?? {};
      const result = checkRegister(w.register, ioOf(w.files, more));
      expect(result.problems.join('\n'), what).toMatch(says);
    }
    expect(checkRegister({ groups: [], parts: [] }, ioOf(new Map())).problems.join('\n')).toMatch(/no groups[\s\S]*no parts/);
  });

  it('never passes a relabel, and passes a part that was really built', () => {
    // A relabel: the state says built, the flag is gone, and the file is otherwise what it was.
    const relabel = world();
    relabel.register.parts[2]!.state = 'built';
    relabel.files.set('src/panel.ts', '// the panel\nexport const panel = 1;\n');
    expect(checkRegister(relabel.register, ioOf(relabel.files)).problems.join('\n')).toMatch(/part panel is built, yet its files are what they were as a stand-in: a relabel does not pass/);

    // Built, but its old file still flags it.
    const flagged = world();
    flagged.register.parts[2]!.state = 'built';
    flagged.register.parts[2]!.files = ['src/panelReal.ts'];
    flagged.files.set('src/panelReal.ts', 'export const panel = 2;\n');
    expect(checkRegister(flagged.register, ioOf(flagged.files)).problems.join('\n')).toMatch(/part panel is built, yet src\/panel\.ts still flags it as a stand-in/);

    // Really built: new work in its files, no flag anywhere, the stand-in hash kept on record.
    const built = world();
    const before = clone(built.register);
    built.register.parts[2]!.state = 'built';
    built.files.set('src/panel.ts', '// the panel\nexport const panel = { real: true };\n');
    const io = ioOf(built.files, { earlier: [before], unitsBuilt: ['interface'] });
    expect(checkRegister(built.register, io)).toMatchObject({ problems: [], missing: [], counts: { 'stand-in': 2, built: 1 } });

    // Built with no stand-in hash on record, or with one rewritten afterwards.
    const noHash = clone(built.register);
    noHash.parts[2]!.standInHash = null;
    expect(checkRegister(noHash, io).problems.join('\n')).toMatch(/part panel is built with no stand-in hash on record/);
    const rewritten = clone(built.register);
    rewritten.parts[2]!.standInHash = 'b'.repeat(64);
    expect(checkRegister(rewritten, ioOf(built.files, { earlier: [before, clone(built.register)] })).problems.join('\n')).toMatch(/part panel: its stand-in hash was changed after it left the stand-in state/);

    // A fallback says what was tried.
    const fallback = clone(built.register);
    fallback.parts[2]!.state = 'fallback';
    expect(checkRegister(fallback, io).problems.join('\n')).toMatch(/part panel is a fallback and does not say what was tried/);
    fallback.parts[2]!.tried = 'The planned panel three times; plain controls in the same layout kept.';
    expect(checkRegister(fallback, io)).toMatchObject({ problems: [], counts: { fallback: 1 } });
  });

  it('passes a part that was built once and is a stand-in again, with the hash of its changed files', () => {
    // The earlier registers: the part as a stand-in, then as built, with the one hash on record in both.
    const now = world();
    const first = clone(now.register);
    const once = clone(now.register);
    once.parts[2]!.state = 'built';
    // Today it is a stand-in again: its file flags it, the file has changed, and the record holds the file's hash.
    now.files.set('src/panel.ts', `// the panel\n${FLAG(['panel'])}export const panel = 3;\n`);
    const stale = clone(now.register);
    now.register.parts[2]!.standInHash = hashFiles(['src/panel.ts'], (f) => now.files.get(f)!);
    expect(now.register.parts[2]!.standInHash).not.toBe(once.parts[2]!.standInHash);
    const io = ioOf(now.files, { earlier: [first, once] });
    const told = checkRegister(now.register, io);
    expect(told.problems.join('\n')).not.toMatch(/its stand-in hash was changed after it left the stand-in state/);
    expect(told).toMatchObject({ problems: [], counts: { 'stand-in': 3 } });
    // The rule above it still holds the row to its files: the old hash left on record is a problem.
    expect(checkRegister(stale, io).problems.join('\n')).toMatch(/part panel: the hash on record is not the hash of its stand-in files/);
  });
});

describe('the parts register', () => {
  const cat = config.catalogue;
  const ids = live.parts.map((p) => p.id);
  const slug = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  it('holds the 13 rows of the kit, each with its unit and its parts', () => {
    const rows = kitRows(methodText);
    expect(live.groups.map((g) => [g.name, g.unit])).toEqual(rows.map((r) => [r.name, r.unit]));
    for (const g of live.groups) expect(live.parts.some((p) => p.group === g.id), g.id).toBe(true);
    expect(new Set(live.groups.map((g) => g.unit))).toEqual(new Set(config.units.map((u) => u.id)));
  });

  it('lists every design, finish, bulb, garland, topper, base, tree and room of the catalogue once', () => {
    expect(new Set(ids).size).toBe(ids.length);
    const designs = cat.ornamentFamilies.filter((f) => f.id !== 'glass').flatMap((f) => f.designs);
    expect(designs).toHaveLength(34);
    expect(ids.filter((id) => id.startsWith('design-')).sort()).toEqual(designs.map((d) => `design-${slug(d)}`).sort());
    expect(ids.filter((id) => id.startsWith('finish-')).sort()).toEqual(cat.finishes.map((f) => `finish-${slug(f)}`).sort());
    expect(ids.filter((id) => id.startsWith('bulb-')).sort()).toEqual(cat.bulbs.filter((b) => b.id !== 'micro').map((b) => `bulb-${b.id}`).sort());
    expect(ids.filter((id) => id.startsWith('garland-') && id !== 'garland-drapes').sort()).toEqual(cat.garlands.map((g) => `garland-${slug(g)}`).sort());
    expect(ids.filter((id) => id.startsWith('topper-')).sort()).toEqual(cat.toppers.map((t) => `topper-${slug(t)}`).sort());
    expect(ids.filter((id) => id.startsWith('base-')).sort()).toEqual(cat.bases.map((b) => `base-${slug(b)}`).sort());
    for (const s of cat.species) expect(ids, s.id).toContain(s.id === 'fraser' ? 'fraser-skeleton' : `tree-${s.id}`);
    for (const r of cat.rooms) expect(ids, r.id).toContain(`room-${r.id}`);
  });

  it('agrees with the flags in the source, part by part and file by file', () => {
    const flagged = new Map<string, Flags>();
    for (const [f, text] of sourceText) {
      const found = flagsIn(text);
      if (found.ids.length || found.unreadable) flagged.set(f, found);
    }
    const result = checkRegister(live, {
      exists: (f) => sourceText.has(f),
      read: (f) => sourceText.get(f)!,
      flagged,
      rows: kitRows(methodText),
      units: config.units.map((u) => u.id),
    });
    // Whether a hash is up to date is the business of npm run parts, which is run before a commit and at a gate.
    expect(result.problems.filter((p) => !p.includes('the hash on record'))).toEqual([]);
    expect(result.counts.parts).toBe(live.parts.length);
    for (const p of live.parts) {
      expect(['stand-in', 'built', 'fallback'], p.id).toContain(p.state);
      if (p.files.length) expect(p.standInHash, p.id).toMatch(/^[0-9a-f]{64}$/);
      else expect(p.standInHash, p.id).toBeNull();
    }
  });
});
