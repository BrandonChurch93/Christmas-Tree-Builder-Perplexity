// The living room's baked light: the sheet's layout holds every piece apart, and the sheets that ship were baked
// from the plan the page draws and stay inside the size the lead gave them.
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { ROOM_PLANS, ROOM_SIZE } from '../src/world/rooms/plan';
import { drapeDeep, drapesDrawn, drapesOf } from '../src/world/rooms/drapes';
import { DRAPE_REGION, LIGHT_REGIONS, SHEET_GAP, lightKey, lightSheet } from '../src/world/rooms/lightSheet';
import { LIVING_LIGHT, LIVING_LIGHT_KEY, LIVING_LIGHT_SIZE, LIVING_TREE_ROUND } from '../src/world/rooms/livingLight';
import { buildLivingRoom, drapeRoundShare } from '../src/world/rooms/living';
import * as THREE from 'three';
import { roomSettings } from '../src/world/rooms/roomSettings';
import { broadDrawn, clothDrawn, planDrawn } from '../src/world/rooms/windowDrawn';

/** The lead's number for the living room's light sheets, all together, bytes (brief 3, ruled again at the first load's measure). */
const LIGHT_BUDGET = 4_000_000;

/** Two of these read the rule's room over the first set: the hang of the drapes and the second drape's share of the
 * rest light. The window's word and the broader drape's are on since Decision (813), so those two run with both set
 * off for their length and back after. The room as drawn with the words on, over the second set, is read in
 * tests/room-light-near.test.ts. */
const ruleRoom = (run: () => void) => (): void => {
  const words = [roomSettings.living.windowNearer as { on: boolean }, roomSettings.living.curtain.broad as { on: boolean }];
  const was = words.map((w) => w.on);
  for (const w of words) w.on = false;
  try {
    run();
  } finally {
    for (const [i, w] of words.entries()) w.on = was[i]!;
  }
};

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
    // the tree's sheet is; lose it and the folds stand black again, lose the share and the far third burns. Across
    // the cloth it is even on both drapes; by height the first drape's takes the bake's fall (the next test) and
    // the second's stays level.
    expect(block).toContain('+ eT * uSheetRange.y * gain.y * uTreeCol * uTree * rakeT * uPlaceKeeps.z * uClothRest.x');
    expect(block).toContain('+ uClothRest.y * (first ? 1.0 : uClothRound) * fall * uTreeCol * uTreeBounce * gain.y * uTree * cloth;');
    expect(cloth.cloth.direct).toBeGreaterThan(0);
    expect(cloth.cloth.direct).toBeLessThanOrEqual(1);
    expect(cloth.cloth.rest).toBeGreaterThan(0);
    expect(text2).toContain('uClothRest: { value: new THREE.Vector2(c.cloth.direct, c.cloth.rest) }');
  });

  it('hangs the drapes in folds laid unlike by rule and no chance, inside the depth the bake knows, and shades them by what the cloth itself says', ruleRoom(() => {
    // Folds, three drawings, the third kept (pipeline/rooms/drape-light.md). The cloth at the hero lens read as
    // even ribs with a sheen: every fold one width, one depth and one dark from head to foot. Now each fold has
    // its own width, depth and lean by its number, others at the head than at the foot, and the shade is told by
    // the mesh where a place stands in its fold. The bake is not touched: it knows a drape as slices of the
    // greatest depth, and the cloth must lie inside them.
    const plan = ROOM_PLANS.living!;
    const c = roomSettings.living.curtain;
    const F = c.folds;
    const H = F.head;
    const cloth = (): { at: number[]; says: number[]; leans: number[]; iron: number[]; thread: number[] } => {
      const room = buildLivingRoom(plan);
      let found: THREE.Mesh | undefined;
      let rod: THREE.Mesh | undefined;
      room.group.traverse((o) => { if (o.name === 'drapes (stand-in)') found = o as THREE.Mesh; if (o.name === 'drape rod and rings') rod = o as THREE.Mesh; });
      expect(found).toBeDefined();
      expect(rod).toBeDefined();
      const g = found!.geometry;
      const u = (found!.material as THREE.ShaderMaterial).uniforms.uThread!.value as THREE.Vector4;
      const out = {
        at: Array.from(g.getAttribute('position').array as Float32Array),
        says: Array.from(g.getAttribute('color').array as Float32Array),
        leans: Array.from(g.getAttribute('normal').array as Float32Array),
        iron: Array.from(rod!.geometry.getAttribute('position').array as Float32Array),
        thread: u.toArray(),
      };
      room.dispose();
      return out;
    };
    const first = cloth();
    // By rule and no chance: built twice, the same cloth to the last number; and the builder calls for none.
    const again = cloth();
    expect(again.at).toEqual(first.at);
    expect(again.says).toEqual(first.says);
    const text = readFileSync(join(__dirname, '..', 'src', 'world', 'rooms', 'living.ts'), 'utf8');
    const block = text.slice(text.indexOf('// Drapes on a rod with rings'), text.indexOf('// The rings the drape hangs by'));
    expect(block.length).toBeGreaterThan(1000);
    expect(block).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    expect(block).toContain('hash01(f, which, salt) * (1 - s) + hash01(f, which, salt + 10) * s');
    // Each drape has as many folds as its span holds at the settings' width, each fold so many steps and rows.
    const hung = drapesOf(plan, c);
    expect(hung.length).toBe(2);
    const folds = hung.map((d) => Math.max(2, Math.round((d.to - d.from) / c.fold)));
    // The head by the approved's form (Decision (162)) lays two more rows in each drape, one where the band
    // begins and one a band's height under it: the count follows the form (it was F.rows alone before the head).
    const rows = F.rows + (H.on ? 2 : 0);
    expect(first.at.length / 9).toBe(folds.reduce((sum, n) => sum + n, 0) * F.steps * rows * 2);
    // Inside the hang: no corner of the cloth nearer the wall than the cloth hangs flat, none farther off it than
    // the share (stand) of the depth the bake's slices have at that place, and none outside its drape's span.
    const wall = hung[0]!.wall;
    expect(hung[1]!.wall).toBe(wall);
    let deepest = 0;
    for (let i = 0; i < first.at.length; i += 3) {
      const x = first.at[i]! + plan.tree[0];
      const z = first.at[i + 2]! + plan.tree[1];
      const along = wall === 'back' ? x : z;
      const into = wall === 'back' ? z : wall === 'left' ? x : ROOM_SIZE.width - x;
      const d = hung.find((h) => along >= h.from - 1e-6 && along <= h.to + 1e-6);
      expect(d, `along ${along}`).toBeDefined();
      const most = c.proud[0] + 0.012 + (drapeDeep(plan, c, wall, along) - c.proud[0] - 0.012) * F.stand;
      expect(into).toBeGreaterThanOrEqual(c.proud[0] + 0.012 - 1e-5);
      expect(into).toBeLessThanOrEqual(most + 1e-5);
      expect(first.at[i + 1]!).toBeGreaterThanOrEqual(d!.bottom - 1e-6);
      expect(first.at[i + 1]!).toBeLessThanOrEqual(d!.top + 1e-6);
      deepest = Math.max(deepest, into);
    }
    expect(F.stand).toBeGreaterThan(0);
    expect(F.stand).toBeLessThanOrEqual(1);
    expect(deepest).toBeLessThan(c.deep);
    // The folds are unlike: of the widths at the foot of the broader drape no two are the same, and the widest
    // is over half as wide again as the narrowest.
    const widths = (row: number): number[] => {
      const d = hung[0]!;
      const at: number[] = [];
      // The first drape's first row of triangles: the first corner of every step's first triangle, and the last.
      for (let f = 0; f <= folds[0]!; f++) {
        const step = Math.min(folds[0]! * F.steps - 1, f * F.steps);
        const corner = (row * folds[0]! * F.steps + step) * 18 + (f === folds[0]! ? 3 : 0);
        const a = [first.at[corner]! + plan.tree[0], first.at[corner + 2]! + plan.tree[1]];
        at.push(wall === 'back' ? a[0]! : a[1]!);
      }
      at.sort((p, q) => p - q);
      expect(at[0]!).toBeCloseTo(d.from, 5);
      expect(at[at.length - 1]!).toBeCloseTo(d.to, 5);
      return at.slice(1).map((v, i) => v - at[i]!);
    };
    const foot = widths(0);
    expect(foot.length).toBe(folds[0]!);
    for (const w of foot) expect(w).toBeGreaterThan(0);
    expect(new Set(foot.map((w) => w.toFixed(4))).size).toBe(foot.length);
    expect(Math.max(...foot) / Math.min(...foot)).toBeGreaterThan(1.5);
    // And no fold runs at one width from foot to head: the top row's widths are others.
    const head = widths(F.rows - 1);
    expect(head.some((w, i) => Math.abs(w - foot[i]!) > 0.002)).toBe(true);
    // What the cloth says at each corner: where it stands in its fold's shade (0 to 1), how high it hangs (0 to
    // 1) and how deep its fold is against the deepest (never over 1, never flat). With the head on, never flat
    // holds up to where the pleats begin (head.from): above it the band and the panel are flat by their form,
    // and their own lines stand further down. With the head off it holds on the whole cloth, as it did.
    const never = (says: number[], upTo: number): void => {
      for (let i = 0; i < says.length; i += 3) {
        expect(says[i]!).toBeGreaterThanOrEqual(-1e-6);
        expect(says[i]!).toBeLessThanOrEqual(1 + 1e-6);
        expect(says[i + 1]!).toBeGreaterThanOrEqual(0);
        expect(says[i + 1]!).toBeLessThanOrEqual(1);
        if (says[i + 1]! <= upTo + 1e-6) expect(says[i + 2]!).toBeGreaterThanOrEqual(1 - F.shallow - 1e-6);
        else expect(says[i + 2]!).toBeGreaterThanOrEqual(0);
        expect(says[i + 2]!).toBeLessThanOrEqual(1 + 1e-6);
      }
    };
    never(first.says, H.on ? H.from : 1);
    expect(F.shallow).toBeLessThan(1);
    expect(F.few).toBeGreaterThanOrEqual(1);
    expect(F.wander).toBeGreaterThanOrEqual(0);
    expect(F.wander).toBeLessThanOrEqual(1);
    // The shade's top stands toward the tree, on the side the plan puts the tree, by less than half a fold.
    expect(F.toLight).toBeGreaterThanOrEqual(0);
    expect(F.toLight).toBeLessThan(0.5);
    expect(block).toContain("const toTree = (d.from + d.to) / 2 > (o.wall === 'back' ? plan.tree[0] : plan.tree[1]) ? -1 : 1;");
    expect(block).toContain('const top = 0.5 + toTree * F.toLight;');
    // The shader shades by those words and by nothing of the place along the wall: a ridge takes the settings'
    // ridge, the deepest fold's valley keeps the settings' valley, and one curve leads between. One set for both
    // drapes: the room hands the two numbers as they stand, with no drape's name on them.
    const shader = text.slice(text.indexOf('if (uBaked > 0.5 && uKind == 12 && uDrapePiece >= 0.0) {'));
    expect(shader).toContain('float cloth = uClothFold.x - (uClothFold.x - uCloth.y) * vTint.b * (1.0 - pow(clamp(vTint.r, 0.0, 1.0), uClothFold.y));');
    expect(text).not.toContain('uDrapeFold');
    expect(text).toContain('uClothFold: { value: new THREE.Vector2(c.cloth.ridge, c.cloth.curve) }');
    expect(c.cloth.valley).toBeGreaterThanOrEqual(0);
    expect(c.cloth.valley).toBeLessThan(c.cloth.ridge);
    expect(c.cloth.curve).toBeGreaterThan(0);
    // No weave: it was drawn once (drawing 1), read as a plaid at the hero lens, and is left out.
    expect(text).not.toContain('uLinen');

    // THE HEAD, by the approved room's form (Decision (162), three drawings, the third kept). Each line below
    // holds with the head on, as the settings stand.
    expect(H.on).toBe(true);
    const span = (d: { top: number; bottom: number }): number => d.top - d.bottom;
    const corner = (at: number[], i: number): { along: number; into: number; y: number; d: (typeof hung)[number] } => {
      const x = at[i]! + plan.tree[0];
      const z = at[i + 2]! + plan.tree[1];
      const along = wall === 'back' ? x : z;
      return { along, into: wall === 'back' ? z : wall === 'left' ? x : ROOM_SIZE.width - x, y: at[i + 1]!, d: hung.find((h) => along >= h.from - 1e-6 && along <= h.to + 1e-6)! };
    };
    // The cloth does not rise and its foot does not move: its highest corner stands at the drape's top and its
    // lowest at the drape's bottom, where they stood with the rings.
    for (const d of hung) {
      const ys: number[] = [];
      for (let i = 0; i < first.at.length; i += 3) if (corner(first.at, i).d === d) ys.push(first.at[i + 1]!);
      expect(Math.max(...ys)).toBeCloseTo(d.top, 5);
      expect(Math.min(...ys)).toBeCloseTo(d.bottom, 5);
    }
    // The rod is hidden by the cloth: it comes down under the cloth's level top edge (by more than its own
    // thickness, so its top is covered), it lies against the wall, and every corner of the band stands before
    // the rod's front. The rod's place is inside the depth the bake knows at the tree's end, the least there is.
    expect(H.over).toBeGreaterThan(c.rod[0]);
    expect(H.over).toBeLessThan(H.band);
    const rodFront = H.rod + c.rod[0];
    const least = Math.min(...hung.map((d) => Math.min(drapeDeep(plan, c, wall, d.from), drapeDeep(plan, c, wall, d.to))));
    expect(rodFront + H.clear).toBeLessThanOrEqual(c.proud[0] + 0.012 + (least - c.proud[0] - 0.012) * F.stand);
    let ironTop = -Infinity;
    for (let i = 0; i < first.iron.length; i += 3) ironTop = Math.max(ironTop, first.iron[i + 1]!);
    expect(ironTop).toBeLessThan(hung[0]!.top);
    let inBand = 0;
    for (let i = 0; i < first.at.length; i += 3) {
      const k = corner(first.at, i);
      const band = H.band / span(k.d);
      if (first.says[i + 1]! < 1 - band - 1e-6) continue;
      inBand++;
      expect(k.into).toBeGreaterThanOrEqual(rodFront + H.clear - 1e-5);
      // The band is flat with small pinches: it keeps no more than the share (flat) of a fold's depth, in what
      // it says and in how far it stands before the rod. Restated for the pleats' own number alone (Decisions
      // (1022) H7 and (1051) point 3 (b)): where a drape's band is gathered in pleats (head.pleats) a crease says
      // the pleat's own depth and nothing else; how far the band stands is still held by flat, pleats or none.
      const gathered = H.pleats.on && (H.pleats.both || k.d === hung[0]);
      if (gathered) expect(first.says[i + 2]!).toBeCloseTo(k.d === hung[0] ? H.pleats.deep : H.pleats.deepPast, 6);
      else expect(first.says[i + 2]!).toBeLessThanOrEqual(H.flat + 1e-6);
      const most = c.proud[0] + 0.012 + (drapeDeep(plan, c, wall, k.along) - c.proud[0] - 0.012) * F.stand;
      expect(k.into - (rodFront + H.clear)).toBeLessThanOrEqual(H.flat * Math.max(0, most - rodFront - H.clear) + 1e-5);
    }
    expect(inBand).toBeGreaterThan(0);
    expect(H.flat).toBeGreaterThan(0);
    expect(H.flat).toBeLessThan(0.5);
    // The pleats: from head.from up the crease grows narrower by one power, the same on the form and on what
    // the shade is told, and the fold keeps its own depth (no number of the shade is the head's own).
    expect(H.from).toBeGreaterThan(0);
    expect(H.from).toBeLessThan(1 - (2 * H.band) / span(hung[0]!));
    expect(H.crease).toBeGreaterThanOrEqual(1);
    expect(block).toContain('const crease = 1 + (H.crease - 1) * n0 * n0 * (3 - 2 * n0);');
    expect(block).toContain('(1 - pow(1 - wave, crease))');
    expect(block).toContain('const lit = H.on ? 1 - pow(1 - told, crease) : told;');
    // No ring is drawn with the head on.
    expect(text).toContain('for (let r = 0; r < (H.on ? 0 : c.rings); r++) {');

    // THE PANEL at the window's end of the left drape: at the row where the pleats end and above it, a run of
    // corners that say no fold at all and hang flat, ending at the drape's window edge, about the share of the
    // width the settings name (within one fold's mean width); the other drape has none.
    expect(H.panel.on).toBe(true);
    expect(H.panel.wide[1]).toBe(0);
    const flatRun = (d: (typeof hung)[number]): number[] => {
      const run: number[] = [];
      for (let i = 0; i < first.at.length; i += 3) {
        const k = corner(first.at, i);
        if (k.d !== d || Math.abs(first.says[i + 1]! - (1 - (2 * H.band) / span(d))) > 1e-5) continue;
        if (first.says[i + 2]! < 1e-6) {
          run.push(k.along);
          expect(k.into).toBeCloseTo(c.proud[0] + 0.012, 5);
        }
      }
      return run;
    };
    const run = flatRun(hung[0]!);
    expect(run.length).toBeGreaterThan(0);
    expect(Math.max(...run)).toBeCloseTo(hung[0]!.to, 5);
    const wide = Math.max(...run) - Math.min(...run);
    expect(Math.abs(wide - H.panel.wide[0] * (hung[0]!.to - hung[0]!.from))).toBeLessThan((hung[0]!.to - hung[0]!.from) / folds[0]!);
    expect(flatRun(hung[1]!).length).toBe(0);

    // The switches. Each is set, the room built, and set back; the settings are as they stood after.
    const sha = (a: number[]): string => createHash('sha256').update(Buffer.from(new Float32Array(a).buffer)).digest('hex').slice(0, 16);
    const below = (o: { at: number[]; says: number[] }, share: number): number[] => {
      const out: number[] = [];
      for (let i = 0; i < o.at.length; i += 3) if (o.says[i + 1]! <= share + 1e-6) out.push(o.at[i]!, o.at[i + 1]!, o.at[i + 2]!, o.says[i]!, o.says[i + 1]!, o.says[i + 2]!);
      return out;
    };
    let noPanel: ReturnType<typeof cloth>;
    let rings: ReturnType<typeof cloth>;
    let paint: ReturnType<typeof cloth>;
    const set = H as unknown as { on: boolean; panel: { on: boolean } };
    // Restated when the rod's iron went on by default (Decision (948) point 6): the way back to 1679afe is the
    // head off and the iron off, both by their words, so the rod of that commit is asked for with the iron off,
    // and its rings are counted against the rod in its paint (tests/room-rod-iron.test.ts holds the iron).
    const iron = roomSettings.living.curtain.iron as { on: boolean };
    const ironWas = iron.on;
    try {
      set.panel.on = false;
      noPanel = cloth();
      set.panel.on = true;
      iron.on = false;
      paint = cloth();
      set.on = false;
      rings = cloth();
    } finally {
      set.panel.on = true;
      set.on = true;
      iron.on = ironWas;
    }
    // The panel touches nothing under where the pleats begin: the folds of the body are as they were.
    expect(noPanel.at.length).toBe(first.at.length);
    expect(below(noPanel, H.from)).toEqual(below(first, H.from));
    expect(noPanel.at).not.toEqual(first.at);
    // The head off is the way back: the cloth and the iron of 1679afe to the last corner (the hashes are of that
    // commit's own corners, what they say, their normals, and the rod with its rings), the old count, and never
    // flat on the whole cloth.
    expect(rings.at.length / 9).toBe(folds.reduce((sum, n) => sum + n, 0) * F.steps * F.rows * 2);
    expect(sha(rings.at)).toBe('e14142a088fc14f7');
    expect(sha(rings.says)).toBe('675897084280f206');
    expect(sha(rings.leans)).toBe('6987ad05d39f7ed7');
    expect(sha(rings.iron)).toBe('45be8fd7b7a148ff');
    never(rings.says, 1);
    // With the rings each drape has so many, each a round of eight short rods of five sides; the head has none.
    expect((rings.iron.length - paint.iron.length) / 9).toBe(hung.length * c.rings * 8 * 20);
    // The head moves nothing from the middle of the cloth down (the old gathers began at folds.gather): the
    // foot is where it was.
    expect(below(first, F.gather)).toEqual(below(rings, F.gather));

    // THE THREAD: drawn, not kept on (Decision (162) point 5). It stays in the code behind its switch: the
    // cloth's own tone by its place along the wall and up it, never by the picture's pixels, and at the switch
    // off the room hands the shader no strength.
    expect(c.thread.on).toBe(false);
    expect(first.thread).toEqual([c.thread.mark[0], c.thread.mark[1], c.thread.mark[2], 0]);
    expect(text).toContain('uThread: { value: new THREE.Vector4(c.thread.mark[0], c.thread.mark[1], c.thread.mark[2], c.thread.on ? c.thread.strength : 0) }');
    const yarn = shader.slice(shader.indexOf('if (uThread.w > 0.0) {'), shader.indexOf('shade = 1.0;', shader.indexOf('if (uThread.w > 0.0) {')));
    expect(yarn.length).toBeGreaterThan(200);
    expect(yarn).toContain('vnoise(vec2(along / uThread.y, p.y / uThread.x))');
    expect(yarn).not.toMatch(/gl_FragCoord|uTime|uLampAt|uFireAt|uTreeAt/);
    expect(c.thread.strength).toBeGreaterThan(0);
    expect(c.thread.strength).toBeLessThanOrEqual(0.14);
  }));

  it('sets the head\'s rows to the body\'s mean of the fold\'s shade, lets the first drape\'s rest light fall by height as the bake says, and puts one tone on each drape', () => {
    const text = readFileSync(join(__dirname, '..', 'src', 'world', 'rooms', 'living.ts'), 'utf8');
    const from = text.indexOf('if (uBaked > 0.5 && uKind == 12 && uDrapePiece >= 0.0) {');
    const block = text.slice(from, text.indexOf('shade = 1.0;', from));
    const c = roomSettings.living.curtain;
    const H = c.folds.head;
    // The head: the share comes with the mesh (the cloth's own form, no number of the settings) and stands on the
    // fold's shade alone, once.
    expect(block).toContain('cloth *= vUv.x;');
    const drawn = block.split('\n').filter((line) => !line.trim().startsWith('//')).join('\n');
    expect([...drawn.matchAll(/vUv/g)].length).toBe(1);
    const room = buildLivingRoom(ROOM_PLANS.living!);
    let found: THREE.Mesh | undefined;
    room.group.traverse((o) => { if (o.name === 'drapes (stand-in)') found = o as THREE.Mesh; });
    expect(found).toBeDefined();
    const says = found!.geometry.getAttribute('color').array as Float32Array;
    const keeps = found!.geometry.getAttribute('uv').array as Float32Array;
    expect(keeps.length / 2).toBe(says.length / 3);
    const headRows = new Set<number>();
    const shares = new Set<number>();
    let least = 1;
    for (let i = 0; i < says.length / 3; i++) {
      const height = says[i * 3 + 1]!;
      const share = keeps[i * 2]!;
      // In the body the share is 1, to the last number: no row of the body is touched.
      if (height <= H.from) expect(share).toBe(1);
      else { headRows.add(height); shares.add(share); least = Math.min(least, share); }
      expect(share).toBeGreaterThan(0.5);
      expect(share).toBeLessThan(1.05);
    }
    // Above the body one share a row and a drape, and the head does lose light by it.
    expect(headRows.size).toBeGreaterThan(1);
    expect(shares.size).toBeGreaterThan(1);
    expect(shares.size).toBeLessThanOrEqual(2 * headRows.size);
    // The head does lose light by it. A BOUND RESTATED BY THE LEAD'S WORD (Decision (1051) point 3 (c)), not a
    // line that passed as it stood. With the pleats off the bound of 0.8 stays and is still run, just below. With
    // the pleats on a crease takes itself the light the band's share took before (the left band's share is 0.669
    // off and 0.886 on), so the least share is then a row's under the band, 0.8091, and the bound reads 0.85.
    const P = H.pleats as { on: boolean; both: boolean };
    expect(least).toBeLessThan(P.on ? 0.85 : 0.8);
    const wasOn = P.on;
    P.on = false;
    let plain: THREE.Mesh | undefined;
    let roomOff: ReturnType<typeof buildLivingRoom> | undefined;
    try {
      roomOff = buildLivingRoom(ROOM_PLANS.living!);
      roomOff.group.traverse((o) => { if (o.name === 'drapes (stand-in)') plain = o as THREE.Mesh; });
    } finally {
      P.on = wasOn;
    }
    expect(plain).toBeDefined();
    const saysOff = plain!.geometry.getAttribute('color').array as Float32Array;
    const keepsOff = plain!.geometry.getAttribute('uv').array as Float32Array;
    expect(saysOff.length).toBe(says.length);
    let leastOff = 1;
    for (let i = 0; i < saysOff.length / 3; i++) if (saysOff[i * 3 + 1]! > H.from) leastOff = Math.min(leastOff, keepsOff[i * 2]!);
    expect(leastOff).toBeLessThan(0.8);
    // Two lines that hold the substance with the pleats on (the same decision). Both read the cloth's own corners
    // and the shader's own rule for the fold's shade; no picture is drawn here.
    const plan = ROOM_PLANS.living!;
    const near = roomSettings.living.windowNearer;
    const drawn2 = clothDrawn(c, near);
    const hung = drapesDrawn(planDrawn(plan, near), drawn2, broadDrawn(c.broad, near));
    const wall = hung[0]!.wall;
    const place = (at: Float32Array, i: number): { along: number; into: number } => {
      const x = at[i * 3]! + plan.tree[0];
      const z = at[i * 3 + 2]! + plan.tree[1];
      return { along: wall === 'back' ? x : z, into: wall === 'back' ? z : wall === 'left' ? x : ROOM_SIZE.width - x };
    };
    const at = found!.geometry.getAttribute('position').array as Float32Array;
    const atOff = plain!.geometry.getAttribute('position').array as Float32Array;
    // 1. Where the pleats lie on the left drape alone, the drape past the window carries the same shares as with
    // the pleats off, in its head and in its body, to the last number. NOT RUN while the pair draws as pushed
    // (both true, Decision (1065)): its sense is then held by tests/room-drape-pleats.test.ts, which sets the
    // second word off and reads the cloth's three sums, the shares among them, against ca00fb18's own.
    if (P.on && !P.both) {
      const past = hung[1]!;
      let seen = 0;
      for (let i = 0; i < says.length / 3; i++) {
        const along = place(atOff, i).along;
        if (along < past.from - 1e-5 || along > past.to + 1e-5) continue;
        seen++;
        expect(keeps[i * 2]).toBe(keepsOff[i * 2]);
      }
      expect(seen).toBeGreaterThan(2000);
    }
    // 2. The left drape's head is no lighter with the pleats than without: each row above the body, its share
    // times its own mean of the fold's shade along the cloth, on over off, within 0.99 to 1.01 (the lead's bar H5;
    // MEASURED at the hero lens too: 0.998 lit and 0.999 with the lamps out on the drape whole).
    const S = drawn2.cloth;
    const rowLight = (pos: Float32Array, said: Float32Array, kept: Float32Array, high: number): number => {
      const row = new Map<string, { along: number; into: number; said: number; deep: number; keep: number }>();
      for (let i = 0; i < said.length / 3; i++) {
        if (Math.abs(said[i * 3 + 1]! - high) > 1e-6) continue;
        const q = place(pos, i);
        if (q.along < hung[0]!.from - 1e-5 || q.along > hung[0]!.to + 1e-5) continue;
        row.set(q.along.toFixed(5), { ...q, said: said[i * 3]!, deep: said[i * 3 + 2]!, keep: kept[i * 2]! });
      }
      const r = [...row.values()].sort((p, q) => p.along - q.along);
      let sum = 0;
      let wide = 0;
      for (let i = 0; i + 1 < r.length; i++) {
        const w = Math.sqrt((r[i + 1]!.along - r[i]!.along) * (r[i + 1]!.along - r[i]!.along) + (r[i + 1]!.into - r[i]!.into) * (r[i + 1]!.into - r[i]!.into));
        for (let k = 0; k < 4; k++) {
          const t = (k + 0.5) / 4;
          const v = Math.min(1, Math.max(0, r[i]!.said + (r[i + 1]!.said - r[i]!.said) * t));
          sum += (w / 4) * (S.ridge - (S.ridge - S.valley) * (r[i]!.deep + (r[i + 1]!.deep - r[i]!.deep) * t) * (1 - Math.pow(v, S.curve)));
        }
        wide += w;
      }
      expect(r.length).toBeGreaterThan(20);
      return (r[0]!.keep * sum) / wide;
    };
    let headLit = 0;
    for (const high of headRows) {
      const on = rowLight(at, says, keeps, high);
      const off = rowLight(atOff, saysOff, keepsOff, high);
      expect(on / off).toBeGreaterThan(0.99);
      expect(on / off).toBeLessThan(1.01);
      headLit++;
    }
    expect(headLit).toBeGreaterThanOrEqual(4);
    roomOff!.dispose();
    // The rest light by height: the first drape's alone, read off the tree's sheet on that drape's own face (ten
    // rows of three places), over the mean of the ten, so its mean on the face stays; the second's stays 1.
    expect(block).toContain('float fall = 1.0;\n    if (first) {');
    expect(block).toContain('texture2D(uSheetTree, (faceSheet + faceSize * vec2((float(k) + 0.5) / 3.0, (float(j) + 0.5) / 10.0)) / uSheetSide)');
    expect(block).toContain('fall = here * 10.0 / max(rows, 0.000001);');
    expect([...block.matchAll(/\bfall\b = /g)].length).toBe(2);
    expect([...block.matchAll(/texture2D\(uSheetTree/g)].length).toBe(2);
    // The tone: one factor a drape on all its light, no state's number in it.
    expect(block).toContain('lit *= first ? uClothTone.x : uClothTone.y;');
    expect([...drawn.matchAll(/uClothTone/g)].length).toBe(2);
    expect(text).toContain('uClothTone: { value: new THREE.Vector2(c.cloth.tone[0], c.cloth.tone[1]) }');
    expect(c.cloth.tone).toEqual([1.07, 0.9]);
    room.dispose();
  });

  it('gives the second drape the bake\'s own share of the rest light, and the pack stops on a bake without the measure layer', ruleRoom(() => {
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
    // The fold's shade has three numbers of its own (valley, ridge, curve); none of them is the second drape's.
    // Since Decision (813) point 7 the second drape has numbers of its own beside them (second: its crease, the
    // lamps' two shares, and what its far end keeps of all its other light, the rest light with it). The share
    // above is still the bake's and no number of ours, and it is what that drape takes at its end over the glass;
    // toward its far end the cloth keeps less of it, by the approved room and not by the bake. That departure is
    // named in pipeline/rooms/README.md and held by tests/room-right-drape.test.ts.
    expect(Object.keys(roomSettings.living.curtain.cloth)).toEqual(['away', 'valley', 'ridge', 'curve', 'near', 'direct', 'rest', 'tone', 'second']);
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
  }));

  it('ships sheets baked from the plan the page draws, inside their size', () => {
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

  it('bakes the armchair\'s box at the height the plan draws it: no part of the plan stands apart from the bake', () => {
    // Up to the bake b20 the sheets had the chair's box 0.80 m high under a chair drawn 0.91 m high, and a stopgap in
    // lightSheet.ts held the sheet to the baked height. The stopgap went with the bake that has the plan's height.
    const chair = ROOM_PLANS.living!.boxes.find((x) => x.name === 'armchair')!;
    const n = (v: number): string => v.toFixed(3);
    const baked = LIVING_LIGHT_KEY.split('|');
    expect(baked.filter((part) => part.startsWith('armchair:'))).toEqual([`armchair:${chair.size.map(n).join(',')}@${chair.at.map(n).join(',')}`]);
    // The chair's four sides on the sheet stand as high as the box, and its top lies at the box's top.
    const sheet = lightSheet(ROOM_PLANS.living!);
    const top = chair.at[1] + chair.size[1] / 2;
    for (const name of ['chair west', 'chair east', 'chair north', 'chair south']) {
      const g = sheet.regions.find((x) => x.name === name)!;
      expect(g.v[1], name).toBeCloseTo(chair.size[1], 9);
      expect(g.at[1], name).toBeCloseTo(top - chair.size[1], 9);
    }
    expect(sheet.regions.find((x) => x.name === 'chair top')!.at[1]).toBeCloseTo(top, 9);
    // The word that held the sheet to the old height is gone from the source.
    const text = readFileSync(join(__dirname, '..', 'src', 'world', 'rooms', 'lightSheet.ts'), 'utf8');
    expect(text).not.toContain('CHAIR_BAKED_HEIGHT');
  });

  it('bakes the armchair as the page draws it, inside the plan\'s box: the floor under it and beside it takes light', () => {
    // Up to the bake b22 the chair stood in the bake as the plan's whole box, 1.2 m square and closed to the floor,
    // under a chair drawn 0.84 m square, turned, on feet: every layer of the floor read 0 inside the box, so the
    // rug's end under the chair was black (Decision (665) point 4). The room file now holds the drawn chair.
    const set = roomSettings.living.armchair;
    const n = (v: number): string => v.toFixed(3);
    const baked = LIVING_LIGHT_KEY.split('|');
    expect(baked.filter((part) => part.startsWith('armchair as drawn:'))).toEqual([`armchair as drawn:${[set.own[0], set.own[1], set.turn, set.place[0], set.place[1], set.foot].map(n).join(',')}`]);
    // The room file takes the three drawn meshes, and the bake leaves the plan's box out where it has them.
    const tool = readFileSync(join(__dirname, '..', 'tools', 'room-bake.mjs'), 'utf8');
    expect(tool).toContain("{ 'armchair feet': 'feet', 'armchair leather': 'leather', 'armchair throw (stand-in)': 'throw' }");
    const bake = readFileSync(join(__dirname, '..', 'pipeline', 'rooms', 'bake_room.py'), 'utf8');
    expect(bake).toContain('if b["name"] == "armchair" and as_drawn:\n        continue');
    // The chair's five pieces of the sheet stay on the box's planes and stand in no ray's way.
    for (const word of ['visible_shadow', 'visible_diffuse', 'visible_glossy', 'visible_transmission']) expect(bake, word).toContain(`chair_sheet.${word} = False`);
    // So the box's planes must hold all of the drawn chair: no corner of it comes through a piece of the sheet.
    const plan = ROOM_PLANS.living!;
    const box = plan.boxes.find((x) => x.name === 'armchair')!;
    const room = buildLivingRoom(plan);
    let corners = 0;
    room.group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.geometry || !o.name.startsWith('armchair')) return;
      const at = mesh.geometry.getAttribute('position');
      for (let i = 0; i < at.count; i++) {
        const p = [at.getX(i) + plan.tree[0], at.getY(i), at.getZ(i) + plan.tree[1]];
        for (const k of [0, 1, 2]) {
          expect(p[k]!, `${o.name} corner ${i} axis ${k}`).toBeGreaterThanOrEqual(box.at[k]! - box.size[k]! / 2);
          expect(p[k]!, `${o.name} corner ${i} axis ${k}`).toBeLessThanOrEqual(box.at[k]! + box.size[k]! / 2);
        }
        corners += 1;
      }
    });
    room.dispose();
    expect(corners).toBeGreaterThan(10000);
  });
});
