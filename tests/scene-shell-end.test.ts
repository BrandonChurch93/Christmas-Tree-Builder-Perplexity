// The shell of the room and the film's lenses (kit/REQUESTS.md, row 50). The lenses stay where the cut puts them, and
// the room's shell (its floor, its ceiling and its side walls: wallPieces in src/world/rooms/plan.ts) runs on past
// them, so that no lens of the 21 shots stands within half a metre of the shell's end:
//  - forward: the floor, the ceiling and each side wall that is drawn in the frame reach half a metre past the lens
//    toward the room's open front;
//  - sideways: where the lens stands outside a side wall's line, the floor and the ceiling lie under and over it and
//    half a metre farther out. (A lens inside the line has the wall itself beside it.)
// A wall the lens stands behind is not drawn in that frame (src/scenes/walls.ts), and a ceiling the lens stands above
// is not, so neither is asked of then. Every number is worked out here from the film's own driver and the plan; the
// test names no depth, so it holds whatever the cut's cameras come to be.
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import type { ShotsFile } from '../src/film/cut';
import { buildTimeline } from '../src/film/timeline';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { ROOM_SIZE, inPlan, roomPlan, wallPieces, type WallPiece } from '../src/world/rooms/plan';

const config = raw as unknown as Config;
const tl = buildTimeline(shots as unknown as ShotsFile, config);
const driver = createFilmDriver(config, tl);

/** Half a metre, as the row has it. */
const SPARE = 0.5;

/** Every lens of the film: one a frame, in the plan's own measure (from the room's back left floor corner). */
const lenses = tl.shots.flatMap((shot) => {
  const out: { shot: string; frame: number; room: string; x: number; y: number; z: number }[] = [];
  for (let frame = shot.startFrame; frame <= shot.endFrame; frame += 1) {
    const f = driver(frame / config.film.fps);
    const room = f.moment.room.room;
    const [x, y, z] = inPlan(roomPlan(room), f.camera.position);
    out.push({ shot: shot.code, frame, room, x, y, z });
  }
  return out;
});

const pieces = new Map<string, WallPiece[]>();
const piecesOf = (room: string): WallPiece[] => {
  if (!pieces.has(room)) pieces.set(room, wallPieces(roomPlan(room)));
  return pieces.get(room)!;
};
/** Whether one of the pieces of a name lies under (or over) a point of the floor plan. */
const covers = (room: string, name: string, x: number, z: number): boolean =>
  piecesOf(room).some((p) => p.name === name && Math.abs(x - p.at[0]) <= p.size[0] / 2 + 1e-9 && Math.abs(z - p.at[2]) <= p.size[2] / 2 + 1e-9);
/** How far toward the open front the pieces of a side wall reach. */
const reach = (room: string, side: 'left' | 'right'): number =>
  Math.max(...piecesOf(room).filter((p) => p.name.startsWith(`${side} wall`)).map((p) => p.at[2] + p.size[2] / 2));

/** The first frame of each shot that fails, with how far short the shell is, so a red line says where and by how much. */
const firstOfEachShot = (failed: { shot: string; frame: number; note: string }[]): string[] => {
  const seen = new Set<string>();
  return failed.filter((f) => !seen.has(f.shot) && seen.add(f.shot)).map((f) => `${f.shot} frame ${f.frame}: ${f.note}`);
};
const m = (v: number): string => `${v.toFixed(2)} m`;

describe('the shell of the room and the lenses of the film (row 50)', () => {
  it('draws a lens for every frame of the 21 shots, and some stand past the open front and outside a side wall, so the test has something to hold', () => {
    expect(tl.shots.length).toBe(21);
    expect(lenses.length).toBe(tl.shots.reduce((n, s) => n + s.endFrame - s.startFrame + 1, 0));
    expect(lenses.some((l) => l.z > ROOM_SIZE.depth)).toBe(true);
    expect(lenses.some((l) => l.x < 0 || l.x > ROOM_SIZE.width)).toBe(true);
  });

  for (const name of ['floor', 'ceiling'] as const) {
    it(`the ${name} lies ${name === 'floor' ? 'under' : 'over'} every lens, half a metre past it toward the open front, and half a metre farther out where the lens stands outside a side wall`, () => {
      const failed: { shot: string; frame: number; note: string }[] = [];
      for (const l of lenses) {
        // A ceiling the lens stands above is not drawn in that frame.
        if (name === 'ceiling' && l.y > ROOM_SIZE.height) continue;
        const side = l.x < 0 ? -1 : l.x > ROOM_SIZE.width ? 1 : 0;
        const points: [string, number, number][] = [['at the lens', l.x, l.z], ['half a metre forward', l.x, l.z + SPARE]];
        if (side !== 0) points.push(['half a metre farther out', l.x + side * SPARE, l.z], ['half a metre forward and out', l.x + side * SPARE, l.z + SPARE]);
        const missed = points.filter(([, x, z]) => !covers(l.room, name, x, z)).map(([what]) => what);
        if (missed.length) failed.push({ shot: l.shot, frame: l.frame, note: `in the ${l.room} room the lens stands ${m(l.z)} deep and ${m(l.x)} from the left wall's line; no ${name} ${missed.join(', ')}` });
      }
      expect(firstOfEachShot(failed)).toEqual([]);
    });
  }

  it('each side wall the lens stands inside of reaches half a metre past the lens toward the open front', () => {
    const failed: { shot: string; frame: number; note: string }[] = [];
    for (const l of lenses) {
      for (const side of ['left', 'right'] as const) {
        // A wall the lens stands behind is not drawn in that frame.
        if (side === 'left' ? l.x < 0 : l.x > ROOM_SIZE.width) continue;
        const short = l.z + SPARE - reach(l.room, side);
        if (short > 1e-9) failed.push({ shot: l.shot, frame: l.frame, note: `in the ${l.room} room the ${side} wall ends ${m(reach(l.room, side))} deep, ${m(short)} short of the lens at ${m(l.z)} and its half metre` });
      }
    }
    expect(firstOfEachShot(failed)).toEqual([]);
  });
});
