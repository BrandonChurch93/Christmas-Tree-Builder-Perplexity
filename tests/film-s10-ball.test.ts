// S10's ball and the fit rules (the lead's ruling of 4:06 AM MT and decision (125) of 9:36 PM MT, Dec 13): the film's
// Large ball is held to the film's place, where the hang rule lets it. kit/02-SUBJECT.md: ornaments keep clear of
// each other and of the wire, and nothing passes through anything. The ball hangs at the open hang place nearest the
// film's place: clear of the wire, the trunk and the trimmings, and only where its hook finds a stem (the film's own
// term: a real ball's hook is seated there). The theme fills round it: what hangs in its way gives way to the nearest
// place where it fits, never the first ornament.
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

/** The film's own files, loaded anew under a look (tests/film-first-ball.test.ts says why). */
async function under(parts: readonly LookPart[], real = false, noStem: ((at: number) => boolean) | null = null) {
  vi.resetModules();
  // A made tree for the seated term: the dressing's own answer says no stem stands for a hook at the points named.
  if (noStem) vi.doMock('../src/world/ornaments/balls', async (original) => {
    const own = await original<typeof import('../src/world/ornaments/balls')>();
    return { ...own, hookOf: (ball: Parameters<typeof own.hookOf>[0]) => (noStem(ball.seed) ? { ...own.hookOf(ball), seated: false } : own.hookOf(ball)) };
  });
  const look = await import('../src/core/lookSettings');
  for (const p of ['fraser', 'room', 'lights'] as const) look.setLook(p, parts.includes(p));
  (await import('../src/world/ornaments/ornamentSettings')).setOrnamentLook(real);
  const film = await import('../src/scenes/filmDriver');
  const { buildTimeline } = await import('../src/film/timeline');
  const { shotLook } = await import('../src/film/looks');
  const { themeDesign } = await import('../src/scenes/themes');
  const { treeOf, aroundFor } = await import('../src/scenes/trees');
  const { familyOf } = await import('../src/app/design');
  const placing = await import('../src/scenes/placing');
  const grow = await import('../src/world/tree/grow');
  const tl = buildTimeline(shots as unknown as ShotsFile, config);
  const s10 = tl.shots.find((s) => s.code === film.BALL_SHOT)!;
  const said: string[] = [];
  vi.spyOn(console, 'info').mockImplementation((line: unknown) => { said.push(String(line)); });
  const driver = film.createFilmDriver(config, tl);
  const frame = driver(s10.startFrame / fps);
  const ballLook = shotLook(tl, s10, 0, config);
  // The theme S10 shows as the catalogue gives it, its first ball seated: what `setBall` is handed in the film.
  const theme = themeDesign(ballLook.theme, cat, config.defaults, config.seed);
  const seat = film.seatFirst(theme, cat, config.seed);
  const first = seat.at === null ? null : seat.design.ornaments.find((o) => o.at === seat.at) ?? null;
  const tree = treeOf(theme.species, theme.heightFt, config.seed);
  const around = aroundFor(theme, config.seed);
  // The film's mark is told by its design too (the lead's decision (371) of Dec 14): the theme's own gold balls may
  // be Large Champagne Mirror ones, and they are Ribbed, never the film's smooth Mercury.
  const isSet = (o: Ornament): boolean => familyOf(o.design, cat) === film.BALL_FAMILY && film.isFilmBall(o);
  return { film, said, frame, ballLook, theme, seated: seat.design, first, tree, around, isSet, familyOf, placing, grow, dressing: await import('../src/world/ornaments/build'), balls: await import('../src/world/ornaments/balls') };
}
afterEach(() => { vi.restoreAllMocks(); vi.doUnmock('../src/world/ornaments/balls'); vi.resetModules(); });

type World = Awaited<ReturnType<typeof under>>;
/** How far the film's ball, drawn at a hang point, is from the film's place, in metres. */
function far(w: World, at: number): number {
  const c = w.dressing.drawnCentre(w.tree, { at, family: w.film.BALL_FAMILY, design: w.film.BALL_SET.design, size: w.film.BALL_SET.size, finish: w.film.BALL_SET.finish });
  const p = w.film.BALL_PLACE;
  return Math.hypot(c[0] - p[0], c[1] - p[1], c[2] - p[2]);
}
const mm = (m: number): string => `${(m * 1000).toFixed(0)} mm`;

/** The gold mirror ball of a design that `setBall` picks: the one that hangs nearest the film's place, never `not`. */
function goldPick(w: World, design: Design, not: Ornament | null): Ornament {
  const golds = w.film.ballsOf(design, cat, w.film.goldOf(design, cat, not), w.film.BALL_FINISH, not);
  expect(w.film.BALL_COLOURS).toContain(w.film.goldOf(design, cat, not));
  expect(golds.every((o) => o.finish === w.film.BALL_FINISH && w.film.BALL_COLOURS.includes(o.colour))).toBe(true);
  return [...golds].sort((a, b) => far(w, a.at) - far(w, b.at) || a.at - b.at)[0]!;
}

/** Whether a hang point is open to the film's ball, as the rule asks it: nothing that is not an ornament in its way, and a stem for its hook. */
function open(w: World, pick: Ornament, at: number): boolean {
  const ball: Ornament = { ...pick, ...w.film.BALL_SET, at };
  return !w.placing.inTheWay(w.tree, w.around, cat, ball) && w.film.hookSeats(w.tree, cat, ball);
}

/**
 * The film's design as the rule leaves it: one ball of the film's mark, at the open place nearest the film's place
 * (a nearer open place is passed by only where the first ornament would have to give way), the theme round it, each
 * ornament that gave way where it fits, the count kept, and the film's one line. Hands back the ball and the pick.
 */
function holds(w: World): { pick: Ornament; ball: Ornament } {
  const pick = goldPick(w, w.seated, w.first);
  const now = w.frame.design.ornaments;
  const set = now.filter(w.isSet);
  expect(set.length).toBe(1);
  const ball = set[0]!;
  expect(ball).toEqual({ ...pick, ...w.film.BALL_SET, at: ball.at });
  expect(w.film.BALL_PLACE).toEqual([-0.64, 0.343, 0.106]);
  expect(open(w, pick, ball.at)).toBe(true);
  const first = w.first!;
  const firstSpace = w.placing.spaceOf(w.tree, first, cat);
  for (let i = 0; i < w.tree.hangCount; i += 1) {
    if (far(w, i) >= far(w, ball.at) || !open(w, pick, i)) continue;
    const there = w.placing.spaceOf(w.tree, { ...ball, at: i }, cat);
    expect(i === first.at || w.placing.touching(there, firstSpace), `hang ${i} is nearer the film's place and open`).toBe(true);
  }
  // The theme round it: the same count, the same ornaments by kind in the same order but for the film's mark, the
  // first ornament where it hung, no two at one point, none touching, none in the way of what is not an ornament.
  expect(now.length).toBe(w.seated.ornaments.length);
  now.forEach((o, i) => { if (o !== ball) expect({ ...o, at: 0 }).toEqual({ ...w.seated.ornaments[i]!, at: 0 }); });
  expect(now.find((o) => o.at === first.at)).toEqual(first);
  expect(new Set(now.map((o) => o.at)).size).toBe(now.length);
  expect(w.placing.touchingPairs(w.tree, cat, now)).toEqual([]);
  expect([...w.placing.wireCrossings(w.tree, w.around.strand, cat, now), ...w.placing.trunkCrossings(w.tree, cat, now), ...w.placing.trimCrossings(w.tree, w.around, cat, now)]).toEqual([]);
  // Those that gave way stood at the ball's point or touched the ball there; nothing else moved.
  const space = w.placing.spaceOf(w.tree, ball, cat);
  const gave = w.seated.ornaments.filter((o, i) => o !== pick && now[i]!.at !== o.at);
  for (const o of gave) expect(o.at === ball.at || w.placing.touching(space, w.placing.spaceOf(w.tree, o, cat)), `the ornament at hang ${o.at} stood in the ball's way`).toBe(true);
  const way = gave.length === 0 ? 'nothing gives way' : `${gave.length} of the theme give${gave.length === 1 ? 's' : ''} way (${gave.map((o) => `the ${o.size} ${o.colour} ${o.finish} at hang ${o.at} to ${now[w.seated.ornaments.indexOf(o)]!.at}`).join('; ')})`;
  // The film says so in one line, once.
  const line = w.said.filter((l) => l.startsWith(`${w.film.BALL_SHOT} ball:`));
  expect(line).toEqual([`${w.film.BALL_SHOT} ball: the ${pick.size} ${pick.colour} ${pick.finish} ball at hang ${pick.at} hangs as a Large Champagne Mirror ball in the film ${ball.at === pick.at ? 'there' : `at hang ${ball.at}`}, the open place nearest the film's place (${mm(far(w, ball.at))} from it): ${way}`]);
  return { pick, ball };
}

describe("S10's ball and the fit rules", () => {
  it('hangs the film\'s Large ball at the open place nearest the film\'s place, the theme round it (no look word)', async () => {
    const w = await under([]);
    const { pick } = holds(w);
    // A stand-in hangs at any point: the hook's term closes nothing while the real ornaments are off.
    for (let i = 0; i < w.tree.hangCount; i += 1) expect(w.film.hookSeats(w.tree, cat, { ...pick, ...w.film.BALL_SET, at: i })).toBe(true);
  }, 240000);

  it('with every real unit on, hangs the Large ball at the open place nearest the film\'s place, on a seated hook', async () => {
    const w = await under(['fraser', 'room', 'lights'], true);
    const { ball } = holds(w);
    expect(w.placing.onWire(w.tree, w.around.strand, cat, ball)).toBe(false);
    // Its hook is seated on a stem there, on a wire of 8 mm: the ball the lens pushes in on hangs on no hook in the air.
    const hook = w.balls.hookOf(w.dressing.placeBall(w.tree, { at: ball.at, family: w.film.BALL_FAMILY, size: ball.size, finish: ball.finish, colour: '#000000' }));
    expect(hook.seated).toBe(true);
    expect(hook.length * 1000).toBeCloseTo(8, 6);
    console.log(w.said.find((l) => l.startsWith(`${w.film.BALL_SHOT} ball:`)), `(hang ${ball.at} of ${w.tree.hangCount}, at ${(w.grow.hangPoint(w.tree, ball.at).y / w.tree.height).toFixed(2)} of the height)`);
    // The lens of S10 looks at the ball where it hangs, and its first ornament is another.
    const subjects = w.film.filmSubjects(w.frame.design, config);
    expect(subjects.ball).toEqual(w.dressing.drawnCentre(w.tree, { at: ball.at, family: w.film.BALL_FAMILY, size: w.film.BALL_SET.size, finish: w.film.BALL_SET.finish }));
    expect(subjects.ornamentAt).not.toBe(ball.at);
  }, 240000);

  it('with every real unit on, a gold ball that hangs anywhere goes to the open place nearest the film\'s place, and past a place with no stem for its hook', async () => {
    const parts = ['fraser', 'room', 'lights'] as const;
    const gold: Omit<Ornament, 'at'> = { design: 'Ribbed', colour: 'Gold', finish: 'Mirror', size: 'Small' };
    /** A made design of one gold ball, found by the rule's own questions and by no number: at the first hang point where a Small ball fits on a seated hook and the film's Large one comes within the wire's clear room. */
    const made = (w: World): { design: Design; pick: Ornament } => {
      let a = -1;
      for (let i = 0; i < w.tree.hangCount && a < 0; i += 1) {
        const small: Ornament = { ...gold, at: i };
        const large: Ornament = { ...gold, ...w.film.BALL_SET, at: i };
        if (w.placing.fitsAt(w.tree, w.around, cat, [], small) && w.film.hookSeats(w.tree, cat, small) && w.placing.onWire(w.tree, w.around.strand, cat, large)) a = i;
      }
      expect(a).toBeGreaterThanOrEqual(0);
      const pick: Ornament = { ...gold, at: a };
      return { design: { ...w.theme, ornaments: [pick] }, pick };
    };
    /** The rule on the made design: the ball hangs at the nearest open place, on a seated hook, and no nearer place is open. */
    const asked = (w: World): { to: number; passed: number } => {
      const { design, pick } = made(w);
      const a = pick.at;
      const out = w.film.setBall(design, cat, config.seed, null);
      const to = out.at!;
      expect(to).not.toBe(a);
      const moved: Ornament = { ...pick, ...w.film.BALL_SET, at: to };
      expect(out.design.ornaments).toEqual([moved]);
      expect(w.placing.fitsAt(w.tree, w.around, cat, [], moved)).toBe(true);
      expect(w.placing.inTheWay(w.tree, w.around, cat, moved)).toBe(false);
      const hook = w.balls.hookOf(w.dressing.placeBall(w.tree, { at: to, family: w.film.BALL_FAMILY, size: moved.size, finish: moved.finish, colour: '#000000' }));
      expect(hook.seated).toBe(true);
      // The place its own ball hung at is not open (the wire), and the rule never asks how far the ball has to go.
      expect(open(w, pick, a)).toBe(false);
      let passed = 0;
      for (let i = 0; i < w.tree.hangCount; i += 1) {
        if (i === to) continue;
        if (far(w, i) < far(w, to) || (far(w, i) === far(w, to) && i < to)) { passed += 1; expect(open(w, pick, i), `hang ${i}`).toBe(false); }
      }
      // The film says so in one line; the design it was handed is as it was.
      expect(out.said).toBe(`${w.film.BALL_SHOT} ball: the Small ${pick.colour} ${pick.finish} ball at hang ${a} hangs as a Large Champagne Mirror ball in the film at hang ${to}, the open place nearest the film's place (${mm(far(w, to))} from it): nothing gives way`);
      expect(design.ornaments).toEqual([pick]);
      return { to, passed };
    };
    const first = asked(await under(parts, true));
    // The same tree with no stem for a hook at that one place: the rule passes it by and takes the next open place,
    // no nearer the film's place than the one it lost.
    const next = await under(parts, true, (i) => i === first.to);
    const second = asked(next);
    expect(second.to).not.toBe(first.to);
    expect(second.passed).toBeGreaterThan(first.passed);
    expect(far(next, second.to)).toBeGreaterThanOrEqual(far(next, first.to));
    console.log(`S10's ball on a made design: to hang ${first.to} (${first.passed} nearer places not open); with no stem there, to hang ${second.to} (${second.passed} not open)`);
  }, 480000);

  it('finds the same balls whichever of the two golds the theme names, and one ball of the film\'s mark among Large Champagne Mirror ones (decision (371))', async () => {
    for (const real of [false, true]) {
      const w = await under(real ? ['fraser', 'room', 'lights'] : [], real);
      const GOLD = w.film.goldOf(w.seated, cat, w.first);
      const other = w.film.BALL_COLOURS.find((c) => c !== GOLD)!;
      expect([GOLD, other].sort()).toEqual(['Champagne', 'Gold']);
      // The theme both ways: its gold balls in the one gold and in the other, and its Ribbed ones Large, so that with
      // Champagne they carry the film's colour, finish and size, all but its design.
      const way = (colour: string): Design => ({ ...w.seated, ornaments: w.seated.ornaments.map((o) => (o === w.first || w.familyOf(o.design, cat) !== w.film.BALL_FAMILY || o.colour !== GOLD ? o : { ...o, colour, size: o.design === 'Ribbed' ? w.film.BALL_SET.size : o.size })) });
      const sets = [GOLD, other].map((colour) => {
        const design = way(colour);
        const first = design.ornaments.find((o) => o.at === w.first!.at)!;
        expect(w.film.goldOf(design, cat, first)).toBe(colour);
        const golds = w.film.ballsOf(design, cat, null, w.film.BALL_FINISH, first);
        expect(golds.length).toBeGreaterThan(1);
        expect(golds.every((o) => o.design === 'Ribbed' && o.colour === colour && o.finish === w.film.BALL_FINISH)).toBe(true);
        const set = w.film.setBall(design, cat, config.seed, first);
        // One ball of the mark, the smooth one, though the theme's own Ribbed balls beside it may be Large Champagne Mirror too.
        const marked = w.film.filmBalls(set.design, cat, first);
        expect(marked.length, colour).toBe(1);
        expect(marked[0]).toMatchObject({ ...w.film.BALL_SET, at: set.at });
        expect(w.film.goldOf(set.design, cat, first)).toBe(colour);
        expect(set.said).toContain(` ${colour} ${w.film.BALL_FINISH} ball at hang `);
        return { at: set.at, golds: golds.map((o) => o.at), picked: /at hang (\d+) hangs as/.exec(set.said)![1], moved: set.design.ornaments.map((o) => o.at) };
      });
      expect(sets[1]).toEqual(sets[0]);
      expect(sets[0]!.at).not.toBeNull();
    }
    // A design that hangs no mirror ball in either gold is handed back as it is, and the line names both.
    const w = await under([]);
    const none: Design = { ...w.seated, ornaments: w.seated.ornaments.filter((o) => !w.film.BALL_COLOURS.includes(o.colour)) };
    const out = w.film.setBall(none, cat, config.seed, null);
    expect(out.design).toBe(none);
    expect(out.at).toBeNull();
    expect(out.said).toBe(`${w.film.BALL_SHOT} ball: the design hangs no Gold or Champagne Mirror ball; nothing is changed`);
  }, 480000);

  it('makes what hangs in its way give way to the nearest place where it fits, and never the first ornament', async () => {
    const w = await under([]);
    const gold: Omit<Ornament, 'at'> = { design: 'Ribbed', colour: w.film.BALL_COLOUR, finish: w.film.BALL_FINISH, size: 'Small' };
    const red: Omit<Ornament, 'at'> = { design: 'Mercury', colour: 'Red', finish: 'Matte', size: 'Small' };
    const large: Omit<Ornament, 'at'> = { ...gold, ...w.film.BALL_SET };
    const bare: Design = { ...w.theme, ornaments: [] };
    const fitsBare = (o: Ornament): boolean => w.placing.fitsAt(w.tree, w.around, cat, [], o);
    // A made design of two balls, found by the rule's own questions and by no number: a red ball on the open place
    // nearest the film's place, where the film's ball goes, and a gold ball on the first point clear of it.
    const q = w.film.setBall({ ...bare, ornaments: [{ ...gold, at: 0 }] }, cat, config.seed, null).at!;
    expect(fitsBare({ ...red, at: q })).toBe(true);
    let a = -1;
    for (let i = 0; i < w.tree.hangCount && a < 0; i += 1) if (i !== q && fitsBare({ ...gold, at: i }) && w.placing.fitsAt(w.tree, w.around, cat, [{ ...large, at: q }, { ...red, at: q }], { ...gold, at: i })) a = i;
    expect(a).toBeGreaterThanOrEqual(0);
    const goldAt: Ornament = { ...gold, at: a };
    const redAt: Ornament = { ...red, at: q };
    const design: Design = { ...bare, ornaments: [goldAt, redAt] };
    const out = w.film.setBall(design, cat, config.seed, null);
    expect(out.at).toBe(q);
    // The red ball gives way as a hand in the page moves it: to the hang point nearest its own where it fits.
    const r = w.placing.nearestFit(w.tree, w.around, cat, [{ ...large, at: q }], q, red);
    expect(r).toBeGreaterThanOrEqual(0);
    expect(r).not.toBe(q);
    expect(out.design.ornaments).toEqual([{ ...large, at: q }, { ...red, at: r }]);
    expect(out.said).toBe(`${w.film.BALL_SHOT} ball: the Small Gold Mirror ball at hang ${a} hangs as a Large Champagne Mirror ball in the film at hang ${q}, the open place nearest the film's place (${mm(far(w, q))} from it): 1 of the theme gives way (the Small Red Matte at hang ${q} to ${r})`);
    // The design it was handed is as it was.
    expect(design.ornaments).toEqual([goldAt, redAt]);
    // The first ornament never gives way: the Large ball then goes on to the next open place, clear of it.
    const kept = w.film.setBall(design, cat, config.seed, redAt);
    expect(kept.at).not.toBe(q);
    expect(kept.design.ornaments.find((o) => o.at === q)).toEqual(redAt);
    expect(w.placing.fitsAt(w.tree, w.around, cat, [redAt], kept.design.ornaments.find(w.isSet)!)).toBe(true);
    expect(far(w, kept.at!)).toBeGreaterThanOrEqual(far(w, q));
  }, 240000);
});
