// The living room's second bake (b24, Decision (795) point 6): the room as drawn with the window nearer the tree,
// the window moved and both drapes as drawn. It lies beside the first bake. With the window's word off the room
// reads the first as it always did and no file of the first is moved; with the word on it reads the second. The word
// is on since Decision (813).
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { ROOM_PLANS } from '../src/world/rooms/plan';
import { drapesDrawn } from '../src/world/rooms/drapes';
import { LIGHT_REGIONS, SHEET_GAP, lightKey, lightSheet } from '../src/world/rooms/lightSheet';
import { LIVING_LIGHT, LIVING_LIGHT_KEY, LIVING_LIGHT_SIZE, LIVING_TREE_ROUND } from '../src/world/rooms/livingLight';
import { LIVING_LIGHT_NEAR, LIVING_LIGHT_NEAR_KEY, LIVING_LIGHT_NEAR_SIZE, LIVING_TREE_ROUND_NEAR } from '../src/world/rooms/livingLightNear';
import { bakedLight, buildLivingRoom, drapeRoundShare } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';
import { broadDrawn, clothDrawn, planDrawn } from '../src/world/rooms/windowDrawn';

/** The lead's number for the living room's light sheets, all together, bytes (tests/room-light.test.ts). */
const LIGHT_BUDGET = 4_000_000;
const root = join(__dirname, '..');
const sha = (file: string): string => createHash('sha256').update(readFileSync(join(root, file))).digest('hex');

describe('the living room\'s second bake, beside the first', () => {
  const plan = ROOM_PLANS.living!;
  const set = roomSettings.living;
  const on = { ...set.windowNearer, on: true };
  const drawn = planDrawn(plan, on);
  const cloth = clothDrawn(set.curtain, on);
  const broad = broadDrawn(set.curtain.broad, on);
  const long = (a: readonly number[]): number => Math.sqrt(a.reduce((s, c) => s + c * c, 0));

  it('leaves the first bake as it was: its four sheets and its module, byte for byte', () => {
    // The first set as bake b23 packed it. A new bake of the first set moves these on purpose, and says so.
    expect(sha('public/world/rooms/living-light-fire.png')).toBe('c3f9f9a4cbdd0718b07c35facd4610791bc7eca2334b2868f521a611be3a5881');
    expect(sha('public/world/rooms/living-light-lamps.png')).toBe('5b36b5cd5eb165d81d55fd9347a58c2718632c9fca2a3ffae4713936305b8ba4');
    expect(sha('public/world/rooms/living-light-tree.png')).toBe('d60aa27d83056f4809e33749ab4ebbbbb538d4ae2d9003d137fbb6ebec135cc3');
    expect(sha('public/world/rooms/living-light-window.png')).toBe('dfb5f7557c91a378a69d52133c98e4f464a0bcb6653f74f8e4165112ec9d6c6d');
    expect(sha('src/world/rooms/livingLight.ts')).toBe('e80c1aa437ede0e230068ebd9a98720881cc601fb255dda2ce12ce90f67372c4');
  });

  it('is read with the word on, as it stands since Decision (813); set off, the room takes the sheet, the key and the files of the rule', () => {
    // The word was off until sheet 675 was taken. It is the room's own state now and can be set off again.
    expect(set.windowNearer.on).toBe(true);
    const near = bakedLight(plan);
    expect(near.fits).toBe(true);
    expect(near.files).toBe(LIVING_LIGHT_NEAR);
    expect(near.sheet).toEqual(lightSheet(drawn, cloth, broad));
    expect(drapeRoundShare()).toBe(LIVING_TREE_ROUND_NEAR['drape 2 face'] / LIVING_TREE_ROUND_NEAR['drape 1 face']);
    const word = set.windowNearer as { on: boolean };
    word.on = false;
    try {
      const read = bakedLight(plan);
      expect(read.fits).toBe(true);
      expect(read.files).toBe(LIVING_LIGHT);
      expect(read.sheet).toEqual(lightSheet(plan));
      expect(drapeRoundShare()).toBe(LIVING_TREE_ROUND['drape 2 face'] / LIVING_TREE_ROUND['drape 1 face']);
    } finally {
      word.on = true;
    }
    // The room's own text names the second set in one place only, behind the word.
    const text = readFileSync(join(root, 'src', 'world', 'rooms', 'living.ts'), 'utf8');
    expect(text.split('LIVING_LIGHT_NEAR_KEY').length - 1).toBe(2);
    expect(text.split('files: LIVING_LIGHT_NEAR }').length - 1).toBe(1);
    expect(text.split('LIVING_TREE_ROUND_NEAR').length - 1).toBe(2);
    expect(text).toContain('const round = roomSettings.living.windowNearer.on ? LIVING_TREE_ROUND_NEAR : LIVING_TREE_ROUND;');
    expect(text).toContain('if (!near.on) return { sheet: lightSheet(ruled), fits: lightKey(ruled) === LIVING_LIGHT_KEY, files: LIVING_LIGHT };');
  });

  it('was baked from the room as drawn with the word on: the window moved, both drapes as drawn', () => {
    expect(LIVING_LIGHT_NEAR_KEY).toBe(lightKey(drawn, cloth, broad));
    expect(LIVING_LIGHT_NEAR_KEY).not.toBe(LIVING_LIGHT_KEY);
    const n = (v: number): string => v.toFixed(3);
    const win = drawn.openings.find((o) => o.name === 'window')!;
    const parts = LIVING_LIGHT_NEAR_KEY.split('|');
    expect(parts.filter((p) => p.startsWith('window:'))).toEqual([`window:${win.wall}:${[win.from, win.to, win.sill, win.head].map(n).join(',')}`]);
    const hung = drapesDrawn(drawn, cloth, broad);
    expect(hung.length).toBe(2);
    const keyed = parts.filter((p) => p.startsWith('drape:'));
    expect(keyed.length).toBe(2);
    for (const [i, d] of hung.entries()) expect(keyed[i]!.startsWith(`drape:${d.wall}:${[d.from, d.to, d.bottom, d.top].map(n).join(',')},`), keyed[i]).toBe(true);
    // Everything else of the key is the first bake's: the tree, the boxes, the armchair as drawn.
    const rest = (key: string): string[] => key.split('|').filter((p) => !p.startsWith('window:') && !p.startsWith('drape:'));
    expect(rest(LIVING_LIGHT_NEAR_KEY)).toEqual(rest(LIVING_LIGHT_KEY));
    // The tool that writes the bake's room file takes the three as drawn by its second word.
    const tool = readFileSync(join(root, 'tools', 'room-bake.mjs'), 'utf8');
    expect(tool).toContain("const near = process.argv[3] === 'near' ? { ...set.windowNearer, on: true } : null;");
    expect(tool).toContain('key: lightKey(plan, cloth, broad),');
    expect(tool).toContain('drapes: drapeBoxes(plan, cloth, broad),');
    expect(tool).toContain('sheet: lightSheet(plan, cloth, broad),');
  });

  it('lays its sheet as the first, every piece inside it and a gap apart, with the wall\'s hole and the drapes where they are drawn', () => {
    const sheet = lightSheet(drawn, cloth, broad);
    const first = lightSheet(plan);
    expect(sheet.regions.map((g) => g.name)).toEqual([...LIGHT_REGIONS]);
    expect(sheet.side).toBe(first.side);
    const rects = sheet.regions.map((g) => ({ name: g.name, x0: g.sheet[0], y0: g.sheet[1], x1: g.sheet[0] + long(g.u), y1: g.sheet[1] + long(g.v) }));
    for (const r of rects) {
      expect(r.x0, r.name).toBeGreaterThanOrEqual(SHEET_GAP - 1e-9);
      expect(r.y0, r.name).toBeGreaterThanOrEqual(SHEET_GAP - 1e-9);
      expect(r.x1, r.name).toBeLessThanOrEqual(sheet.side - SHEET_GAP + 1e-9);
      expect(r.y1, r.name).toBeLessThanOrEqual(sheet.side - SHEET_GAP + 1e-9);
      for (const o of rects) {
        if (o === r) continue;
        const apart = r.x1 + SHEET_GAP <= o.x0 + 1e-9 || o.x1 + SHEET_GAP <= r.x0 + 1e-9 || r.y1 + SHEET_GAP <= o.y0 + 1e-9 || o.y1 + SHEET_GAP <= r.y0 + 1e-9;
        expect(apart, `${r.name} and ${o.name}`).toBe(true);
      }
    }
    // Every piece but the right wall's hole and the six of the drapes is the first sheet's own.
    for (const [i, g] of sheet.regions.entries()) {
      if (g.name === 'right' || g.name.startsWith('drape ')) continue;
      expect(g, g.name).toEqual(first.regions[i]);
    }
    const win = drawn.openings.find((o) => o.name === 'window')!;
    expect(sheet.regions.find((g) => g.name === 'right')!.holes).toEqual([[win.from, win.to, win.sill, win.head]]);
    const hung = drapesDrawn(drawn, cloth, broad);
    for (const [i, d] of hung.entries()) {
      const face = sheet.regions.find((g) => g.name === `drape ${i + 1} face`)!;
      expect(face.at[2], face.name).toBeCloseTo(d.from, 9);
      expect(face.u[2], face.name).toBeCloseTo(d.to - d.from, 9);
    }
    // The third word off is the sheet of the rule, whatever the cloth's settings say. (Until Decision (813) the
    // settings' own broad word was off and was handed in as it stood; it is on now, so it is handed in set off.)
    const off = { ...set.curtain.broad, on: false };
    expect(lightSheet(plan, set.curtain, off)).toEqual(first);
    expect(lightKey(plan, set.curtain, off)).toBe(lightKey(plan));
    expect(lightSheet(plan, set.curtain)).toEqual(first);
  });

  it('draws the cloth of the room as drawn over it: eleven folds, and the second drape\'s share of the rest light from the second set', () => {
    // The rule's room hangs 10 folds (tests/room-light.test.ts, the words set off). As drawn the first drape is
    // six folds of the plain width and the broader drape five of its own.
    const hung = drapesDrawn(drawn, cloth, broad);
    const folds = hung.map((d, i) => Math.max(2, Math.round((d.to - d.from) / (i === 1 ? broad.fold : cloth.fold))));
    expect(folds).toEqual([6, 5]);
    const F = cloth.folds;
    const rows = F.rows + (F.head.on ? 2 : 0);
    const room = buildLivingRoom(plan);
    const drapes = room.group.getObjectByName('drapes (stand-in)') as THREE.Mesh;
    expect(drapes.geometry.getAttribute('position').count / 3).toBe((folds[0]! + folds[1]!) * F.steps * rows * 2);
    expect(drapes.geometry.getAttribute('position').count / 3).toBe(2200);
    const share = LIVING_TREE_ROUND_NEAR['drape 2 face'] / LIVING_TREE_ROUND_NEAR['drape 1 face'];
    const shares: number[] = [];
    room.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      const u = m?.uniforms?.uClothRound;
      if (u && m!.uniforms.uKind?.value === 12) shares.push(u.value as number);
    });
    expect(shares.length).toBeGreaterThan(0);
    for (const v of shares) expect(v).toBe(share);
    room.dispose();
  });

  it('ships four sheets of its own names and size, and the two sets together stay inside the room\'s number', () => {
    expect(LIVING_LIGHT_NEAR_SIZE).toBe(LIVING_LIGHT_SIZE);
    expect(Object.keys(LIVING_LIGHT_NEAR)).toEqual(Object.keys(LIVING_LIGHT));
    expect(Object.keys(LIVING_TREE_ROUND_NEAR)).toEqual(['drape 1 face', 'drape 2 face']);
    for (const v of Object.values(LIVING_TREE_ROUND_NEAR)) expect(v).toBeGreaterThan(0);
    let bytes = 0;
    for (const [name, layer] of Object.entries(LIVING_LIGHT_NEAR)) {
      expect(layer.file).toBe(`living-light-near-${name}.png`);
      const file = join(root, 'public', 'world', 'rooms', layer.file);
      expect(existsSync(file), layer.file).toBe(true);
      expect(layer.range).toBeGreaterThan(0);
      // A PNG's own header: its width and height are the module's size.
      const head = readFileSync(file).subarray(0, 24);
      expect(head.readUInt32BE(16), layer.file).toBe(LIVING_LIGHT_NEAR_SIZE);
      expect(head.readUInt32BE(20), layer.file).toBe(LIVING_LIGHT_NEAR_SIZE);
      bytes += statSync(file).size;
    }
    for (const layer of Object.values(LIVING_LIGHT)) bytes += statSync(join(root, 'public', 'world', 'rooms', layer.file)).size;
    expect(bytes).toBeLessThanOrEqual(LIGHT_BUDGET);
    // The pack writes a second set only by its sixth word; with none the names are the first set's.
    const pack = readFileSync(join(root, 'pipeline', 'rooms', 'pack_light.py'), 'utf8');
    expect(pack).toContain('SET = sys.argv[6] if len(sys.argv) > 6 else ""');
    expect(pack).toContain('FILE = f"living-light-{SET}-" if SET else "living-light-"');
    expect(pack).toContain('NAME = f"_{SET.upper()}" if SET else ""');
  });
});
