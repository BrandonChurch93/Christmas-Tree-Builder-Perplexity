// The pictures of the interface in the film (src/ui/film-pictures.ts): the film asks for every picture at once and
// waits until each stands whole or has failed, under one cap. Told with a made-up loader: no page, no file, no clock.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DECODE_GIVEN_UP, FILM_PICTURES_CAP_MS, pictureSettled, picturesStand, type FilmPicture, type Later, type PicturesTold } from '../src/ui/film-pictures';

/** A made-up picture. `loads` and `fails` do the watcher's part first (src/ui/tiles.ts) and then let the answer be heard. */
class Made implements FilmPicture {
  loading = 'lazy';
  isConnected = true;
  /** None unless a test gives one (`withDecode`). */
  decode?: () => Promise<void>;
  private readonly classes = new Set<string>();
  private readonly ears = { load: new Set<() => void>(), error: new Set<() => void>() };
  readonly classList = { contains: (name: string): boolean => this.classes.has(name) };
  constructor(private readonly src: string, stands = false) {
    if (stands) this.classes.add('in');
  }
  getAttribute(name: string): string | null {
    return name === 'src' ? this.src : null;
  }
  addEventListener(type: 'load' | 'error', heard: () => void): void {
    this.ears[type].add(heard);
  }
  removeEventListener(type: 'load' | 'error', heard: () => void): void {
    this.ears[type].delete(heard);
  }
  loads(): void {
    this.classes.add('in');
    for (const heard of [...this.ears.load]) heard();
  }
  fails(): void {
    this.isConnected = false;
    for (const heard of [...this.ears.error]) heard();
  }
  /** An answer heard with the watcher's part left undone: the picture neither stands nor is taken out. */
  murmurs(): void {
    for (const heard of [...this.ears.load]) heard();
  }
  get listening(): number {
    return this.ears.load.size + this.ears.error.size;
  }
}

/** Gives a made-up picture a decoding that answers only when the test says so, and counts how often it is asked. */
const withDecode = (p: Made): { asked: number; decoded: () => void; refused: () => void } => {
  const box = { asked: 0, decoded: (): void => undefined, refused: (): void => undefined };
  p.decode = () => {
    box.asked += 1;
    return new Promise<void>((resolve, reject) => {
      box.decoded = () => resolve();
      box.refused = () => reject(new Error('made up'));
    });
  };
  return box;
};

/** A made-up clock: nothing runs unless the test runs it. */
const madeClock = (): { later: Later; set: { ms: number; run: () => void; off: boolean }[] } => {
  const set: { ms: number; run: () => void; off: boolean }[] = [];
  const later: Later = (run, ms) => {
    const one = { ms, run, off: false };
    set.push(one);
    return () => {
      one.off = true;
    };
  };
  return { later, set };
};

/** Lets every promise that can go on go on. */
const settle = async (): Promise<void> => {
  for (let i = 0; i < 8; i += 1) await Promise.resolve();
};

const watch = (p: Promise<PicturesTold>): { told: PicturesTold | null } => {
  const box: { told: PicturesTold | null } = { told: null };
  void p.then((v) => {
    box.told = v;
  });
  return box;
};

describe('the pictures of the interface in the film', () => {
  it('says a picture is settled when it is shown or has been taken out, and not before', () => {
    const p = new Made('/assets/tiles/a.webp');
    expect(pictureSettled(p)).toBe(false);
    p.loads();
    expect(pictureSettled(p)).toBe(true);
    const q = new Made('/assets/tiles/b.webp');
    q.fails();
    expect(pictureSettled(q)).toBe(true);
  });

  it('waits for nothing where no picture stands in the markup or every one stands already, and sets no clock', async () => {
    const clock = madeClock();
    const none = watch(picturesStand([], new Set(), FILM_PICTURES_CAP_MS, clock.later));
    const kept = [new Made('/a.webp', true), new Made('/b.webp', true)];
    const all = watch(picturesStand(kept, new Set(), FILM_PICTURES_CAP_MS, clock.later));
    await settle();
    expect(none.told).toEqual({ asked: 0, waited: 0, late: 0, undecoded: 0 });
    // The kept pictures are asked for all the same (a word to the page that costs nothing), and none is waited for.
    expect(all.told).toEqual({ asked: 2, waited: 0, late: 0, undecoded: 0 });
    expect(clock.set.length).toBe(0);
    expect(kept.map((p) => p.listening)).toEqual([0, 0]);
  });

  it('asks for every picture at once and resolves only when each stands whole or has failed', async () => {
    const clock = madeClock();
    const [a, b, c, kept] = [new Made('/a.webp'), new Made('/b.webp'), new Made('/c.webp'), new Made('/d.webp', true)];
    const got = watch(picturesStand([a, b, c, kept], new Set(), FILM_PICTURES_CAP_MS, clock.later));
    // At once: before any file has answered, every picture is asked for, the ones out of sight too.
    expect([a, b, c, kept].map((p) => p.loading)).toEqual(['eager', 'eager', 'eager', 'eager']);
    expect(clock.set.map((t) => t.ms)).toEqual([FILM_PICTURES_CAP_MS]);
    expect(kept.listening).toBe(0);
    await settle();
    expect(got.told).toBeNull();
    a.loads();
    await settle();
    expect(got.told).toBeNull();
    // A file that fails is an answer: the watcher takes the picture out and the drawn shape stays.
    b.fails();
    await settle();
    expect(got.told).toBeNull();
    // An answer with the picture neither shown nor taken out is no end.
    c.murmurs();
    await settle();
    expect(got.told).toBeNull();
    c.loads();
    await settle();
    expect(got.told).toEqual({ asked: 4, waited: 3, late: 0, undecoded: 0 });
    // The cap is called off and nothing goes on listening.
    expect(clock.set[0]!.off).toBe(true);
    expect([a, b, c].map((p) => p.listening)).toEqual([0, 0, 0]);
    // Asked again, as the same frame is: nothing is asked for, nothing waited for, no clock set.
    const again = watch(picturesStand([a, c, kept], new Set(), FILM_PICTURES_CAP_MS, clock.later));
    await settle();
    expect(again.told).toEqual({ asked: 0, waited: 0, late: 0, undecoded: 0 });
    expect(clock.set.length).toBe(1);
  });

  it('is held by no file: the cap strikes a picture that neither comes nor fails, once in a page', async () => {
    expect(FILM_PICTURES_CAP_MS).toBe(4000);
    const clock = madeClock();
    const givenUp = new Set<string>();
    const [a, hung] = [new Made('/a.webp'), new Made('/hung.webp')];
    const got = watch(picturesStand([a, hung], givenUp, FILM_PICTURES_CAP_MS, clock.later));
    a.loads();
    await settle();
    expect(got.told).toBeNull();
    clock.set[0]!.run();
    await settle();
    expect(got.told).toEqual({ asked: 2, waited: 2, late: 1, undecoded: 0 });
    expect([...givenUp]).toEqual(['/hung.webp']);
    expect([a, hung].map((p) => p.listening)).toEqual([0, 0]);
    // The next frame of the page does not wait for it again: no second cap.
    const next = watch(picturesStand([a, hung, new Made('/hung.webp')], givenUp, FILM_PICTURES_CAP_MS, clock.later));
    await settle();
    expect(next.told).toEqual({ asked: 1, waited: 0, late: 0, undecoded: 0 });
    expect(clock.set.length).toBe(1);
    // A cap that strikes after the wait has ended does nothing more.
    const b = new Made('/b.webp');
    const last = watch(picturesStand([b], givenUp, FILM_PICTURES_CAP_MS, clock.later));
    b.loads();
    await settle();
    expect(last.told).toEqual({ asked: 1, waited: 1, late: 0, undecoded: 0 });
    clock.set[1]!.run();
    await settle();
    expect(last.told).toEqual({ asked: 1, waited: 1, late: 0, undecoded: 0 });
    expect([...givenUp]).toEqual(['/hung.webp']);
  });

  it('decodes a picture that has loaded before the frame is taken, under the same cap, and once a decoding has not answered asks none again', async () => {
    const clock = madeClock();
    const givenUp = new Set<string>();
    const [a, b, f, kept] = [new Made('/a.webp'), new Made('/b.webp'), new Made('/f.webp'), new Made('/k.webp', true)];
    const [da, db, df, dk] = [withDecode(a), withDecode(b), withDecode(f), withDecode(kept)];
    const got = watch(picturesStand([a, b, f, kept], givenUp, FILM_PICTURES_CAP_MS, clock.later));
    a.loads();
    await settle();
    // Loaded is not enough. a's decoding is asked; b's is not before its file has answered; a kept picture's never.
    expect([da.asked, db.asked, df.asked, dk.asked]).toEqual([1, 0, 0, 0]);
    expect(got.told).toBeNull();
    b.loads();
    // A picture whose file failed is taken out and asked no decoding.
    f.fails();
    await settle();
    expect([da.asked, db.asked, df.asked, dk.asked]).toEqual([1, 1, 0, 0]);
    expect(got.told).toBeNull();
    da.decoded();
    await settle();
    expect(got.told).toBeNull();
    // A decoding refused is an answer: the picture is drawn as the page draws it.
    db.refused();
    await settle();
    expect(got.told).toEqual({ asked: 4, waited: 3, late: 0, undecoded: 0 });
    expect(clock.set[0]!.off).toBe(true);
    expect(givenUp.size).toBe(0);
    // The cap: a decoding that never answers ends the wait once, and the file is not given up.
    const c = new Made('/c.webp');
    const dc = withDecode(c);
    const capped = watch(picturesStand([c], givenUp, FILM_PICTURES_CAP_MS, clock.later));
    c.loads();
    await settle();
    expect(dc.asked).toBe(1);
    expect(capped.told).toBeNull();
    clock.set[1]!.run();
    await settle();
    expect(capped.told).toEqual({ asked: 1, waited: 1, late: 0, undecoded: 1 });
    expect([...givenUp]).toEqual([DECODE_GIVEN_UP]);
    // After that the wait for the files goes on as before, and no decoding is asked in that page.
    const d = new Made('/d.webp');
    const dd = withDecode(d);
    const after = watch(picturesStand([d], givenUp, FILM_PICTURES_CAP_MS, clock.later));
    await settle();
    expect(after.told).toBeNull();
    d.loads();
    await settle();
    expect(dd.asked).toBe(0);
    expect(after.told).toEqual({ asked: 1, waited: 1, late: 0, undecoded: 0 });
    // The late answer of the struck decoding does nothing more.
    dc.decoded();
    await settle();
    expect(capped.told).toEqual({ asked: 1, waited: 1, late: 0, undecoded: 1 });
  });

  it('is the film\'s alone: the show awaits it once, before the styles are worked out, and a visitor\'s page holds nothing of it', () => {
    const read = (file: string): string => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    const film = read('src/ui/film.ts');
    expect(film).toContain("import { picturesStand } from './film-pictures';");
    const call = "await picturesStand(Array.from(root.querySelectorAll<HTMLImageElement>('img.pic')), givenUp);";
    expect(film.split(call).length).toBe(2);
    // After the markup is written and the rings are set, and before the last look at the styles and the faces.
    expect(film.indexOf('ui.redraw(shown.tag ? shown.tag.words : null);')).toBeGreaterThan(0);
    expect(film.indexOf(call)).toBeGreaterThan(film.indexOf('ui.redraw(shown.tag ? shown.tag.words : null);'));
    expect(film.indexOf(call)).toBeLessThan(film.indexOf('void root.offsetHeight;'));
    // The cap's clock is not in the film's own file, which keeps no time (tests/ui-film.test.ts).
    expect(film.includes('setTimeout')).toBe(false);
    // A visitor's page stays today's: the mount, the steps, the tiles and the page's first file name nothing of the
    // wait, no picture is asked for eagerly by them, and the markup of every picture still says lazy.
    for (const file of ['src/ui/mount.ts', 'src/ui/steps.ts', 'src/ui/tiles.ts', 'src/main.ts']) {
      const text = read(file);
      expect(text.includes('film-pictures'), file).toBe(false);
      expect(text.includes('picturesStand'), file).toBe(false);
      expect(text.includes('eager'), file).toBe(false);
    }
    const tiles = read('src/ui/tiles.ts');
    const written = tiles.split('\n').filter((line) => line.includes('<img class="pic"'));
    expect(written.length).toBeGreaterThanOrEqual(2);
    for (const line of written) expect(line).toContain('loading="lazy"');
    // Of all the interface's files only the film's names the wait, and the wait itself names no page.
    const others = readdirSync(new URL('../src/ui/', import.meta.url)).filter((f) => f.endsWith('.ts') && f !== 'film.ts' && f !== 'film-pictures.ts');
    expect(others.length).toBeGreaterThan(10);
    for (const f of others) expect(read(`src/ui/${f}`).includes('film-pictures'), f).toBe(false);
    expect(read('src/ui/film-pictures.ts').includes('document')).toBe(false);
  });
});
