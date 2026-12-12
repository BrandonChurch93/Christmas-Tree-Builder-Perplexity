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
import { between, hiddenFor, openedFor, pastFront, runs, sidesBehind } from '../src/scenes/walls';
import { ROOM_SIZE, inWorld, roomPlan, wallPieces } from '../src/world/rooms/plan';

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

  it('takes out every piece of a wall the lens stands behind, its views and what stands against it, and nothing else', () => {
    expect(openedFor(plan, w(2, 1.2, 3))).toEqual([]);
    const gone = openedFor(plan, w(-1, 1.2, 3));
    const leftPieces = wallPieces(plan).filter((p) => p.name.startsWith('left wall')).map((p) => p.name);
    expect(leftPieces.length).toBeGreaterThan(0);
    for (const n of leftPieces) expect(gone).toContain(n);
    for (const n of gone) {
      const box = plan.boxes.find((b) => b.name === n);
      if (box) expect(box.at[0] - box.size[0] / 2).toBeLessThanOrEqual(0.05);
      else expect(n.startsWith('left wall') || plan.openings.some((o) => o.wall === 'left' && n === `${o.name} view`)).toBe(true);
    }
    expect(gone.some((n) => n.startsWith('right wall') || n.startsWith('back wall') || n === 'floor' || n === 'ceiling')).toBe(false);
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
