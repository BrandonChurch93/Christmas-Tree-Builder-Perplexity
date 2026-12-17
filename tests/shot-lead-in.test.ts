// The lead-in frame (decision (683) 2): the rule tools/shot-part.mjs leads a hold in by, tried with no browser and
// with the film's own driver. On the real fir the far light of the bulbs is made in the frame where a strand comes,
// with each bulb's level of that frame, and only scaled after (src/world/lights/pool.ts 547-595): a hold that begins
// inside twinkle or chase first draws that made-frame and throws its picture away. Every answer below was reckoned
// by hand before the test was run (out/work/film/NOTES.md). NOT tried here: the picture itself, which needs a page.
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import type { ShotsFile } from '../src/film/cut';
import { buildTimeline } from '../src/film/timeline';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { strandBulbs } from '../src/scenes/trees';
// @ts-expect-error a plain module of the tools, with no types of its own
import { factWord, holdWords, lampState, leadFor, leadRule, leadWords, lookHasFarLight, madeFrames, partFrames, readFactWord, reckonHolds, runHold, standsWhole, wanted } from '../tools/lib/shot-parts.mjs';

type State = { frame: number; key: string; kind: 't' | 'f' | 'u'; motion: string; lit: boolean };
type Fact = { frame: number; made: number | null; kind: string; madeKind: string | null };
type Hold = { frames: number[]; leads: { before: number; made: number }[]; seconds: number };
type Rule = { off?: boolean; fade?: boolean; anyTree?: boolean };

const config = raw as unknown as Config;
const tl = buildTimeline(shots as unknown as ShotsFile, config);
// The driver says what it hangs where as it is made and first asked: not this test's matter.
const quiet = <T>(fn: () => T): T => {
  const { info, log } = console;
  console.info = () => {};
  console.log = () => {};
  try { return fn(); } finally { console.info = info; console.log = log; }
};
const driver = quiet(() => createFilmDriver(config, tl));

/** The lamps of a shot as the driver names them, frame by frame. */
function statesOf(code: string, rule: Rule, look: string | null = 'all'): State[] {
  const s = tl.shots.find((x) => x.code === code)!;
  const out: State[] = [];
  quiet(() => { for (let f = s.startFrame; f < s.endFrame; f += 1) out.push(lampState(f, driver(f / tl.grid.fps), strandBulbs, { look, anyTree: rule.anyTree === true })); });
  return out;
}

/** The holds of Preview 06 as its plan has them: 13 s a page, 16 s a frame; S06 from 510 and S10 one frame in two, dear. */
async function planOf(code: string, rule: Rule): Promise<Hold[]> {
  const s = tl.shots.find((x) => x.code === code)!;
  const shot = { code, from: s.startFrame, to: s.endFrame - 1 };
  const { facts } = madeFrames(statesOf(code, rule));
  const factOf = (q: { frame: number }) => facts.get(q.frame);
  const part = (first: number, last: number, every: number, cost: (f: number) => number) => reckonHolds({ frames: partFrames({ shot, first, last, every }), factOf, rule, cost });
  if (code === 'S06') return [...(await part(480, 509, 1, () => 16)), ...(await part(510, 599, 2, () => 95))];
  if (code === 'S10') return part(840, 959, 2, (f) => (f <= 930 ? 237 : 130));
  return part(shot.from, shot.to, 1, () => 16);
}

async function filmOf(rule: Rule) {
  const by = new Map<string, Hold[]>();
  for (const s of tl.shots) by.set(s.code, await planOf(s.code, rule));
  const leads = (code: string) => by.get(code)!.flatMap((h) => h.leads);
  return {
    holds: [...by.values()].reduce((n, h) => n + h.length, 0),
    leads,
    count: Object.fromEntries([...by.keys()].map((c) => [c, leads(c).length]).filter(([, n]) => n !== 0)),
    seconds: [...by.keys()].reduce((n, c) => n + 16 * leads(c).length, 0),
  };
}

const st = (frame: number, key: string, kind: 't' | 'f' | 'u', lit = true): State => ({ frame, key, kind, motion: kind, lit });

describe('where a far light stands', () => {
  it('stands under the look of the real fir with its lights, and under no other words', () => {
    expect(lookHasFarLight('all')).toBe(true);
    expect(lookHasFarLight('fraser,lights')).toBe(true);
    expect(lookHasFarLight('fraser')).toBe(false);
    expect(lookHasFarLight(null)).toBe(false);
    expect(lookHasFarLight('all,-lights')).toBe(false);
  });
});

describe('the made-frame', () => {
  it('is the frame where the strands that stand came, whatever the motion does after', () => {
    const { facts, returns } = madeFrames([st(10, '', 'u'), st(11, 'A', 'u'), st(12, 'A', 'u'), st(13, 'A', 'u'), st(14, 'A', 'u'), st(15, 'A', 't'), st(16, 'A', 't'), st(17, 'A', 't'), st(18, 'B', 't'), st(19, 'B', 't')]);
    expect(facts.get(10).made).toBe(null);
    expect([11, 14, 15, 17].map((f) => facts.get(f).made)).toEqual([11, 11, 11, 11]);
    expect([18, 19].map((f) => facts.get(f).made)).toEqual([18, 18]);
    expect(facts.get(16).madeKind).toBe('u');
    expect(facts.get(19).madeKind).toBe('t');
    expect(returns).toEqual([]);
  });

  it('is the first lit frame where the strands come dark', () => {
    const { facts } = madeFrames([st(20, 'A', 't', false), st(21, 'A', 't'), st(22, 'A', 't')]);
    expect([20, 21, 22].map((f) => facts.get(f).made)).toEqual([null, 21, 21]);
  });

  it('names the frame where strands come back that stood before and went, and the frame where one comes to one that stays', () => {
    expect(madeFrames([st(1, 'A', 't'), st(2, 'B', 't'), st(3, 'A', 't')]).returns).toEqual([3]);
    const { facts, joined } = madeFrames([st(1, 'A', 't'), st(2, 'A + B', 't'), st(3, 'B', 't')]);
    expect(joined).toEqual([2]);
    expect([1, 2, 3].map((f) => facts.get(f).made)).toEqual([1, 2, 3]);
  });
});

describe('whether a frame takes a lead-in', () => {
  const { facts } = madeFrames([st(10, '', 'u'), st(11, 'A', 'u'), st(12, 'A', 'u'), st(13, 'A', 'u'), st(14, 'A', 'u'), st(15, 'A', 't'), st(16, 'A', 't'), st(17, 'A', 't'), st(18, 'B', 't'), st(19, 'B', 't')]);
  const fades = madeFrames([st(30, 'A', 'f'), st(31, 'A', 'f'), st(32, 'A', 'f')]).facts;

  it('takes one where a new page begins inside twinkle or chase', () => {
    expect(leadFor(null, facts.get(16), {}).lead).toBe(11);
    expect(leadFor(null, facts.get(19), {}).lead).toBe(18);
  });

  it('takes none where the hold begins at its made-frame', () => {
    expect(leadFor(null, facts.get(18), {}).lead).toBe(null);
    expect(leadFor(null, facts.get(11), {}).lead).toBe(null);
  });

  it('takes none where the page drew a steady frame of the same strands first: only the rounding differs there', () => {
    const page = leadFor(null, facts.get(13), {}).page;
    expect(leadFor(page, facts.get(16), {}).lead).toBe(null);
  });

  it('takes none after its lead-in for the frames that follow in the page', () => {
    const first = leadFor(null, facts.get(16), {});
    expect(first.lead).toBe(11);
    expect(leadFor(first.page, facts.get(17), {}).lead).toBe(null);
  });

  it('takes none for fade without its word, one with it, and none anywhere with the cure off', () => {
    expect(leadFor(null, fades.get(31), {}).lead).toBe(null);
    expect(leadFor(null, fades.get(31), { fade: true }).lead).toBe(30);
    expect(leadFor(null, fades.get(31), { fade: true, off: true }).lead).toBe(null);
    expect(leadFor(null, facts.get(16), { off: true }).lead).toBe(null);
  });

  it('takes none where no far light stands', () => {
    expect(leadFor(null, facts.get(10), {}).lead).toBe(null);
  });

  it('says so where the strands stand in the page already: the lead-in then needs a new page', () => {
    // The page drew a frame of twinkle with no lead-in (the cure off for it); the next asks for one.
    const page = { span: 11, at: 15, alike: false };
    expect(leadFor(page, facts.get(16), {})).toMatchObject({ lead: 11, again: true });
    expect(leadFor(null, facts.get(16), {})).toMatchObject({ lead: 11, again: false });
  });
});

describe('a hold with a lead-in', () => {
  it('counts the lead-in as a frame of the hold: 16 frames after it where 17 fit without', async () => {
    const states = Array.from({ length: 120 }, (_, i) => st(1080 + i, 'A', 't'));
    const { facts } = madeFrames(states);
    const factOf = (q: { frame: number }) => facts.get(q.frame);
    const frames = states.map((s) => ({ frame: s.frame, stands: 1 }));
    const holds: Hold[] = await reckonHolds({ frames, factOf });
    expect(holds.map((h) => h.frames.length)).toEqual([17, 16, 16, 16, 16, 16, 16, 7]);
    expect(holds.map((h) => h.frames[0])).toEqual([1080, 1097, 1113, 1129, 1145, 1161, 1177, 1193]);
    expect(holds[1]!.seconds).toBe(285);
    expect(holds[0]!.leads).toEqual([]);
    expect(holds.slice(1).map((h) => h.leads)).toEqual([1097, 1113, 1129, 1145, 1161, 1177, 1193].map((f) => [{ before: f, made: 1080 }]));
  });

  it('ends the hold before a lead-in whose strands stand in the page already', async () => {
    // Fade first with no lead-in, then twinkle of the same strands, made at a frame of twinkle: a new page is needed.
    const { facts } = madeFrames([st(28, 'A', 't'), st(29, 'A', 't'), st(30, 'A', 'f'), st(31, 'A', 't')]);
    const holds: Hold[] = await reckonHolds({ frames: [{ frame: 30, stands: 1 }, { frame: 31, stands: 1 }], factOf: (q: { frame: number }) => facts.get(q.frame) });
    expect(holds.map((h) => h.frames)).toEqual([[30], [31]]);
    expect(holds[0]!.leads).toEqual([]);
    expect(holds[1]!.leads).toEqual([{ before: 31, made: 28 }]);
  });

  it('asks the page for the made-frame before the frame, and for nothing more', async () => {
    const { facts } = madeFrames([st(1, 'A', 't'), st(2, 'A', 't'), st(3, 'A', 't')]);
    const asked: string[] = [];
    let t = 0;
    await runHold({
      frames: [{ frame: 2, stands: 1 }, { frame: 3, stands: 1 }], cap: 300, now: () => t, began: 0,
      factOf: (q: { frame: number }) => facts.get(q.frame),
      lead: async (made: number, q: { frame: number }) => { asked.push(`lead ${made} for ${q.frame}`); t += 1; },
      draw: async (q: { frame: number }) => { asked.push(`draw ${q.frame}`); t += 1; },
    });
    expect(asked).toEqual(['lead 1 for 2', 'draw 2', 'draw 3']);
  });
});

describe('the words between the run and its hold', () => {
  it('carry each frame with its made-frame, and read back the same', () => {
    const fact: Fact = { frame: 1097, made: 1080, kind: 't', madeKind: 't' };
    const word = factWord({ frame: 1097, stands: 1 }, fact);
    expect(word).toBe('1097:1:1080:t:t');
    expect(readFactWord(word)).toEqual({ q: { frame: 1097, stands: 1 }, fact });
    expect(factWord({ frame: 5, stands: 2 }, { frame: 5, made: null, kind: 'u', madeKind: null })).toBe('5:2:-:u:-');
    expect(readFactWord('5:2:-:u:-').fact.made).toBe(null);
    // The short word of the tool before the cure still reads, as a frame that takes no lead-in.
    expect(readFactWord('840:2')).toEqual({ q: { frame: 840, stands: 2 }, fact: { frame: 840, made: null, kind: 'u', madeKind: null } });
    expect(holdWords({ shot: 'S12', frames: [{ frame: 1097, stands: 1 }], every: 1, cap: 300, tier: 'look', format: 'preview', look: 'all', factOf: () => fact })).toContain('1097:1:1080:t:t');
  });

  it('carry the three words of the rule', () => {
    expect(leadRule(['node', 'x', '--no-lead'])).toEqual({ off: true, fade: false, anyTree: false });
    expect(leadWords(leadRule(['--lead-fade', '--lead-any-tree']))).toEqual(['--lead-fade', '--lead-any-tree']);
    expect(leadWords({})).toEqual([]);
  });

  it('a frame drawn under another rule of the lead-in does not count as one of this run', () => {
    const plain = wanted({ revision: 'f7a2da5a', tier: 'look', format: 'preview', look: 'all' });
    const off = wanted({ revision: 'f7a2da5a', tier: 'look', format: 'preview', look: 'all', lead: '--no-lead' });
    const record = { frame: 1097, stands: 1, bytes: 9, ...off };
    expect(standsWhole(record, 9, { frame: 1097, stands: 1 }, off).whole).toBe(true);
    expect(standsWhole(record, 9, { frame: 1097, stands: 1 }, plain).why).toBe('another lead: --no-lead, this run none');
  });
});

describe('the film by its own driver', () => {
  it('names the made-frames of the shots that twinkle or chase on the real fir', () => {
    const made = (code: string, frame: number, rule: Rule = {}) => madeFrames(statesOf(code, rule)).facts.get(frame).made;
    expect(made('S03', 342)).toBe(240);
    expect(made('S12', 1097)).toBe(1080);
    // The chase gives way to twinkle at 1140 and the strand stays: the far light is not made again.
    expect(made('S12', 1193)).toBe(1080);
    // The light show (S13 to S18): each cue's colour comes in beside the one before on the frame after the cue and
    // stands alone 8 frames on, and the strand is made on both.
    expect([1203, 1219, 1235, 1251, 1267, 1283, 1299, 1315].map((f) => made('S13', f))).toEqual([1201, 1208, 1231, 1238, 1261, 1268, 1298, 1298]);
    expect(madeFrames(statesOf('S13', {})).joined).toEqual([1201, 1231, 1261, 1291]);
    // S17 stands in the living room on the same fir, whatever the rule on trees.
    expect(made('S17', 1593)).toBe(1591);
    expect(made('S17', 1593, { anyTree: true })).toBe(1591);
    // No far light at all without the look.
    expect(madeFrames(statesOf('S12', {}, null)).facts.get(1097).made).toBe(null);
    for (const s of tl.shots) expect(madeFrames(statesOf(s.code, { anyTree: true })).returns, s.code).toEqual([]);
  });

  it('keeps the 190 holds of the plan and takes 31 lead-ins: S03 2, S04 2, S12 7 and 20 in the light show', async () => {
    const film = await filmOf({});
    expect(film.holds).toBe(190);
    expect(film.count).toEqual({ S03: 2, S04: 2, S12: 7, S13: 5, S14: 5, S15: 3, S16: 3, S17: 3, S18: 1 });
    expect(film.seconds).toBe(496);
    expect(film.leads('S03')).toEqual([{ before: 342, made: 240 }, { before: 358, made: 240 }]);
    expect(film.leads('S04')).toEqual([{ before: 377, made: 375 }, { before: 393, made: 390 }]);
    expect(film.leads('S12')).toEqual([1097, 1113, 1129, 1145, 1161, 1177, 1193].map((f) => ({ before: f, made: 1080 })));
    expect(film.leads('S13').slice(0, 2)).toEqual([{ before: 1217, made: 1208 }, { before: 1233, made: 1231 }]);
  });

  it('takes none with the cure off, and keeps the 190 holds', async () => {
    const film = await filmOf({ off: true });
    expect(film.holds).toBe(190);
    expect(film.count).toEqual({});
  });

  it('takes the same 31 on any tree: no shot of the cut stands on another tree than the fir', async () => {
    const film = await filmOf({ anyTree: true });
    expect(film.holds).toBe(190);
    expect(film.count).toEqual({ S03: 2, S04: 2, S12: 7, S13: 5, S14: 5, S15: 3, S16: 3, S17: 3, S18: 1 });
    expect(film.seconds).toBe(496);
    expect(film.leads('S17').slice(0, 2)).toEqual([{ before: 1577, made: 1560 }, { before: 1593, made: 1591 }]);
  });

  it('takes 58 with fade: 7 in each of S19, S20 and S21, 5 more in the light show and 1 more in S04', async () => {
    const film = await filmOf({ fade: true });
    expect(film.holds).toBe(190);
    expect(film.count).toEqual({ S03: 2, S04: 3, S12: 7, S13: 7, S14: 7, S15: 3, S16: 3, S17: 3, S18: 2, S19: 7, S20: 7, S21: 7 });
  });
});
