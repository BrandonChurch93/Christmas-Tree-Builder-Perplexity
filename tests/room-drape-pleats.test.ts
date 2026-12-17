import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type * as THREE from 'three';
import { drapeDeep, drapesDrawn } from '../src/world/rooms/drapes';
import { buildLivingRoom } from '../src/world/rooms/living';
import { ROOM_SIZE, roomPlan } from '../src/world/rooms/plan';
import { roomSettings } from '../src/world/rooms/roomSettings';
import { broadDrawn, clothDrawn, planDrawn } from '../src/world/rooms/windowDrawn';

// The drapes' head gathered in pleats from its top edge (Decisions (1022) point 3, (1039) point 2 and (1043)
// point 4; curtain.folds.head.pleats), behind a word that is on for the left drape alone (Decision (1051): R2). What the mesh itself holds of the
// lead's bars H2 to H4: no corner, triangle or draw call more and no line of the shader's text; the cloth before
// the rod and inside the depth the bake knows; the top edge falls by the dip and nowhere 0.02 m; 9 to 12 creases
// on the left drape from the first row under the edge, and no flat part. No picture is drawn here. The lead's bar
// of 6 to 10 mm for the edge is read on the picture, not here: at the hero lens the edge's fall reads greater
// than the mesh's own, since a pleat's standing off the wall shows in the edge too. MEASURED by the band's scale
// of 1.57 mm a pixel: 10.8 mm at a dip of 0.0085 m (the first two drawings, over the bar) and 8.3 mm at 0.0055 m
// (the third, inside it), where the mesh's own height falls 5 mm. This file does not stand for that reading.
// The drape past the window takes a lighter crease (deepPast): at the left drape's depth its creases drew as hard
// dark slits, since that drape's shade leaves its valleys by a steeper step. And one word more (both) lays the
// pleats on the left drape alone.
describe('the drapes\' head in pleats, behind a word', () => {
  const plan = roomPlan('living');
  const set = roomSettings.living;
  const near = set.windowNearer;
  const c = clothDrawn(set.curtain, near);
  const F = c.folds;
  const H = F.head;
  const P = H.pleats;
  const word = set.curtain.folds.head.pleats as { on: boolean; both: boolean };
  const hung = drapesDrawn(planDrawn(plan, near), c, broadDrawn(set.curtain.broad, near));
  const wall = hung[0]!.wall;
  type Cloth = { at: number[]; says: number[]; triangles: number; drawCalls: number };
  const cloth = (on: boolean, both = true): Cloth => {
    const was = word.on;
    const wasBoth = word.both;
    word.on = on;
    word.both = both;
    try {
      const room = buildLivingRoom(plan);
      const g = (room.group.getObjectByName('drapes (stand-in)') as THREE.Mesh).geometry;
      const out = { at: Array.from(g.getAttribute('position').array as Float32Array), says: Array.from(g.getAttribute('color').array as Float32Array), triangles: room.triangles, drawCalls: room.drawCalls };
      room.dispose();
      return out;
    } finally {
      word.on = was;
      word.both = wasBoth;
    }
  };
  // A corner of the cloth: how far along the wall, how far off it, how high.
  const corner = (at: number[], i: number): { along: number; into: number; y: number } => {
    const x = at[i]! + plan.tree[0];
    const z = at[i + 2]! + plan.tree[1];
    return { along: wall === 'back' ? x : z, into: wall === 'back' ? z : wall === 'left' ? x : ROOM_SIZE.width - x, y: at[i + 1]! };
  };
  // One row of one drape, by the height its corners say, from the drape's beginning to its end, each place once.
  const row = (k: Cloth, d: (typeof hung)[number], high: number): { along: number; into: number; y: number; said: number; deep: number }[] => {
    const seen = new Map<string, { along: number; into: number; y: number; said: number; deep: number }>();
    for (let i = 0; i < k.at.length; i += 3) {
      if (Math.abs(k.says[i + 1]! - high) > 1e-6) continue;
      const q = corner(k.at, i);
      if (q.along < d.from - 1e-5 || q.along > d.to + 1e-5) continue;
      seen.set(q.along.toFixed(5), { ...q, said: k.says[i]!, deep: k.says[i + 2]! });
    }
    return [...seen.values()].sort((p, q) => p.along - q.along);
  };
  const bandOf = (d: (typeof hung)[number]): number => H.band / (d.top - d.bottom);
  // The creases of a row: its ends, and every place between that says less than both its neighbours.
  const creases = (r: { said: number }[]): number => {
    let n = 0;
    for (let i = 1; i + 1 < r.length; i++) if (r[i]!.said < r[i - 1]!.said - 1e-6 && r[i]!.said < r[i + 1]!.said - 1e-6) n++;
    return n;
  };

  it('is on as pushed for the left drape alone, at the numbers of its third drawing', () => {
    // Restated by the lead's word (Decision (1051) point 3 (a)): this line read "off as pushed" until the word
    // was ruled on. One word for High, Medium and Low: the cloth is laid the same at every level.
    expect(P).toEqual({ on: true, both: false, pitch: 0.047, dip: 0.0055, deep: 0.8, deepPast: 0.35, crease: 3 });
    // The pleat's crease is narrower than the head's own under the band.
    expect(P.crease).toBeGreaterThanOrEqual(H.crease);
    // The dip is the one the lead named for the third drawing (Decision (1043) point 4 (a)); nowhere 0.02 m.
    expect(P.dip).toBe(0.0055);
    expect(P.dip).toBeGreaterThanOrEqual(0.004);
    expect(P.dip).toBeLessThanOrEqual(0.01);
    expect(P.deep).toBeGreaterThan(0);
    expect(P.deep).toBeLessThanOrEqual(1);
    // The drape past the window: one value of deep under 0.8 (Decision (1043) point 4 (b), R1).
    expect(P.deepPast).toBeGreaterThan(0);
    expect(P.deepPast).toBeLessThan(0.8);
    expect(hung.length).toBe(2);
  });

  it('off by its word the cloth is as it stood on 8fa3f86e, corner for corner', () => {
    // MEASURED on 8fa3f86e itself before this word was written, and again on this text with the word off.
    const off = cloth(false);
    let a = 0;
    let s = 0;
    for (let i = 0; i < off.at.length; i++) a += off.at[i]! * ((i % 7) + 1);
    for (let i = 0; i < off.says.length; i++) s += off.says[i]! * ((i % 5) + 1);
    expect(off.at.length / 3).toBe(6600);
    expect(a).toBe(85162.03167759703);
    expect(s).toBe(35184.57393039763);
    expect(off.triangles).toBe(49461);
    expect(off.drawCalls).toBe(53);
  });

  it('on by its word adds no corner, no triangle and no draw call, and touches nothing under the band', () => {
    const off = cloth(false);
    const on = cloth(true);
    expect(on.at.length).toBe(off.at.length);
    expect(on.triangles).toBe(off.triangles);
    expect(on.drawCalls).toBe(off.drawCalls);
    let under = 0;
    let changed = 0;
    for (let i = 0; i < off.at.length; i += 3) {
      const band = bandOf(hung.find((d) => corner(off.at, i).along <= d.to + 1e-5)!);
      expect(on.says[i + 1]).toBe(off.says[i + 1]);
      if (off.says[i + 1]! <= 1 - 2 * band + 1e-6) {
        under++;
        for (let k = 0; k < 3; k++) {
          expect(on.at[i + k]).toBe(off.at[i + k]);
          expect(on.says[i + k]).toBe(off.says[i + k]);
        }
      } else if (on.at[i] !== off.at[i] || on.at[i + 1] !== off.at[i + 1] || on.at[i + 2] !== off.at[i + 2] || on.says[i] !== off.says[i]) changed++;
    }
    expect(under).toBeGreaterThan(5000);
    expect(changed).toBeGreaterThan(500);
  });

  it('with its second word off lays the pleats on the left drape alone: the drape past the window corner for corner as off', () => {
    const off = cloth(false);
    const both = cloth(true, true);
    const left = cloth(true, false);
    expect(left.at.length).toBe(off.at.length);
    expect(left.triangles).toBe(off.triangles);
    expect(left.drawCalls).toBe(off.drawCalls);
    const second = hung[1]!;
    let past = 0;
    let first = 0;
    let moved = 0;
    for (let i = 0; i < off.at.length; i += 3) {
      const along = corner(off.at, i).along;
      if (along >= second.from - 1e-5 && along <= second.to + 1e-5) {
        past++;
        for (let k = 0; k < 3; k++) {
          expect(left.at[i + k]).toBe(off.at[i + k]);
          expect(left.says[i + k]).toBe(off.says[i + k]);
        }
      } else {
        first++;
        for (let k = 0; k < 3; k++) {
          expect(left.at[i + k]).toBe(both.at[i + k]);
          expect(left.says[i + k]).toBe(both.says[i + k]);
        }
        if (left.at[i + 1] !== off.at[i + 1] || left.says[i] !== off.says[i]) moved++;
      }
    }
    expect(past).toBeGreaterThan(2000);
    expect(first).toBeGreaterThan(2000);
    expect(moved).toBeGreaterThan(200);
  });

  it('gathers each drape in a whole number of pleats at one pitch, 9 to 12 creases on the left, from the first row under the edge', () => {
    const on = cloth(true);
    const counts = hung.map((d) => {
      const pleats = Math.max(1, Math.round((d.to - d.from) / P.pitch));
      const top = row(on, d, 1);
      const foot = row(on, d, 1 - bandOf(d));
      // The band's two rows stand on the cloth's own columns; every pleat is as wide as every other and takes a
      // whole number of columns, so a crease lies on a column at each end and between two pleats.
      expect(top.length).toBe(foot.length);
      const wide = (d.to - d.from) / pleats;
      for (const r of [top, foot]) {
        for (let i = 1; i < r.length; i++) expect(r[i]!.along).toBeGreaterThan(r[i - 1]!.along);
        const lows = r.filter((q) => q.said < 1e-5);
        expect(lows.length).toBe(pleats + 1);
        lows.forEach((q, k) => expect(q.along).toBeCloseTo(d.from + k * wide, 4));
        // Both rows carry the same creases, from the first row under the edge (H4 (c) and (d)).
        expect(creases(r)).toBe(pleats - 1);
        // No flat part: every corner of the band says the pleat's own depth.
        for (const q of r) expect(q.deep).toBeCloseTo(d === hung[0] ? P.deep : P.deepPast, 6);
        // And each pleat has a column that stands well out of its crease.
        for (let k = 0; k < pleats; k++) expect(Math.max(...r.filter((q) => q.along > d.from + k * wide && q.along < d.from + (k + 1) * wide).map((q) => q.said))).toBeGreaterThan(0.9);
      }
      // No pleat has fewer than four of the cloth's columns.
      expect(Math.floor((top.length - 1) / pleats)).toBeGreaterThanOrEqual(4);
      return pleats;
    });
    // The left drape: 10 pleats, so 9 creases between them and one at each end. The right: the same pitch.
    expect(counts).toEqual([10, 12]);
    expect(counts[0]! - 1).toBeGreaterThanOrEqual(9);
    expect(counts[0]! + 1).toBeLessThanOrEqual(12);
  });

  it('lets the top edge fall in each crease by the dip, nowhere 0.02 m; the lead\'s 6 to 10 mm is read on the picture', () => {
    const on = cloth(true);
    const falls: number[] = [];
    for (const d of hung) {
      const top = row(on, d, 1);
      const ys = top.map((q) => q.y);
      // A pleat's top stays where the cloth's top stood; the foot does not move.
      expect(Math.max(...ys)).toBeLessThanOrEqual(d.top + 1e-6);
      expect(d.top - Math.max(...ys)).toBeLessThan(0.001);
      expect(d.top - Math.min(...ys)).toBeLessThanOrEqual(P.dip + 1e-6);
      expect(d.top - Math.min(...ys)).toBeLessThan(0.02);
      // The edge as it is laid, a straight line from corner to corner, read at 2000 places along the drape,
      // in height alone (no lens: the picture's reading is another and is told on the sheet).
      const fine: number[] = [];
      for (let k = 0; k < 2000; k++) {
        const t = (k / 1999) * (top.length - 1);
        const i = Math.min(top.length - 2, Math.floor(t));
        fine.push(top[i]!.y + (top[i + 1]!.y - top[i]!.y) * (t - i));
      }
      fine.sort((p, q) => p - q);
      const fall = fine[Math.round(0.95 * 1999)]! - fine[Math.round(0.05 * 1999)]!;
      falls.push(fall);
      // The mesh's own fall between its 5th and 95th centile is most of the dip and never more than it.
      expect(fall).toBeGreaterThanOrEqual(0.8 * P.dip);
      expect(fall).toBeLessThanOrEqual(P.dip + 1e-6);
    }
    // MEASURED on this text: the left drape's edge falls 5.0 mm so in the mesh's own height. On the picture, at
    // the hero lens, the same edge reads 8.3 mm: that reading is the lead's bar and is told on the sheet.
    expect(falls[0]!).toBeGreaterThan(0.0047);
    expect(falls[0]!).toBeLessThan(0.0053);
  });

  it('keeps the cloth before the rod and inside the depth the bake knows, and the rod under the lowest crease', () => {
    const on = cloth(true);
    const rodFront = H.rod + c.rod[0];
    for (const d of hung) {
      for (const high of [1, 1 - bandOf(d)]) {
        for (const q of row(on, d, high)) {
          const most = c.proud[0] + 0.012 + (drapeDeep(plan, c, wall, q.along) - c.proud[0] - 0.012) * F.stand;
          expect(q.into).toBeGreaterThanOrEqual(Math.min(most, rodFront + H.clear) - 1e-5);
          expect(q.into).toBeLessThanOrEqual(Math.max(most, rodFront + H.clear) + 1e-5);
          expect(q.into).toBeLessThan(drapeDeep(plan, c, wall, q.along) + 1e-5);
        }
      }
      // The rod's top lies under the lowest crease by 0.02 m and more (H3).
      expect(d.top - P.dip - (d.top - H.over + c.rod[0])).toBeGreaterThanOrEqual(0.019);
    }
  });

  it('adds no line to the shader\'s text and no constant to the cloth\'s program', () => {
    const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
    const shader = text.slice(text.indexOf('precision highp float;'), text.indexOf('const OUTSIDE = '));
    expect(shader.length).toBeGreaterThan(10000);
    expect(shader).not.toMatch(/PLEAT|pleated|head\.pleats/);
    expect(text).not.toMatch(/DRAPE_PLEAT|uPleat/);
    // The pleats are laid where the cloth is laid, by the cloth's own columns.
    expect(text.split('const pleated = H.on && P.on && (P.both || which === 0);').length - 1).toBe(1);
    expect(text).toContain('const a = pleated && inBand ? d.from + ((d.to - d.from) * gather(i)) / pleats : starts[row]![f]! + (starts[row]![f + 1]! - starts[row]![f]!) * t;');
  });
});
