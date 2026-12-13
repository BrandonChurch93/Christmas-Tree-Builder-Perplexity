// S10's ball and the fit rules (the lead's ruling of 4:06 AM MT, Dec 13): the film's Large ball hangs where the hang
// rule lets it. kit/02-SUBJECT.md: ornaments keep clear of each other and of the wire, and nothing passes through
// anything. Where the ball as the film hangs it does not fit at the gold ball's hang point, it goes to the nearest
// hang point that is free and fits, or changes places with the ball there where both fit after it. A point takes
// the ball only where its hook finds a stem (the film's own term: a real ball's hook is seated there).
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
async function under(parts: readonly LookPart[], real = false) {
  vi.resetModules();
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
  const isSet = (o: Ornament): boolean => familyOf(o.design, cat) === film.BALL_FAMILY && o.colour === film.BALL_SET.colour && o.finish === film.BALL_SET.finish && o.size === film.BALL_SET.size;
  const far = (a: number, b: number): number => { const p = grow.hangPoint(tree, a); const q = grow.hangPoint(tree, b); return Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z); };
  return { film, said, frame, ballLook, theme, seated: seat.design, first, tree, around, isSet, far, familyOf, placing, grow, dressing: await import('../src/world/ornaments/build'), balls: await import('../src/world/ornaments/balls') };
}
afterEach(() => { vi.restoreAllMocks(); vi.resetModules(); });

/** The gold mirror ball of a design that `setBall` picks: the one most toward the fire of the room, never `not`. */
type World = Awaited<ReturnType<typeof under>> & { rooms: typeof import('../src/world/rooms/plan') };
function goldPick(w: World, design: Design, not: Ornament | null): Ornament {
  const golds = w.film.ballsOf(design, cat, w.film.BALL_COLOUR, w.film.BALL_FINISH, not);
  const { roomPlan, inWorld } = w.rooms;
  const plan = roomPlan(w.ballLook.room);
  const fire = inWorld(plan, plan.boxes.find((b) => b.name === w.film.BALL_MIRRORS)!.at);
  return w.film.ornamentToward(golds, w.tree, fire)!;
}

/** Whether the film's ball takes hang point `at`, as the rule asks it: free and fits, or a change of places where both fit; and each hook finds a stem. */
function takes(w: World, design: Design, pick: Ornament, not: Ornament | null, at: number): 'free' | 'swap' | null {
  const rest = design.ornaments.filter((o) => o !== pick);
  const moved: Ornament = { ...pick, ...w.film.BALL_SET, at };
  const other = design.ornaments.find((o) => o.at === at);
  if (!w.film.hookSeats(w.tree, cat, moved)) return null;
  if (!other) return w.placing.fitsAt(w.tree, w.around, cat, rest, moved) ? 'free' : null;
  if (other === not || w.familyOf(other.design, cat) !== w.film.BALL_FAMILY) return null;
  const others = rest.filter((o) => o !== other);
  if (!w.film.hookSeats(w.tree, cat, { ...other, at: pick.at })) return null;
  return w.placing.fitsAt(w.tree, w.around, cat, others, moved) && w.placing.fitsAt(w.tree, w.around, cat, [...others, moved], { ...other, at: pick.at }) ? 'swap' : null;
}

describe("S10's ball and the fit rules", () => {
  it('stays at the gold ball\'s hang point where the film\'s Large ball fits there (no look word)', async () => {
    const w0 = await under([]);
    const w = { ...w0, rooms: await import('../src/world/rooms/plan') };
    const pick = goldPick(w, w.seated, w.first);
    const rest = w.seated.ornaments.filter((o) => o !== pick);
    expect(w.placing.fitsAt(w.tree, w.around, cat, rest, { ...pick, ...w.film.BALL_SET })).toBe(true);
    // A stand-in hangs at any point: the hook's term closes nothing while the real ornaments are off.
    for (let i = 0; i < w.tree.hangCount; i += 1) expect(w.film.hookSeats(w.tree, cat, { ...pick, ...w.film.BALL_SET, at: i })).toBe(true);
    const set = w.frame.design.ornaments.filter(w.isSet);
    expect(set).toEqual([{ ...pick, ...w.film.BALL_SET }]);
    const line = w.said.filter((l) => l.startsWith(`${w.film.BALL_SHOT} ball:`));
    expect(line).toEqual([`${w.film.BALL_SHOT} ball: the ${pick.size} ${pick.colour} ${pick.finish} ball at hang ${pick.at} hangs as a Large Champagne Mirror ball in the film`]);
  }, 240000);

  it('with every real unit on, hangs the Large ball at the gold ball\'s point where it fits there, on a seated hook', async () => {
    // On the lay of look e4aeb42 (rise 1: the bulbs spread by the crown's surface) the wire is clear of the gold
    // ball's point for the film's Large ball too; on the lay before it (look d43838c) it was not, and the ball went
    // on to the nearest point. The rule's other way is held by the next test, with every real unit on as here.
    const w0 = await under(['fraser', 'room', 'lights'], true);
    const w = { ...w0, rooms: await import('../src/world/rooms/plan') };
    const pick = goldPick(w, w.seated, w.first);
    const large: Ornament = { ...pick, ...w.film.BALL_SET };
    const rest = w.seated.ornaments.filter((o) => o !== pick);
    expect(w.placing.fitsAt(w.tree, w.around, cat, rest, pick)).toBe(true);
    expect(w.placing.fitsAt(w.tree, w.around, cat, rest, large)).toBe(true);
    expect(w.placing.onWire(w.tree, w.around.strand, cat, large)).toBe(false);
    expect(w.film.hookSeats(w.tree, cat, large)).toBe(true);
    // The film hangs one ball of its mark, at the gold ball's own point, and changes nothing else.
    const set = w.frame.design.ornaments.filter(w.isSet);
    expect(set).toEqual([large]);
    expect(w.placing.inTheWay(w.tree, w.around, cat, large)).toBe(false);
    const changed = w.frame.design.ornaments.filter((o, i) => JSON.stringify(o) !== JSON.stringify(w.seated.ornaments[i]));
    expect(changed).toEqual([large]);
    // Its hook is seated on a stem there, on a wire of 8 mm: the ball the lens pushes in on hangs on no hook in the air.
    const hook = w.balls.hookOf(w.dressing.placeBall(w.tree, { at: pick.at, family: w.film.BALL_FAMILY, size: large.size, finish: large.finish, colour: '#000000' }));
    expect(hook.seated).toBe(true);
    expect(hook.length * 1000).toBeCloseTo(8, 6);
    // The film says so in one line.
    const line = w.said.filter((l) => l.startsWith(`${w.film.BALL_SHOT} ball:`));
    expect(line).toEqual([`${w.film.BALL_SHOT} ball: the ${pick.size} ${pick.colour} ${pick.finish} ball at hang ${pick.at} hangs as a Large Champagne Mirror ball in the film`]);
    console.log(line[0], `(hang ${pick.at} of ${w.tree.hangCount}, at ${(w.grow.hangPoint(w.tree, pick.at).y / w.tree.height).toFixed(2)} of the height)`);
    // The lens of S10 looks at the ball where it hangs, and its first ornament is another.
    const subjects = w.film.filmSubjects(w.frame.design, config);
    expect(subjects.ball).toEqual(w.dressing.drawnCentre(w.tree, { at: pick.at, family: w.film.BALL_FAMILY, size: w.film.BALL_SET.size, finish: w.film.BALL_SET.finish }));
    expect(subjects.ornamentAt).not.toBe(pick.at);
  }, 240000);

  it('with every real unit on, a Large ball in the wire\'s way goes to the nearest hang point that takes it, on a seated hook', async () => {
    const w0 = await under(['fraser', 'room', 'lights'], true);
    const w = { ...w0, rooms: await import('../src/world/rooms/plan') };
    const gold: Omit<Ornament, 'at'> = { design: 'Ribbed', colour: w.film.BALL_COLOUR, finish: w.film.BALL_FINISH, size: 'Small' };
    const bare: Design = { ...w.theme, ornaments: [] };
    // A made design of one gold ball, found by the rule's own questions and by no number: at the first hang point
    // where a Small ball fits on a seated hook and the film's Large one comes within the wire's clear room.
    let a = -1;
    for (let i = 0; i < w.tree.hangCount && a < 0; i += 1) {
      const small: Ornament = { ...gold, at: i };
      const large: Ornament = { ...gold, ...w.film.BALL_SET, at: i };
      if (w.placing.fitsAt(w.tree, w.around, cat, [], small) && w.film.hookSeats(w.tree, cat, small) && w.placing.onWire(w.tree, w.around.strand, cat, large)) a = i;
    }
    expect(a).toBeGreaterThanOrEqual(0);
    const pick: Ornament = { ...gold, at: a };
    const design: Design = { ...bare, ornaments: [pick] };
    const out = w.film.setBall(design, cat, config.seed, w.ballLook.room, null);
    const to = out.at!;
    expect(to).not.toBe(a);
    const moved: Ornament = { ...pick, ...w.film.BALL_SET, at: to };
    expect(out.design.ornaments).toEqual([moved]);
    expect(takes(w, design, pick, null, to)).toBe('free');
    expect(w.placing.fitsAt(w.tree, w.around, cat, [], moved)).toBe(true);
    expect(w.placing.inTheWay(w.tree, w.around, cat, moved)).toBe(false);
    const hook = w.balls.hookOf(w.dressing.placeBall(w.tree, { at: to, family: w.film.BALL_FAMILY, size: moved.size, finish: moved.finish, colour: '#000000' }));
    expect(hook.seated).toBe(true);
    // It is the nearest: no hang point nearer to the gold ball's takes the ball.
    const reach = w.far(a, to);
    for (let i = 0; i < w.tree.hangCount; i += 1) {
      if (i === a || i === to) continue;
      const d = w.far(a, i);
      if (d < reach || (d === reach && i < to)) expect(takes(w, design, pick, null, i), `hang ${i}`).toBeNull();
    }
    // The film says so in one line, with the reason and the way; the design it was handed is as it was.
    expect(out.said).toBe(`${w.film.BALL_SHOT} ball: the Small ${pick.colour} ${pick.finish} ball at hang ${a} does not fit there as a Large Champagne Mirror ball (in the way of the strand's wire); it hangs at hang ${to}, ${reach.toFixed(2)} m, a free point that fits`);
    expect(design.ornaments).toEqual([pick]);
  }, 240000);

  it('changes places with the ball at the nearest point where both fit after it, and never with the first ornament', async () => {
    const w0 = await under([]);
    const w = { ...w0, rooms: await import('../src/world/rooms/plan') };
    const gold: Omit<Ornament, 'at'> = { design: 'Ribbed', colour: w.film.BALL_COLOUR, finish: w.film.BALL_FINISH, size: 'Small' };
    const red: Omit<Ornament, 'at'> = { design: 'Mercury', colour: 'Red', finish: 'Matte', size: 'Small' };
    const bare: Design = { ...w.theme, ornaments: [] };
    const fitsBare = (o: Ornament): boolean => w.placing.fitsAt(w.tree, w.around, cat, [], o);
    // A made design of two balls, found by the rule's own questions and by no number: a gold ball where a Small fits
    // and the film's Large does not, and a red ball on the nearest point where the Large fits, clear of the gold's.
    let made: { a: number; q: number } | null = null;
    for (let a = 0; a < w.tree.hangCount && !made; a += 1) {
      if (!fitsBare({ ...gold, at: a }) || fitsBare({ ...gold, ...w.film.BALL_SET, at: a })) continue;
      const q = w.placing.nearestFit(w.tree, w.around, cat, [], a, { ...gold, ...w.film.BALL_SET });
      if (q < 0 || !fitsBare({ ...red, at: q })) continue;
      if (w.placing.fitsAt(w.tree, w.around, cat, [{ ...gold, ...w.film.BALL_SET, at: q }], { ...red, at: a })) made = { a, q };
    }
    expect(made).not.toBeNull();
    const { a, q } = made!;
    const goldAt: Ornament = { ...gold, at: a };
    const redAt: Ornament = { ...red, at: q };
    const design: Design = { ...bare, ornaments: [goldAt, redAt] };
    const out = w.film.setBall(design, cat, config.seed, w.ballLook.room, null);
    expect(out.at).toBe(q);
    expect(out.design.ornaments).toEqual([{ ...gold, ...w.film.BALL_SET, at: q }, { ...red, at: a }]);
    expect(out.said).toContain(`it hangs at hang ${q}, ${w.far(a, q).toFixed(2)} m, and changes places with the Small Red Matte there`);
    // The design it was handed is as it was.
    expect(design.ornaments).toEqual([goldAt, redAt]);
    // The first ornament is never moved for it: the Large ball then goes on to the next point that takes it.
    const kept = w.film.setBall(design, cat, config.seed, w.ballLook.room, redAt);
    expect(kept.at).not.toBe(q);
    expect(kept.design.ornaments.find((o) => o.at === q)).toEqual(redAt);
    expect(w.placing.fitsAt(w.tree, w.around, cat, [redAt], kept.design.ornaments.find(w.isSet)!)).toBe(true);
    expect(w.far(a, kept.at!)).toBeGreaterThanOrEqual(w.far(a, q));
  }, 240000);
});
