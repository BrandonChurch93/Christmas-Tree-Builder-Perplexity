// S06's first ball, by rule (the lead's rulings of 12:05 AM, 12:39 AM and 1:03 AM MT, Dec 13): where it hangs so the
// lens sees it, what the film may move for that, and how the shot frames and focuses it.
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
  const isFirst = (o: Ornament): boolean => familyOf(o.design, cat) === film.BALL_FAMILY && o.colour === film.FIRST_COLOUR && o.finish === film.FIRST_FINISH && o.size === film.FIRST_SIZE;
  return {
    film, s06, said, driver, design, isFirst, familyOf, aroundFor,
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
        expect(Math.hypot(d[0], d[1])).toBeCloseTo(away, 4);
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
    it(`seats the ball where the lens sees it and moves nothing else (${name(parts)})`, async () => {
      const w = await under(parts);
      const { tree, design: seated, said, isFirst, familyOf } = w;
      const { seatFirst, showsToFirstLens, firstTurn, filmSubjects, FIRST_BAND, FIRST_SIZE, FIRST_TURN, BALL_FAMILY } = w.film;
      const { hangPoint } = w.grow;
      const { fitsAt } = w.placing;
      const seat = seatFirst(seated, cat, config.seed);
      // Asked again, of the design it seated, it answers the same: nothing is counted twice or moved twice.
      expect(seat.design).toBe(seated);
      expect(seatFirst(seat.design, cat, config.seed)).toBe(seat);
      // The film says it in one line, once.
      expect(seat.said).toMatch(/^first ball: [^\n]+$/);
      expect(said.filter((line) => line === seat.said).length).toBe(1);

      const around = w.aroundFor(seated, config.seed);
      const [low, high] = [tree.height * FIRST_BAND[0], tree.height * FIRST_BAND[1]];
      const now = seated.ornaments;
      const first = now.find((o) => o.at === seat.at)!;
      expect(first, 'the first ball hangs at the point the film names').toBeDefined();
      expect(isFirst(first)).toBe(true);
      expect(filmSubjects(seated, config).ornamentAt).toBe(seat.at);
      // No two ornaments at one point.
      expect(new Set(now.map((o) => o.at)).size).toBe(now.length);

      const moved = /hang (\d+) to (\d+)/.exec(seat.said);
      if (!moved) {
        // Nothing is moved: the design's own pick shows, or no point of the tree does.
        expect(seat.said).toMatch(/nothing is moved$|stays$/);
        if (seat.said.endsWith('nothing is moved')) expect(showsToFirstLens(tree, first.at, first.size)).toBe(true);
        // It stays as one that faces the room, or, where no point that faces shows, the line says how far it is turned.
        const turned = firstTurn(tree, first.at, first.size);
        if (seat.said.includes('faces the room as the design has it')) expect(turned).toBeLessThanOrEqual(FIRST_TURN);
        if (seat.said.includes('no point that faces the room shows')) {
          expect(turned).toBeGreaterThan(FIRST_TURN);
          expect(seat.said).toContain(`turned ${turned.toFixed(0)} degrees from the room`);
        }
        return;
      }
      const [from, to] = [Number(moved[1]), Number(moved[2])];
      expect(to).toBe(seat.at);
      // What the design was before: the two that changed put back.
      const partner = now.find((o) => o.at === from);
      const before = now.map((o) => (o === first ? { ...o, at: from } : o === partner ? { ...o, at: to } : o));
      expect(before.map(kind)).toEqual(now.map(kind));
      const faces = (at: number): boolean => firstTurn(tree, at, first.size) <= FIRST_TURN;
      expect(showsToFirstLens(tree, from, first.size) && faces(from), 'the old point does not both show and face the room').toBe(false);
      expect(showsToFirstLens(tree, to, first.size), 'the new point shows').toBe(true);
      // The line says which side the new point is on, and a point turned from the room is taken only where the old one does not show.
      expect(FIRST_TURN).toBe(60);
      expect(seat.said).toContain(faces(to) ? 'faces the room' : 'turned from the room');
      expect(seat.said).toContain(`(${firstTurn(tree, to, first.size).toFixed(0)} degrees round from the hero wide's lens)`);
      if (!faces(to)) expect(showsToFirstLens(tree, from, first.size)).toBe(false);
      /** May the first ball take this point of the design as it was: a free point that fits, or one a Small ball holds. */
      const takes = (at: number): boolean => {
        const hung = before.find((o) => o.at === at);
        if (hung) return hung.size === FIRST_SIZE && familyOf(hung.design, cat) === BALL_FAMILY;
        return fitsAt(tree, around, cat, before, { ...first, at }, from);
      };
      if (partner) {
        // The swap: the other is a Small ball, and it hangs where the first ball hung. Same count, no second ball.
        expect(partner.size).toBe(FIRST_SIZE);
        expect(familyOf(partner.design, cat)).toBe(BALL_FAMILY);
        expect(seat.said).toContain('changes places with');
      } else {
        expect(fitsAt(tree, around, cat, before, { ...first, at: to }, from)).toBe(true);
        expect(seat.said).toContain('a free point that fits');
      }
      // Facing the room first, then in the band first, then nearest: no point that comes sooner by the rule would have done.
      const p0 = hangPoint(tree, from);
      const far = (at: number): number => { const q = hangPoint(tree, at); return Math.hypot(q.x - p0.x, q.y - p0.y, q.z - p0.z); };
      const inBand = (at: number): boolean => { const y = hangPoint(tree, at).y; return y >= low && y <= high; };
      const toInBand = inBand(to);
      expect(seat.said).toContain(toInBand ? 'in the band' : 'below the band');
      if (!toInBand) expect(hangPoint(tree, to).y).toBeLessThan(low);
      for (let i = 0; i < tree.hangCount; i += 1) {
        if (i === from || i === to) continue;
        if (!inBand(i) && hangPoint(tree, i).y >= low) continue; // over the band: never taken
        const order = (at: number): number => (faces(at) ? 0 : 2) + (inBand(at) ? 0 : 1);
        const sooner = order(i) < order(to) || (order(i) === order(to) && far(i) < far(to));
        if (sooner && takes(i)) expect(showsToFirstLens(tree, i, first.size), `hang ${i} would have been taken first`).toBe(false);
      }
    }, 240000);
  }

  it("leaves the design it is given as it is: the move is the film's", async () => {
    const w = await under(['fraser', 'lights']);
    const { design: seated } = w;
    const { seatFirst } = w.film;
    const seat = seatFirst(seated, cat, config.seed);
    // The design as it was before the film seated it, frozen: a write into it would throw.
    const moved = /hang (\d+) to (\d+)/.exec(seat.said);
    const [from, to] = moved ? [Number(moved[1]), Number(moved[2])] : [-1, -1];
    const before: Design = Object.freeze({
      ...seated,
      ornaments: Object.freeze(seated.ornaments.map((o) => Object.freeze({ ...o, at: o.at === to ? from : o.at === from ? to : o.at }))) as unknown as Ornament[],
    });
    const again = seatFirst(before, cat, config.seed);
    expect(again.said).toBe(seat.said);
    expect(again.at).toBe(seat.at);
    expect(again.design.ornaments).toEqual(seated.ornaments);
    // Same count, the same ornaments by kind in the same order, two points changed at the most.
    expect(again.design.ornaments.map(kind)).toEqual(before.ornaments.map(kind));
    expect(again.design.ornaments.filter((o, i) => o.at !== before.ornaments[i]!.at).length).toBe(moved ? (before.ornaments.some((o) => o.at === to) ? 2 : 1) : 0);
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
      // Where the Large ball does not fit at the gold ball's point the line says why and where it hangs (the lead's ruling of 4:06 AM MT, Dec 13).
      expect(w.said[1]).toMatch(/^S10 ball: the (Small|Medium|Large) Gold Mirror ball at hang \d+ (hangs as a Large Champagne Mirror ball in the film|does not fit there as a Large Champagne Mirror ball \([^)]+\); it hangs at hang \d+, \d+\.\d\d m, (a free point that fits|and changes places with the \w+ \w+ \w+ there))$/);
      expect(end.moment.ornaments.length).toBe(1);
      expect(end.moment.ornaments[0]!.at).toBe(w.subjects.ornamentAt);
      expect(w.isFirst(end.moment.ornaments[0]!)).toBe(true);
    }, 240000);

    it(`keeps the focus on the plane of the ball's middle through the shot: stem, hook, cap and the ball's edge stand on it (${name(parts)})`, async () => {
      const w = await under(parts);
      const { subjects: s, s06, driver } = w;
      expect(s.ornamentRadius).toBeCloseTo(w.standin.ornamentWidth(w.film.FIRST_SIZE) / 2, 12);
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
      // The shot's own numbers are M1's.
      expect([S06_WIDE, S06_ACROSS, S06_CUT]).toEqual([M1.wide, M1.across, M1.cut]);
      expect(S06_AWAY).toEqual([0.342, 0.272]);
      // The ball's middle is where the ball is drawn: the real ball hangs higher than its stand-in, by its own rule.
      const hang = w.grow.hangPoint(tree, s.ornamentAt!);
      const stood = w.standin.ornamentCentre(tree, { at: s.ornamentAt!, family: w.film.BALL_FAMILY, size: w.film.FIRST_SIZE });
      expect(s.ornament).toEqual(w.dressing.drawnCentre(tree, { at: s.ornamentAt!, family: w.film.BALL_FAMILY, size: w.film.FIRST_SIZE, finish: w.film.FIRST_FINISH }));
      expect([s.ornament[0], s.ornament[2]]).toEqual([stood[0], stood[2]]);
      if (real) expect(s.ornament[1]).toBeGreaterThan(stood[1] + 0.005);
      else expect(s.ornament).toEqual(stood);
      // The stem stands straight over the ball's middle. Under a stand-in it is the fir's rule: the drop of the hang
      // point under its stem. Under the ball drawn real it is the stem that ball hangs from, by the dressing's own
      // record of it (the lead's ruling of 9:48 AM MT, Dec 13): the stem the hook lies over, which is never higher.
      const hung = w.dressing.placeBall(tree, { at: s.ornamentAt!, family: w.film.BALL_FAMILY, size: w.film.FIRST_SIZE, finish: w.film.FIRST_FINISH, colour: '#000000' });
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
        // At the bottom the share of the ball's height under the edge only grows, to M1's at the most.
        const cut = Math.max(0, (mid.y + tall - 1) / (2 * tall));
        expect(cut, `frame ${f}`).toBeLessThanOrEqual((real ? M1.cut : STANDIN_CUT[1]) + 1e-9);
        expect(cut, `frame ${f}`).toBeGreaterThanOrEqual(cutLast - 1e-9);
        cutLast = cut;
        wideLast = 2 * wide;
      }
      // When the push ends the three measures are M1's: the cut on the shot's last frame within a thousandth (the
      // push ends a frame later, on the cut), the width within half a hundredth (a Small ball at 27.2 cm through the
      // shot's lens is 0.434 of the frame's width).
      expect(Math.abs(wideLast - M1.wide)).toBeLessThan(0.005);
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
        const ball = w.dressing.placeBall(tree, { at: s.ornamentAt!, family: w.film.BALL_FAMILY, size: w.film.FIRST_SIZE, finish: w.film.FIRST_FINISH, colour: '#000000' });
        expect(w.balls.hookOf(ball).seated).toBe(true);
        expect(s.stem[1]).toBe(ball.stem!.at[1]);
        expect(last.y).toBeGreaterThan(M1.stem[0]);
        expect(last.y).toBeLessThan(M1.stem[1]);
        const ruled = placeInFilmFrame(driver((s06.endFrame - 1) / fps).camera, ASPECT, [s.ornament[0], hang.y + w.film.STEM_OVER_HANG, s.ornament[2]])!;
        expect(ruled.y).toBeLessThanOrEqual(last.y);
        expect(ruled.y).toBeGreaterThanOrEqual(MACRO_EDGE * ASPECT);
        const began = placeInFilmFrame(driver(s06.startFrame / fps).camera, ASPECT, s.ornament)!;
        console.log(`S06 at hang ${s.ornamentAt}: the film's stem is the drawn ball's, at ${last.y.toFixed(4)} of the frame's height the whole shot (M1's ${M1.stem[0]} to ${M1.stem[1]}), ${((hang.y + w.film.STEM_OVER_HANG - s.stem[1]) * 1000).toFixed(1)} mm under the fir's rule for a stand-in, which would stand at ${ruled.y.toFixed(4)}; the ball's middle at ${began.y.toFixed(4)} on the shot's first frame`);
      } else {
        // The stand-in hangs 20 mm lower under its stem: M1's cut would put the stem 4.6 percent of the width
        // from the top edge, so the stem is held on the frame's line and more of the ball is under the edge.
        expect(last.y).toBeCloseTo(MACRO_EDGE * ASPECT, 9);
        expect(cutLast).toBeGreaterThan(STANDIN_CUT[0]);
        expect(cutLast).toBeLessThan(STANDIN_CUT[1]);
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
    expect(next.said[0]).toMatch(new RegExp(`^first ball: hang ${from} to ${to}, `));
    expect(next.design.ornaments.length).toBe(w.design.ornaments.length);
    // No stem at any point: the ball stays where the design has it, and the line says what is missing.
    const none = await under(parts, true, () => true);
    expect(none.said[0]).toBe(`first ball: no hang point shows to the lens with a stem for its hook; hang ${from} stays`);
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
      const { FIRST_LENS, FIRST_SIZE, FIRST_FINISH, BALL_FAMILY, showsToFirstLens } = w.film;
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
        expect(Math.hypot(s.from[0] - drawn[0], s.from[2] - drawn[2])).toBeCloseTo(FIRST_LENS[i >> 1]![1], 9);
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
    it(`hangs every real ball of its tree under its stem, on a wire of 8 mm, each of the three sizes (${name(parts)}, the real ornaments)`, async () => {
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
        expect(hook.length * 1000, `hang point ${o.at}, ${o.size}`).toBeLessThanOrEqual(WIRE_MM[1]);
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
      for (const size of ['Small', 'Medium', 'Large']) expect(wires[size]?.length ?? 0, size).toBeGreaterThan(0);
      // Every ornament of the theme is built and drawn: 10 Mercury in Mirror, 10 Matte in Satin, the Ribbed in
      // Mirror, 9 Quilted in Glitter and the 9 Teardrops in Mirror, which hang by the same rule. The ball of S10 is
      // hung by the film as the smooth ball (BALL_SET: Mercury) in the place of one of the theme's Ribbed gold
      // ones, so 9 of the 48 wear ribs.
      expect(seen).toBe(48);
      expect(drops).toBe(9);
      expect(design.ornaments.filter((o) => o.design === 'Quilted').length).toBe(9);
      expect(design.ornaments.filter((o) => o.design === 'Quilted').every((o) => o.finish === 'Glitter' && isReal({ family: familyOf(o.design, cat), design: o.design, finish: o.finish }))).toBe(true);
      expect(design.ornaments.filter((o) => o.design === 'Ribbed').length).toBe(9);
      expect(design.ornaments.filter((o) => o.design === 'Ribbed').every((o) => isReal({ family: familyOf(o.design, cat), design: o.design, finish: o.finish }))).toBe(true);
      // No more than one hook of the tree finds no stem within its reach; it keeps its stand-in's height.
      expect(unseated).toBeLessThanOrEqual(1);
      // And no more than one keeps a shorter wire under a stem that stands nearer than 8 mm.
      expect(short).toBeLessThanOrEqual(1);
    }, 240000);
  }
});
