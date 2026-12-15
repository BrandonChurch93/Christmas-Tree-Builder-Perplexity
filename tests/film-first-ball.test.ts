// S06's first ball, by rule (the lead's rulings of 12:05 AM, 12:39 AM and 1:03 AM MT, Dec 13, and the decision (125)
// of 9:36 PM MT, Dec 13: the ball is held to the film's place): where it hangs so the lens sees it, what the film may
// move for that, and how the shot frames and focuses it.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Design, Ornament } from '../src/app/design';
import type { Config } from '../src/core/config';
import type { LookPart } from '../src/core/lookSettings';
import type { ShotsFile } from '../src/film/cut';

const config = raw as unknown as Config;
const cat = config.catalogue;
const fps = config.film.fps;
const ASPECT = 16 / 9;
/**
 * The approved M1 (references/approved/M1.jpg, 2752 by 1536), by a circle laid on its ball (the lead's ruling of
 * 2:39 AM MT, Dec 13): the ball's width as a share of the frame's width, where its middle stands across the frame,
 * the share of its height under the bottom edge, and the band the stem it hangs from stands in under the top edge.
 */
const M1 = { wide: 0.435, across: 0.735, cut: 0.45, stem: [0.22, 0.29] } as const;
/** The stand-in's ball at S06's end: the share of its height under the bottom edge, with its stem held on the frame's line. */
const STANDIN_CUT: readonly [number, number] = [0.5, 0.56];
/** The wire of a seated hook on the film's tree, in millimetres: 8 by the dressing's setting, and this band round it. */
const WIRE_MM: readonly [number, number] = [7.5, 8.5];

/** One cone of sight the first ball's rule asked of the fir. */
interface Sight { from: [number, number, number]; to: [number, number, number] }

/** The looks the rule is asked under: the app as it stands, the real fir, and the real fir with the real strand. */
const LOOKS: readonly (readonly LookPart[])[] = [[], ['fraser'], ['fraser', 'lights']];
const name = (parts: readonly LookPart[]): string => parts.join(' and ') || 'no look word';

/**
 * The film's own files, loaded anew under a look. A tree is grown once and kept (src/scenes/trees.ts), and the look
 * words are read as it grows, as in the page, where they are set before anything is drawn: so each look gets files
 * that have grown nothing yet.
 */
async function under(parts: readonly LookPart[], real = false, noStem: ((at: number) => boolean) | null = null, sights: Sight[] | null = null) {
  vi.resetModules();
  // The fir's door with a list beside it: every cone the rule asks, from where to where.
  if (sights) vi.doMock('../src/world/tree/between', async (original) => {
    const own = await original<typeof import('../src/world/tree/between')>();
    const firBetween: typeof own.firBetween = (tree, from, to, radius, ask) => {
      if (ask?.radiusAtEnd !== undefined) sights.push({ from: [from[0], from[1], from[2]], to: [to[0], to[1], to[2]] });
      return own.firBetween(tree, from, to, radius, ask);
    };
    return { ...own, firBetween };
  });
  // A made tree for the seated term: the dressing's own answer says no stem stands for a hook at the points named.
  if (noStem) vi.doMock('../src/world/ornaments/balls', async (original) => {
    const own = await original<typeof import('../src/world/ornaments/balls')>();
    return { ...own, hookOf: (ball: Parameters<typeof own.hookOf>[0]) => (noStem(ball.seed) ? { ...own.hookOf(ball), seated: false } : own.hookOf(ball)) };
  });
  const look = await import('../src/core/lookSettings');
  for (const p of ['fraser', 'room', 'lights'] as const) look.setLook(p, parts.includes(p));
  // The real ornaments have a switch of their own (the look word ornaments): off unless a test asks for them.
  (await import('../src/world/ornaments/ornamentSettings')).setOrnamentLook(real);
  const film = await import('../src/scenes/filmDriver');
  const { buildTimeline } = await import('../src/film/timeline');
  const tl = buildTimeline(shots as unknown as ShotsFile, config);
  const s06 = tl.shots.find((s) => s.code === 'S06')!;
  const said: string[] = [];
  vi.spyOn(console, 'info').mockImplementation((line: unknown) => { said.push(String(line)); });
  const driver = film.createFilmDriver(config, tl);
  const design = driver(s06.startFrame / fps).design;
  const { treeOf, aroundFor } = await import('../src/scenes/trees');
  const { familyOf } = await import('../src/app/design');
  // The first ball's size is read from the design (decision (301)): the smallest its red mirror balls have.
  const size = film.firstSize(design, cat)!;
  const isFirst = (o: Ornament): boolean => film.firstKind(o, cat) && o.size === size;
  return {
    film, s06, said, driver, design, isFirst, size, familyOf, aroundFor,
    tree: treeOf(design.species, design.heightFt, config.seed),
    subjects: film.filmSubjects(design, config),
    cameras: await import('../src/film/cameras'),
    placing: await import('../src/scenes/placing'),
    between: await import('../src/world/tree/between'),
    grow: await import('../src/world/tree/grow'),
    standin: await import('../src/world/ornaments/standin'),
    dressing: await import('../src/world/ornaments/build'),
    balls: await import('../src/world/ornaments/balls'),
    timeline: tl,
    checks: await import('../src/scenes/framingChecks'),
  };
}
afterEach(() => { vi.restoreAllMocks(); vi.doUnmock('../src/world/ornaments/balls'); vi.doUnmock('../src/world/tree/between'); vi.resetModules(); });
const kind = (o: Ornament): string => `${o.design}|${o.colour}|${o.finish}|${o.size}`;
/**
 * A design's ornaments as they hung before the film seated its first ball, by the film's own line: the ball back at
 * the point it came from, and each ornament that gave way back at its own (`the ... at hang A to B`).
 */
function putBack(line: string, now: readonly Ornament[]): Ornament[] {
  const back = new Map<number, number>();
  const moved = /^first ball: hang (\d+) to (\d+), /.exec(line);
  if (moved) back.set(Number(moved[2]), Number(moved[1]));
  for (const m of line.matchAll(/ at hang (\d+) to (\d+)/g)) back.set(Number(m[2]), Number(m[1]));
  return now.map((o) => (back.has(o.at) ? { ...o, at: back.get(o.at)! } : { ...o }));
}

describe("S06's first ball", () => {
  it('reads the fir through its door only, and names no hang point by a number', () => {
    const text = readFileSync(new URL('../src/scenes/filmDriver.ts', import.meta.url), 'utf8');
    // Of the fir the film takes the door, a hang point's place and the tree's type: no other file of the tree.
    const taken = [...text.matchAll(/from '\.\.\/world\/tree\/([\w/]+)'/g)].map((m) => m[1]).sort();
    expect(taken).toEqual(['between', 'grow']);
    expect(text).toMatch(/import \{ hangPoint, type GrownTree \} from '\.\.\/world\/tree\/grow'/);
    // Of a grown tree it reads its height, its reach and how many hang points it has: never its limbs or its twigs.
    const read = new Set([...text.matchAll(/\btree\.(\w+)/g)].map((m) => m[1]));
    expect([...read].sort()).toEqual(['hangCount', 'height', 'reach']);
    // The rule itself: no place of the tree is written by hand.
    const rule = text.slice(text.indexOf("// ---- S06's first ball, by rule"), text.indexOf('/** What the cameras look at on the tree a design stands on. */'));
    expect(rule.length).toBeGreaterThan(2000);
    expect(rule).not.toMatch(/\bat:\s*\d|\bat\s*===?\s*\d|hangPoint\(tree,\s*\d/);
    expect(rule).toContain('firBetween(');
  });

  for (const parts of [[], ['fraser', 'lights']] as const) {
    it(`asks the door from five places of the lens that the shot itself takes (${name(parts)})`, async () => {
      const w = await under(parts);
      const { FIRST_LENS } = w.film;
      const b = w.subjects.ornament;
      // Before a ball wider than M1's the lens stands back by its width over M1's (decision (316)): 1 for M1's size.
      const back = w.cameras.s06Back(w.subjects.ornamentRadius);
      expect(back).toBe(w.standin.ornamentWidth(w.size) / w.standin.ornamentWidth(cat.ornamentSizes[0]!));
      const n = Math.hypot(b[0], b[2]);
      const out = [b[0] / n, b[2] / n] as const;
      expect(FIRST_LENS.length).toBe(5);
      FIRST_LENS.forEach(([deg, away], i) => {
        // The places stand a quarter of the move apart: 20 degrees round the ball, a push of 7 cm to 27.2 cm.
        expect(deg).toBe(-10 + 5 * i);
        expect(away).toBeCloseTo(0.342 - (0.07 * i) / 4, 12);
      });
      // The first and the last place are the shot's own first and last lens, level with the ball's middle.
      for (const [f, [deg, away]] of [[w.s06.startFrame, FIRST_LENS[0]!], [w.s06.endFrame - 1, FIRST_LENS[4]!]] as const) {
        const c = w.driver(f / fps).camera;
        const d = [c.position[0] - b[0], c.position[2] - b[2]] as const;
        expect(c.position[1]).toBeCloseTo(b[1], 12);
        expect(Math.hypot(d[0], d[1])).toBeCloseTo(away * back, 4);
        const turn = (Math.atan2(d[0] * out[1] - d[1] * out[0], d[0] * out[0] + d[1] * out[1]) * 180) / Math.PI;
        expect(turn).toBeCloseTo(deg, 1);
      }
    }, 240000);
  }

  it('knows how far over a hang point its stem stands on the real fir, by the door', async () => {
    const w = await under(['fraser']);
    const { tree } = w;
    expect(w.between.needleReach(tree)).toBeGreaterThan(0);
    let over = 0;
    for (let i = 0; i < tree.hangCount; i += 1) {
      const p = w.grow.hangPoint(tree, i);
      // A thin tube round the place the film says the stem is at: a shoot's stem crosses it (needles not counted).
      const up = w.film.STEM_OVER_HANG;
      const b = w.between.firBetween(tree, [p.x, p.y + up - 0.002, p.z], [p.x, p.y + up + 0.002, p.z], 0.006, { needles: 0 });
      if (b.shoots > 0) over += 1;
    }
    expect(over).toBe(tree.hangCount);
  }, 240000);

  for (const parts of LOOKS) {
    it(`seats the ball at the open place nearest the film's place, the theme round it (${name(parts)})`, async () => {
      const w = await under(parts);
      const { tree, design: seated, said, isFirst } = w;
      const { seatFirst, showsToFirstLens, firstTurn, filmSubjects, FIRST_PLACE, FIRST_TURN, BALL_FAMILY } = w.film;
      const { inTheWay, spaceOf, touching, touchingPairs, trimCrossings, trunkCrossings, wireCrossings } = w.placing;
      const seat = seatFirst(seated, cat, config.seed);
      // Asked again, of the design it seated, it answers the same: nothing is counted twice or moved twice.
      expect(seat.design).toBe(seated);
      expect(seatFirst(seat.design, cat, config.seed)).toBe(seat);
      // The film says it in one line, once.
      expect(seat.said).toMatch(/^first ball: [^\n]+$/);
      expect(said.filter((line) => line === seat.said).length).toBe(1);

      const around = w.aroundFor(seated, config.seed);
      const now = seated.ornaments;
      const first = now.find((o) => o.at === seat.at)!;
      expect(first, 'the first ball hangs at the point the film names').toBeDefined();
      expect(isFirst(first)).toBe(true);
      expect(filmSubjects(seated, config).ornamentAt).toBe(seat.at);
      // No two ornaments at one point, none touching another, none in the way of the wire, the trunk or the trimmings.
      expect(new Set(now.map((o) => o.at)).size).toBe(now.length);
      expect(touchingPairs(tree, cat, now)).toEqual([]);
      expect([...wireCrossings(tree, around.strand, cat, now), ...trunkCrossings(tree, cat, now), ...trimCrossings(tree, around, cat, now)]).toEqual([]);

      // The place is the film's, written once: the middle of the ball as it is drawn, in the scene's measures.
      expect(FIRST_PLACE).toEqual([-0.151, 1.362, 0.419]);
      const far = (at: number): number => {
        const c = w.dressing.drawnCentre(tree, { at, family: BALL_FAMILY, design: first.design, size: first.size, finish: first.finish });
        return Math.hypot(c[0] - FIRST_PLACE[0], c[1] - FIRST_PLACE[1], c[2] - FIRST_PLACE[2]);
      };
      const faces = (at: number): boolean => firstTurn(tree, at, first.size) <= FIRST_TURN;
      // Open to the ball: nothing that is not an ornament in its way by the hang rule, and shown to the lens (a
      // stand-in hangs at any point: the hook's stem is asked in the seated term's own test).
      const open = (at: number): boolean => !inTheWay(tree, around, cat, { ...first, at }) && showsToFirstLens(tree, at, first.size, first.finish, first.design);
      const to = seat.at!;
      expect(open(to), 'the place it hangs at is open').toBe(true);
      // The line says how far from the film's place it hangs and which side it is on.
      expect(FIRST_TURN).toBe(60);
      expect(seat.said).toContain(`the open place nearest the film's place (${(far(to) * 1000).toFixed(0)} mm from it)`);
      expect(seat.said).toContain(faces(to) ? 'faces the room' : 'turned from the room');
      expect(seat.said).toContain(`(${firstTurn(tree, to, first.size).toFixed(0)} degrees round from the hero wide's lens)`);
      // Facing the room first, then the nearest to the place: no place that comes sooner by the rule is open.
      for (let i = 0; i < tree.hangCount; i += 1) {
        if (i === to) continue;
        const sooner = faces(i) === faces(to) ? far(i) < far(to) : faces(i);
        if (sooner) expect(open(i), `hang ${i} would have been taken first`).toBe(false);
      }

      const moved = /^first ball: hang (\d+) to (\d+), /.exec(seat.said);
      if (!moved) {
        expect(seat.said).toMatch(/nothing is moved$/);
        return;
      }
      expect(Number(moved[2])).toBe(to);
      // What the design was before: the ball and those that gave way to it put back. The same ornaments by kind in
      // the same order, the same count, and each that gave way hung at the ball's point or touched the ball there.
      const before = putBack(seat.said, now);
      expect(before.map(kind)).toEqual(now.map(kind));
      expect(new Set(before.map((o) => o.at)).size).toBe(before.length);
      const gave = before.filter((o, i) => o.at !== now[i]!.at && now[i] !== first);
      const space = spaceOf(tree, first, cat);
      for (const o of gave) expect(o.at === to || touching(space, spaceOf(tree, o, cat)), `the ${kind(o)} at hang ${o.at} stood in the ball's way`).toBe(true);
      expect(seat.said).toContain(gave.length === 0 ? ': nothing gives way' : `: ${gave.length} of the theme give${gave.length === 1 ? 's' : ''} way (`);
    }, 240000);
  }

  it("leaves the design it is given as it is: the move is the film's", async () => {
    const w = await under(['fraser', 'lights']);
    const { design: seated } = w;
    const { seatFirst } = w.film;
    const seat = seatFirst(seated, cat, config.seed);
    // The design as it was before the film seated it, frozen: a write into it would throw.
    const moved = /^first ball: hang (\d+) to (\d+), /.exec(seat.said);
    const before: Design = Object.freeze({
      ...seated,
      ornaments: Object.freeze(putBack(seat.said, seated.ornaments).map((o) => Object.freeze(o))) as unknown as Ornament[],
    });
    const again = seatFirst(before, cat, config.seed);
    expect(again.said).toBe(seat.said);
    expect(again.at).toBe(seat.at);
    expect(again.design.ornaments).toEqual(seated.ornaments);
    // Same count, the same ornaments by kind in the same order: the ball moved, and those that gave way to it.
    expect(again.design.ornaments.map(kind)).toEqual(before.ornaments.map(kind));
    const gave = [...seat.said.matchAll(/ at hang \d+ to \d+/g)].length;
    expect(again.design.ornaments.filter((o, i) => o.at !== before.ornaments[i]!.at).length).toBe(moved ? 1 + gave : 0);
    if (!moved) expect(again.design).toBe(before);
  }, 240000);

  for (const parts of [[], ['fraser', 'lights']] as const) {
    it(`hangs it first, and alone, through the shot (${name(parts)})`, async () => {
      const w = await under(parts);
      const end = w.driver((w.s06.endFrame - 1) / fps);
      // Over the whole film the first ball is spoken of once: it is seated on S06's theme before any edit, and no
      // other design of the film is touched.
      const { buildTimeline } = await import('../src/film/timeline');
      for (const shot of buildTimeline(shots as unknown as ShotsFile, config).shots) for (const f of [shot.startFrame, shot.endFrame - 1]) w.driver(f / fps);
      // The film's other line is the ball of S10, set once on the theme S10 shows (the lead's ruling of 2:39 AM MT, Dec 13).
      expect(w.said.length).toBe(2);
      expect(w.said[0]).toMatch(/^first ball: /);
      // The line says where the Large ball hangs, how far from the film's place, and what gave way to it (the lead's
      // ruling of 4:06 AM MT and decision (125) of 9:36 PM MT, Dec 13).
      expect(w.said[1]).toMatch(/^S10 ball: the (Small|Medium|Large) (Gold|Champagne) Mirror ball at hang \d+ hangs as a Large Champagne Mirror ball in the film (there|at hang \d+), the open place nearest the film's place \(\d+ mm from it\): (nothing gives way|\d+ of the theme gives? way \([^)]+\))$/);
      expect(end.moment.ornaments.length).toBe(1);
      expect(end.moment.ornaments[0]!.at).toBe(w.subjects.ornamentAt);
      expect(w.isFirst(end.moment.ornaments[0]!)).toBe(true);
    }, 240000);

    it(`keeps the focus on the plane of the ball's middle through the shot: stem, hook, cap and the ball's edge stand on it (${name(parts)})`, async () => {
      const w = await under(parts);
      const { subjects: s, s06, driver } = w;
      expect(s.ornamentRadius).toBeCloseTo(w.standin.ornamentWidth(w.size) / 2, 12);
      for (let f = s06.startFrame; f < s06.endFrame; f += 1) {
        const c = driver(f / fps).camera;
        // The lens stands level with the ball's middle and looks straight at it: the plane in focus is upright.
        expect(c.position[1], `frame ${f}`).toBeCloseTo(s.ornament[1], 12);
        expect(c.target).toEqual(s.ornament);
        const away = Math.hypot(c.position[0] - s.ornament[0], c.position[2] - s.ornament[2]);
        expect(c.focus, `frame ${f}`).toBeCloseTo(away, 12);
        // What stands straight over the ball's middle (the stem, the ball's top) or beside it across the lens's
        // line (the ball's edge) is as far along that line as the focus.
        const axis = [(s.ornament[0] - c.position[0]) / away, (s.ornament[2] - c.position[2]) / away] as const;
        for (const p of [[0, s.stem[1] - s.ornament[1], 0], [0, s.ornamentRadius, 0], [-axis[1] * s.ornamentRadius, 0, axis[0] * s.ornamentRadius]] as const) {
          const q = [s.ornament[0] + p[0] - c.position[0], s.ornament[2] + p[2] - c.position[2]] as const;
          expect(q[0] * axis[0] + q[1] * axis[1], `frame ${f}`).toBeCloseTo(c.focus, 12);
        }
      }
    }, 240000);
  }

  for (const [parts, real] of [[[], false], [['fraser', 'lights'], false], [['fraser', 'lights'], true]] as const) {
    it(`frames the ball by M1's three measures when the push ends, the stem held in the frame the whole shot (${name(parts)}${real ? ', the real ornaments' : ''})`, async () => {
      const w = await under(parts, real);
      const { subjects: s, s06, driver, tree } = w;
      const { S06_ACROSS, S06_AWAY, S06_CUT, S06_WIDE, placeInFilmFrame } = w.cameras;
      const { MACRO_EDGE } = w.checks;
      // M1's ball is the catalogue's smallest: S06_AWAY is where a ball of that size is as wide as M1's. Before a
      // first ball of another size (the design's own: decision (301)) the lens stands back by the ball's width over
      // that one's (decision (316)), so the ball is as wide in the frame as M1's whatever its size, and whole from
      // side to side. k is 1 while the design's smallest red mirror ball is the catalogue's smallest.
      const k = w.standin.ornamentWidth(w.size) / w.standin.ornamentWidth(cat.ornamentSizes[0]!);
      expect(k).toBeGreaterThanOrEqual(1);
      expect(w.cameras.s06Back(s.ornamentRadius)).toBe(k);
      expect(w.cameras.S06_BALL).toBe(w.standin.ornamentWidth(cat.ornamentSizes[0]!));
      // The shot's own numbers are M1's.
      expect([S06_WIDE, S06_ACROSS, S06_CUT]).toEqual([M1.wide, M1.across, M1.cut]);
      expect(S06_AWAY).toEqual([0.342, 0.272]);
      // The ball's middle is where the ball is drawn: the real ball hangs higher than its stand-in, by its own rule.
      const hang = w.grow.hangPoint(tree, s.ornamentAt!);
      const stood = w.standin.ornamentCentre(tree, { at: s.ornamentAt!, family: w.film.BALL_FAMILY, size: w.size });
      expect(s.ornament).toEqual(w.dressing.drawnCentre(tree, { at: s.ornamentAt!, family: w.film.BALL_FAMILY, size: w.size, finish: w.film.FIRST_FINISH }));
      expect([s.ornament[0], s.ornament[2]]).toEqual([stood[0], stood[2]]);
      if (real) expect(s.ornament[1]).toBeGreaterThan(stood[1] + 0.005);
      else expect(s.ornament).toEqual(stood);
      // The stem stands straight over the ball's middle. Under a stand-in it is the fir's rule: the drop of the hang
      // point under its stem. Under the ball drawn real it is the stem that ball hangs from, by the dressing's own
      // record of it (the lead's ruling of 9:48 AM MT, Dec 13): the stem the hook lies over, which is never higher.
      const hung = w.dressing.placeBall(tree, { at: s.ornamentAt!, family: w.film.BALL_FAMILY, size: w.size, finish: w.film.FIRST_FINISH, colour: '#000000' });
      if (real) {
        expect(w.balls.hookOf(hung).seated).toBe(true);
        expect(s.stem).toEqual([s.ornament[0], hung.stem!.at[1], s.ornament[2]]);
        expect(s.stem[1]).toBeLessThanOrEqual(hang.y + w.film.STEM_OVER_HANG);
        expect(s.stem[1]).toBeGreaterThan(hang.y);
      } else expect(s.stem).toEqual([s.ornament[0], hang.y + w.film.STEM_OVER_HANG, s.ornament[2]]);
      expect(s.stem).toEqual(w.film.stemOver(tree, cat, w.design.ornaments.find((o: Ornament) => o.at === s.ornamentAt)!, s.ornament));
      expect(s.stem[1] - s.ornament[1]).toBeGreaterThan(s.ornamentRadius);
      // What holds the ball is the shot's subject: the frame's own check (8 percent from every edge) is asked of it.
      expect(w.cameras.macroSubject('S06', s)).toBe(s.stem);
      const last = placeInFilmFrame(driver((s06.endFrame - 1) / fps).camera, ASPECT, s.stem)!;
      let cutLast = 0;
      let wideLast = 0;
      for (let f = s06.startFrame; f < s06.endFrame; f += 1) {
        const c = driver(f / fps).camera;
        const mid = placeInFilmFrame(c, ASPECT, s.ornament)!;
        const stem = placeInFilmFrame(c, ASPECT, s.stem)!;
        // The ball's radius as a share of the frame's height, and of its width.
        const tall = s.ornamentRadius / (2 * mid.away * mid.half);
        const wide = tall / ASPECT;
        // The stem: in the frame, straight over the ball, at one place the whole shot.
        expect(stem.y, `frame ${f}`).toBeCloseTo(last.y, 9);
        expect(stem.x, `frame ${f}`).toBeCloseTo(mid.x, 9);
        // The ball: right of centre where M1's is, 8 per cent of the width clear of the left side and of the top.
        expect(mid.x, `frame ${f}`).toBeCloseTo(M1.across, 9);
        expect(mid.x - wide, `frame ${f}`).toBeGreaterThanOrEqual(MACRO_EDGE);
        expect(mid.y - tall, `frame ${f}`).toBeGreaterThanOrEqual(MACRO_EDGE * ASPECT);
        // On the right it comes as near the edge as M1's ball does, and no nearer.
        expect(1 - mid.x - wide, `frame ${f}`).toBeGreaterThanOrEqual(1 - M1.across - M1.wide / 2);
        expect(mid.x + wide, `frame ${f}`).toBeLessThan(1);
        // The lens stands k times as far as before a ball of M1's size.
        expect(mid.away, `frame ${f}`).toBeGreaterThanOrEqual(S06_AWAY[1] * k - 1e-9);
        expect(mid.away, `frame ${f}`).toBeLessThanOrEqual(S06_AWAY[0] * k + 1e-9);
        // At the bottom the share of the ball's height under the edge only grows, to M1's at the most.
        const cut = Math.max(0, (mid.y + tall - 1) / (2 * tall));
        // (The stand-in's band is the record of a ball of M1's size; a larger one's cut is held by its own sum below.)
        expect(cut, `frame ${f}`).toBeLessThanOrEqual((real ? M1.cut : k === 1 ? STANDIN_CUT[1] : 1) + 1e-9);
        expect(cut, `frame ${f}`).toBeGreaterThanOrEqual(cutLast - 1e-9);
        cutLast = cut;
        wideLast = 2 * wide;
      }
      // When the push ends the three measures are M1's: the cut on the shot's last frame within a thousandth (the
      // push ends a frame later, on the cut), the width within half a hundredth (a Small ball at 27.2 cm through the
      // shot's lens is 0.434 of the frame's width).
      expect(Math.abs(wideLast - M1.wide)).toBeLessThan(0.005);
      // A ball wider than M1's: told here, by its numbers.
      if (k > 1) console.log(`S06 at hang ${s.ornamentAt}${real ? ', the real ball' : ', the stand-in'}: the first ball is ${w.size}, ${k.toFixed(2)} times the width of M1's, and the lens stands ${k.toFixed(2)} times as far: ${wideLast.toFixed(3)} of the frame's width when the push ends, its right side at ${(M1.across + wideLast / 2).toFixed(3)} of the width, ${(cutLast * 100).toFixed(1)} percent of its height under the bottom edge, the stem at ${last.y.toFixed(3)} of the frame's height`);
      // The stem is inside the frame's own line from the top edge, which is a share of the frame's WIDTH
      // (framingChecks measures it so: 8 percent of the width is 14.2 percent of the height).
      expect(w.cameras.S06_STEM_EDGE).toBe(MACRO_EDGE);
      expect(last.y).toBeGreaterThanOrEqual(MACRO_EDGE * ASPECT - 1e-9);
      if (real) {
        // The real ball: M1's cut, and the stem where M1's stands. The stem that is drawn is the fir's own, the one
        // the hook lies on (the drawn ball's own answer), and the 8 mm wire hangs the ball from that one: it is the
        // one measured against M1, and it is the film's stem (the lead's ruling of 9:48 AM MT, Dec 13). The fir's
        // rule for a stand-in (STEM_OVER_HANG over the hang point) stands over it and is told beside it.
        expect(Math.abs(cutLast - M1.cut)).toBeLessThan(0.001);
        const ball = w.dressing.placeBall(tree, { at: s.ornamentAt!, family: w.film.BALL_FAMILY, size: w.size, finish: w.film.FIRST_FINISH, colour: '#000000' });
        expect(w.balls.hookOf(ball).seated).toBe(true);
        expect(s.stem[1]).toBe(ball.stem!.at[1]);
        // A ball of M1's size has its stem in M1's band. A larger ball hangs on the same wire under the same cap,
        // and the lens stands farther from it: at the same cut its stem stands nearer the ball in the frame, lower
        // than M1's, and over the ball's top.
        expect(last.y).toBeGreaterThan(M1.stem[0]);
        if (k === 1) expect(last.y).toBeLessThan(M1.stem[1]);
        else expect(last.y).toBeLessThan(1 - (1 - cutLast) * wideLast * ASPECT);
        const ruled = placeInFilmFrame(driver((s06.endFrame - 1) / fps).camera, ASPECT, [s.ornament[0], hang.y + w.film.STEM_OVER_HANG, s.ornament[2]])!;
        expect(ruled.y).toBeLessThanOrEqual(last.y);
        // It is not drawn. Over a ball of M1's size it stands inside the frame's own line too; over a larger one
        // it is in the frame.
        expect(ruled.y).toBeGreaterThanOrEqual(k === 1 ? MACRO_EDGE * ASPECT : 0);
        const began = placeInFilmFrame(driver(s06.startFrame / fps).camera, ASPECT, s.ornament)!;
        console.log(`S06 at hang ${s.ornamentAt}: the film's stem is the drawn ball's, at ${last.y.toFixed(4)} of the frame's height the whole shot (M1's ${M1.stem[0]} to ${M1.stem[1]}), ${((hang.y + w.film.STEM_OVER_HANG - s.stem[1]) * 1000).toFixed(1)} mm under the fir's rule for a stand-in, which would stand at ${ruled.y.toFixed(4)}; the ball's middle at ${began.y.toFixed(4)} on the shot's first frame`);
      } else {
        // The stand-in hangs 20 mm lower under its stem. `free` is where M1's cut would put the stem, in frame
        // heights from the top edge as the last frame's lens stands: the ball's bottom M1's share of its height
        // under the bottom edge, the stem its drop and the ball's radius over the ball's middle.
        const high = (2 * s.ornamentRadius) / (wideLast * ASPECT);
        const free = 1 - (s.stem[1] - s.ornament[1] + s.ornamentRadius * (1 - 2 * M1.cut)) / high;
        if (free < MACRO_EDGE * ASPECT) {
          // Under a ball of M1's size that is 4.6 percent of the width from the top edge: the stem is held on the
          // frame's line and more of the ball is under the edge. The test's own sum of that cut: the stem on the
          // line, the ball's bottom its drop and its radius under the stem. It is more than M1's cut.
          expect(last.y).toBeCloseTo(MACRO_EDGE * ASPECT, 9);
          const under = MACRO_EDGE * ASPECT + (s.stem[1] - s.ornament[1] + s.ornamentRadius) / high;
          expect(cutLast).toBeCloseTo((under - 1) / ((2 * s.ornamentRadius) / high), 9);
          expect(cutLast).toBeGreaterThan(M1.cut);
        } else {
          // Before a larger ball the lens stands farther and the same drop is less of the frame: M1's cut leaves
          // the stem inside the frame's line, so the cut is M1's and the stem stands where that puts it.
          expect(last.y).toBeGreaterThan(MACRO_EDGE * ASPECT);
          expect(Math.abs(last.y - free)).toBeLessThan(0.002);
          expect(Math.abs(cutLast - M1.cut)).toBeLessThan(0.001);
        }
        // A ball of M1's size is the one held on the line, and its cut is in the band recorded above.
        if (k === 1) {
          expect(free).toBeLessThan(MACRO_EDGE * ASPECT);
          expect(cutLast).toBeGreaterThan(STANDIN_CUT[0]);
          expect(cutLast).toBeLessThan(STANDIN_CUT[1]);
        }
      }
      // The film's own check of its macro shots is green with this shot in it.
      const macro = w.checks.framingChecks(config, undefined, w.timeline).find((l: { name: string }) => l.name === 'macro shots')!;
      expect(macro.ok, macro.detail).toBe(true);
    }, 240000);
  }

  it('hangs only where a real ball\'s hook is seated, and a stand-in hangs at any point (the seated term)', async () => {
    const parts = ['fraser', 'lights'] as const;
    const ask = (w: Awaited<ReturnType<typeof under>>, at: number): Ornament => ({ ...w.design.ornaments.find(w.isFirst)!, at });
    // The tree as it grows, the real ornaments on: the first ball's hook is seated by the dressing's own answer.
    const w = await under(parts, true);
    const at = w.subjects.ornamentAt!;
    const first = ask(w, at);
    expect(w.film.hookSeats(w.tree, cat, first)).toBe(true);
    expect(w.balls.hookOf(w.dressing.placeBall(w.tree, { at, family: w.film.BALL_FAMILY, size: first.size, finish: first.finish, colour: first.colour })).seated).toBe(true);
    const line = w.said[0]!;
    const from = /hang (\d+) to \d+/.exec(line)?.[1] ?? String(at);
    // The same tree with no stem for a hook at that one point: the rule passes it by, though the lens still sees a
    // ball there, and takes another point where the hook is seated. Nothing else of the rule is changed.
    const next = await under(parts, true, (i) => i === at);
    const to = next.subjects.ornamentAt!;
    expect(next.film.hookSeats(next.tree, cat, ask(next, at))).toBe(false);
    expect(next.film.showsToFirstLens(next.tree, at, first.size)).toBe(true);
    expect(to).not.toBe(at);
    expect(next.film.hookSeats(next.tree, cat, ask(next, to))).toBe(true);
    // The point it takes may be the design's own (decision (509): so it fell under the classic theme's 800 lamps):
    // then no ball changes places, and the line says so; else the line names both points.
    if (String(to) === from) expect(next.said[0]).toMatch(new RegExp(`^first ball: hang ${to} is the open place nearest the film's place \\(.*; nothing is moved$`));
    else expect(next.said[0]).toMatch(new RegExp(`^first ball: hang ${from} to ${to}, `));
    expect(next.design.ornaments.length).toBe(w.design.ornaments.length);
    // No stem at any point: the ball stays where the design has it, and the line says what is missing.
    const none = await under(parts, true, () => true);
    expect(none.said[0]).toBe(`first ball: no hang place is open to it (clear of the wire, the trunk and the trimmings, a stem for its hook, shown to the lens); hang ${from} stays`);
    expect(none.subjects.ornamentAt).toBe(Number(from));
    // A stand-in has no hook: with the ornaments' word off the same made tree changes nothing of the rule's line.
    const plain = (await under(parts)).said[0];
    expect((await under(parts, false, () => true)).said[0]).toBe(plain);
    expect(plain).toMatch(/^first ball: /);
  }, 480000);

  for (const real of [false, true]) {
    it(`asks the sight at the place of the ball that is drawn: ${real ? "the real ball's with the ornaments' word on" : "the stand-in's with it off"}`, async () => {
      const sights: Sight[] = [];
      const w = await under(['fraser', 'lights'], real, null, sights);
      const { FIRST_LENS, FIRST_FINISH, BALL_FAMILY, showsToFirstLens } = w.film;
      const FIRST_SIZE = w.size;
      const at = w.subjects.ornamentAt!;
      const stood = w.standin.ornamentCentre(w.tree, { at, family: BALL_FAMILY, size: FIRST_SIZE });
      const drawn = w.dressing.drawnCentre(w.tree, { at, family: BALL_FAMILY, size: FIRST_SIZE, finish: FIRST_FINISH });
      // The real ball hangs over its stand-in's place, close under its stem; a stand-in is its own place.
      if (real) expect(drawn[1]).toBeGreaterThan(stood[1] + 0.005);
      else expect(drawn).toEqual(stood);
      expect([drawn[0], drawn[2]]).toEqual([stood[0], stood[2]]);
      // The seat shows, and the rule asked it of the fir: two cones from each of the five places of the lens.
      sights.length = 0;
      expect(showsToFirstLens(w.tree, at, FIRST_SIZE, FIRST_FINISH)).toBe(true);
      expect(sights.length).toBe(2 * FIRST_LENS.length);
      const r = w.standin.ornamentWidth(FIRST_SIZE) / 2;
      sights.forEach((s, i) => {
        // Every lens place is level with the middle of the ball that is drawn, at the shot's own distance from it.
        expect(s.from[1]).toBe(drawn[1]);
        expect(Math.hypot(s.from[0] - drawn[0], s.from[2] - drawn[2])).toBeCloseTo(FIRST_LENS[i >> 1]![1] * w.cameras.s06Back(r), 9);
        // The first cone of a place runs level to that ball's front; the second rises to ball, cap and loop.
        if (i % 2 === 0) {
          expect(s.to[1]).toBe(drawn[1]);
          expect(Math.hypot(s.to[0] - drawn[0], s.to[2] - drawn[2])).toBeCloseTo(r, 9);
        } else expect(s.to[1]).toBeGreaterThan(drawn[1]);
      });
      // The shot's lens looks at the same ball: the film's subject is the drawn ball's middle.
      expect(w.subjects.ornament).toEqual(drawn);
    }, 240000);
  }

  for (const parts of [['fraser'], ['fraser', 'lights']] as const) {
    it(`hangs every real ball of its tree under its stem, on a wire of 8 mm, each size the design hangs (${name(parts)}, the real ornaments)`, async () => {
      const w = await under(parts, true);
      const { tree, familyOf } = w;
      const { loopOver, BALL_FAMILY } = w.film;
      const { placeBall, isReal } = w.dressing;
      const s10 = w.timeline.shots.find((sh) => sh.code === 'S10')!;
      // The tree as S10 shows it: every ornament of the theme hangs.
      const design = w.driver(s10.startFrame / fps).design;
      const subjects = w.film.filmSubjects(design, config);
      const wires: Record<string, number[]> = {};
      let unseated = 0;
      let short = 0;
      let seen = 0;
      let drops = 0;
      let leant = 0;
      const S = (await import('../src/world/ornaments/ornamentSettings')).ornamentSettings;
      for (const o of design.ornaments) {
        const ask = { at: o.at, family: familyOf(o.design, cat), design: o.design, size: o.size, finish: o.finish, colour: '#000000' };
        if (!isReal(ask)) continue;
        seen += 1;
        const ball = placeBall(tree, ask);
        const hook = w.balls.hookOf(ball);
        if (!hook.seated) { unseated += 1; continue; }
        // Under the stem: the top of the loop on the cap stands below the stem the hook hangs from.
        expect(ball.centre[1] + ball.radius + loopOver(o.size), `hang point ${o.at}`).toBeLessThan(ball.stem!.at[1]);
        // The wire's length, loop to curl: 8 mm. A ball whose stem stands nearer than that is not moved down for it
        // (hookRise): it keeps its stand-in's place and a shorter wire.
        // A drop is shorter than its stand-in and hangs by its top where its stand-in's top was: its place before
        // the raise is told by its top.
        const stood = w.standin.ornamentCentre(tree, { at: o.at, family: ask.family, size: o.size });
        const stoodTop = stood[1] + (w.standin.ornamentWidth(o.size) * w.standin.ornamentShape(ask.family).size[1]) / 2;
        const unraised = ball.drop ? Math.abs(ball.centre[1] + ball.radius - stoodTop) < 1e-9 : ball.centre[1] === stood[1];
        if (ball.drop) drops += 1;
        if (unraised) {
          expect(hook.length * 1000, `hang point ${o.at}, ${o.size}`).toBeLessThan(8);
          short += 1;
        } else expect(hook.length * 1000, `hang point ${o.at}, ${o.size}`).toBeGreaterThanOrEqual(WIRE_MM[0]);
        // A stem far to the side keeps a longer wire: a seated hook runs no flatter than 0.6 up for 1 across
        // (hookRise), so its wire is as long as that slope makes it, where that is more than 8 mm.
        const side = Math.hypot(ball.stem!.at[0] - ball.centre[0], ball.stem!.at[2] - ball.centre[2]);
        const leaning = (side * Math.sqrt(1 + 0.6 * 0.6) + S.stem + 2 * S.hook.strand - S.hook.curl) * 1000;
        if (leaning > WIRE_MM[1] && !unraised) {
          expect(hook.length * 1000, `hang point ${o.at}, ${o.size}`).toBeCloseTo(leaning, 6);
          leant += 1;
        } else expect(hook.length * 1000, `hang point ${o.at}, ${o.size}`).toBeLessThanOrEqual(WIRE_MM[1]);
        (wires[o.size] ??= []).push(hook.length * 1000);
        // The two balls the film goes near hang on wires of 8 mm to the last place.
        const c = w.dressing.drawnCentre(tree, ask);
        if (o.at === subjects.ornamentAt || (familyOf(o.design, cat) === BALL_FAMILY && c[0] === subjects.ball[0] && c[1] === subjects.ball[1] && c[2] === subjects.ball[2])) {
          expect(hook.length * 1000, `hang point ${o.at}`).toBeCloseTo(8, 6);
          wires.near = [...(wires.near ?? []), o.at];
        }
      }
      // The first ball and the ball of S10 are both among the seated.
      expect(wires.near?.length).toBe(2);
      expect(wires.near).toContain(subjects.ornamentAt);
      // Each size the design hangs is among the seated (decision (301): the sizes are read from the design).
      const sizes = [...new Set(design.ornaments.map((o) => o.size))];
      expect(sizes.length).toBeGreaterThan(0);
      for (const size of sizes) expect(wires[size]?.length ?? 0, size).toBeGreaterThan(0);
      // Every ornament of the theme is built and drawn, to the theme's own count (decision (301): the count is read
      // from the design's theme, not written here). Its kinds take turns over the tree, so each has its fair share
      // of the count, the whole share or one more: the Mercury in Mirror, the Matte in Satin, the Ribbed in Mirror,
      // the Quilted in Glitter and the Teardrops in Mirror, which hang by the same rule. The ball of S10 is hung by
      // the film as the smooth ball (BALL_SET: Mercury) in the place of one of the theme's Ribbed gold ones, so one
      // fewer than the Ribbed's share wears ribs.
      const { themeOrnamentCount } = await import('../src/app/design');
      const { themeKinds } = await import('../src/scenes/themes');
      const count = themeOrnamentCount(config.defaults.theme, cat);
      const each = count / themeKinds(config.defaults.theme, config.defaults).length;
      const fair = (n: number): boolean => n === Math.floor(each) || n === Math.ceil(each);
      expect(count).toBeGreaterThan(0);
      expect(design.ornaments.length).toBe(count);
      expect(seen).toBe(count);
      expect(drops, 'the drops').toSatisfy(fair);
      expect(design.ornaments.filter((o) => o.design === 'Quilted').length, 'the Quilted').toSatisfy(fair);
      expect(design.ornaments.filter((o) => o.design === 'Quilted').every((o) => o.finish === 'Glitter' && isReal({ family: familyOf(o.design, cat), design: o.design, finish: o.finish }))).toBe(true);
      expect(design.ornaments.filter((o) => o.design === 'Ribbed').length + 1, 'the Ribbed and the ball of S10').toSatisfy(fair);
      expect(design.ornaments.filter((o) => o.design === 'Ribbed').every((o) => isReal({ family: familyOf(o.design, cat), design: o.design, finish: o.finish }))).toBe(true);
      // Few hooks of the tree find no stem within their reach and keep the stand-in's height, few keep a shorter
      // wire under a stem that stands nearer than 8 mm, and few a longer one under a stem far to the side: of each
      // no more than one in 12 of the theme's count (with the theme's 48 in three sizes it is one at the most;
      // with 72 Large, three unseated and three short under the fir without its strand).
      console.log(`${name(parts)}: of ${seen} real ornaments ${unseated} unseated, ${short} on a shorter wire, ${leant} on a longer one under a stem far to the side`);
      expect(unseated).toBeLessThanOrEqual(count / 12);
      expect(short).toBeLessThanOrEqual(count / 12);
      expect(leant).toBeLessThanOrEqual(count / 12);
    }, 240000);
  }
});
