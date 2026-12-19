// Row 169 of kit/REQUESTS.md in the interface (ruling (1590), point 5). The scene has two answers to where a hang
// point's ornament is in the window: `place`, the NUMBER's (its stand-in's middle), and `placeDrawn`, where the
// ornament is DRAWN. A real ball hangs higher than its number, close under its twig: the rooms builder measured the
// ring below the drawn ball by 1.5 to 4.2 px at the whole tree and by 41 to 43 px at the nearest view, on drawn
// pixels (ruling (1589), point 4). The rings that stand ON a ball now ask the drawn place where the host has it:
// the ring under the mouse, the gold ring of the chosen ball with the bar over it, and the keys' ring. The film's
// host has none and keeps `place`, so no film frame moves; a walk over all hang points keeps `place` too.
// Held here on the scene's own rules, with the real ornaments on. No browser: what a browser draws is measured
// against the drawn ball's own pixels in a walk, not here.
import { readFileSync } from 'node:fs';
import { afterAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import { familyOf } from '../src/app/design';
import { WHEEL_FULL } from '../src/app/gestures';
import { TILT_MAX } from '../src/app/view';
import type { Config } from '../src/core/config';
import { viewCamera } from '../src/scenes/blockout';
import { FREE_RADIUS, placeDrawn, placeOf, type Sight } from '../src/scenes/pointing';
import { firstView } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { isReal } from '../src/world/ornaments/build';
import { ornamentSettings, setOrnamentLook } from '../src/world/ornaments/ornamentSettings';
import { hangDrop, wouldDraw, wouldHang, type Ctx } from '../src/ui/actions';
import { drawnPlace, landBall, landRing, type PlaceHost, type WouldDraw } from '../src/ui/land';

type Place = { x: number; y: number; r: number };

const config = raw as unknown as Config;
const cat = config.catalogue;
const ctx: Ctx = { cat, defaults: config.defaults, seed: config.seed };
const design = { ...firstView(cat, config.defaults, config.seed), ornaments: [] };
const tree = treeOf(design.species, design.heightFt, config.seed);
const win = { width: 1440, height: 900 };
const NOTCH = 100 / WHEEL_FULL;
const sight = (closer: number, tilt = 0): Sight => ({ tree, ornaments: [], turn: 0, camera: viewCamera(tree.height, { tilt, closer }, win), window: win });
const all = Array.from({ length: tree.hangCount }, (_, i) => i);
const sizes = cat.ornamentSizes;

/** The page's host after row 169: both answers, the scene's own. */
const page = (s: Sight): PlaceHost => ({ place: (at, would) => placeOf(s, at, would), placeDrawn: (at, would) => placeDrawn(s, at, would) });
/** The film's host, and every host older than row 169: the number alone. */
const film = (s: Sight): PlaceHost => ({ place: (at, would) => placeOf(s, at, would) });

/** A real ball and a real drop, as the brush carries them (the film builder's own pair, tests/scene-place-drawn.test.ts). */
const BALL = { design: 'Mercury', finish: 'Mirror' } as const;
const DROP = { design: 'Teardrop', finish: 'Mirror' } as const;
const kindOf = (k: { design: string; finish: string }, size: string): { design: string; finish: string; size: string } => ({ ...k, size });

/** The rows of the page (src/ui/mount.ts, drawLand): the bare place, try 1, then the host's answer for the ball over it. */
function ring(host: PlaceHost, at: number, kind: { design: string; finish: string; size: string }): { free: Place; rule: Place; asked: Place | null; ring: Place } | null {
  const free = host.place!(at);
  if (!free) return null;
  const ball = hangDrop(design, at, kind, ctx);
  const rule = landBall(free, FREE_RADIUS, ball.drop, ball.width);
  const asked = drawnPlace(host, at, wouldDraw(kind, ctx));
  return { free, rule, asked, ring: landRing(free, asked, rule) };
}
/** The same point once that ball hangs on it, as the scene then draws it. */
const hungDrawn = (s: Sight, at: number, kind: { design: string; finish: string; size: string }): Place | null =>
  placeDrawn({ ...s, ornaments: [{ at, family: familyOf(kind.design, cat), size: kind.size, design: kind.design, finish: kind.finish }] }, at);
/** And as its number stands: the stand-in's middle, where the rings stood before row 169. */
const hungNumber = (s: Sight, at: number, kind: { design: string; size: string }): Place | null =>
  placeOf({ ...s, ornaments: [{ at, family: familyOf(kind.design, cat), size: kind.size }] }, at);

const views: [string, number, number][] = [
  ['the whole tree, level', 0, 0],
  ['one notch, level', NOTCH, 0],
  ['the nearest view, level', 1, 0],
  ['the whole tree, tilted up all the way', 0, TILT_MAX],
  ['the nearest view, tilted up all the way', 1, TILT_MAX],
];

afterAll(() => setOrnamentLook(null));

describe('which answer a ring that stands on a ball takes (land.ts, drawnPlace)', () => {
  const would: WouldDraw = { family: 'glass', size: 'Large', design: 'Mercury', finish: 'Mirror' };
  const a: Place = { x: 10, y: 20, r: 3 };
  const b: Place = { x: 10, y: 14, r: 3 };
  it('the drawn place where the host has it, asked with the point and the ball; the number is not asked', () => {
    const asked: unknown[] = [];
    const host: PlaceHost = { place: () => { throw new Error('place was asked'); }, placeDrawn: (at, w) => { asked.push([at, w]); return b; } };
    expect(drawnPlace(host, 7, would)).toBe(b);
    expect(drawnPlace(host, 9)).toBe(b);
    expect(asked).toEqual([[7, would], [9, undefined]]);
  });
  it('the number where the host has no drawn place: the film\'s host, and every host older than row 169', () => {
    const asked: unknown[] = [];
    const host: PlaceHost = { place: (at, w) => { asked.push([at, w]); return a; } };
    expect(drawnPlace(host, 7, would)).toBe(a);
    expect(drawnPlace(host, 9)).toBe(a);
    expect(asked).toEqual([[7, would], [9, undefined]]);
  });
  it('a null of the drawn place stands: the scene cannot show the ornament, and the number is not put in its place', () => {
    const host: PlaceHost = { place: () => { throw new Error('place was asked'); }, placeDrawn: () => null };
    expect(drawnPlace(host, 7, would)).toBeNull();
  });
  it('nothing from a host that places nothing', () => {
    expect(drawnPlace({}, 7, would)).toBeNull();
  });
});

describe('the ball that is asked for (actions.ts, wouldDraw)', () => {
  it('is the brush\'s: its family and size as before, and its design and finish, which tell a real ball from a stand-in', () => {
    const k = { design: 'Teardrop', finish: 'Mirror', size: 'Large' };
    expect(wouldDraw(k, ctx)).toEqual({ family: familyOf('Teardrop', cat), size: 'Large', design: 'Teardrop', finish: 'Mirror' });
    expect(wouldHang(k, ctx)).toEqual({ family: familyOf('Teardrop', cat), size: 'Large' });
  });
  it('names a ball the scene draws real (the kinds this test stands on)', () => {
    for (const k of [BALL, DROP]) expect(isReal({ family: familyOf(k.design, cat), design: k.design, finish: k.finish }), k.design).toBe(true);
    // With family and size alone the scene takes a stand-in: no finish, nothing built.
    expect(isReal({ family: familyOf(BALL.design, cat), design: BALL.design })).toBe(false);
  });
});

describe('the ring under the mouse on the scene\'s own rules, the real ornaments on', () => {
  for (const [name, closer, tilt] of views) {
    it(`${name}: stands on the ball as it is drawn once it hangs, a ball and a drop, every size`, () => {
      setOrnamentLook(true);
      const s = sight(closer, tilt);
      const host = page(s);
      let n = 0, kept = 0, worst = 0, worstR = 0, lift = 0, liftMin = Infinity;
      for (const k of [BALL, DROP]) for (const size of sizes) {
        const kind = kindOf(k, size);
        for (const at of all) {
          const got = ring(host, at, kind);
          if (!got) continue;
          const hung = hungDrawn(s, at, kind);
          if (!got.asked || !hung) {
            // The point is in the window, the ball's middle is not: try 1 is kept, as before row 169.
            expect(got.ring, `${k.design} ${size}, point ${at}`).toBe(got.rule);
            kept++;
            continue;
          }
          n++;
          worst = Math.max(worst, Math.hypot(got.ring.x - hung.x, got.ring.y - hung.y));
          worstR = Math.max(worstR, Math.abs(got.ring.r - hung.r));
          const number = hungNumber(s, at, kind);
          if (number) { const up = number.y - hung.y; lift = Math.max(lift, up); liftMin = Math.min(liftMin, up); }
        }
      }
      console.log(`ROW 169 RING, ${name}: ${n} rings asked, ${kept} kept on try 1; the ring's middle from the drawn ball's ${worst.toExponential(2)} px at worst, radius ${worstR.toExponential(2)} px; the drawn ball stands above its number by ${liftMin.toFixed(2)} to ${lift.toFixed(2)} px`);
      expect(n).toBeGreaterThan(20);
      // The same question, asked before the ball hangs and after: one answer.
      expect(worst).toBeLessThan(1e-9);
      expect(worstR).toBeLessThan(1e-9);
    });
  }

  it('the lift it follows is the one that was measured in a browser: a few px at the whole tree, tens of px near the tree', () => {
    setOrnamentLook(true);
    const lifts = (closer: number): number[] => {
      const s = sight(closer);
      const kind = kindOf(BALL, 'Medium');
      const out: number[] = [];
      for (const at of all) {
        const d = hungDrawn(s, at, kind), n = hungNumber(s, at, kind);
        if (d && n) out.push(n.y - d.y);
      }
      return out.sort((x, y) => x - y);
    };
    const far = lifts(0), near = lifts(1);
    console.log(`ROW 169 LIFT, Medium Mercury, level: the whole tree ${far[0]!.toFixed(2)} to ${far[far.length - 1]!.toFixed(2)} px over ${far.length} points; the nearest view ${near[0]!.toFixed(2)} to ${near[near.length - 1]!.toFixed(2)} px over ${near.length} points`);
    // Never below its number; some twigs give no lift at all (0 px), and no point at the whole tree gives much.
    expect(far[0]!).toBeGreaterThanOrEqual(0);
    expect(far[far.length - 1]!).toBeGreaterThan(1);
    expect(far[far.length - 1]!).toBeLessThan(12);
    expect(near[0]!).toBeGreaterThan(15);
  });

  it('needs the design and the finish: asked with family and size alone the scene answers the stand-in, below the ball', () => {
    setOrnamentLook(true);
    const s = sight(1);
    const kind = kindOf(BALL, 'Medium');
    let n = 0, least = Infinity;
    for (const at of all) {
      const hung = hungDrawn(s, at, kind);
      const bare = placeDrawn(s, at, wouldHang(kind, ctx));
      if (!hung || !bare) continue;
      n++;
      least = Math.min(least, bare.y - hung.y);
    }
    expect(n).toBeGreaterThan(5);
    expect(least).toBeGreaterThan(15);
  });

  it('a real drop\'s ring is as narrow as the drop is drawn', () => {
    setOrnamentLook(true);
    const s = sight(0);
    const host = page(s);
    let n = 0;
    for (const at of all) {
      const drop = ring(host, at, kindOf(DROP, 'Large')), ball = ring(host, at, kindOf(BALL, 'Large'));
      if (!drop?.asked || !ball?.asked) continue;
      n++;
      // The drop hangs lower than the ball, so it is a hair nearer or farther from the lens: the widths' share is the setting's within a part in fifty.
      expect(drop.ring.r / ball.ring.r, `point ${at}`).toBeGreaterThan(ornamentSettings.drop.wide * 0.98);
      expect(drop.ring.r / ball.ring.r, `point ${at}`).toBeLessThan(ornamentSettings.drop.wide * 1.02);
    }
    expect(n).toBeGreaterThan(100);
    expect(ornamentSettings.drop.wide).toBeLessThan(1);
  });
});

describe('the gold ring of a chosen ball and the keys\' ring', () => {
  it('stand on the drawn ball: above the number by its lift, on the page; on the number in the film', () => {
    setOrnamentLook(true);
    for (const [name, closer, tilt] of views) {
      const kind = kindOf(BALL, 'Medium');
      let n = 0, lifted = 0;
      for (const at of all) {
        const s: Sight = { ...sight(closer, tilt), ornaments: [{ at, family: familyOf(kind.design, cat), size: kind.size, design: kind.design, finish: kind.finish }] };
        const number = placeOf(s, at), drawn = placeDrawn(s, at);
        const onPage = drawnPlace(page(s), at), inFilm = drawnPlace(film(s), at);
        // Each is the scene's own answer, number for number.
        expect(onPage, `${name}, point ${at}`).toEqual(drawn);
        expect(inFilm, `${name}, point ${at}`).toEqual(number);
        if (!number || !drawn) continue;
        n++;
        // Never below the number; a twig that gives no lift leaves the two alike.
        expect(number.y - drawn.y, `${name}, point ${at}`).toBeGreaterThanOrEqual(0);
        if (number.y - drawn.y > 0.5) lifted++;
      }
      expect(n, name).toBeGreaterThan(3);
      expect(lifted, name).toBeGreaterThan(n / 2);
    }
  });
});

describe('where nothing is drawn real, nothing moves', () => {
  it('with the stand-ins hung (the look word off) the drawn place is the number, for a hung ball and for a ball that would hang', () => {
    setOrnamentLook(false);
    for (const [name, closer, tilt] of views) {
      const s = sight(closer, tilt);
      const kind = kindOf(BALL, 'Large');
      let n = 0;
      for (const at of all) {
        const a = drawnPlace(page(s), at, wouldDraw(kind, ctx)), b = drawnPlace(film(s), at, wouldDraw(kind, ctx));
        expect(a, `${name}, point ${at}`).toEqual(b);
        if (a) n++;
      }
      expect(n, name).toBeGreaterThan(5);
    }
  });
  it('a kind that is not built is drawn as its stand-in: the ring keeps the number\'s place', () => {
    setOrnamentLook(true);
    const s = sight(0);
    const kind = { design: 'Teardrop', finish: 'Crackle', size: 'Large' };
    expect(isReal({ family: familyOf(kind.design, cat), design: kind.design, finish: kind.finish })).toBe(false);
    let n = 0;
    for (const at of all) {
      const a = drawnPlace(page(s), at, wouldDraw(kind, ctx));
      expect(a, `point ${at}`).toEqual(drawnPlace(film(s), at, wouldDraw(kind, ctx)));
      if (a) n++;
    }
    expect(n).toBeGreaterThan(100);
  });
});

describe('the page asks by it', () => {
  const read = (name: string): string => readFileSync(new URL(`../src/ui/${name}`, import.meta.url), 'utf8');
  const mount = read('mount.ts');
  const part = (head: string): string => { const a = mount.indexOf(head); expect(a, head).toBeGreaterThan(0); return mount.slice(a, mount.indexOf('\n  }\n', a)); };
  it('the ring under the mouse: the ball that would hang, with its design and finish; a taken point\'s own ball', () => {
    const draw = part('function drawLand(');
    expect(draw).toContain('p = landRing(free, drawnPlace(host, landAt, wouldDraw(will, ctx)), p);');
    expect(draw).toContain('} else p = free && landAt !== null ? drawnPlace(host, landAt) : free;');
    // Try 1 stays under it, on the bare place, for the points the scene gives no ball's place.
    expect(draw).toContain('const free = landAt === null ? null : host.place(landAt);');
    expect(draw.indexOf('p = landBall(')).toBeLessThan(draw.indexOf('p = landRing('));
  });
  it('the gold ring of the chosen ball, and so the bar over it', () => {
    const draw = part('function drawMarker(');
    expect(draw).toContain('const p = o && host.place ? drawnPlace(host, o.at) : null;');
    // One place for the ring and the bar: the bar is laid out from the same p.
    expect(draw).toContain("$('.ring').style.cssText = `left:${p.x - r}px;top:${p.y - r}px;");
    expect(draw.match(/drawnPlace\(/g)).toHaveLength(1);
    expect(draw).not.toContain('host.place(');
  });
  it('the keys\' ring', () => {
    const draw = part('function drawCursor(');
    expect(draw).toContain("host.treeFocused?.() === false ? null : drawnPlace(host, keyAt);");
    expect(draw).not.toContain('host.place(');
  });
  it('once a frame for one place: the walks over all the hang points and the ring\'s key keep the number', () => {
    expect(part('function seenPoints(')).toContain('const p = host.place(at);');
    expect(part('function seenPoints(')).not.toContain('drawnPlace');
    const draw = part('function drawLand(');
    expect(draw).toContain('const probes = LAND_PROBES.map((at) => host.place?.(at) ?? null);');
    expect(draw).toContain('landAt === null ? null : host.place?.(landAt) ?? null, v);');
    // Four asks of the drawn place in the whole page, each for one point; none in a loop over the points.
    expect(mount.match(/drawnPlace\(host, /g)).toHaveLength(4);
    for (const m of mount.matchAll(/for \(let at = 0[^\n]*\n(?:[^\n]*\n){0,8}/g)) expect(m[0]).not.toContain('drawnPlace');
  });
  it('the host may have the drawn place, and need not', () => {
    expect(mount).toContain('  placeDrawn?(at: number, would?: { family: string; size: string; design?: string | null; finish?: string }): { x: number; y: number; r: number } | null;');
    expect(mount).toContain('  place?(at: number, would?: { family: string; size: string }): { x: number; y: number; r: number } | null;');
  });
  it('never in the film: its host keeps place, of one argument, and is handed no drawn place', () => {
    const film = read('film.ts');
    expect(film).not.toContain('placeDrawn');
    expect(film).not.toContain('drawnPlace');
    expect(film).toContain('  place?(at: number): { x: number; y: number; r: number } | null;');
    expect(film).toContain('const p = host.place?.(at) ?? null;');
  });
  it('decides nothing: land.ts imports nothing, and where a ball goes is asked of the scene as before', () => {
    expect(read('land.ts')).not.toMatch(/^import /m);
    expect(part('function drawLand(')).toContain('landAt = at === null ? null : landingOf(d, at, kind,');
  });
});
