import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import type { ShotsFile } from '../src/film/cut';
import { buildTimeline } from '../src/film/timeline';
import { createBlockout } from '../src/scenes/blockout';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { wallChecks, wallWords } from '../src/scenes/framingChecks';
import { firstView } from '../src/scenes/themes';
import { placeInFilmFrame } from '../src/film/cameras';
import { TOUCH, backsOnto, between, hiddenFor, openedFor, pastFront, runs, sidesBehind, wallsAgainst } from '../src/scenes/walls';
import { ROOM_SIZE, inPlan, inWorld, roomPlan, wallPieces, type RoomPlan } from '../src/world/rooms/plan';

const config = raw as unknown as Config;
const tl = buildTimeline(shots as unknown as ShotsFile, config);
const plan = roomPlan('living');
/** A point of the plan in the world, by the plan's own call: the room may be turned about the trunk (row 37). */
const w = (x: number, y: number, z: number): [number, number, number] => inWorld(plan, [x, y, z]) as [number, number, number];

describe('the walls and the lens', () => {
  it('says which sides the lens stands behind, and that the front is open', () => {
    expect(sidesBehind(plan, w(2, 1.2, 3))).toEqual([]);
    expect(sidesBehind(plan, w(-0.5, 1.2, 3))).toEqual(['left']);
    expect(sidesBehind(plan, w(ROOM_SIZE.width + 0.5, 1.2, -1))).toEqual(['back', 'right']);
    expect(sidesBehind(plan, w(2, ROOM_SIZE.height + 1, 2))).toEqual(['ceiling']);
    expect(sidesBehind(plan, w(2, 1.2, ROOM_SIZE.depth + 3))).toEqual([]);
    expect(pastFront(plan, w(2, 1.2, ROOM_SIZE.depth + 3))).toBe(true);
    expect(pastFront(plan, w(2, 1.2, 3))).toBe(false);
  });

  it('takes out every piece of a wall the lens stands behind, its views and what backs onto it, and nothing else', () => {
    expect(openedFor(plan, w(2, 1.2, 3))).toEqual([]);
    const gone = openedFor(plan, w(-1, 1.2, 3));
    const leftPieces = wallPieces(plan).filter((p) => p.name.startsWith('left wall')).map((p) => p.name);
    expect(leftPieces.length).toBeGreaterThan(0);
    for (const n of leftPieces) expect(gone).toContain(n);
    for (const n of gone) {
      const box = plan.boxes.find((b) => b.name === n);
      // A thing that goes with the left wall backs onto it.
      if (box) expect(backsOnto(box)).toContain('left');
      else expect(n.startsWith('left wall') || plan.openings.some((o) => o.wall === 'left' && n === `${o.name} view`)).toBe(true);
    }
    expect(gone.some((n) => n.startsWith('right wall') || n.startsWith('back wall') || n === 'floor' || n === 'ceiling')).toBe(false);
  });

  it('takes a thing out with the wall it backs onto: in a corner, the wall its longer side lies along', () => {
    // The left bookcase fills the corner of the left wall and the back one, 2.69 m along the back wall and 0.4 m
    // along the left one: it backs onto the back wall. The right one and the hearth stand against the back wall alone.
    const corner = plan.boxes.find((b) => b.name === 'bookshelf left')!;
    expect([corner.size[0], corner.size[2]]).toEqual([2.69, 0.4]);
    expect(corner.at[0] - corner.size[0] / 2).toBeLessThanOrEqual(TOUCH);
    expect(corner.at[2] - corner.size[2] / 2).toBeLessThanOrEqual(TOUCH);
    expect(wallsAgainst(corner)).toEqual(['back', 'left']);
    expect(backsOnto(corner)).toEqual(['back']);
    expect(backsOnto(plan.boxes.find((b) => b.name === 'bookshelf right')!)).toEqual(['back']);
    expect(backsOnto(plan.boxes.find((b) => b.name === 'armchair')!)).toEqual([]);
    // The rule on boxes of its own: one wall touched, that wall; a corner, the wall of the longer side; a square corner, both.
    const at = (sx: number, sz: number, x: number, z: number): { size: [number, number, number]; at: [number, number, number] } => ({ size: [sx, 1, sz], at: [x, 0.5, z] });
    expect(backsOnto(at(1, 0.4, 2, 0.2))).toEqual(['back']);
    expect(backsOnto(at(0.4, 1, 0.2, 2))).toEqual(['left']);
    expect(backsOnto(at(0.4, 1, ROOM_SIZE.width - 0.2, 2))).toEqual(['right']);
    expect(backsOnto(at(0.4, 1, 0.2, 0.5))).toEqual(['left']);
    expect(backsOnto(at(1, 0.4, ROOM_SIZE.width - 0.5, 0.2))).toEqual(['back']);
    expect(backsOnto(at(0.5, 0.5, 0.25, 0.25))).toEqual(['back', 'left']);
    expect(backsOnto(at(1, 1, 2, 2))).toEqual([]);
    // Behind the left wall alone: the bookcase stays, against the back wall.
    expect(openedFor(plan, w(-1, 1.2, 3))).not.toContain('bookshelf left');
    // Behind the back wall alone: it would turn its whole back to the lens, and goes with what else backs onto that wall.
    const back = openedFor(plan, w(2, 1.2, -1));
    expect(back).toContain('bookshelf left');
    expect(back).toContain('bookshelf right');
    expect(back).toContain('hearth');
    // Behind both: it goes.
    expect(openedFor(plan, w(-1, 1.2, -1))).toContain('bookshelf left');
    // A flat thing on the floor never goes with a wall.
    for (const b of plan.boxes.filter((x) => x.flat)) for (const lens of [w(-1, 1.2, 3), w(2, 1.2, -1), w(-1, 1.2, -1)]) expect(openedFor(plan, lens)).not.toContain(b.name);
  });

  it('keeps the left bookcase of the living room in the 327 frames the rule took it out of, changes nothing else in the film, and never shows its open end', () => {
    // The rule as it stood before the lead's decisions 203 and 205: every thing within TOUCH of an opened wall went with it.
    const lo = (b: { size: readonly number[]; at: readonly number[] }, i: number): number => b.at[i]! - b.size[i]! / 2;
    const hi = (b: { size: readonly number[]; at: readonly number[] }, i: number): number => b.at[i]! + b.size[i]! / 2;
    const openedBefore = (p: RoomPlan, eye: [number, number, number]): string[] => {
      const names = new Set<string>();
      for (const side of sidesBehind(p, eye)) {
        if (side === 'ceiling') { names.add('ceiling'); continue; }
        for (const q of wallPieces(p)) if (q.name.startsWith(`${side} wall`)) names.add(q.name);
        for (const o of p.openings) if (o.wall === side) names.add(`${o.name} view`);
        for (const b of p.boxes) {
          const against = side === 'back' ? lo(b, 2) <= TOUCH : side === 'left' ? lo(b, 0) <= TOUCH : hi(b, 0) >= ROOM_SIZE.width - TOUCH;
          if (against && !b.flat) names.add(b.name);
        }
      }
      return [...names];
    };
    const film = createFilmDriver(config, tl);
    const aspect = config.formats.hd.width / config.formats.hd.height;
    for (const k of ['preview', 'uhd'] as const) expect(config.formats[k].width / config.formats[k].height).toBeCloseTo(aspect, 9);
    const kept: number[] = [];
    let nearest = { metres: Infinity, frame: -1 };
    let spare = { share: Infinity, frame: -1 };
    for (let f = 0; f < tl.frames; f += 1) {
      const at = film(f / config.film.fps);
      const p = roomPlan(at.moment.room.room);
      const eye = at.camera.position as [number, number, number];
      const things = new Set(p.boxes.map((x) => x.name));
      const before = openedBefore(p, eye);
      if (at.subject) for (const n of [...between(p, eye, at.subject, at.moment.room.switches), ...between(p, eye, at.camera.target, at.moment.room.switches)]) if (things.has(n) && !before.includes(n)) before.push(n);
      const now = hiddenFor(p, eye, at.camera.target, at.subject, at.moment.room.switches);
      if ([...now].sort().join('|') === [...before].sort().join('|')) continue;
      // (a), (b): where the two differ, the one thing kept is the left bookcase of the living room, and all else is as before.
      expect(at.moment.room.room, `frame ${f}`).toBe('living');
      expect(before, `frame ${f}`).toContain('bookshelf left');
      expect([...now].sort(), `frame ${f}`).toEqual(before.filter((n) => n !== 'bookshelf left').sort());
      kept.push(f);
      // (c): it does not stand between the lens and what the shot looks at, and the lens is not in it.
      const b = p.boxes.find((x) => x.name === 'bookshelf left')!;
      expect(between(p, eye, at.camera.target, at.moment.room.switches), `frame ${f}`).not.toContain('bookshelf left');
      if (at.subject) expect(between(p, eye, at.subject, at.moment.room.switches), `frame ${f}`).not.toContain('bookshelf left');
      const e = inPlan(p, eye);
      const metres = Math.hypot(...[0, 1, 2].map((i) => Math.max(lo(b, i) - e[i]!, 0, e[i]! - hi(b, i))));
      if (metres < nearest.metres) nearest = { metres, frame: f };
      // (d): its end at the opened wall, which the wall covered, is outside the frame: all four corners before the lens and past the frame's left edge.
      const corners = [[lo(b, 1), lo(b, 2)], [hi(b, 1), lo(b, 2)], [lo(b, 1), hi(b, 2)], [hi(b, 1), hi(b, 2)]].map(([y, z]) => placeInFilmFrame(at.camera, aspect, inWorld(p, [lo(b, 0), y!, z!]) as [number, number, number]));
      for (const c of corners) {
        expect(c, `frame ${f}`).not.toBeNull();
        expect(c!.x, `frame ${f}`).toBeLessThan(0);
        if (-c!.x < spare.share) spare = { share: -c!.x, frame: f };
      }
    }
    // (a): the 327 frames, S03, S07 and S20 with S21, in which the lens stands outside the left wall's line. They
    // were 360 with eight of S11 before the hero's share was raised (the lead's ruling of 10:46 AM MT, Dec 14): the
    // hero's place stands nearer the tree and so farther inside the wall, and the moves that start or end on it
    // spend fewer frames outside.
    expect(runs(kept)).toEqual([[240, 302], [600, 643], [1820, 2039]]);
    expect(kept.length).toBe(327);
    // And no frame of the film stands behind the back wall alone, where the bookcase goes with the wall it backs onto.
    expect(openedFor(plan, w(2, 1.2, -1))).toContain('bookshelf left');
    // (c): the lens comes no nearer to it than 2.10 m, on frame 240.
    expect(nearest.frame).toBe(240);
    expect(nearest.metres).toBeGreaterThan(2.1);
    expect(nearest.metres).toBeLessThan(2.11);
    // (d): the least spare at the frame's edge is 5.0 percent of the frame's width (48 of 960 pixels), on frame 240.
    expect(spare.frame).toBe(240);
    expect(spare.share).toBeGreaterThan(0.05);
    expect(spare.share).toBeLessThan(0.051);
  });

  it('finds what lies on the line from the lens to a point, and nothing on a clear line', () => {
    expect(between(plan, w(-1, 1.2, 3), w(plan.tree[0], 1.2, plan.tree[1]))).toContain('left wall');
    expect(between(plan, w(plan.tree[0], 1.2, ROOM_SIZE.depth + 2), w(plan.tree[0], 1.2, plan.tree[1]))).toEqual([]);
    expect(runs([3, 4, 5, 9, 11, 12])).toEqual([[3, 5], [9, 9], [11, 12]]);
  });

  it('reports the film shot by shot, and after the rule no wall stands between the lens and the tree it looks at', () => {
    const lines = wallChecks(config, tl);
    const s03 = lines.find((l) => l.shot === 'S03')!;
    // S03 is the orbit. Seen square on (no turn) it passes behind the left wall and the right one. In a room turned
    // about the trunk to S1e's line of sight (the living plan's 47.5 degrees) the right wall has swung away behind
    // the tree and the orbit passes behind the left wall only (measure -- --framing, the walls lines).
    const sides = plan.turn ? ['left'] : ['left', 'right'];
    expect(s03.behind.map((b) => b.side).sort()).toEqual(sides);
    for (const side of sides) {
      expect(s03.opened).toContain(`${side} wall`);
      expect(wallWords(s03)).toContain(`behind the ${side} wall on frames`);
    }
    for (const l of lines) {
      const shot = tl.shots.find((s) => s.code === l.shot)!;
      for (const b of l.behind) for (const [a, z] of b.frames) { expect(a).toBeGreaterThanOrEqual(shot.startFrame); expect(z).toBeLessThan(shot.endFrame); }
    }
    // A wall still on the line is there for a frame or two of a whip pan, when the lens looks at the wall on its way round.
    for (const l of lines) for (const x of l.left.filter((y) => y.name.includes('wall'))) {
      expect(x.frames.reduce((n, [a, z]) => n + z - a + 1, 0), `${l.shot} ${x.name}`).toBeLessThanOrEqual(3);
    }
  });

  it('is kept by the blockout: the wall is gone in the frame the lens stands behind it and back in the next shot', () => {
    const scene = createBlockout(config, firstView(config.catalogue, config.defaults, config.seed));
    scene.film = createFilmDriver(config, tl);
    const shown = (name: string): boolean[] => {
      const out: boolean[] = [];
      scene.scene.traverse((o) => { if (o.name === `${name} (stand-in)`) out.push(o.visible); });
      return out;
    };
    const s03 = wallChecks(config, tl).find((l) => l.shot === 'S03')!;
    // The wall the orbit passes behind last: the right one in a room seen square on, the left one in a turned room.
    const side = s03.behind[s03.behind.length - 1]!.side;
    expect(side).toBe(plan.turn ? 'left' : 'right');
    const right = s03.behind.find((b) => b.side === side)!.frames[0]!;
    scene.setTime(right[0] / config.film.fps);
    expect(shown(`${side} wall`).length).toBeGreaterThan(0);
    expect(shown(`${side} wall`).every((v) => !v)).toBe(true);
    expect(shown('back wall').some((v) => v)).toBe(true);
    scene.setTime((right[0] - 20) / config.film.fps);
    expect(shown(`${side} wall`).every((v) => v)).toBe(true);
    // Outside the film everything is drawn.
    scene.setTime(right[0] / config.film.fps);
    scene.film = null;
    scene.setTime(0);
    expect(shown(`${side} wall`).every((v) => v)).toBe(true);
    scene.dispose();
  });

  it('leaves out a thing of the room that stands between the lens and the subject of a macro shot, and only there', () => {
    // The rule itself, on the armchair of the living room: a lens on one side of it, the subject on the other.
    const chair = plan.boxes.find((x) => x.name === 'armchair')!;
    // The three points are set out in the plan's own measure, before and behind the chair's box, and then put in
    // the world, so they stand where they are meant to whatever the room's turn.
    const c = chair.at;
    const lens = w(c[0], c[1], c[2] + chair.size[2] / 2 + 0.5);
    const subject = w(c[0], c[1], c[2] - chair.size[2] / 2 - 0.5);
    expect(hiddenFor(plan, lens, subject, subject)).toContain('armchair');
    // A shot that is no macro has no subject, and keeps the armchair.
    expect(hiddenFor(plan, lens, subject, null)).not.toContain('armchair');
    // Once the lens has passed it, it is drawn again.
    const past = w(c[0], c[1], c[2] - chair.size[2] / 2 - 0.1);
    expect(hiddenFor(plan, past, subject, subject)).not.toContain('armchair');
    // In the film: whatever the rule takes out of a macro shot lies on the line from its lens to its subject in each
    // of the frames named, a shot that is no macro never loses a thing this way, and a wall is never taken out by it.
    const film = createFilmDriver(config, tl);
    const lines = wallChecks(config, tl);
    for (const l of lines) {
      for (const m of l.macro) {
        expect(m.name).not.toMatch(/wall|floor|ceiling/);
        expect(l.left.find((x) => x.name === m.name), l.shot).toBeUndefined();
        expect(wallWords(l)).toContain(`not drawn, between the lens and the subject of the macro: ${m.name}`);
        for (const [from, to] of m.frames) {
          for (const f of [from, to]) {
            const at = film(f / config.film.fps);
            expect(at.subject, `${l.shot} frame ${f}`).not.toBeNull();
            expect(hiddenFor(roomPlan(at.moment.room.room), at.camera.position, at.camera.target, at.subject), `${l.shot} frame ${f}`).toContain(m.name);
          }
        }
      }
      if (film(tl.shots.find((x) => x.code === l.shot)!.startFrame / config.film.fps).subject === null) expect(l.macro, l.shot).toEqual([]);
    }
  });
});
