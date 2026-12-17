import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type * as THREE from 'three';
import { drapeDeep, drapesDrawn } from '../src/world/rooms/drapes';
import { buildLivingRoom } from '../src/world/rooms/living';
import { ROOM_SIZE, roomPlan } from '../src/world/rooms/plan';
import { roomSettings } from '../src/world/rooms/roomSettings';
import { broadDrawn, clothDrawn, planDrawn } from '../src/world/rooms/windowDrawn';

// The drapes' head gathered in pleats from its top edge (Decisions (1022) point 3, (1039) point 2 and (1043)
// point 4; curtain.folds.head.pleats), behind two words. THE PAIR DRAWS AS PUSHED on this branch (Decisions
// (1062) and (1065)): on true and both true. With both false the left drape alone is pleated, to the last number
// as on ca00fb18 (Decision (1051): R2); with on false no row moves from 8fa3f86e. What the mesh itself holds of the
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
// The drape past the window as the left's pair, by the lead's bars of Decision (1062) as far as the mesh holds
// them: P1 (no wedge: a dying crease keeps its width while it loses its depth), P2 (the crease's floor over its
// face within 0.10 of the left's), P4 (the top edge falls alike on both, to 0.5 mm), P5 (the left drape, and the
// right from the row at 0.75 of its height down, corner for corner as ca00fb18; no corner, triangle or call
// more). P3 (the pitches) is a number to tell and P6 is the eye: neither is judged here.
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
  type Cloth = { at: number[]; says: number[]; keeps: number[]; triangles: number; drawCalls: number };
  const cloth = (on: boolean, both = true): Cloth => {
    const was = word.on;
    const wasBoth = word.both;
    word.on = on;
    word.both = both;
    try {
      const room = buildLivingRoom(plan);
      const g = (room.group.getObjectByName('drapes (stand-in)') as THREE.Mesh).geometry;
      const out = { at: Array.from(g.getAttribute('position').array as Float32Array), says: Array.from(g.getAttribute('color').array as Float32Array), keeps: Array.from(g.getAttribute('uv').array as Float32Array), triangles: room.triangles, drawCalls: room.drawCalls };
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

  it('the pair draws as pushed: both words on, the left at the numbers of its third drawing', () => {
    // Restated by the lead's word twice: this line read "off as pushed" until Decision (1051) point 3 (a), and
    // "on for the left drape alone" (both false, deepPast 0.35) until Decisions (1065) and (1067), which keep
    // the pair on as pushed on this branch alone and take the lighter step. One word for High, Medium and Low:
    // the cloth is laid the same at every level.
    expect(P).toEqual({ on: true, both: true, pitch: 0.047, dip: 0.0055, deep: 0.8, deepPast: 0.7, crease: 3, toFold: 2, creasePast: 1.5, tail: 0.27 });
    // The drape past the window: a whole number of pleats to a fold, a softer power, a tail inside the step.
    expect(Number.isInteger(P.toFold)).toBe(true);
    expect(P.toFold).toBeGreaterThanOrEqual(2);
    expect(P.creasePast).toBeGreaterThanOrEqual(1);
    expect(P.creasePast).toBeLessThanOrEqual(P.crease);
    expect(P.tail).toBeGreaterThan(c.cloth.second.crease[0]);
    expect(P.tail).toBeLessThan(c.cloth.second.crease[1]);
    // The pleat's crease is narrower than the head's own under the band.
    expect(P.crease).toBeGreaterThanOrEqual(H.crease);
    // The dip is the one the lead named for the third drawing (Decision (1043) point 4 (a)); nowhere 0.02 m.
    expect(P.dip).toBe(0.0055);
    expect(P.dip).toBeGreaterThanOrEqual(0.004);
    expect(P.dip).toBeLessThanOrEqual(0.01);
    expect(P.deep).toBeGreaterThan(0);
    expect(P.deep).toBeLessThanOrEqual(1);
    // The drape past the window: one value of deep under 0.8 (Decision (1043) point 4 (b), R1). It stood at 0.35
    // with the power of 3; with the softer power it stands at 0.7, where the crease's floor meets P2 (below).
    expect(P.deepPast).toBeGreaterThan(0);
    expect(P.deepPast).toBeLessThan(0.8);
    expect(hung.length).toBe(2);
  });

  // The cloth's three sums: where each corner stands, what it says, and its row's share.
  const sums = (k: Cloth): [number, number, number] => {
    let a = 0;
    let s = 0;
    let u = 0;
    for (let i = 0; i < k.at.length; i++) a += k.at[i]! * ((i % 7) + 1);
    for (let i = 0; i < k.says.length; i++) s += k.says[i]! * ((i % 5) + 1);
    for (let i = 0; i < k.keeps.length; i++) u += k.keeps[i]! * ((i % 3) + 1);
    return [a, s, u];
  };

  it('off by its word the cloth is as it stood on 8fa3f86e, corner for corner: no row moves', () => {
    // MEASURED on 8fa3f86e itself before this word was written, and again on this text with the word off. The
    // third sum (the rows' shares) was MEASURED on ca00fb18 with the word off, and is the same here.
    const off = cloth(false);
    expect(off.at.length / 3).toBe(6600);
    expect(sums(off)).toEqual([85162.03167759703, 35184.57393039763, 12346.134448051453]);
    expect(off.triangles).toBe(49461);
    expect(off.drawCalls).toBe(53);
    // And the second word changes nothing while the first is off.
    expect(sums(cloth(false, false))).toEqual(sums(off));
  });

  it('with its second word off the cloth is ca00fb18 to the last number', () => {
    // MEASURED on ca00fb18 itself (this text put by, that head's own text run by the same sums), and again on
    // this text with the second word off: the three sums are the same to the last digit.
    const left = cloth(true, false);
    expect(left.at.length / 3).toBe(6600);
    expect(sums(left)).toEqual([85139.11790362948, 36423.62489382923, 12594.020947217941]);
    expect(left.triangles).toBe(49461);
    expect(left.drawCalls).toBe(53);
    // The pair as pushed is another cloth: its sums are its own.
    expect(sums(cloth(true, true))).not.toEqual(sums(left));
  });

  it('on by its word adds no corner, no triangle and no draw call; touches nothing under the band on the left drape, and nothing from the row at 0.75 down on the right (P5)', () => {
    // RESTATED by the lead's word (Decision (1062), question 2 and bar P5): this line read "touches nothing under
    // the band" for both drapes. The drape past the window may change in its upper 0.62 m: its creases inside a
    // fold run on under the band and die by the row at 0.875 of its height. From the row at 0.75 down no corner
    // of it moves, and the left drape's bound is as it stood.
    const off = cloth(false);
    const on = cloth(true);
    expect(on.at.length).toBe(off.at.length);
    expect(on.triangles).toBe(off.triangles);
    expect(on.drawCalls).toBe(off.drawCalls);
    let under = 0;
    let changed = 0;
    for (let i = 0; i < off.at.length; i += 3) {
      const d = hung.find((h) => corner(off.at, i).along <= h.to + 1e-5)!;
      const band = bandOf(d);
      expect(on.says[i + 1]).toBe(off.says[i + 1]);
      if (off.says[i + 1]! <= (d === hung[0] ? 1 - 2 * band : 0.75) + 1e-6) {
        under++;
        for (let k = 0; k < 3; k++) {
          expect(on.at[i + k]).toBe(off.at[i + k]);
          expect(on.says[i + k]).toBe(off.says[i + k]);
        }
      } else if (on.at[i] !== off.at[i] || on.at[i + 1] !== off.at[i + 1] || on.at[i + 2] !== off.at[i + 2] || on.says[i] !== off.says[i]) changed++;
    }
    expect(under).toBeGreaterThan(5000);
    expect(changed).toBeGreaterThan(500);
    // The right drape's upper part: the row at 0.75 stands 0.621 m under the top (the plan's 0.62 m was this
    // number rounded, told to the lead as 1.25 mm over), and the lowest corner that changes stands on the row at
    // 0.875, 0.311 m under the top (checked below: the changed corners are counted over the row at 0.75 alone,
    // and the row at 0.875 is the lowest row there).
    expect((1 - 0.75) * (hung[1]!.top - hung[1]!.bottom)).toBeCloseTo(0.62125, 6);
    expect((1 - 0.875) * (hung[1]!.top - hung[1]!.bottom)).toBeLessThan(0.62 / 2 + 0.001);
    // Under the band the right drape's form does not move at all: only what the shade is told.
    let told = 0;
    for (let i = 0; i < off.at.length; i += 3) {
      const d = hung.find((h) => corner(off.at, i).along <= h.to + 1e-5)!;
      if (d !== hung[1] || off.says[i + 1]! > 1 - 2 * bandOf(d) + 1e-6 || off.says[i + 1]! <= 0.75 + 1e-6) continue;
      for (let k = 0; k < 3; k++) expect(on.at[i + k]).toBe(off.at[i + k]);
      if (on.says[i] !== off.says[i] || on.says[i + 2] !== off.says[i + 2]) told++;
    }
    expect(told).toBeGreaterThan(20);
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

  it('gathers each drape in a whole number of pleats, at one pitch on the left and two to a fold on the right; 9 to 12 creases on the left, from the first row under the edge', () => {
    // RESTATED for the pair (Decisions (1062) question 1 and (1065)): the right drape took the left's pitch
    // across its folds (12 pleats) while it was laid alone; as the left's pair it takes two pleats to each of
    // its five folds on the fold's own columns, so its pleats are as broad as its folds give and not all alike.
    const on = cloth(true);
    const counts = hung.map((d) => {
      const paired = d === hung[1];
      const top = row(on, d, 1);
      const foot = row(on, d, 1 - bandOf(d));
      const pleats = paired ? ((top.length - 1) / F.steps) * P.toFold : Math.max(1, Math.round((d.to - d.from) / P.pitch));
      // The band's two rows stand on the cloth's own columns; every pleat takes a whole number of columns, so a
      // crease lies on a column at each end and between two pleats. On the left every pleat is as wide as every
      // other; on the right every pleat takes the same number of its fold's columns.
      expect(top.length).toBe(foot.length);
      const wide = (d.to - d.from) / pleats;
      const body = row(on, d, 0.75);
      for (const r of [top, foot]) {
        for (let i = 1; i < r.length; i++) expect(r[i]!.along).toBeGreaterThan(r[i - 1]!.along);
        const lows = r.filter((q) => q.said < 1e-5);
        expect(lows.length).toBe(pleats + 1);
        if (!paired) lows.forEach((q, k) => expect(q.along).toBeCloseTo(d.from + k * wide, 4));
        else {
          // A crease on every boundary of two folds and on the middle column of each: the columns stand where
          // the head's own stood (no column laid anew), every fifth one a crease.
          expect(r.length).toBe(body.length);
          r.forEach((q, i) => expect(q.said < 1e-5).toBe(i % (F.steps / P.toFold) === 0));
          const off = row(cloth(false), d, r === top ? 1 : 1 - bandOf(d));
          r.forEach((q, i) => expect(q.along).toBe(off[i]!.along));
          // P3, a number to tell and no stop: the narrowest and the broadest pleat, and the mean over the left's.
          const widths = lows.slice(1).map((q, k) => q.along - lows[k]!.along);
          expect(Math.min(...widths)).toBeGreaterThan(0.04);
          expect(Math.max(...widths)).toBeLessThan(0.07);
          expect(wide / ((hung[0]!.to - hung[0]!.from) / 10)).toBeGreaterThan(1.15);
          expect(wide / ((hung[0]!.to - hung[0]!.from) / 10)).toBeLessThan(1.25);
        }
        // Both rows carry the same creases, from the first row under the edge (H4 (c) and (d)).
        expect(creases(r)).toBe(pleats - 1);
        // No flat part: every corner of the band says the pleat's own depth.
        for (const q of r) expect(q.deep).toBeCloseTo(d === hung[0] ? P.deep : P.deepPast, 6);
        // And each pleat has a column that stands well out of its crease.
        for (let k = 0; k < pleats; k++) expect(Math.max(...r.filter((q) => q.along > lows[k]!.along && q.along < lows[k + 1]!.along).map((q) => q.said))).toBeGreaterThan(0.9);
      }
      // No pleat has fewer than four of the cloth's columns.
      expect(Math.floor((top.length - 1) / pleats)).toBeGreaterThanOrEqual(4);
      return pleats;
    });
    // The left drape: 10 pleats, so 9 creases between them and one at each end. The right: two to a fold, 10.
    expect(counts).toEqual([10, 10]);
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
    // P4: the same fall on both in the mesh, to 0.5 mm, by the centiles and by the deepest corner.
    expect(Math.abs(falls[1]! - falls[0]!)).toBeLessThan(0.0005);
    const deepest = hung.map((d) => d.top - Math.min(...row(on, d, 1).map((q) => q.y)));
    expect(Math.abs(deepest[1]! - deepest[0]!)).toBeLessThan(0.0005);
  });

  it('P2: the crease\'s floor over its face in the band, right within 0.10 of the left\'s, by the shade\'s own rule', () => {
    // The shade as the cloth's program reads it: cloth = ridge - (ridge - valley) * depth * shade, where the
    // shade leaves the valley by a power on the first drape and between two fixed shares on the second.
    const on = cloth(true);
    const S = c.cloth;
    const shade = (d: (typeof hung)[number], said: number): number => {
      if (d === hung[0]) return 1 - Math.exp(S.curve * Math.log(Math.max(said, 1e-9)));
      const e = Math.min(1, Math.max(0, (said - S.second.crease[0]) / (S.second.crease[1] - S.second.crease[0])));
      return 1 - e * e * (3 - 2 * e);
    };
    const lit = (d: (typeof hung)[number], q: { said: number; deep: number }): number => S.ridge - (S.ridge - S.valley) * q.deep * shade(d, q.said);
    const ratios = hung.map((d) => {
      const foot = row(on, d, 1 - bandOf(d));
      const floor = Math.min(...foot.map((q) => lit(d, q)));
      const face = Math.max(...foot.map((q) => lit(d, q)));
      return floor / face;
    });
    // MEASURED: 0.23 on the left, 0.32 on the right. The margin is thin and is told so on the sheet.
    expect(ratios[0]!).toBeGreaterThan(0.2);
    expect(ratios[0]!).toBeLessThan(0.26);
    expect(Math.abs(ratios[1]! - ratios[0]!)).toBeLessThan(0.1);
  });

  it('P1: a crease inside a fold of the right drape dies by its depth, evenly, and keeps its width; nothing darker than the foot', () => {
    const on = cloth(true);
    const d = hung[1]!;
    const S = c.cloth;
    const dark = (q: { said: number; deep: number }): number => {
      const e = Math.min(1, Math.max(0, (q.said - S.second.crease[0]) / (S.second.crease[1] - S.second.crease[0])));
      return q.deep * (1 - e * e * (3 - 2 * e));
    };
    const highs = [...new Set(on.says.filter((_, i) => i % 3 === 1))].sort((p, q) => q - p);
    // The rows from the band's foot down: the foot, the row under it, the row where the crease is gone.
    const foot = highs.findIndex((h) => Math.abs(h - (1 - bandOf(d))) < 1e-6);
    expect(foot).toBeGreaterThan(0);
    const rows = [highs[foot]!, highs[foot + 1]!, highs[foot + 2]!].map((h) => row(on, d, h));
    expect(highs[foot + 2]!).toBeCloseTo(0.875, 6);
    let read = 0;
    for (let i = F.steps / P.toFold; i < rows[0]!.length - 1; i += F.steps) {
      read++;
      const depths = rows.map((r) => dark(r[i]!));
      // The depth: whole at the foot, falling row by row, by the height (even: the share lost between two rows
      // is the share of the way between them), gone on the third.
      expect(depths[0]!).toBeCloseTo(P.deepPast, 6);
      expect(depths[1]!).toBeLessThan(depths[0]!);
      expect(depths[1]!).toBeGreaterThan(0);
      expect(depths[2]!).toBe(0);
      const way = (highs[foot + 1]! - highs[foot + 2]!) / (highs[foot]! - highs[foot + 2]!);
      expect(rows[1]![i]!.deep / P.deepPast).toBeCloseTo(way, 6);
      // The width: where the dark stands at half the crease's own, read on the straight line to the corner on
      // each side, in metres. The row under the foot keeps it within a quarter (P1).
      const half = (r: (typeof rows)[number], side: number): number => {
        const a = dark(r[i]!);
        const b = dark(r[i + side]!);
        expect(b).toBeLessThan(a / 2);
        return (Math.abs(r[i + side]!.along - r[i]!.along) * (a / 2)) / (a - b);
      };
      const widths = [0, 1].map((k) => half(rows[k]!, -1) + half(rows[k]!, 1));
      expect(widths[1]! / widths[0]!).toBeGreaterThan(0.75);
      expect(widths[1]! / widths[0]!).toBeLessThan(1.25);
      // The crease keeps its column: the same place along the wall on each row, to a millimetre and a half
      // (the fold's own columns lean a little by height).
      expect(Math.abs(rows[1]![i]!.along - rows[0]![i]!.along)).toBeLessThan(0.004);
    }
    // One such crease to a fold: five.
    expect(read).toBe(5);
    // THE FLOOR (Decision (1065)), which the left's own creases meet and which stands under P1: never darker
    // than at the foot. Read on the crease's own corner and the one on each side of it, on each of the three
    // rows: none is darker than the crease at the foot. (The fold's own crease on a fold's boundary is deeper,
    // as it is with the word off, and is no part of this.)
    for (const r of rows) for (let i = F.steps / P.toFold; i < r.length - 1; i += F.steps) for (const q of [r[i - 1]!, r[i]!, r[i + 1]!]) expect(dark(q)).toBeLessThanOrEqual(P.deepPast + 1e-9);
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
    // The left drape's columns are laid anew in the band; the paired drape keeps its own.
    expect(text).toContain('const a = pleated && !paired && inBand ? d.from + ((d.to - d.from) * gather(i)) / pleats : starts[row]![f]! + (starts[row]![f + 1]! - starts[row]![f]!) * t;');
    expect(text.split('const paired = pleated && which === 1;').length - 1).toBe(1);
  });
});
