// The walls and a still camera that is not the film's (src/scenes/walls.ts, wallsOpenedFor; src/scenes/blockout.ts):
// the card's loop and a still with a camera of its own open the walls the lens stands behind, by the film's rule, and
// keep every thing of the room. Since the room's shell runs on past its open front (row 50), a lens that stands
// outside a side wall's line looks at that wall's outer face if it is drawn: the loop's lens did, in the living room.
// All of it is numbers on the plan: no browser. The lenses of the tools are read from the tools' own source.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { lookSettings } from '../src/core/lookSettings';
import { LOOP_ASPECT, loopFrame, loopOf } from '../src/film/loop';
import { treeOf } from '../src/scenes/trees';
import { between, openedFor, wallsOpenedFor } from '../src/scenes/walls';
import { ROOM_PLANS, ROOM_SIZE, TREE_CLEARANCE, WALL_THICKNESS, inPlan, roomPlan, wallPieces, type RoomPlan } from '../src/world/rooms/plan';

type V3 = [number, number, number];
const config = raw as unknown as Config;
const cat = config.catalogue as unknown as { rooms: { id: string }[]; species: { id: string }[]; heightsFt: number[] };
const loop = loopOf(config)!;
const tool = (name: string): string => readFileSync(new URL(`../tools/${name}`, import.meta.url), 'utf8');
const rad = (deg: number): number => (deg * Math.PI) / 180;

/** A place given from the trunk in the room's own frame (x right, z to the front), in the world: the room's turn. */
const turned = (plan: RoomPlan, p: V3): V3 => {
  const a = rad(plan.turn ?? 0);
  return [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], p[2] * Math.cos(a) - p[0] * Math.sin(a)];
};
/** Whether the floor (or the ceiling) of the shell lies under (or over) a point of the plan. */
const covered = (plan: RoomPlan, name: 'floor' | 'ceiling', x: number, z: number): boolean =>
  wallPieces(plan).some((p) => p.name === name && Math.abs(x - p.at[0]) <= p.size[0] / 2 + 1e-9 && Math.abs(z - p.at[2]) <= p.size[2] / 2 + 1e-9);
const isWall = (plan: RoomPlan, name: string): boolean => wallPieces(plan).some((p) => p.name === name && / wall/.test(name));

describe('the walls and a still camera that is not the film\'s', () => {
  it('keeps every thing of the room: what it opens is the film\'s rule without the things that stand against the wall', () => {
    const plan = roomPlan('living');
    // 1.87 m outside the left wall's line, where the film's farthest lens out there stands (S03).
    const lens = turned(plan, [-6.37, 1.4, 1.28]);
    expect(inPlan(plan, lens)[0]).toBeCloseTo(4.5 - 6.37, 9);
    expect(openedFor(plan, lens)).toEqual(['left wall', 'bookshelf left']);
    expect(wallsOpenedFor(plan, lens)).toEqual(['left wall']);
    for (const room of Object.keys(ROOM_PLANS)) {
      const p = roomPlan(room);
      const things = p.boxes.map((b) => b.name);
      // From far out on every side and from above: walls, the views through their openings and the ceiling, and no thing.
      for (const at of [[-9, 1, 2], [9, 1, 2], [0, 1, -9], [-9, 1, -9], [9, 1, -9], [0, 9, 2]] as V3[]) {
        const opened = wallsOpenedFor(p, turned(p, at));
        expect(opened.length, `${room} ${at}`).toBeGreaterThan(0);
        expect(opened.filter((n) => things.includes(n)), `${room} ${at}`).toEqual([]);
        expect(opened, `${room} ${at}`).toEqual(openedFor(p, turned(p, at)).filter((n) => !things.includes(n)));
      }
    }
  });

  it('puts back what the lens took out for the length of a ball\'s picture, and only what stood drawn before', () => {
    // The pictures a real ball mirrors are drawn in the frame, after the walls are opened for its lens. A wall the
    // lens stands behind stands in the room all the same: the scene hands the balls a word that shows every piece
    // it took out while a face of a picture is taken and hides it again after. A piece a switch of the room had
    // hidden already is not in it: it stays hidden in the picture too.
    const scene = readFileSync(new URL('../src/scenes/blockout.ts', import.meta.url), 'utf8');
    const lines = scene.split('\n').map((l) => l.trim());
    const at = (line: string): number => lines.indexOf(line);
    expect(at('if (!piece.visible) return;')).toBeGreaterThan(at('const takeOut = (piece: THREE.Object3D): void => {'));
    expect(lines).toContain('for (const piece of opened) piece.visible = taking;');
    // Every piece openWalls hides goes through it, and the list starts anew with each frame's opening.
    const open = scene.slice(scene.indexOf('const openWalls = '), scene.indexOf('wallsOpen = names.length > 0;'));
    expect(open).toContain('opened = [];');
    expect(open.split('takeOut(').length - 1).toBe(2);
    expect(open).not.toMatch(/\.visible = false/);
    expect(scene).toContain('?.setPictureRoom?.(wholeRoom);');
    const balls = readFileSync(new URL('../src/world/ornaments/balls.ts', import.meta.url), 'utf8');
    const take = balls.slice(balls.indexOf('const takeFace = '), balls.indexOf('// Begins a picture from a place'));
    expect(take.indexOf('pictureRoom?.(true);')).toBeGreaterThan(0);
    expect(take.indexOf('pictureRoom?.(true);')).toBeLessThan(take.indexOf('renderer.render(scene'));
    // In the finally, so a picture that fails leaves the lens's frame as it was.
    expect(take.indexOf('pictureRoom?.(false);')).toBeGreaterThan(take.indexOf('} finally {'));
  });

  it('opens nothing for a lens inside the room: the fixed lenses the tools hand the scene today, but the three named', () => {
    const living = roomPlan('living');
    const roomViews = tool('room-views.mjs');
    const lookViews = tool('look-views.mjs');
    // room:views writes its lenses from the trunk in the room's frame and turns them with the room (its withRoom).
    expect(roomViews).toContain('const withRoom = (camera) => ({ ...camera, position: turn(camera.position), target: turn(camera.target) });');
    const inRoom: [string, V3][] = [['corner', [-4.15, 1.03, 3.2]], ['room', [-0.8, 1.35, 6.3]], ['window', [-2.3, 1.43, 1.1]]];
    for (const [id, at] of inRoom) {
      expect(roomViews, id).toContain(`withRoom(cam([${at.join(', ')}],`);
      expect(wallsOpenedFor(living, turned(living, at)), id).toEqual([]);
    }
    // Three views use the corner's lens: corner, corner-out and corner-bare.
    expect(roomViews.split('withRoom(cam([-4.15, 1.03, 3.2],').length - 1).toBe(3);
    // The hearth close: the tool's own sum, from the plan. 3.4 m out from the breast's face, 1.4 m to the side.
    expect(roomViews).toContain('const side = near ? (x <= 0 ? -1.4 : 1.4) : 0.2;');
    expect(roomViews).toContain('hearthCamera: withRoom(cam([x + side, 1.3, z + 3.4],');
    const hearth = living.boxes.find((b) => b.name === 'hearth')!;
    const hx = hearth.at[0] - living.tree[0];
    const hz = hearth.at[2] + hearth.size[2] / 2 - living.tree[1];
    const side = Math.abs(hx) < hearth.size[0] / 2 + 1 ? (hx <= 0 ? -1.4 : 1.4) : 0.2;
    expect(wallsOpenedFor(living, turned(living, [hx + side, 1.3, hz + 3.4]))).toEqual([]);
    // look:views writes its lenses in the world. The two close ones are worked out here as the tool does. The first
    // ball's lens is found in the page: it stands the look's own distance (0.15 m) straight out from a hang point on
    // the side the room's lens sees (world z above 0), so it lies within the tree's reach and that distance of the
    // trunk on that side: every such place is tried, for the tallest tree of each species.
    expect(lookViews).toContain('camera: outside([0.414, 0.736, 0.449], 0.3, 34, 0.003, 20, 48)');
    expect(lookViews).toContain('camera: outside([0.228, 0.79, 0.327], 0.24, 30, 0.006, 10, 4)');
    const outside = (at: V3, distance: number, turn: number, lift: number): V3 => {
      const a = Math.atan2(at[0], at[2]) + rad(turn);
      const l = rad(lift);
      return [at[0] + Math.sin(a) * Math.cos(l) * distance, at[1] + Math.sin(l) * distance, at[2] + Math.cos(a) * Math.cos(l) * distance];
    };
    for (const room of Object.keys(ROOM_PLANS)) {
      const p = roomPlan(room);
      expect(wallsOpenedFor(p, outside([0.414, 0.736, 0.449], 0.3, 20, 48)), room).toEqual([]);
      expect(wallsOpenedFor(p, outside([0.228, 0.79, 0.327], 0.24, 10, 4)), room).toEqual([]);
      for (const sp of cat.species) {
        const reach = treeOf(sp.id, Math.max(...cat.heightsFt), config.seed).reach + lookSettings.firstBall.distance;
        expect(reach, sp.id).toBeLessThan(TREE_CLEARANCE + lookSettings.firstBall.distance);
        // Half a turn of places on the side with z above 0, at the rim and at half of it.
        for (let i = -90; i <= 90; i += 1) for (const k of [1, 0.5]) expect(wallsOpenedFor(p, [Math.sin(rad(i)) * reach * k, 1.2, Math.cos(rad(i)) * reach * k]), `${room} ${sp.id} ${i}`).toEqual([]);
      }
    }
    expect(lookSettings.firstBall.distance).toBe(0.15);
    expect(readFileSync(new URL('../src/world/study/firstBall.ts', import.meta.url), 'utf8')).toContain('x.p.z > 0 && x.out >= R.outer');
    // THE LENSES THAT STAND BEHIND THE LEFT WALL TODAY, named to the lead before this rule was pushed.
    // room:views outside-left and outside-left-back: meant so, and the tool leaves the same pieces out itself.
    for (const id of ['outside-left', 'outside-left-back']) {
      expect(roomViews.split('\n').filter((l) => l.includes(`{ id: '${id}', `) && l.includes('camera: withRoom(cam([-6.37, 1.4, 1.28],') && l.includes(", hide: 'left wall', note:")).length, id).toBe(1);
    }
    expect(wallsOpenedFor(living, turned(living, [-6.37, 1.4, 1.28]))).toEqual(['left wall']);
    // So their pictures do not move: the names the rule opens for that lens are the names the tool already leaves
    // out (every piece of the room whose name starts with its `hide`), each of them and no other.
    expect(roomViews).toContain('if (child.visible && child.name.startsWith(hide)) { child.visible = false;');
    const leftOut = (hide: string): string[] => [...new Set([...wallPieces(living).map((p) => p.name), ...living.boxes.map((b) => b.name), ...living.openings.map((o) => `${o.name} view`)].filter((n) => n.startsWith(hide)))];
    expect(wallsOpenedFor(living, turned(living, [-6.37, 1.4, 1.28]))).toEqual(leftOut('left wall'));
    // And so for every view of the tool that leaves pieces out, however many the rooms builder writes (the tool's
    // list is the rooms builder's and grows): the lens is read from the view's own line, turned with the room where
    // the tool turns it (withRoom) and taken as it stands, in the world, where the tool does not. For each the rule
    // opens exactly the pieces the tool leaves out, so its picture does not move.
    const hiding = roomViews.split('\n').filter((l) => /^\s*\{ id: '[^']+', /.test(l) && l.includes('hide:'));
    const ids: string[] = [];
    for (const line of hiding) {
      const id = /\{ id: '([^']+)'/.exec(line)![1]!;
      const lens = /camera: (withRoom\()?cam\(\[(-?[\d.]+), (-?[\d.]+), (-?[\d.]+)\], /.exec(line);
      const hide = /, hide: '([^']+)', note:/.exec(line);
      expect(lens, `${id}: a lens the test can read`).not.toBeNull();
      expect(hide, `${id}: a hide the test can read`).not.toBeNull();
      const at: V3 = [Number(lens![2]), Number(lens![3]), Number(lens![4])];
      expect(leftOut(hide![1]!).length, id).toBeGreaterThan(0);
      expect(wallsOpenedFor(living, lens![1] ? turned(living, at) : at), id).toEqual(leftOut(hide![1]!));
      ids.push(id);
    }
    // No view that leaves pieces out is missed by the reading above: as many as the text has `, hide: '`.
    expect(ids.length).toBe(roomViews.split(", hide: '").length - 1);
    expect(ids).toEqual(expect.arrayContaining(['outside-left', 'outside-left-back']));
    // look:views t1, the whole fir: 0.145 m outside the left wall's line, so the wall stood before its lens.
    expect(lookViews).toContain("id: 't1', key: 'T1', size: [896, 1200], design: BARE, camera: cam([0, 1.18, 6.3], [0, 1.08, 0], 30)");
    // 6.3 m down the hero's line from a trunk 4.5 m across: 4.5 - 6.3 sin 47.5 degrees.
    expect(inPlan(living, [0, 1.18, 6.3])[0]).toBeCloseTo(4.5 - 6.3 * Math.sin(rad(47.5)), 9);
    expect(inPlan(living, [0, 1.18, 6.3])[0]).toBeCloseTo(-0.145, 3);
    expect(wallsOpenedFor(living, [0, 1.18, 6.3])).toEqual(['left wall']);
  });
});

describe('the loop\'s lens and the room', () => {
  // The loop is drawn with the design shown (src/capture/api.ts, loop): any room, species and height of the catalogue.
  // 4.5 ft and 9 ft are not in the catalogue today; they are held here so that a catalogue that grows meets the test.
  const heights = [...new Set([4.5, ...cat.heightsFt, 9])];
  const cases = cat.rooms.flatMap((r) => cat.species.flatMap((s) => heights.map((ft) => {
    const tree = treeOf(s.id, ft, config.seed);
    const at = loopFrame(loop, 0, tree.height);
    const plan = roomPlan(r.id);
    const [x, y, z] = inPlan(plan, at.camera.position as V3);
    return { room: r.id, species: s.id, ft, tall: tree.height, plan, lens: at.camera.position as V3, target: at.camera.target as V3, fov: at.camera.fov, x, y, z, label: `${r.id} ${s.id} ${ft} ft` };
  })));

  it('is worked out for every room, species and height', () => {
    expect(cat.heightsFt).toEqual([6, 7.5]);
    expect(cases.length).toBe(cat.rooms.length * cat.species.length * 4);
    // The lens stands straight down the hero's line from the trunk, the same for every frame of the loop.
    for (const c of cases) for (const f of [0, 1, loop.frames - 1]) expect(loopFrame(loop, f, c.tall).camera.position, c.label).toEqual(c.lens);
    // The film's tree in the film's room: 7.79 m from the trunk, 1.25 m outside the left wall's line, 6.92 m deep.
    const film = cases.find((c) => c.room === 'living' && c.species === 'fraser' && c.ft === 7.5)!;
    expect(film.lens[2]).toBeCloseTo(7.7947, 4);
    expect(film.x).toBeCloseTo(4.5 - film.lens[2] * Math.sin(rad(47.5)), 9);
    expect(film.z).toBeCloseTo(1.65 + film.lens[2] * Math.cos(rad(47.5)), 9);
    expect([film.x, film.z].map((v) => Number(v.toFixed(2)))).toEqual([-1.25, 6.92]);
  });

  it('opens the walls that stand between the lens and the tree, and nothing else stands between them', () => {
    for (const c of cases) {
      const opened = wallsOpenedFor(c.plan, c.lens);
      // Every piece opened is a wall (or a view through one), never a thing of the room.
      expect(opened.filter((n) => c.plan.boxes.some((b) => b.name === n)), c.label).toEqual([]);
      // From the lens to the trunk's foot, to the point looked at, and to the top of a tree that stands under the ceiling.
      const marks: V3[] = [[0, 0.05, 0], c.target, ...(c.tall < ROOM_SIZE.height ? [[0, c.tall, 0] as V3] : [])];
      for (const mark of marks) {
        const inTheWay = between(c.plan, c.lens, mark);
        expect(inTheWay.filter((n) => !opened.includes(n)), `${c.label}, to ${mark}`).toEqual([]);
      }
      // And a wall is opened only where it does stand between them: no wall goes for nothing.
      const crossed = new Set(marks.flatMap((mark) => between(c.plan, c.lens, mark)));
      expect(opened.filter((n) => isWall(c.plan, n) && !crossed.has(n)), c.label).toEqual([]);
    }
    // In the living room, turned 47.5 degrees: the 4.5 ft lens stands inside the room; from 6 ft up the left wall goes.
    const living = (ft: number): string[] => wallsOpenedFor(roomPlan('living'), cases.find((c) => c.room === 'living' && c.ft === ft)!.lens);
    expect([4.5, 6, 7.5, 9].map(living)).toEqual([[], ['left wall'], ['left wall'], ['left wall']]);
    // The 4.5 ft lens: 1.05 m across and 4.81 m deep, inside the side walls' lines, 0.31 m past the open front.
    const small = cases.find((c) => c.room === 'living' && c.ft === 4.5)!;
    expect([small.x, small.z].map((v) => Number(v.toFixed(2)))).toEqual([1.05, 4.81]);
    // The 6 ft lens stands 0.098 m outside the left wall's line: inside the wall's own body, which is 0.1 m thick.
    // It counts as behind the wall (across below 0), and the wall opens.
    const six = cases.find((c) => c.room === 'living' && c.ft === 6)!;
    expect(six.x).toBeCloseTo(4.5 - six.lens[2] * Math.sin(rad(47.5)), 9);
    expect(six.x).toBeLessThan(0);
    expect(six.x).toBeGreaterThan(-WALL_THICKNESS);
    expect(Number(six.x.toFixed(3))).toBe(-0.097);
    // The cabin and the studio are not turned: the lens stands square before the open front and opens nothing.
    for (const c of cases) if (c.room !== 'living') expect(wallsOpenedFor(c.plan, c.lens), c.label).toEqual([]);
  });

  it('stands inside the shell in the living room, at every height', () => {
    for (const c of cases.filter((k) => k.room === 'living')) {
      expect(covered(c.plan, 'floor', c.x, c.z), c.label).toBe(true);
      expect(covered(c.plan, 'ceiling', c.x, c.z), c.label).toBe(true);
      expect(c.y, c.label).toBeLessThan(ROOM_SIZE.height);
    }
    // KNOWN, and left as it is by the lead's word: the 9 ft lens stands 4 mm inside the floor's left edge (2.4 m left
    // of the left wall's line), without the half metre the film's lenses have. 9 ft is not in the catalogue. It is
    // weighed again when the loop is framed on the real room.
    const nine = cases.find((c) => c.room === 'living' && c.ft === 9)!;
    const floor = wallPieces(nine.plan).find((p) => p.name === 'floor')!;
    const edge = floor.at[0] - floor.size[0] / 2;
    expect(nine.x - edge).toBeGreaterThan(0);
    expect(nine.x - edge).toBeLessThan(0.005);
  });

  it('where it stands past the shell\'s end (the cabin and the studio, which are not turned), none of the shell\'s end is in the frame', () => {
    // Square before the open front the lens stands farther out than the shell runs: at 7.5 ft 9.10 m deep in the cabin
    // and 9.70 m in the studio, with a shell 8.6 m deep. What the picture needs is that the shell's end (the front
    // edge of the floor and of the ceiling, the front ends of the side walls) lies outside the frame: it does, far
    // below, above and beside it. Each edge is walked in 200 steps and set in the lens's own frame.
    const past = cases.filter((c) => !covered(c.plan, 'floor', c.x, c.z));
    expect([...new Set(past.map((c) => `${c.room} ${c.ft}`))]).toEqual(['cabin 7.5', 'cabin 9', 'studio 7.5', 'studio 9']);
    for (const c of cases.filter((k) => k.room !== 'living')) {
      expect(c.plan.turn ?? 0, c.label).toBe(0);
      const pieces = wallPieces(c.plan);
      const floor = pieces.find((p) => p.name === 'floor')!;
      const deep = floor.at[2] + floor.size[2] / 2;
      const [x0, x1] = [floor.at[0] - floor.size[0] / 2, floor.at[0] + floor.size[0] / 2];
      const up = Math.tan(rad(c.fov / 2));
      const across = up * LOOP_ASPECT;
      // With no turn the lens looks straight down the plan's z toward the back wall: a point is in the frame when it
      // lies before the lens and within the frame's half height and half width at its distance.
      const inFrame = (x: number, y: number, z: number): boolean => {
        const ahead = c.z - z;
        return ahead > 0 && Math.abs(y - c.y) <= ahead * up && Math.abs(x - c.x) <= ahead * across;
      };
      for (let i = 0; i <= 200; i += 1) {
        const k = i / 200;
        const x = x0 + (x1 - x0) * k;
        const y = ROOM_SIZE.height * k;
        expect(inFrame(x, 0, deep), `${c.label}: floor's end`).toBe(false);
        expect(inFrame(x, ROOM_SIZE.height, deep), `${c.label}: ceiling's end`).toBe(false);
        expect(inFrame(0, y, deep), `${c.label}: left wall's end`).toBe(false);
        expect(inFrame(ROOM_SIZE.width, y, deep), `${c.label}: right wall's end`).toBe(false);
      }
    }
  });
});
