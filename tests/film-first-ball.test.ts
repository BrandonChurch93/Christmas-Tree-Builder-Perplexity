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
/** The share of the ball's height M1 shows under its bottom edge (references/approved/M1.jpg, measured). */
const M1_CUT = 0.42;

/** The looks the rule is asked under: the app as it stands, the real fir, and the real fir with the real strand. */
const LOOKS: readonly (readonly LookPart[])[] = [[], ['fraser'], ['fraser', 'lights']];
const name = (parts: readonly LookPart[]): string => parts.join(' and ') || 'no look word';

/**
 * The film's own files, loaded anew under a look. A tree is grown once and kept (src/scenes/trees.ts), and the look
 * words are read as it grows, as in the page, where they are set before anything is drawn: so each look gets files
 * that have grown nothing yet.
 */
async function under(parts: readonly LookPart[]) {
  vi.resetModules();
  const look = await import('../src/core/lookSettings');
  for (const p of ['fraser', 'room', 'lights'] as const) look.setLook(p, parts.includes(p));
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
    checks: await import('../src/scenes/framingChecks'),
  };
}
afterEach(() => { vi.restoreAllMocks(); vi.resetModules(); });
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
        // The places stand a quarter of the move apart: 20 degrees round the ball, 45 cm to 38 cm.
        expect(deg).toBe(-10 + 5 * i);
        expect(away).toBeCloseTo(0.45 - (0.07 * i) / 4, 12);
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
      expect(w.said.length).toBe(1);
      expect(w.said[0]).toMatch(/^first ball: /);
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

    it(`keeps the stem in the frame the whole shot; the ball may leave by the bottom edge, no further than M1 shows (${name(parts)})`, async () => {
      const w = await under(parts);
      const { subjects: s, s06, driver, tree } = w;
      const { S06_CUT, S06_STEM, placeInFilmFrame } = w.cameras;
      const { MACRO_EDGE } = w.checks;
      // The stem stands over the ball's middle by the ball's hang and the drop of the hang point under the stem.
      const hang = w.grow.hangPoint(tree, s.ornamentAt!);
      expect(s.ornament).toEqual(w.standin.ornamentCentre(tree, { at: s.ornamentAt!, family: w.film.BALL_FAMILY, size: w.film.FIRST_SIZE }));
      expect(s.stem).toEqual([s.ornament[0], hang.y + w.film.STEM_OVER_HANG, s.ornament[2]]);
      expect(s.stem[1] - s.ornament[1]).toBeGreaterThan(s.ornamentRadius);
      // What holds the ball is the shot's subject: the frame's own check (8 percent from every edge) is asked of it.
      expect(w.cameras.macroSubject('S06', s)).toBe(s.stem);
      expect(S06_CUT).toBeLessThanOrEqual(M1_CUT);
      let cutLast = 0;
      for (let f = s06.startFrame; f < s06.endFrame; f += 1) {
        const c = driver(f / fps).camera;
        const mid = placeInFilmFrame(c, ASPECT, s.ornament)!;
        const stem = placeInFilmFrame(c, ASPECT, s.stem)!;
        // The ball's radius as a share of the frame's height, and of its width.
        const tall = s.ornamentRadius / (2 * mid.away * mid.half);
        const wide = tall / ASPECT;
        // The stem: in the frame, where M1 has it, straight over the ball.
        expect(stem.y, `frame ${f}`).toBeCloseTo(S06_STEM, 9);
        expect(stem.x, `frame ${f}`).toBeCloseTo(mid.x, 9);
        // The ball: just right of centre, 8 per cent of the width clear of the sides and of the top.
        expect(mid.x, `frame ${f}`).toBeCloseTo(0.56, 9);
        expect(mid.x - wide, `frame ${f}`).toBeGreaterThanOrEqual(MACRO_EDGE);
        expect(1 - mid.x - wide, `frame ${f}`).toBeGreaterThanOrEqual(MACRO_EDGE);
        expect(mid.y - tall, `frame ${f}`).toBeGreaterThanOrEqual(MACRO_EDGE * ASPECT);
        // At the bottom the line gives way: the share of the ball's height under the edge only grows, to M1's at the most.
        const cut = Math.max(0, (mid.y + tall - 1) / (2 * tall));
        expect(cut, `frame ${f}`).toBeLessThanOrEqual(S06_CUT + 1e-9);
        expect(cut, `frame ${f}`).toBeGreaterThanOrEqual(cutLast - 1e-9);
        cutLast = cut;
      }
      // The push to 38 cm: at its end the ball has left by the bottom edge by about a third of its height.
      expect(cutLast).toBeGreaterThan(0.25);
      expect(cutLast).toBeLessThan(M1_CUT);
    }, 240000);
  }
});
