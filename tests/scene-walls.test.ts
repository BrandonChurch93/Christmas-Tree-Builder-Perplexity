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
import { ROOM_SIZE, roomPlan, wallPieces } from '../src/world/rooms/plan';

const config = raw as unknown as Config;
const tl = buildTimeline(shots as unknown as ShotsFile, config);
const plan = roomPlan('living');
/** A point of the plan in the world. */
const w = (x: number, y: number, z: number): [number, number, number] => [x - plan.tree[0], y, z - plan.tree[1]];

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
    expect(s03.behind.map((b) => b.side).sort()).toEqual(['left', 'right']);
    expect(s03.opened).toContain('right wall');
    expect(wallWords(s03)).toContain('behind the right wall on frames');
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
    const right = s03.behind.find((b) => b.side === 'right')!.frames[0]!;
    scene.setTime(right[0] / config.film.fps);
    expect(shown('right wall').length).toBeGreaterThan(0);
    expect(shown('right wall').every((v) => !v)).toBe(true);
    expect(shown('back wall').some((v) => v)).toBe(true);
    scene.setTime((right[0] - 20) / config.film.fps);
    expect(shown('right wall').every((v) => v)).toBe(true);
    // Outside the film everything is drawn.
    scene.setTime(right[0] / config.film.fps);
    scene.film = null;
    scene.setTime(0);
    expect(shown('right wall').every((v) => v)).toBe(true);
    scene.dispose();
  });

  it('leaves out a thing of the room that stands between the lens and the subject of a macro shot, and only there', () => {
    const film = createFilmDriver(config, tl);
    const lines = wallChecks(config, tl);
    const s10 = lines.find((l) => l.shot === 'S10')!;
    expect(s10.macro.map((m) => m.name)).toEqual(['armchair']);
    expect(s10.left.find((l) => l.name === 'armchair')).toBeUndefined();
    expect(wallWords(s10)).toContain('not drawn, between the lens and the subject of the macro: armchair');
    const [from, to] = s10.macro[0]!.frames[0]!;
    const during = film(from / config.film.fps);
    expect(during.subject).not.toBeNull();
    expect(hiddenFor(roomPlan(during.moment.room.room), during.camera.position, during.camera.target, during.subject)).toContain('armchair');
    // After those frames the lens has passed it, and it is drawn again.
    const after = film((to + 1) / config.film.fps);
    expect(hiddenFor(roomPlan(after.moment.room.room), after.camera.position, after.camera.target, after.subject)).not.toContain('armchair');
    // A shot that is no macro never loses a thing of the room this way, and a wall is never taken out by this rule.
    for (const l of lines) {
      if (l.shot !== 'S10') expect(l.macro, l.shot).toEqual([]);
      for (const m of l.macro) expect(m.name).not.toMatch(/wall|floor|ceiling/);
    }
  });
});
