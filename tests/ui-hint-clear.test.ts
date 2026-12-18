// The hint and the pills of the picture's lower corners do not meet (decision (1366)). MEASURED by the rooms builder
// at 1440 by 900 by mouse at the nearest view: the hint at 1219 to 1423 px under the zoom buttons at 1252 to 1423,
// its words covered and its round sign cut.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { hintMiddle } from '../src/ui/layout';

const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');

it('the hint stands clear of the zoom buttons and of the counts, whole in its part, or is not drawn', () => {
  // The numbers of the finding: a hint 204 px wide wished at the right end of a window of 1440 (rem 16), the
  // buttons' left edge at 1252. Before: its right end at 1423. Now: its right end a rem left of the buttons.
  const half = 102;
  const at = hintMiddle(1321, half, 400 + 16, 1440 - 16, null, 1252, 16);
  expect(at).toBe(1252 - 16 - half);
  expect(at! + half).toBeLessThanOrEqual(1252 - 16);
  // At rest, under the trunk in the middle of the part, it stands where it stood; with no pill in its row too.
  expect(hintMiddle(920, half, 416, 1424, 560, 1252, 16)).toBe(920);
  expect(hintMiddle(1400, half, 416, 1424, null, null, 16)).toBe(1424 - half);
  // The counts at the left corner (their right edge at 560) are kept clear of in the same way.
  expect(hintMiddle(430, half, 416, 1424, 560, 1252, 16)).toBe(560 + 16 + half);
  expect(hintMiddle(430, half, 416, 1424, null, 1252, 16)).toBe(416 + half);
  // Between two pills that leave it no room it is not drawn; a wish that is no number takes the middle.
  expect(hintMiddle(700, half, 345, 830, 470, 656, 14)).toBeNull();
  expect(hintMiddle(Number.NaN, half, 416, 1424, 560, 1252, 16)).toBe((560 + 16 + half + 1252 - 16 - half) / 2);
  // For every wish the two boxes do not meet and the hint is whole in its part.
  for (let wish = 0; wish <= 1440; wish += 7) {
    const x = hintMiddle(wish, half, 416, 1424, 560, 1252, 16)!;
    expect(x - half).toBeGreaterThanOrEqual(560 + 16);
    expect(x + half).toBeLessThanOrEqual(1252 - 16);
  }
  // The page asks it for the live address alone, with the pills that stand in the hint's own row.
  const fn = mount.slice(mount.indexOf('function placeHint(): void {'), mount.indexOf('let seen = '));
  expect(fn).toContain('if (!host.film) {');
  expect(fn).toContain('return r && r.width > 0 && r.bottom > row.top && r.top < row.bottom ? r : null;');
  expect(fn).toContain("const at = hintMiddle(x, hint.offsetWidth / 2, free.left * w + layout.remPx, free.right * w - layout.remPx, edge('hud-bl')?.right ?? null, edge('hud-br')?.left ?? null, layout.remPx);");
  expect(fn).toContain("hint.style.visibility = at === null ? 'hidden' : '';");
});
