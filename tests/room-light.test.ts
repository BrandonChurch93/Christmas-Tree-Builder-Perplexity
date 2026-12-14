// The living room's baked light: the sheet's layout holds every piece apart, and the sheets that ship were baked
// from the plan the page draws and stay inside the size the lead gave them.
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROOM_PLANS, ROOM_SIZE } from '../src/world/rooms/plan';
import { CHAIR_BAKED_HEIGHT, DRAPE_REGION, LIGHT_REGIONS, SHEET_GAP, lightKey, lightSheet } from '../src/world/rooms/lightSheet';
import { LIVING_LIGHT, LIVING_LIGHT_KEY, LIVING_LIGHT_SIZE, LIVING_TREE_ROUND } from '../src/world/rooms/livingLight';
import { buildLivingRoom, drapeRoundShare } from '../src/world/rooms/living';
import * as THREE from 'three';
import { roomSettings } from '../src/world/rooms/roomSettings';

/** The lead's number for the living room's light sheets, all together, bytes (brief 3, ruled again at the first load's measure). */
const LIGHT_BUDGET = 4_000_000;

describe('the living room light sheet', () => {
  const sheet = lightSheet(ROOM_PLANS.living!);
  const long = (a: readonly number[]): number => Math.sqrt(a.reduce((s, c) => s + c * c, 0));

  it('lays every piece inside the sheet and a gap apart from every other', () => {
    expect(sheet.regions.map((g) => g.name)).toEqual([...LIGHT_REGIONS]);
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
  });

  it('gives each drape three places of its own: a face turned into the room and a flank at each end', () => {
    const mid = [ROOM_SIZE.width / 2, ROOM_SIZE.height / 2, ROOM_SIZE.depth / 2];
    for (const drape of ['drape 1', 'drape 2']) {
      const [face, before, after] = ['face', 'before', 'after'].map((part) => sheet.regions[LIGHT_REGIONS.indexOf(`${drape} ${part}` as (typeof LIGHT_REGIONS)[number])]!);
      // The face looks toward the middle of the room, and stands inside it.
      const toMid = mid.map((c, i) => c - face!.at[i]!);
      expect(face!.facing[0]! * toMid[0]! + face!.facing[2]! * toMid[2]!, drape).toBeGreaterThan(0);
      for (const g of [face!, before!, after!]) {
        expect(long(g.facing), g.name).toBeCloseTo(1, 6);
        expect(long(g.u), g.name).toBeGreaterThan(0.01);
        expect(long(g.v), g.name).toBeGreaterThan(2);
        for (const [i, most] of [ROOM_SIZE.width, ROOM_SIZE.height, ROOM_SIZE.depth].entries()) {
          expect(g.at[i]!, g.name).toBeGreaterThanOrEqual(0);
          expect(g.at[i]! + g.u[i]! + g.v[i]!, g.name).toBeLessThanOrEqual(most);
        }
      }
      // The two flanks look opposite ways along the wall.
      expect(before!.facing[0]! * after!.facing[0]! + before!.facing[1]! * after!.facing[1]! + before!.facing[2]! * after!.facing[2]!, drape).toBeCloseTo(-1, 6);
    }
  });

  it('reads the window\'s light on a drape off its face, with a share of the window flank\'s within a reach of the window\'s edge, and the other three layers off all three places by how the cloth faces', () => {
    // Only the one flank at the window's edge sees the glass. The bake holds that flank about forty times brighter
    // by the window than the face (1.3 against 0.03 on the second drape), and a drape that read it by the cloth's
    // facing would paint that light on every fold. So the room's drawing takes the window's layer from the face,
    // and the flank's only within a reach of the window's edge, where the cloth does see the glass: by thirds of
    // the left drape, lit, the approved's blue share runs 0.163, 0.216, 0.326 toward the window, and the face
    // alone gave 0.171, 0.185, 0.192.
    const text = readFileSync(join(__dirname, '..', 'src', 'world', 'rooms', 'living.ts'), 'utf8');
    const from = text.indexOf('if (uBaked > 0.5 && uKind == 12 && uDrapePiece >= 0.0) {');
    expect(from).toBeGreaterThan(0);
    const block = text.slice(from, text.indexOf('shade = 1.0;', from));
    // The places the block walks are the drapes' six, in the sheet's order: face, before, after, for each drape.
    expect(DRAPE_REGION).toBe(14);
    expect(LIGHT_REGIONS.length).toBe(20);
    expect(LIGHT_REGIONS.slice(DRAPE_REGION)).toEqual(['drape 1 face', 'drape 1 before', 'drape 1 after', 'drape 2 face', 'drape 2 before', 'drape 2 after']);
    expect(block).toContain('for (int i = 14; i < 20; i++) {');
    expect(block).toContain('if ((i < 17) != first) continue;');
    // Fire, tree and lamps: summed over the three places by the cloth's facing, squared.
    expect(block).toContain('float w = max(dot(n, uRegFacing[i]), 0.0);\n      w *= w;');
    expect(block).toContain('eF += w * f * f; eT += w * t * t; eL += w * l * l; sum += w;');
    // The window: set from the face (the first place of each drape), never summed in by facing.
    expect(block).toContain('if (i == 14 || i == 17) eW = q * q;');
    expect([...block.matchAll(/eW = /g)].length).toBe(2);
    // The flank at the window's edge is each drape's own: the first drape's after, the second's before. They look
    // at each other across the window.
    expect(block).toContain('if (i == 16 || i == 18) eG = q * q;');
    expect([...block.matchAll(/eG = /g)].length).toBe(2);
    const facing = (name: (typeof LIGHT_REGIONS)[number]): readonly number[] => sheet.regions[LIGHT_REGIONS.indexOf(name)]!.facing;
    const place = (name: (typeof LIGHT_REGIONS)[number]): readonly number[] => sheet.regions[LIGHT_REGIONS.indexOf(name)]!.at;
    const across = place('drape 2 before').map((c, i) => c - place('drape 1 after')[i]!);
    expect(LIGHT_REGIONS.indexOf('drape 1 after')).toBe(16);
    expect(LIGHT_REGIONS.indexOf('drape 2 before')).toBe(18);
    expect(facing('drape 1 after').reduce((t, c, i) => t + c * across[i]!, 0)).toBeGreaterThan(0);
    expect(facing('drape 2 before').reduce((t, c, i) => t + c * across[i]!, 0)).toBeLessThan(0);
    // It comes in once, by the share, by the nearness squared and by the fold's facing, and the nearness is nought
    // past the reach: lose the reach and the flank's light is on every fold again.
    expect([...block.matchAll(/eW \+=/g)].length).toBe(1);
    expect(block).toContain('float side = clamp(along, uDrapeGlass.x, uDrapeGlass.y) - along;');
    expect(block).toContain('float near = 1.0 - smoothstep(0.0, uClothNear.y, abs(side));');
    expect(block).toContain('float toward = 0.5 + 0.5 * dot(n, uDrapeAlong) * sign(side);');
    expect(block).toContain('eW += eG * uClothNear.x * near * near * toward;');
    expect([...block.matchAll(/\beG\b/g)].length).toBe(3);
    // The reach is the settings' and is shorter than the narrower drape is wide, so the far part of each drape
    // keeps the face alone; the share is a share.
    const cloth = roomSettings.living.curtain;
    const [take, reach] = cloth.cloth.near;
    expect(reach).toBeGreaterThan(0);
    expect(reach).toBeLessThan(Math.min(cloth.wide, cloth.wideLeft) - cloth.fold);
    expect(take).toBeGreaterThan(0);
    expect(take).toBeLessThanOrEqual(1);
    // The same curve as the shader's: one at the window's edge, nought at the reach and past it.
    const near = (d: number): number => { const t = Math.min(1, Math.max(0, d / reach)); return 1 - t * t * (3 - 2 * t); };
    expect(near(0)).toBe(1);
    expect(near(reach)).toBe(0);
    expect(near(reach * 2)).toBe(0);
    // The room hands the shader those two numbers and the window's own span along the wall.
    const text2 = text.slice(text.indexOf('function drapeLight('));
    expect(text2).toContain('uClothNear: { value: win ? new THREE.Vector2(c.cloth.near[0], c.cloth.near[1]) : new THREE.Vector2(0, 1) }');
    expect(text2).toContain('uDrapeGlass: { value: win ? new THREE.Vector2(win.from, win.to) : new THREE.Vector2(0, 1) }');
    // And it is not thinned with the others where the cloth faces none of the three places squarely.
    expect(block).toContain('float share = 1.0 / max(sum, 0.25);');
    expect(block).toContain('eW += eG * uClothNear.x * near * near * toward;\n    eW /= share;');
    expect(block).toContain('+ eW * uSheetRange.w * gain.w * (uWinCol / max(uWinCol.b, 0.001)) * uWindow) * share * cloth');
    // The cloth's rest light and its share of the tree's direct light: with the lamps out the approved drape reads
    // 0.115, 0.117 and 0.236 by thirds from the far edge to the window, and the bake's tree light alone gave ours
    // 0.183, 0.059 and 0.076 with two folds black. The rest light is the tree's own, even on the drape, weighed as
    // the tree's sheet is; lose it and the folds stand black again, lose the share and the far third burns.
    expect(block).toContain('+ eT * uSheetRange.y * gain.y * uTreeCol * uTree * rakeT * uPlaceKeeps.z * uClothRest.x');
    expect(block).toContain('+ uClothRest.y * (first ? 1.0 : uClothRound) * uTreeCol * uTreeBounce * gain.y * uTree * cloth;');
    expect(cloth.cloth.direct).toBeGreaterThan(0);
    expect(cloth.cloth.direct).toBeLessThanOrEqual(1);
    expect(cloth.cloth.rest).toBeGreaterThan(0);
    expect(text2).toContain('uClothRest: { value: new THREE.Vector2(c.cloth.direct, c.cloth.rest) }');
  });

  it('gives the second drape the bake\'s own share of the rest light, and the pack stops on a bake without the measure layer', () => {
    // The rest light is the tree's light come round the room. The bake says how much of that reaches each drape's
    // face; the pack measures it on the bake's direct layer and writes the two means, and the drawing takes the
    // second drape's share as the second over the first. No number of it stands in the settings.
    const first = LIVING_TREE_ROUND['drape 1 face'];
    const second = LIVING_TREE_ROUND['drape 2 face'];
    expect(Object.keys(LIVING_TREE_ROUND)).toEqual(['drape 1 face', 'drape 2 face']);
    expect(first).toBeGreaterThan(0);
    expect(second).toBeGreaterThan(0);
    expect(drapeRoundShare()).toBe(second / first);
    const room = buildLivingRoom(ROOM_PLANS.living!);
    const shares: number[] = [];
    room.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      const u = m?.uniforms?.uClothRound;
      if (u && m!.uniforms.uKind?.value === 12) shares.push(u.value as number);
    });
    expect(shares.length).toBeGreaterThan(0);
    for (const share of shares) expect(share).toBe(second / first);
    expect(Object.keys(roomSettings.living.curtain.cloth)).toEqual(['away', 'valley', 'near', 'direct', 'rest']);
    // The module is the pack's and holds the two numbers as it wrote them, six places each.
    const module = readFileSync(join(__dirname, '..', 'src', 'world', 'rooms', 'livingLight.ts'), 'utf8');
    expect(module).toContain(`  'drape 1 face': ${first.toFixed(6)},\n  'drape 2 face': ${second.toFixed(6)},\n`);
    // Where the pack stops: at its start, before it writes any file, when the bake lacks the tree's direct layer
    // (and the direct layer of the low lights where the tree's sides are weighed).
    const pack = readFileSync(join(__dirname, '..', 'pipeline', 'rooms', 'pack_light.py'), 'utf8');
    const stop = pack.indexOf('raise SystemExit(f"pack_light: the bake lacks master-{name}.npy;');
    expect(stop).toBeGreaterThan(0);
    expect(pack).toContain('for name in ["tree-direct"] + (["tree-room-direct"] if (walls, toward) != (1, 1) else []):');
    expect(stop).toBeLessThan(pack.indexOf('os.makedirs(sheets, exist_ok=True)'));
    expect(stop).toBeLessThan(pack.indexOf('.save(path, optimize=True)'));
    expect(stop).toBeLessThan(pack.indexOf('with open(module, "w")'));
    expect(pack).toContain('round_room = walls * np.maximum(master("tree") - master("tree-direct"), 0)');
  });

  it('ships sheets baked from the plan the page draws, but for the armchair\'s box, which was baked 0.80 m high and is drawn higher (the next test), inside their size', () => {
    expect(LIVING_LIGHT_KEY).toBe(lightKey(ROOM_PLANS.living!));
    expect(LIVING_LIGHT_SIZE).toBeGreaterThanOrEqual(256);
    let bytes = 0;
    for (const layer of Object.values(LIVING_LIGHT)) {
      const file = join(__dirname, '..', 'public', 'world', 'rooms', layer.file);
      expect(existsSync(file), layer.file).toBe(true);
      expect(layer.range).toBeGreaterThan(0);
      bytes += statSync(file).size;
    }
    expect(bytes).toBeLessThanOrEqual(LIGHT_BUDGET);
  });

  it('stands apart from the bake in the armchair\'s height alone, and only until the next bake', () => {
    // The key of the plan as it is drawn, without the stopgap, against the key the sheets were baked from.
    const drawn = lightKey(ROOM_PLANS.living!, undefined, false).split('|');
    const baked = LIVING_LIGHT_KEY.split('|');
    expect(drawn.length).toBe(baked.length);
    const off = drawn.map((_, i) => i).filter((i) => drawn[i] !== baked[i]);
    expect(off.length).toBe(1);
    const read = (part: string): { name: string; size: number[]; at: number[] } => {
      const [name, rest] = part.split(':');
      const [size, at] = rest!.split('@');
      return { name: name!, size: size!.split(',').map(Number), at: at!.split(',').map(Number) };
    };
    const a = read(drawn[off[0]!]!);
    const b = read(baked[off[0]!]!);
    expect(a.name).toBe('armchair');
    expect(b.name).toBe('armchair');
    // The same length and width at the same place on the floor: only the height and, with it, the middle's height.
    expect([a.size[0], a.size[2], a.at[0], a.at[2]]).toEqual([b.size[0], b.size[2], b.at[0], b.at[2]]);
    expect(a.size[1]).not.toBe(b.size[1]);
    expect(a.at[1]).not.toBe(b.at[1]);
    expect(b.size[1]).toBe(CHAIR_BAKED_HEIGHT);
    // Both stand on the floor.
    expect(a.at[1]! - a.size[1]! / 2).toBeCloseTo(0, 9);
    expect(b.at[1]! - b.size[1]! / 2).toBeCloseTo(0, 9);
    // The stopgap may not outlive the bake that makes it needless: on the day the bake has the plan's height,
    // this fails, and the constant and this test go.
    const plan = ROOM_PLANS.living!.boxes.find((x) => x.name === 'armchair')!;
    expect(CHAIR_BAKED_HEIGHT).not.toBe(plan.size[1]);
    expect(CHAIR_BAKED_HEIGHT).toBeLessThan(plan.size[1]);
  });
});
