import { describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import shots from '../cut/shots.json';
import cues from '../cut/cues.json';
import draft from '../references/drafts/film-draft-02/shots.json';
import { type CueSheet, type ShotsFile, checkCut, gridOf } from '../src/film/cut';
import { formatPosition, frameAt, framesOffBeat, parsePosition, positionAtFrame, positionFrame, positionSeconds, totalFrames } from '../src/film/grid';
import { apertureDiameterMm, horizontalFovDeg, verticalFovDeg } from '../src/film/lens';

const film = config.film;
const g = gridOf(film);
const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const run = (s: ShotsFile, c: CueSheet = cues as CueSheet) => checkCut(s, c, film, draft as unknown as ShotsFile);
const failed = (s: ShotsFile, c?: CueSheet) => run(s, c).filter((x) => !x.ok).map((x) => x.name);

describe('the film grid', () => {
  it('reads bar.beat and the eighth after it', () => {
    expect(parsePosition('11.2', 4)).toEqual({ bar: 11, beat: 2 });
    expect(parsePosition('12.4+', 4)).toEqual({ bar: 12, beat: 4.5 });
    expect(parsePosition('12.5', 4)).toBeNull();
    expect(parsePosition('0.1', 4)).toBeNull();
    expect(parsePosition('twelve', 4)).toBeNull();
    expect(formatPosition({ bar: 12, beat: 4.5 })).toBe('12.4+');
  });

  it('puts positions on seconds and frames', () => {
    expect(positionSeconds({ bar: 17, beat: 1 }, g)).toBe(32);
    expect(positionFrame({ bar: 17, beat: 1 }, g)).toBe(film.landmarks.dropFrame);
    expect(positionFrame({ bar: 32, beat: 3 }, g)).toBe(film.landmarks.photoSnapFrame);
    expect(positionFrame({ bar: 35, beat: 1 }, g)).toBe(film.frames);
    expect(totalFrames(g)).toBe(film.frames);
  });

  it('takes the earlier frame when a hit falls between two', () => {
    expect(positionFrame({ bar: 12, beat: 4.5 }, g)).toBe(712);
    expect(frameAt(23.75, 30)).toBe(712);
    expect(framesOffBeat(712, g)).toBeCloseTo(7, 6);
    expect(framesOffBeat(960, g)).toBe(0);
  });

  it('reads a frame back as a position', () => {
    expect(positionAtFrame(960, g)).toEqual({ bar: 17, beat: 1 });
    const p = positionAtFrame(1890, g);
    expect(p.bar).toBe(32);
    expect(p.beat).toBeCloseTo(3, 9);
  });
});

describe('lens arithmetic', () => {
  it('gives the field of view a camera operator expects', () => {
    expect(horizontalFovDeg(18)).toBeCloseTo(90, 6);
    expect(verticalFovDeg(35, 16 / 9)).toBeCloseTo(32.27, 1);
    expect(verticalFovDeg(100, 16 / 9)).toBeCloseTo(11.56, 1);
    expect(apertureDiameterMm(100, 2.8)).toBeCloseTo(35.71, 2);
  });
});

describe('the cut', () => {
  it('is green as committed', () => {
    const checks = run(shots as unknown as ShotsFile);
    expect(checks.filter((c) => !c.ok)).toEqual([]);
    expect(checks.length).toBeGreaterThanOrEqual(13);
  });

  it('catches a gap', () => {
    const s = copy(shots) as unknown as ShotsFile;
    s.shots[4].f0 += 15;
    expect(failed(s)).toContain('contiguous');
  });

  it('catches a landmark that moved', () => {
    const s = copy(shots) as unknown as ShotsFile;
    const drop = s.shots.find((x) => x.code === 'S11')!;
    const before = s.shots.find((x) => x.code === 'S10')!;
    drop.start = '17.2';
    drop.f0 += 15;
    drop.t0 += 0.5;
    drop.bars -= 0.25;
    before.end = '17.2';
    before.f1 += 15;
    before.t1 += 0.5;
    before.bars += 0.25;
    const names = failed(s);
    expect(names).toContain('landmarks');
    expect(names).toContain('draft');
  });

  it('catches a cue outside its shot and a cue word the sheet does not have', () => {
    const s = copy(shots) as unknown as ShotsFile;
    s.shots[0].cues[1].at = '3.2';
    s.shots[0].cues[1].t = 4.5;
    s.shots[1].cues[0].expect = 'boom';
    expect(failed(s)).toContain('cues');
  });

  it('catches a cue sheet that says something else', () => {
    const c = copy(cues) as CueSheet;
    c.scenes[10].cues[0].do = 'Something else';
    expect(failed(shots as unknown as ShotsFile, c)).toEqual(['cue sheet']);
  });

  it('catches a shot with no camera plan', () => {
    const s = copy(shots) as unknown as ShotsFile;
    delete s.shots[2].lens;
    expect(failed(s)).toEqual(['camera plan']);
  });
});
